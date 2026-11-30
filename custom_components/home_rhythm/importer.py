"""Aus Home-Assistant-Automationen übernehmen (0.11.0) – reine Analyse ohne Home Assistant.

Liest die Konfiguration bestehender HA-Automationen und macht daraus **Vorschläge** für
HomeRhythm-Abläufe. Es wird nichts verändert: Die Vorschläge legt erst die Karte an (ruhend),
abgeschaltet wird eine HA-Automation erst auf Knopfdruck (siehe ``ha_import.py``).

Grundgedanke: Vorschläge werden **nach Geräten** gebildet, nicht nach Automationen. Alle Schaltungen
(Zeit + Tage + Bedingung + Aktion) eines Geräts bilden seine „Signatur“; Geräte mit gleicher Signatur
werden ein Zeitplan. So werden aus vier Automationen „06:45 / 08:30 / 10:30 / abends“ für dieselben
Rollläden ein Ablauf, und eine Sammel-Automation „alles um 23 Uhr aus“ verteilt sich auf die Abläufe
der einzelnen Geräte.

Was sicher übernommen wird:
- Auslöser Uhrzeit und Sonnenauf-/-untergang ± Versatz → Zeitplan; Zustand, Messwert, Geräte-Auslöser → Reaktion
- Aktionen Rollladen auf/zu/Position, Licht/Schalter/Helfer an/aus/umschalten (Dienst oder Geräte-Aktion), Warten
- Bedingungen Arbeitstag (Workday), Wochentag, Hausmodus Urlaub, Jahreszeit, Sonne, Zustand/Messwert einer Entität,
  verschachtelt mit und/oder
- eine Automation, die eine andere startet (``automation.trigger``), und Hilfsschalter-Ketten
  (Automation A schaltet ``input_boolean.x`` an → Automation B reagiert darauf)

Alles andere (Templates, Wenn/Dann, Auswahl, Skripte, MQTT, Benachrichtigungen, Szenen …) bleibt in HA –
mit Grund. Lieber ein ehrliches „bleibt in HA“ als ein Ablauf, der anders schaltet als vorher.

Sicherheit: Die Eingaben sind Konfigurationen aus dem eigenen HA (nur Administratoren starten die Analyse).
Trotzdem wird nichts davon ausgeführt oder als Template ausgewertet; alle Vorschläge laufen vor dem
Anlegen durch ``flows.normalize_flow`` (gleiche Prüfung wie beim Speichern in der Karte).
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import date, timedelta
import hashlib
import json
import re
from typing import Any

from . import flows as F

OWN_PREFIX = "home_rhythm_"  # eigene Automationen (native.py) – nie vorschlagen
MAX_AUTOMATIONS = 500  # Schutz gegen riesige Konfigurationen
BLINK_MAX_GAP = 3.0  # Sekunden: kürzere aus/an-Wechsel gelten als Blinken
SHORT_WAIT = 1.0  # Sekunden: „aus – kurz warten – an“ im selben Ablauf

COVER_DOMAINS = ("cover",)
SWITCH_DOMAINS = ("light", "switch", "input_boolean", "fan")
ON_TYPES_NEG = ("no_", "not_")  # Geräte-Auslöser: not_occupied, no_motion … = aus


class Unsupported(Exception):
    """Teil einer Automation, den HomeRhythm nicht gleichwertig abbilden kann (Text = Grund für den Nutzer)."""


@dataclass
class Env:
    """Was die Analyse über das System wissen muss (vom Aufrufer befüllt, im Test erfunden)."""

    resolve: Callable[[str], str | None] = lambda x: x if F.ENTITY_RE.match(str(x or "")) else None  # Entität oder Registry-ID → entity_id
    device_entities: Callable[[str, str | None], list[str]] = lambda _d, _dom: []  # Gerät (+ Domain) → Entitäten
    name: Callable[[str], str] = lambda e: e  # Anzeigename
    place: Callable[[str], tuple[str | None, str | None]] = lambda _e: (None, None)  # (Etage, Bereich)
    device_class: Callable[[str], str | None] = lambda _e: None
    season: str | None = None  # Helfer Jahreszeit (input_select)
    vacation: str | None = None  # Helfer Urlaub (input_select)
    workday: str | None = None  # binary_sensor Workday
    home_value: str | None = None  # Wert von „vacation“, der „Urlaub zu Hause“ bedeutet
    vac_options: list[str] = field(default_factory=list)  # alle Werte des Urlaubs-Helfers


# ---------------------------------------------------------------- kleine Hilfen
def _list(v: Any) -> list:
    if v is None:
        return []
    return v if isinstance(v, list) else [v]


def _key(cfg: dict, new: str, old: str) -> list:
    return _list(cfg.get(new) if new in cfg else cfg.get(old))


def _seconds(v: Any) -> float:
    """„00:03:00“, 180, {minutes: 3} → Sekunden. Templates → Unsupported."""
    if isinstance(v, bool):
        raise Unsupported("Wartezeit hat ein unbekanntes Format")
    if isinstance(v, (int, float)):
        return float(v)
    if isinstance(v, str):
        if "{" in v:
            raise Unsupported("Wartezeit als Template")
        neg = v.strip().startswith("-")
        parts = v.strip().lstrip("+-").split(":")
        try:
            nums = [float(x) for x in parts]
        except ValueError as err:
            raise Unsupported(f"Zeitangabe „{v}“ unbekannt") from err
        if len(nums) == 2:
            nums.append(0.0)  # HA: „01:30“ = 1 Std. 30 min (HH:MM)
        while len(nums) < 3:
            nums.insert(0, 0.0)
        sec = nums[-3] * 3600 + nums[-2] * 60 + nums[-1]
        return -sec if neg else sec
    if isinstance(v, dict):
        if any(isinstance(x, str) and "{" in x for x in v.values()):
            raise Unsupported("Wartezeit als Template")
        try:
            return (float(v.get("days", 0)) * 86400 + float(v.get("hours", 0)) * 3600 + float(v.get("minutes", 0)) * 60
                    + float(v.get("seconds", 0)) + float(v.get("milliseconds", 0)) / 1000)
        except (TypeError, ValueError) as err:
            raise Unsupported("Wartezeit hat ein unbekanntes Format") from err
    raise Unsupported("Wartezeit hat ein unbekanntes Format")


def _minute_of(v: Any) -> int:
    """Uhrzeit eines Zeit-Auslösers → Minute des Tages (Sekunden werden abgeschnitten)."""
    if isinstance(v, str) and F.ENTITY_RE.match(v):
        raise Unsupported("Uhrzeit aus einem Helfer (input_datetime)")
    sec = _seconds(v)
    if not 0 <= sec < 86400:
        raise Unsupported("Uhrzeit außerhalb des Tages")
    return int(sec // 60)


def _hm(minute: int) -> str:
    return F.hm(minute)


def _enabled(x: Any) -> bool:
    return not (isinstance(x, dict) and x.get("enabled") is False)


# ---------------------------------------------------------------- Bedingungen
# Zwischenform: ("and"|"or", [..]) oder Atome:
#   ("wd", bool)            Workday-Sensor an/aus (Arbeitstag laut HA, ohne Urlaub)
#   ("dow", {0..6})         Wochentag (Kalendertag des Auslösers)
#   ("vac", {Werte})        Urlaubs-Helfer hat einen dieser Werte
#   ("hr", cond)            alles andere, schon als HomeRhythm-Bedingung (Jahreszeit, Sonne, Entität)
WEEKDAY_KEYS = {"mon": 0, "tue": 1, "wed": 2, "thu": 3, "fri": 4, "sat": 5, "sun": 6}


def _state_atom(eid: str, states: list[str], env: Env, negate: bool = False) -> tuple:
    vals = [str(s) for s in states]
    if eid == env.workday and set(vals) <= {"on", "off"} and len(set(vals)) == 1:
        on = (vals[0] == "on") != negate
        return ("wd", on)
    if eid == env.vacation:
        if negate:
            return ("vac", set(env.vac_options) - set(vals))
        return ("vac", set(vals))
    if eid == env.season:
        if negate:
            return ("hr", {"key": "season", "op": "not", "value": vals[:10]})
        return ("hr", {"key": "season", "op": "is", "value": vals[:10]})
    if len(vals) != 1:
        raise Unsupported("Bedingung mit mehreren Zuständen einer Entität")
    return ("hr", {"key": "entity", "op": "not" if negate else "is", "entity": eid, "value": vals[0][:60]})


def parse_cond(c: Any, env: Env) -> tuple | None:
    """Eine HA-Bedingung in die Zwischenform. ``None`` = deaktiviert (zählt nicht)."""
    if not _enabled(c):
        return None
    if isinstance(c, str):
        raise Unsupported("Bedingung als Template")
    if not isinstance(c, dict):
        raise Unsupported("Bedingung hat ein unbekanntes Format")
    kind = c.get("condition")
    if kind in ("and", "or"):
        items = [x for x in (parse_cond(y, env) for y in _list(c.get("conditions"))) if x is not None]
        return (kind, items)
    if kind == "state":
        if c.get("attribute") or c.get("for") or c.get("match"):
            raise Unsupported("Zustands-Bedingung mit Attribut oder Dauer")
        ents = _list(c.get("entity_id"))
        if len(ents) != 1:
            raise Unsupported("Zustands-Bedingung mit mehreren Entitäten")
        eid = env.resolve(ents[0])
        if not eid:
            raise Unsupported("Bedingung auf eine unbekannte Entität")
        return _state_atom(eid, _list(c.get("state")), env)
    if kind == "device":
        eid = env.resolve(c.get("entity_id") or "")
        typ = str(c.get("type") or "")
        if not eid or typ not in ("is_on", "is_off"):
            raise Unsupported("Geräte-Bedingung dieser Art")
        return _state_atom(eid, ["on" if typ == "is_on" else "off"], env)
    if kind == "numeric_state":
        if c.get("value_template") or c.get("attribute"):
            raise Unsupported("Messwert-Bedingung mit Template oder Attribut")
        ents = _list(c.get("entity_id"))
        eid = env.resolve(ents[0]) if len(ents) == 1 else None
        if not eid:
            raise Unsupported("Messwert-Bedingung mit mehreren oder unbekannten Entitäten")
        above, below = c.get("above"), c.get("below")
        if (above is None) == (below is None):
            raise Unsupported("Messwert-Bedingung mit „über“ und „unter“ zugleich")
        val = above if above is not None else below
        if not isinstance(val, (int, float)):
            raise Unsupported("Messwert-Bedingung mit Vergleich gegen eine Entität")
        return ("hr", {"key": "entity", "op": "above" if above is not None else "below", "entity": eid, "value": float(val)})
    if kind == "time":
        if c.get("after") or c.get("before"):
            raise Unsupported("Uhrzeit-Bedingung (nach / vor)")
        days = {WEEKDAY_KEYS[d] for d in _list(c.get("weekday")) if d in WEEKDAY_KEYS}
        if not days:
            raise Unsupported("Uhrzeit-Bedingung ohne Wochentage")
        return ("dow", days)
    if kind == "sun":
        if c.get("before_offset") or c.get("after_offset"):
            raise Unsupported("Sonnen-Bedingung mit Versatz")
        before, after = c.get("before"), c.get("after")
        # HA: before + after zusammen = ODER über Mitternacht („nach Sonnenuntergang ODER vor Sonnenaufgang“)
        if (before == "sunrise" and after == "sunset") or (before == "sunrise" and not after) or (after == "sunset" and not before):
            return ("hr", {"key": "sun", "op": "is", "value": "down"})
        if (after == "sunrise" and before == "sunset") or (after == "sunrise" and not before) or (before == "sunset" and not after):
            return ("hr", {"key": "sun", "op": "is", "value": "up"})
        raise Unsupported("Sonnen-Bedingung dieser Art")
    if kind == "template" or "value_template" in c:
        raise Unsupported("Bedingung als Template")
    raise Unsupported(f"Bedingung „{kind}“")


def parse_conds(conds: list, env: Env) -> tuple:
    items = [x for x in (parse_cond(c, env) for c in conds) if x is not None]
    return ("and", items)


def _flatten(t: tuple) -> tuple:
    """Gruppen mit einem Eintrag auflösen, gleiche Operatoren zusammenziehen."""
    if t[0] not in ("and", "or"):
        return t
    items = []
    for x in (_flatten(y) for y in t[1]):
        if x[0] == t[0]:
            items += x[1]
        else:
            items.append(x)
    if len(items) == 1:
        return items[0]
    return (t[0], items)


def _has_day(t: tuple) -> bool:
    if t[0] in ("and", "or"):
        return any(_has_day(x) for x in t[1])
    return t[0] in ("wd", "dow", "vac")


def _has_rest(t: tuple) -> bool:
    if t[0] in ("and", "or"):
        return any(_has_rest(x) for x in t[1])
    return t[0] == "hr"


def _to_hr(t: tuple, env: Env, for_react: bool = False) -> dict:
    """Zwischenform → HomeRhythm-Bedingung (ohne Tage; Workday nur bei Reaktionen)."""
    if t[0] in ("and", "or"):
        return {"op": t[0], "items": [_to_hr(x, env, for_react) for x in t[1]]}
    if t[0] == "hr":
        return t[1]
    if t[0] == "vac":
        if not t[1]:
            raise Unsupported("Urlaubs-Bedingung trifft nie zu")
        return {"key": "vacation", "op": "is", "value": sorted(t[1])[:10]}
    if t[0] == "wd" and for_react:
        return {"key": "workday", "op": "is", "value": "yes" if t[1] else "no"}
    raise Unsupported("Wochentag-Bedingung bei Reaktionen")


def _eval_day(t: tuple, wd_on: bool, dow: int, vac: str) -> bool:
    if t[0] == "and":
        return all(_eval_day(x, wd_on, dow, vac) for x in t[1])
    if t[0] == "or":
        return any(_eval_day(x, wd_on, dow, vac) for x in t[1])
    if t[0] == "wd":
        return wd_on == t[1]
    if t[0] == "dow":
        return dow in t[1]
    if t[0] == "vac":
        return vac in t[1]
    return True


# Rohe Tagesarten (wie flows.DAY_TYPES): (Wochentage, Feiertag?, Urlaub zu Hause?)
RAW_DAYS = {
    "mf": (range(5), False, False), "sa": ((5,), False, False), "so": ((6,), False, False), "hol": (range(5), True, False),
    "vacwd": (range(5), False, True), "vacwe_sa": ((5,), False, True), "vacwe_so": ((6,), False, True),
}


def day_spec(t: tuple, env: Env) -> tuple[dict[str, Any], dict | None]:
    """Tages-Anteil einer Bedingung → Tage eines Schaltpunkts (+ ggf. Urlaubs-Bedingung).

    Wird über alle Fälle (Wochentag × Feiertag × Urlaubswert) ausgerechnet – so stimmt auch
    „Workday an, aber kein Urlaub zu Hause“ genau. Workday in HA kennt keinen Urlaub; HomeRhythm
    sieht „Urlaub zu Hause“ als eigene Tagesart. Ergebnis ist deshalb exakt, nicht angenähert.
    """
    has_dow = _contains(t, "dow")
    home = env.home_value
    others = [v for v in env.vac_options if v != home] or ["kein Urlaub"]
    if has_dow:
        if _contains(t, "wd") or _contains(t, "vac"):
            raise Unsupported("Wochentag und Arbeitstag/Urlaub in einer Bedingung")
        days = sorted(d for d in range(7) if _eval_day(t, True, d, ""))
        if not days:
            raise Unsupported("Wochentag-Bedingung trifft nie zu")
        return ({"days": "daily"} if len(days) == 7 else {"days": "custom", "weekdays": days}), None
    included: list[str] = []
    allowed: set[str] = set()
    per_type: dict[str, set[str]] = {}
    for raw, (wds, hol, vac_home) in RAW_DAYS.items():
        vals = [home] if (vac_home and home) else others
        if vac_home and not home:
            continue  # ohne Wert „Urlaub zu Hause“ gibt es diese Tagesart nicht
        true_vals: set[str] = set()
        for v in vals:
            res = {_eval_day(t, (d < 5 and not hol), d, v) for d in wds}
            if res == {True}:
                true_vals.add(v)
            elif len(res) > 1:
                raise Unsupported("Bedingung lässt sich nicht auf Tagesarten abbilden")
        if true_vals:
            included.append(raw)
            allowed |= true_vals
            per_type[raw] = true_vals
    if not included:
        raise Unsupported("Bedingung trifft an keinem Tag zu")
    vac_cond = None
    non_home_allowed = allowed - {home}
    if non_home_allowed and set(others) - non_home_allowed:
        # nur bei bestimmten Urlaubswerten (z. B. nicht bei „Urlaub unterwegs“) – muss für alle Tagesarten gleich sein
        for raw, vals in per_type.items():
            if not RAW_DAYS[raw][2] and vals != non_home_allowed:
                raise Unsupported("Urlaubs-Bedingung je Tag verschieden")
        vac_cond = {"key": "vacation", "op": "is", "value": sorted(allowed)[:10]}
    possible = [r for r in RAW_DAYS if (home and (vac_cond is None or home in allowed)) or not RAW_DAYS[r][2]]
    spec = {"days": "daily"} if set(possible) <= set(included) else {"days": "type", "types": included}
    return spec, vac_cond


def _contains(t: tuple, atom: str) -> bool:
    if t[0] in ("and", "or"):
        return any(_contains(x, atom) for x in t[1])
    return t[0] == atom


def _vac_merge(t: tuple, env: Env) -> tuple:
    """„Urlaub ist A oder Urlaub ist B“ → eine Bedingung „Urlaub ist A/B“."""
    if t[0] == "vac":
        return t
    if t[0] == "or" and all(x[0] == "vac" for x in t[1]):
        return ("vac", set().union(*[x[1] for x in t[1]]))
    if t[0] == "and" and all(x[0] == "vac" for x in t[1]):
        return ("vac", set.intersection(*[set(x[1]) for x in t[1]]))
    raise Unsupported("Urlaubs-Bedingung zu verschachtelt")


def split_conds(t: tuple, env: Env) -> tuple[dict[str, Any], dict]:
    """Bedingung eines Zeit-Auslösers → (Tage, HomeRhythm-Bedingung des Schaltpunkts)."""
    t = _flatten(t)
    if t == ("and", []):
        return {"days": "daily"}, {"op": "and", "items": []}
    parts = t[1] if t[0] == "and" else [t]
    day_parts = [p for p in parts if _has_day(p)]
    rest = [p for p in parts if not _has_day(p)]
    if any(_contains(p, "dow") for p in day_parts):
        # Wochentag + Urlaub: Urlaub wird eine gewöhnliche Bedingung (Wochentage bleiben exakt)
        vac_only = [p for p in day_parts if not _contains(p, "dow") and not _contains(p, "wd")]
        day_parts = [p for p in day_parts if p not in vac_only]
        rest += [_vac_merge(p, env) for p in vac_only]
    for p in day_parts:
        if _has_rest(p):
            raise Unsupported("Tage und andere Bedingungen sind mit „oder“ verknüpft")
    days, vac = day_spec(("and", day_parts), env) if day_parts else ({"days": "daily"}, None)
    items = [_to_hr(p, env) for p in rest] + ([vac] if vac else [])
    return days, {"op": "and", "items": items}


# ---------------------------------------------------------------- Aktionen
# Schritt-Zwischenform: ("set", Entität, Aktion, Wert) · ("wait", Sekunden) · ("call", automation.x)
SERVICE_ACTIONS = {
    ("cover", "open_cover"): "open", ("cover", "close_cover"): "close", ("cover", "set_cover_position"): "position",
    ("light", "turn_on"): "on", ("light", "turn_off"): "off", ("light", "toggle"): "toggle",
    ("switch", "turn_on"): "on", ("switch", "turn_off"): "off", ("switch", "toggle"): "toggle",
    ("input_boolean", "turn_on"): "on", ("input_boolean", "turn_off"): "off", ("input_boolean", "toggle"): "toggle",
    ("fan", "turn_on"): "on", ("fan", "turn_off"): "off", ("fan", "toggle"): "toggle",
    ("homeassistant", "turn_on"): "on", ("homeassistant", "turn_off"): "off", ("homeassistant", "toggle"): "toggle",
}
DEVICE_ACTIONS = {"open": "open", "close": "close", "set_position": "position", "turn_on": "on", "turn_off": "off", "toggle": "toggle"}


def _targets(a: dict, env: Env, domain: str | None) -> list[str]:
    target = a.get("target") or {}
    data = a.get("data") or {}
    if not isinstance(target, dict) or not isinstance(data, dict):
        raise Unsupported("Ziel einer Aktion hat ein unbekanntes Format")
    if target.get("area_id") or target.get("label_id") or target.get("floor_id"):
        raise Unsupported("Ziel über Bereich, Etage oder Label")
    out = []
    for raw in _list(target.get("entity_id")) + _list(a.get("entity_id")) + _list(data.get("entity_id")):
        if raw == "all" or (isinstance(raw, str) and "{" in raw):
            raise Unsupported("Ziel als Template oder „all“")
        eid = env.resolve(raw)
        if not eid:
            raise Unsupported("Ziel ist eine unbekannte Entität")
        out.append(eid)
    for dev in _list(target.get("device_id")):
        ents = env.device_entities(str(dev), domain if domain != "homeassistant" else None)
        if not ents:
            raise Unsupported("Ziel ist ein Gerät ohne passende Entität")
        out += ents
    if not out:
        raise Unsupported("Aktion ohne Ziel")
    return list(dict.fromkeys(out))


def _check_domain(eid: str) -> str:
    dom = eid.split(".")[0]
    if dom == "climate":
        raise Unsupported("HEAT")  # eigene Gruppe: Heizung steuert HomeRhythm selbst
    if dom not in COVER_DOMAINS + SWITCH_DOMAINS:
        raise Unsupported(f"schaltet „{dom}“ (nur Rollläden, Licht, Schalter, Helfer)")
    return dom


def parse_actions(actions: list, env: Env) -> list[tuple]:
    ops: list[tuple] = []
    for a in actions:
        if not _enabled(a):
            continue
        if not isinstance(a, dict):
            raise Unsupported("Aktion hat ein unbekanntes Format")
        if "delay" in a:
            ops.append(("wait", _seconds(a["delay"])))
            continue
        service = a.get("action") or a.get("service")
        if service:
            if not isinstance(service, str) or "{" in service:
                raise Unsupported("Aktion als Template")
            dom, _, svc = service.partition(".")
            if dom == "climate":
                raise Unsupported("HEAT")
            if dom == "automation" and svc == "trigger":
                for eid in _targets(a, env, "automation"):
                    ops.append(("call", eid))
                continue
            act = SERVICE_ACTIONS.get((dom, svc))
            if not act:
                if dom == "script" or (dom == "automation" and svc in ("turn_on", "turn_off")):
                    raise Unsupported("ruft ein Skript auf oder schaltet Automationen")
                raise Unsupported(f"Aktion „{service}“")
            data = a.get("data") or {}
            value = None
            if act == "position":
                value = data.get("position")
                if not isinstance(value, (int, float)):
                    raise Unsupported("Position als Template")
            if act == "on" and isinstance(data, dict) and data.get("brightness_pct") is not None:
                value = data.get("brightness_pct")
                if not isinstance(value, (int, float)):
                    raise Unsupported("Helligkeit als Template")
            extra = set(data) - {"position", "brightness_pct", "entity_id"} if isinstance(data, dict) else set()
            if extra:
                raise Unsupported(f"Aktion mit Zusatzwerten ({', '.join(sorted(extra))})")
            for eid in _targets(a, env, dom):
                edom = _check_domain(eid)
                if act == "position" and edom != "cover":
                    raise Unsupported("Position bei einem Gerät, das kein Rollladen ist")
                ops.append(("set", eid, act, int(value) if value is not None else None))
            continue
        if a.get("device_id") and a.get("domain") and a.get("type"):
            act = DEVICE_ACTIONS.get(str(a.get("type")))
            eid = env.resolve(a.get("entity_id") or "")
            if not act or not eid:
                raise Unsupported(f"Geräte-Aktion „{a.get('type')}“")
            edom = _check_domain(eid)
            value = None
            if act == "position":
                if edom != "cover" or not isinstance(a.get("position"), (int, float)):
                    raise Unsupported("Geräte-Aktion Position ohne Zahl")
                value = int(a["position"])
            if act == "on" and isinstance(a.get("brightness_pct"), (int, float)):
                value = int(a["brightness_pct"])
            ops.append(("set", eid, act, value))
            continue
        for k in ("choose", "if", "repeat", "parallel", "sequence", "wait_template", "wait_for_trigger", "scene", "event", "variables", "stop", "condition"):
            if k in a:
                raise Unsupported({"choose": "Auswahl (choose)", "if": "Wenn/Dann", "repeat": "Wiederholung", "parallel": "parallele Schritte",
                                   "sequence": "Schritt-Gruppe", "wait_template": "Warten auf Template", "wait_for_trigger": "Warten auf Auslöser",
                                   "scene": "Szene", "event": "Ereignis senden", "variables": "Variablen", "stop": "Stopp",
                                   "condition": "Bedingung zwischen den Aktionen"}[k])
        raise Unsupported("Aktion dieser Art")
    return ops


# ---------------------------------------------------------------- Auslöser
def parse_time_trigger(t: dict) -> list[dict[str, Any]]:
    """Zeit-/Sonnen-Auslöser → Zeitangaben (ref, time/offset). Sonst Unsupported („kein Zeit-Auslöser“)."""
    kind = t.get("trigger") or t.get("platform")
    if kind == "time":
        out = []
        for at in _list(t.get("at")):
            if isinstance(at, dict):
                raise Unsupported("Uhrzeit aus einem Helfer")
            out.append({"ref": "time", "time": _hm(_minute_of(at))})
        if t.get("weekday"):
            raise Unsupported("Zeit-Auslöser mit Wochentagen")
        return out
    if kind == "sun":
        ev = t.get("event")
        if ev not in ("sunrise", "sunset"):
            raise Unsupported("Sonnen-Auslöser dieser Art")
        off = round(_seconds(t.get("offset", 0)) / 60)
        if abs(off) > 300:
            raise Unsupported("Sonnen-Versatz über 5 Stunden")
        return [{"ref": ev, "offset": off}]
    raise LookupError(kind)


def is_time_trigger(t: Any) -> bool:
    return isinstance(t, dict) and (t.get("trigger") or t.get("platform")) in ("time", "sun")


def parse_react_trigger(t: dict, env: Env) -> list[dict[str, Any]]:
    if not _enabled(t):
        return []
    kind = t.get("trigger") or t.get("platform")
    if kind == "state":
        if t.get("for") or t.get("attribute"):
            raise Unsupported("Auslöser mit „für … lang“ oder Attribut")
        to = t.get("to")
        if isinstance(to, list):
            if len(to) != 1:
                raise Unsupported("Auslöser auf mehrere Zielzustände")
            to = to[0]
        out = []
        for raw in _list(t.get("entity_id")):
            eid = env.resolve(raw)
            if not eid or eid.split(".")[0] not in F.TRIGGER_DOMAINS:
                raise Unsupported("Auslöser auf diese Entität")
            out.append({"kind": "state", "entity": eid, "to": None if to in (None, "") else str(to)})
        return out
    if kind == "numeric_state":
        above, below = t.get("above"), t.get("below")
        if t.get("for") or t.get("value_template") or t.get("attribute") or (above is None) == (below is None):
            raise Unsupported("Messwert-Auslöser mit Dauer, Template oder zwei Grenzen")
        val = above if above is not None else below
        if not isinstance(val, (int, float)):
            raise Unsupported("Messwert-Auslöser mit Vergleich gegen eine Entität")
        out = []
        for raw in _list(t.get("entity_id")):
            eid = env.resolve(raw)
            if not eid or eid.split(".")[0] not in F.TRIGGER_DOMAINS:
                raise Unsupported("Auslöser auf diese Entität")
            out.append({"kind": "above" if above is not None else "below", "entity": eid, "value": float(val)})
        return out
    if kind == "device":
        eid = env.resolve(t.get("entity_id") or "")
        typ = str(t.get("type") or "")
        if t.get("for") or not eid or eid.split(".")[0] not in ("binary_sensor", "switch", "light", "input_boolean"):
            raise Unsupported(f"Geräte-Auslöser „{typ}“")
        off = typ.startswith(ON_TYPES_NEG) or typ in ("turned_off", "closed", "not_opened")
        return [{"kind": "state", "entity": eid, "to": "off" if off else "on"}]
    raise Unsupported(f"Auslöser „{kind}“")


# ---------------------------------------------------------------- Automationen einlesen
@dataclass
class Auto:
    aid: str
    alias: str
    entity_id: str | None
    on: bool
    cfg: dict
    triggers: list = field(default_factory=list)
    conds: list = field(default_factory=list)
    actions: list = field(default_factory=list)
    ops: list = field(default_factory=list)  # nach dem Einbetten aufgerufener Automationen
    reason: str | None = None  # bleibt in HA, weil …
    heat: bool = False
    kind: str = ""  # "time", "react", "manual", "blueprint"
    called_by: list[str] = field(default_factory=list)
    consumed: bool = False  # in einem anderen Vorschlag aufgegangen (aufgerufen / Kette)
    mode: str = "single"


def _read(raw: dict) -> Auto:
    cfg = raw.get("config") if isinstance(raw.get("config"), dict) else {}
    aid = str(raw.get("id") or cfg.get("id") or "")
    alias = str(raw.get("alias") or cfg.get("alias") or aid or raw.get("entity_id") or "Automation")[:80]
    a = Auto(aid=aid, alias=alias, entity_id=raw.get("entity_id"), on=bool(raw.get("on", True)), cfg=cfg)
    if "use_blueprint" in cfg:
        a.kind, a.reason = "blueprint", "Blueprint – wird nicht ausgelesen"
        return a
    a.triggers = [t for t in _key(cfg, "triggers", "trigger") if _enabled(t)]
    a.conds = _key(cfg, "conditions", "condition")
    a.actions = _key(cfg, "actions", "action")
    a.mode = str(cfg.get("mode") or "single")
    if not a.triggers:
        a.kind = "manual"
    elif all(is_time_trigger(t) for t in a.triggers):
        a.kind = "time"
    elif any(is_time_trigger(t) for t in a.triggers):
        a.kind, a.reason = "mixed", "Zeit- und andere Auslöser gemischt"
    else:
        a.kind = "react"
    return a


def _expand_calls(a: Auto, by_entity: dict[str, Auto], depth: int = 0) -> list[tuple]:
    """Aufgerufene Automationen (automation.trigger) einbetten – deren Schritte gehören dazu."""
    out = []
    for op in a.ops:
        if op[0] != "call":
            out.append(op)
            continue
        tgt = by_entity.get(op[1])
        if tgt is None or depth > 3 or tgt is a:
            raise Unsupported("startet eine unbekannte Automation")
        if tgt.reason:
            raise Unsupported(f"startet „{tgt.alias}“ ({tgt.reason})")
        if tgt.conds:
            raise Unsupported(f"startet „{tgt.alias}“, die eigene Bedingungen hat")
        tgt.called_by.append(a.aid)
        out += _expand_calls(tgt, by_entity, depth + 1)
    return out


# ---------------------------------------------------------------- Zeitpläne bilden
@dataclass
class Ev:
    """Eine Schaltung: Gerät, Zeit, Tage, Bedingung, Aktion (+ Herkunft)."""

    entity: str
    when: dict  # ref/time/offset
    days: dict
    conds: dict
    action: str
    value: int | None
    src: str
    order: int  # Reihenfolge innerhalb der Automation (spätere Befehle gewinnen)
    alias: str = ""
    guard: bool = False  # Absicherung („nochmal schließen“)

    def slot(self) -> str:
        return json.dumps([self.when, self.days, self.conds], sort_keys=True)

    def key(self) -> str:
        return json.dumps([self.when, self.days, self.conds, self.action, self.value], sort_keys=True)


def _shift(when: dict, sec: float) -> dict:
    mins = round(sec / 60)
    if when["ref"] == "time":
        m = F.parse_hm(when["time"]) + mins
        if not 0 <= m < 1440:
            raise Unsupported("Wartezeit über Mitternacht hinaus")
        return {"ref": "time", "time": _hm(m)}
    off = when.get("offset", 0) + mins
    if abs(off) > 300:
        raise Unsupported("Wartezeit nach Sonnenzeit zu lang")
    return {"ref": when["ref"], "offset": off}


def time_events(a: Auto, env: Env, extra: list[tuple] | None = None, notes: list[str] | None = None) -> list[Ev]:
    """Zeit-Automation → Schaltungen. Wartezeiten verschieben die folgenden Befehle (03:00 + 4 h 50 → 23:00)."""
    whens = []
    for t in a.triggers:
        whens += parse_time_trigger(t)
    days, conds = split_conds(parse_conds(a.conds, env), env)
    out: list[Ev] = []
    guard_at = None
    sets = [op for op in a.ops + (extra or []) if op[0] == "set"]
    suns = [w for w in whens if w["ref"] != "time"]
    times = [w for w in whens if w["ref"] == "time"]
    if (len(suns) == 1 and len(times) == 1 and sets and all(op[2] in ("close", "off") for op in sets)
            and not any(op[0] == "wait" for op in a.ops + (extra or []))):
        # Gängiges Muster „nach Sonnenuntergang, spätestens 23:00“: in HA zwei Auslöser, die beide schließen.
        # Gemeint ist „spätestens“ – übernommen als Sonnenzeit mit „spätestens“ plus Absicherung zur selben Uhrzeit.
        guard_at = times[0]["time"]
        whens = [{**suns[0], "latest": guard_at}]
        if notes is not None:
            notes.append(f"„{a.alias}“: „Sonnenzeit oder {guard_at}“ übernommen als „spätestens {guard_at}“ mit Absicherung um {guard_at}. "
                         f"HA hätte im Sommer nach {guard_at} ein zweites Mal geschlossen – das entfällt.")
    for w in whens:
        cur, sec, order = w, 0.0, 0
        for op in a.ops + (extra or []):
            if op[0] == "wait":
                sec += op[1]
                continue
            if op[0] != "set":
                raise Unsupported("Aktion dieser Art in einem Zeitplan")
            if op[2] == "toggle":
                raise Unsupported("„umschalten“ in einem Zeitplan (Zeitpläne setzen feste Zustände)")
            when = _shift(cur, sec) if sec else cur
            order += 1
            out.append(Ev(op[1], when, days, conds, op[2], op[3], a.aid, order, a.alias))
            if guard_at:
                out.append(Ev(op[1], {"ref": "time", "time": guard_at}, days, conds, op[2], op[3], a.aid, order, a.alias, guard=True))
    return out


def _cond_label(conds: dict) -> str:
    """Kurzer Namenszusatz aus einer Bedingung: „Heißphase“, „Sommer/Winter“, „Urlaub unterwegs“."""
    vals = []
    for c in conds.get("items", []):
        if c.get("key") in ("season", "vacation", "event"):
            v = c["value"] if isinstance(c["value"], list) else [c["value"]]
            vals.append(("nicht " if c.get("op") == "not" else "") + "/".join(v))
        elif c.get("key") == "sun":
            vals.append("hell" if c.get("value") == "up" else "dunkel")
        elif c.get("key") == "workday":
            vals.append("Arbeitstag" if c.get("value") == "yes" else "frei")
    return ", ".join(vals) or "mit Bedingung"


def _flow_name(ents: list[str], env: Env, kind: str, single_alias: str | None) -> str:
    word = "Rollläden" if kind == F.KIND_COVER else "Licht"
    if len(ents) == 1:
        return env.name(ents[0])[: F.MAX_NAME]
    floors = {env.place(e)[0] for e in ents}
    areas = {env.place(e)[1] for e in ents}
    if len(areas) == 1 and None not in areas:
        return f"{word} {next(iter(areas))}"[: F.MAX_NAME]
    if len(floors) == 1 and None not in floors:
        return f"{word} {next(iter(floors))}"[: F.MAX_NAME]
    names = [env.name(e) for e in ents]
    words = [n.split() for n in names]
    if all(len(w) > 1 and w[0] == words[0][0] for w in words) and len(ents) <= 4:
        joined = f"{words[0][0]} " + " + ".join(" ".join(w[1:]) for w in words)  # „Rollladen Küche + Bad“
        if len(joined) <= 40:
            return joined
    if single_alias:
        return single_alias[: F.MAX_NAME]
    joined = " + ".join(names)
    if len(ents) <= 3 and len(joined) <= 40:
        return joined
    return f"{names[0]} + {len(ents) - 1}"[: F.MAX_NAME]


def _point(ev: Ev, kind: str) -> dict[str, Any]:
    p: dict[str, Any] = {**ev.when, **ev.days, "action": ev.action, "conds": ev.conds}
    if ev.action == "position":
        p["position"] = ev.value if ev.value is not None else 0
    if ev.action == "on" and ev.value is not None:
        p["brightness"] = ev.value
    if kind == F.KIND_COVER and ev.action == "on":
        p["action"] = "open"
    if kind == F.KIND_COVER and ev.action == "off":
        p["action"] = "close"
    if ev.guard:
        p.update(guard=True, only_needed=True, note="Absicherung")
    return p


def build_plan(ents: list[str], evs: list[Ev], env: Env, notes: list[str]) -> dict[str, Any]:
    kind = F.KIND_COVER if ents[0].split(".")[0] == "cover" else F.KIND_SWITCH
    srcs = list(dict.fromkeys(e.src for e in evs))
    aliases = list(dict.fromkeys(e.alias for e in evs))
    points = [_point(e, kind) for e in evs]
    # Gemeinsame Bedingung aller Schaltpunkte → „Zeitplan gilt“ (z. B. nur bei Urlaub unterwegs)
    conds = {"op": "and", "items": []}
    first = json.dumps(points[0]["conds"], sort_keys=True)
    if points[0]["conds"]["items"] and all(json.dumps(p["conds"], sort_keys=True) == first for p in points):
        conds = points[0]["conds"]
        for p in points:
            p["conds"] = {"op": "and", "items": []}
    flow: dict[str, Any] = {"type": "plan", "kind": kind, "name": _flow_name(ents, env, kind, aliases[0] if len(aliases) == 1 else None),
                            "icon": "🪟" if kind == F.KIND_COVER else "💡", "enabled": False, "devices": ents, "conds": conds,
                            "mode": "advanced", "points": points}
    simple = to_simple(points, kind)
    if simple is not None:
        flow["mode"], flow["simple"] = "simple", simple
        del flow["points"]
    norm = F.normalize_flow(flow)  # gleiche Prüfung wie beim Speichern
    return {"flow": norm, "sources": srcs, "notes": notes}


# ---------------------------------------------------------------- Einfacher Modus, wo es exakt passt
SIMPLE_KEYS = ("ref", "time", "offset", "earliest", "latest")


def _spec_of(p: dict) -> dict:
    s = {k: p[k] for k in SIMPLE_KEYS if k in p}
    if p["action"] == "position":
        s["position"] = p["position"]
    if p.get("brightness"):
        s["brightness"] = p["brightness"]
    return s


def _events_for(points: list[dict], raw: str, prev_raw: str, sun: F.Sun) -> list:
    ctx = F.Ctx(daytype=raw, prev_daytype=prev_raw, workday=raw == "mf", day=date(2027, 3, 3))
    plan = {"points": points, "conds": {"op": "and", "items": []}}
    evs = F.day_events("x", plan, date(2027, 3, 3), sun, ctx)
    return sorted((m, p["action"], p.get("position"), p.get("brightness")) for m, _i, p in evs)


def _est(p: dict, close: bool) -> int:
    """Ungefähre Minute eines Schaltpunkts – nur zum Ordnen in Paare (die Probe unten prüft das Ergebnis genau)."""
    if p["ref"] == "time":
        m = F.parse_hm(p["time"])
    else:
        m = (6 * 60 + 30 if p["ref"] == "sunrise" else 18 * 60) + p.get("offset", 0)
        if p.get("earliest"):
            m = max(m, F.parse_hm(p["earliest"]))
        if p.get("latest"):
            m = min(m, F.parse_hm(p["latest"]))
    return m + (1440 if close and p.get("prev") else 0)


def _close_of(p: dict) -> dict:
    return {k: p[k] for k in SIMPLE_KEYS if k in p}


def to_simple(points: list[dict], kind: str) -> dict | None:
    """Schaltpunkte → einfacher Zeitplan, aber nur wenn das Ergebnis an jedem Tag genau gleich schaltet.

    0.12.2: mehrere Schaltungen je Tag werden als Paare (an … aus …) übernommen.
    """
    try:
        norm = [F.normalize_point(p, kind) for p in points]
    except ValueError:
        return None
    if any(p["conds"]["items"] or p["days"] in ("custom", "dates", "work", "free") for p in norm):
        return None
    opening = ("open", "position", "on")
    opens_of: dict[str, list[dict]] = {}
    closes_of: dict[str, list[dict]] = {}
    for raw in F.DAY_TYPES:
        on_day = [p for p in norm if p["days"] == "daily" or raw in p.get("types", [])]
        opens_of[raw] = sorted((p for p in on_day if p["action"] in opening and not p.get("prev")), key=lambda p: _est(p, False))
        closes_of[raw] = [p for p in on_day if p["action"] not in opening]
        if any(p["action"] in opening and p.get("prev") for p in on_day):
            return None
    # Absicherung: eine feste Ausschaltzeit an allen Tagen, die über die Paare hinaus übrig bleibt
    guard = ""
    extra = any(len(closes_of[r]) > max(len(opens_of[r]), 1) for r in F.DAY_TYPES)
    fixed = sorted({p["time"] for p in closes_of["mf"] if p["ref"] == "time"
                    and all(any(q["ref"] == "time" and q["time"] == p["time"] for q in closes_of[r]) for r in F.DAY_TYPES)})
    if extra and fixed:
        guard = fixed[-1] if any(p.get("only_needed") and p["ref"] == "time" and p["time"] == fixed[-1] for p in closes_of["mf"]) else fixed[0]
    sched: dict[str, dict] = {}
    for raw in F.DAY_TYPES:
        cl = closes_of[raw]
        if guard and len(cl) > max(len(opens_of[raw]), 1):
            drop = next(p for p in cl if p["ref"] == "time" and p["time"] == guard)
            cl = [p for p in cl if p is not drop]
        cl = sorted(cl, key=lambda p: _est(p, True))
        ops = opens_of[raw]
        if len(ops) <= 1 and len(cl) <= 1:
            pairs = [(_spec_of(ops[0]) if ops else {"ref": "none"}, _close_of(cl[0]) if cl else {"ref": "none"})]
        elif len(ops) == len(cl):
            pairs = [(_spec_of(o), _close_of(c)) for o, c in zip(ops, cl)]
        else:
            return None
        sched[raw] = {"open": pairs[0][0], "close": pairs[0][1], "more": [{"open": o, "close": c} for o, c in pairs[1:]]}
    rows: dict[str, Any] = {}
    seq = {"mf": "mf", "sa": "sa", "so": "so", "hol": "hol", "vacwd": "vacwd", "vacwe": "vacwe_sa"}
    own = {r: sched[seq[r]] for r in seq}
    if sched["vacwe_sa"] != sched["vacwe_so"]:
        if not (sched["vacwe_sa"] == sched["sa"] and sched["vacwe_so"] == sched["so"]):
            return None
    for r in seq:
        like = "own"
        for cand in F.SIMPLE_LIKE[r]:
            if cand == "own":
                continue
            if cand == "keep":
                if sched["vacwe_sa"] == sched["sa"] and sched["vacwe_so"] == sched["so"]:
                    like = "keep"
                    break
                continue
            if own[r] == own[cand]:
                like = cand
                break
        rows[r] = {"like": like, **own[r]}
    closes = [rows[r]["close"] for r in rows]
    same_close = all(c == closes[0] for c in closes)
    any_more = any(rows[r]["more"] for r in rows)
    simple = {"rows": rows, "close_per_row": not same_close or any_more, "close": closes[0], "guard": guard, "only_needed": False, "verify": False}
    try:
        simple = F.normalize_simple(simple, kind)
        cand = F.simple_points(simple, kind)
    except ValueError:
        return None
    # Probe: gleiche Schaltungen an allen Tagesart-Paaren (Vortag zählt nach Mitternacht), Sommer und Winter
    for sun in (F.Sun(5 * 60, 21 * 60 + 30), F.Sun(8 * 60 + 15, 16 * 60 + 20)):
        for raw in F.DAY_TYPES:
            for prev in F.DAY_TYPES:
                if _events_for(norm, raw, prev, sun) != _events_for(cand, raw, prev, sun):
                    return None
    return simple


def why_not_simple(points: list[dict], kind: str) -> str:
    """Kurzer Grund für die Karte, warum „Einfach“ nicht genau passt."""
    try:
        norm = [F.normalize_point(p, kind) for p in points]
    except ValueError as err:
        return str(err)
    if any(p["conds"]["items"] for p in norm):
        return "Ein Schaltpunkt hat eine eigene Bedingung – das kann nur „Erweitert“."
    if any(p["days"] in ("custom", "dates", "work", "free") for p in norm):
        return "Ein Schaltpunkt gilt nur an einzelnen Wochentagen oder Daten – das kann nur „Erweitert“."
    return "Ein- und Ausschaltzeiten lassen sich nicht zu Paaren (an … aus …) ordnen – das kann nur „Erweitert“ (z. B. zweimal einschalten, einmal aus)."


# ---------------------------------------------------------------- Reaktionen bilden
def react_steps(ops: list[tuple], notes: list[str]) -> list[dict[str, Any]]:
    """Schritte; erkennt „aus – kurz – an – kurz – aus – kurz – an“ als Warnblinken."""
    # erst gleichartige Befehle direkt hintereinander bündeln
    grouped: list[tuple] = []
    for op in ops:
        if op[0] == "set" and grouped and grouped[-1][0] == "set" and grouped[-1][2] == op[2] and grouped[-1][3] == op[3]:
            grouped[-1] = ("set", grouped[-1][1] + [op[1]], op[2], op[3])
        elif op[0] == "set":
            grouped.append(("set", [op[1]], op[2], op[3]))
        else:
            grouped.append(op)
    steps: list[dict[str, Any]] = []
    i = 0
    while i < len(grouped):
        op = grouped[i]
        if op[0] == "set" and op[2] == "off":
            # Muster: off, wait<=gap, on, (wait<=gap, off, wait<=gap, on)*
            ents, j, times, gaps = set(op[1]), i + 1, 0, []
            while j + 1 < len(grouped) and grouped[j][0] == "wait" and grouped[j][1] <= BLINK_MAX_GAP and grouped[j + 1][0] == "set" and set(grouped[j + 1][1]) == ents:
                if grouped[j + 1][2] == "on" and (times == 0 or grouped[j - 1][2] == "off"):
                    gaps.append(grouped[j][1])
                    times += 1
                    j += 2
                elif grouped[j + 1][2] == "off" and grouped[j - 1][2] == "on":
                    gaps.append(grouped[j][1])
                    j += 2
                else:
                    break
            if times >= 1 and grouped[j - 1][2] == "on":
                pause = max(3, min(30, round(max(gaps) * 10)))
                if max(gaps) * 10 < 3:
                    notes.append(f"Blinken: HA wechselt alle {str(round(max(gaps), 2)).replace('.', ',')} s, HomeRhythm höchstens alle 0,3 s – sieht etwas ruhiger aus.")
                steps.append({"do": "blink", "entities": sorted(ents), "times": times, "pause": pause})
                i = j
                continue
        if op[0] == "set":
            step: dict[str, Any] = {"do": op[2], "entities": list(dict.fromkeys(op[1]))}
            if op[2] == "position":
                step["position"] = op[3]
            if op[2] == "on" and op[3] is not None:
                step["brightness"] = op[3]
            steps.append(step)
        elif op[0] == "wait":
            sec = int(round(op[1]))
            if sec < 1:
                notes.append("Sehr kurze Wartezeit (unter 1 s) auf 1 s aufgerundet.")
            steps.append({"do": "wait", "seconds": max(1, sec)})
        else:
            raise Unsupported("Aktion dieser Art in einer Reaktion")
        i += 1
    return steps


def build_react(a: Auto, env: Env, notes: list[str]) -> dict[str, Any]:
    triggers = []
    for t in a.triggers:
        triggers += parse_react_trigger(t, env)
    t = _flatten(parse_conds(a.conds, env))
    if _contains(t, "wd"):
        notes.append("Arbeitstag: HomeRhythm zählt „Urlaub zu Hause“ als freien Tag, der Workday-Sensor in HA nicht.")
    conds = _to_hr(t if t[0] in ("and", "or") else ("and", [t]), env, for_react=True)
    if "items" not in conds:
        conds = {"op": "and", "items": [conds]}
    steps = react_steps(a.ops, notes)
    if not steps:
        raise Unsupported("keine Schritte")
    icon = "⚡"
    devc = {env.device_class(tr["entity"]) for tr in triggers}
    doms = {tr["entity"].split(".")[0] for tr in triggers}
    if devc & {"motion", "occupancy", "presence"}:
        icon = "🚶"
    elif doms & {"input_button", "button", "event"}:
        icon = "🔘"
    flow = {"type": "react", "name": a.alias[: F.MAX_NAME], "icon": icon, "enabled": False, "triggers": triggers, "steps": steps, "conds": conds,
            "mode": "restart" if a.mode == "restart" else "ignore"}
    return F.normalize_flow(flow)


# ---------------------------------------------------------------- Gesamte Analyse
def pid_of(sources: list[str], ents: list[str]) -> str:
    """Stabile ID eines Vorschlags (gleiche Automationen + Geräte → gleiche ID, auch nach „neu lesen“)."""
    h = hashlib.sha256(json.dumps([sorted(sources), sorted(ents)]).encode()).hexdigest()
    return "p" + h[:12]


def auto_hash(a: Auto) -> str:
    """Fingerabdruck einer Automation – ändert sie sich, gilt „nicht übernehmen“ nicht mehr."""
    return hashlib.sha256(json.dumps(a.cfg, sort_keys=True, default=str).encode()).hexdigest()[:12]


def _flow_entities(f: dict) -> set[str]:
    if f.get("type") == "plan":
        return set(f.get("devices") or [])
    ents = {e for s in f.get("steps", []) for e in s.get("entities", [])}
    return ents | {t["entity"] for t in f.get("triggers", [])}


def analyze(raw_autos: list[dict[str, Any]], env: Env, existing: dict[str, dict[str, Any]] | None = None) -> dict[str, Any]:
    """Alle Automationen auswerten → Vorschläge, „bleibt in HA“, „abschalten empfohlen“, „in HA schon aus“, Zusammenlegen."""
    existing = existing or {}
    autos = [_read(r) for r in raw_autos[:MAX_AUTOMATIONS] if isinstance(r, dict)]
    own = [a for a in autos if a.aid.startswith(OWN_PREFIX)]
    autos = [a for a in autos if not a.aid.startswith(OWN_PREFIX)]
    by_entity = {a.entity_id: a for a in autos if a.entity_id}
    # 1. Aktionen lesen (Heizung zuerst – auch wenn sie in Auswahl/Wenn-Dann steckt)
    for a in autos:
        if a.kind != "blueprint" and _mentions_climate(a.actions):
            a.heat, a.reason = True, "steuert die Heizung – das macht HomeRhythm selbst"
    for a in autos:
        if a.reason:
            continue
        try:
            a.ops = parse_actions(a.actions, env)
        except Unsupported as err:
            if str(err) == "HEAT":
                a.heat, a.reason = True, "steuert die Heizung – das macht HomeRhythm selbst"
            else:
                a.reason = str(err)
    # 2. aufgerufene Automationen einbetten
    for a in autos:
        if a.reason or a.kind not in ("time", "react") or not a.on:
            continue
        try:
            a.ops = _expand_calls(a, by_entity)
        except Unsupported as err:
            a.reason = str(err)
    for a in autos:
        if a.kind == "manual" and a.called_by and not a.reason:
            a.consumed = True
    # 3. Hilfsschalter-Ketten: Zeit-Automation schaltet input_boolean.x an → Reaktion auf x→on gehört zur selben Zeit
    chain_of: dict[str, Auto] = {}
    for b in autos:
        if b.reason or b.kind != "react" or not b.on or len(b.triggers) != 1:
            continue
        t = b.triggers[0]
        if (t.get("trigger") or t.get("platform")) != "state":
            continue
        ents = _list(t.get("entity_id"))
        to = t.get("to")
        to = to[0] if isinstance(to, list) and len(to) == 1 else to
        eid = env.resolve(ents[0]) if len(ents) == 1 else None
        if eid and eid.startswith("input_boolean.") and to == "on" and all(op[0] == "set" for op in b.ops):
            setters = [a for a in autos if a is not b and not a.reason and a.kind == "time" and any(op[0] == "set" and op[1] == eid and op[2] == "on" for op in a.ops)]
            if setters:
                chain_of[eid] = b
    helper_notes: dict[str, str] = {}
    auto_notes: dict[str, list[str]] = {}  # Hinweise je Automation (z. B. „spätestens“)
    helper_srcs: dict[str, set[str]] = {}  # Hilfsschalter → Automationen, die ihn setzen
    events: list[Ev] = []
    for a in autos:
        if a.reason or a.kind != "time" or not a.on:
            continue
        try:
            extra: list[tuple] = []
            for op in a.ops:
                if op[0] == "set" and op[1] in chain_of and op[2] == "on":
                    b = chain_of[op[1]]
                    tb = _flatten(parse_conds(b.conds, env))
                    ta = _flatten(parse_conds(a.conds, env))
                    if json.dumps(tb, default=sorted) not in (json.dumps(ta, default=sorted), json.dumps(("and", []))) and tb != ("and", []):
                        # Bedingung der Kette muss zur auslösenden Automation passen (z. B. beide nur in der Heißphase)
                        if json.dumps(_flatten(("and", [ta, tb])), default=sorted) != json.dumps(ta, default=sorted):
                            raise Unsupported(f"Kette über {op[1]} mit eigener Bedingung")
                    extra += b.ops
                    helper_srcs.setdefault(op[1], set()).add(a.aid)
                    b.consumed = True
                    b.called_by.append(a.aid)
            evs = time_events(a, env, extra, auto_notes.setdefault(a.aid, []))
        except Unsupported as err:
            a.reason = str(err)
            continue
        events += evs
    # Hilfsschalter, die nur die Kette auslösen (oder zurücksetzen), entfallen
    chain_helpers = set(chain_of)
    events_kept = [e for e in events if e.entity not in chain_helpers]
    for h in chain_helpers:
        if len(events_kept) != len(events):
            helper_notes[h] = f"Hilfsschalter {env.name(h)} diente nur der Verkettung – entfällt in HomeRhythm."
    events = events_kept
    # gleiche Minute, gleiches Gerät, gleiche Tage/Bedingung: der spätere Befehl gewinnt (Zwischenwert wird sofort überschrieben)
    by_slot: dict[tuple[str, str], Ev] = {}
    collapsed: dict[str, list[str]] = {}
    collapsed_src: set[str] = set()
    for e in sorted(events, key=lambda x: (x.src, x.order)):
        k = (e.entity, e.slot())
        if k in by_slot and by_slot[k].key() != e.key():
            collapsed.setdefault(e.entity, []).append(f"{by_slot[k].action} {by_slot[k].value if by_slot[k].value is not None else ''}".strip())
            collapsed_src.add(e.src)
        by_slot[k] = e
    events = list(by_slot.values())
    plain = {(e.entity, json.dumps(e.when, sort_keys=True), e.action, e.value) for e in events if e.days == {"days": "daily"} and not e.conds["items"]}
    events = [e for e in events if (e.days == {"days": "daily"} and not e.conds["items"]) or (e.entity, json.dumps(e.when, sort_keys=True), e.action, e.value) not in plain]
    # 4. Zeitpläne: Geräte mit gleicher Signatur = ein Vorschlag
    sig: dict[str, list[Ev]] = {}
    for e in events:
        sig.setdefault(e.entity, []).append(e)
    groups: dict[tuple, list[str]] = {}
    for ent, evs in sig.items():
        kind = "cover" if ent.startswith("cover.") else "switch"
        groups.setdefault((kind, tuple(sorted({x.key() for x in evs}))), []).append(ent)
    proposals: list[dict[str, Any]] = []
    for (_kind, _keys), ents in groups.items():
        ents = sorted(ents)
        evs = {x.key(): x for x in sig[ents[0]]}
        evl = sorted(evs.values(), key=lambda x: (x.when.get("time", ""), x.order))
        never_closed = _kind == "cover" and not any(x.action in ("close", "off") for x in evl)

        def plan_notes(part: list[Ev], first: bool) -> list[str]:
            """Hinweise nur zu den Schaltungen dieses Vorschlags."""
            notes: list[str] = []
            srcs_here = {x.src for x in part}
            if any(ent in collapsed for ent in ents) and any(x.src in collapsed_src for x in part):
                notes.append(f"{env.name(ents[0])}: Zwischenwert wird in HA sofort überschrieben – übernommen wird nur der letzte Befehl.")
            notes += [helper_notes[h] for h in helper_notes if helper_srcs.get(h, set()) & srcs_here]
            if never_closed and first:
                notes.append("Wird in HA nie automatisch geschlossen – so übernommen.")
            for x in part:  # Schaltet eine Automation dieses Gerät aus, während sie zur selben Zeit andere einschaltet?
                if x.action == "off" and any(y.src == x.src and y.slot() == x.slot() and y.action == "on" and y.entity != x.entity for y in events):
                    notes.append(f"„{x.alias}“ schaltet {env.name(ents[0])} aus, während sie andere Geräte einschaltet – Versehen? So übernommen.")
                    break
            for x in part:
                if x.days.get("days") == "custom" and x.when.get("ref") == "time" and F.parse_hm(x.when["time"]) < 5 * 60:  # 00:00–04:59 = Nacht
                    wd = ", ".join(F.WEEKDAYS[i] for i in x.days["weekdays"])
                    notes.append(f"„{x.alias}“: {x.when['time']} an {wd} liegt nach Mitternacht – in HA zählt der Kalendertag, also z. B. „Fr {x.when['time']}“ = Donnerstagnacht. So übernommen.")
            for src in dict.fromkeys(x.src for x in part):
                notes += [n for n in auto_notes.get(src, []) if n not in notes]
            return notes
        # Schaltpunkte mit eigener Bedingung (z. B. nur in der Heißphase) als eigener Zeitplan mit „Zeitplan gilt nur, wenn …“ –
        # so bleiben beide einfach. Nur wenn der Rest für sich steht (ein- und ausschaltet) oder alles eine Bedingung hat.
        parts: dict[str, list[Ev]] = {}
        for x in evl:
            parts.setdefault(json.dumps(x.conds, sort_keys=True), []).append(x)
        empty = json.dumps({"op": "and", "items": []}, sort_keys=True)
        main = parts.get(empty, [])
        opening = ("open", "on", "position")
        split = len(parts) > 1 and (not main or (any(x.action in opening for x in main) and any(x.action not in opening for x in main)))
        groups_out = [(k, v) for k, v in parts.items()] if split else [("", evl)]
        for i, (ckey, part) in enumerate(groups_out):
            try:
                prop = build_plan(ents, part, env, plan_notes(part, i == 0))
            except (Unsupported, ValueError) as err:
                for x in part:
                    for a in [a for a in autos if a.aid == x.src]:
                        a.reason = a.reason or f"Zeitplan nicht abbildbar: {err}"
                continue
            if ckey not in ("", empty):
                prop["flow"] = F.normalize_flow({**prop["flow"], "name": f"{prop['flow']['name']} · {_cond_label(part[0].conds)}"[: F.MAX_NAME]})
                prop["pid"] = pid_of(prop["sources"], ents + ["cond:" + ckey])
            else:
                prop["pid"] = pid_of(prop["sources"], ents)
            prop["type"] = "plan"
            proposals.append(prop)
    # 5. Reaktionen
    for a in autos:
        if a.reason or a.kind != "react" or not a.on or a.consumed:
            continue
        notes: list[str] = []
        try:
            flow = build_react(a, env, notes)
        except (Unsupported, ValueError) as err:
            a.reason = str(err)
            continue
        srcs = [a.aid] + [c.aid for c in autos if a.aid in c.called_by]
        # aufgerufene Automationen gehören zum Vorschlag (werden mit abgeschaltet)
        srcs = list(dict.fromkeys(srcs + [t.aid for t in autos if t.called_by and a.aid in t.called_by]))
        proposals.append({"pid": pid_of(srcs, sorted(_flow_entities(flow))), "type": "react", "flow": flow, "sources": srcs, "notes": notes})
    # 6. Abgleich mit vorhandenen HomeRhythm-Abläufen
    for p in proposals:
        ents = _flow_entities(p["flow"])
        for fid, f in existing.items():
            if f.get("type") == p["type"] and (f.get("kind") == p["flow"].get("kind") or p["type"] == "react") and _flow_entities(f) == ents:
                p["have"] = fid
                break
    # 7. Zusammenlegen?
    merge: list[dict[str, Any]] = []
    reacts = [p for p in proposals if p["type"] == "react"]
    for i, p in enumerate(reacts):
        for q in reacts[i + 1:]:
            sp = [(s["do"], tuple(s.get("entities", [])), s.get("seconds")) for s in p["flow"]["steps"]]
            sq = [(s["do"], tuple(s.get("entities", [])), s.get("seconds")) for s in q["flow"]["steps"]]
            trig_p = {t["entity"] for t in p["flow"]["triggers"]}
            trig_q = {t["entity"] for t in q["flow"]["triggers"]}
            if _core(sp, trig_p | trig_q) == _core(sq, trig_p | trig_q) and trig_p != trig_q:
                merge.append({"k": "same", "pids": [p["pid"], q["pid"]], "title": f"{p['flow']['name']} / {q['flow']['name']}",
                              "text": "Beide tun dasselbe, nur mit anderem Auslöser – eine Reaktion mit beiden Auslösern genügt.",
                              "options": ["eine Reaktion mit beiden Auslösern", "getrennt lassen"]})
            elif trig_p & trig_q:
                merge.append({"k": "sim", "pids": [p["pid"], q["pid"]], "title": f"{p['flow']['name']} / {q['flow']['name']}",
                              "text": "Gleiche Auslöser, aber andere Geräte oder Bedingungen – bleiben getrennt.", "options": ["ok, getrennt lassen"]})
    for p in proposals:
        if len(p["sources"]) > 1 and p["type"] == "plan":
            merge.append({"k": "join", "pids": [p["pid"]], "title": f"{p['flow']['name']}: {len(p['sources'])} Automationen → 1 Ablauf",
                          "text": "Dieselben Geräte – nur Tage und Zeiten unterscheiden sich. Im Vorschlag schon zusammengefasst.", "options": []})
    # Blueprints, die dieselben Geräte schalten wie ein Vorschlag
    for a in autos:
        if a.kind != "blueprint":
            continue
        ents = {env.resolve(x) for x in _blueprint_entities(a.cfg.get("use_blueprint", {}).get("input"))} - {None}
        for p in proposals:
            if ents & _flow_entities(p["flow"]) and a.on:
                merge.append({"k": "same", "pids": [p["pid"]], "aid": a.aid, "title": f"{a.alias} (Blueprint)",
                              "text": f"Schaltet dieselben Geräte wie „{p['flow']['name']}“ – vermutlich doppelt.",
                              "options": ["Blueprint mit abschalten", "Blueprint behalten"]})
                break
    auto_info = {a.aid: {"alias": a.alias, "entity_id": a.entity_id, "on": a.on, "hash": auto_hash(a)} for a in autos}
    used = {s for p in proposals for s in p["sources"]}
    in_merge = {m.get("aid") for m in merge}
    keep = [{"aid": a.aid, "alias": a.alias, "reason": (a.reason or ("nur von Hand oder per Skript" if a.kind == "manual" else "nicht übernommen"))[:120]}
            for a in autos if a.on and not a.heat and a.aid not in used and not a.consumed and a.aid not in in_merge]
    heat = [{"aid": a.aid, "alias": a.alias, "reason": (a.reason or "")[:120]} for a in autos if a.heat]
    dead = [{"aid": a.aid, "alias": a.alias} for a in autos if not a.on and not a.heat and a.aid not in used]
    for p in proposals:
        p["name"] = p["flow"]["name"]
    return {"proposals": proposals, "keep": keep, "heat": heat, "dead": dead, "merge": merge, "own": len(own), "autos": auto_info, "total": len(autos)}


def _core(steps: list[tuple], helpers: set[str]) -> list[tuple]:
    """Schritte ohne Rücksetzen des eigenen Auslöser-Helfers und ohne Warten am Ende (für „tun dasselbe“)."""
    out = [s for s in steps if not set(s[1]) & helpers]
    while out and out[-1][0] == "wait":
        out.pop()
    return out


def _mentions_climate(x: Any) -> bool:
    """Steuert eine Aktion (auch verschachtelt in Auswahl/Wenn-Dann) Thermostate?"""
    if isinstance(x, dict):
        svc = x.get("action") or x.get("service")
        if isinstance(svc, str) and svc.startswith("climate."):
            return True
        if x.get("domain") == "climate" and x.get("device_id"):
            return True
        return any(_mentions_climate(v) for k, v in x.items() if k in ("choose", "sequence", "default", "then", "else", "parallel", "repeat", "conditions", "actions", "action") and not isinstance(v, str))
    if isinstance(x, list):
        return any(_mentions_climate(v) for v in x)
    return False


def _blueprint_entities(inp: Any) -> list[str]:
    out: list[str] = []
    if isinstance(inp, dict):
        for v in inp.values():
            out += _blueprint_entities(v)
    elif isinstance(inp, list):
        for v in inp:
            out += _blueprint_entities(v)
    elif isinstance(inp, str) and F.ENTITY_RE.match(inp):
        out.append(inp)
    return out


# ---------------------------------------------------------------- Vergleich der nächsten 7 Tage
def compare_week(orig: dict[str, Any], current: dict[str, Any] | None, days: list[tuple[date, F.Sun, F.Ctx, F.Ctx]]) -> list[dict[str, Any]]:
    """HA (so wie übernommen) ↔ HomeRhythm (so wie der Ablauf jetzt ist) für jeden Tag: Liste der Schaltungen."""
    out = []
    for day, sun, ctx, prev in days:
        def evs(flow: dict | None) -> list[str]:
            if not flow or flow.get("type") != "plan":
                return []
            res = F.day_events("x", flow, day, sun, ctx, prev, check_plan=True)
            return [f"{F.hm(m)} {F.ACTION_NAMES[p['action']]}" + (f" {p['position']} %" if p["action"] == "position" else "") for m, _i, p in res]
        a, b = evs(orig), evs(current)
        out.append({"date": day.isoformat(), "ha": a, "hr": b, "same": a == b})
    return out


def compare_react(orig: dict[str, Any], current: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Reaktionen lassen sich nicht vorausrechnen – verglichen wird der Aufbau."""
    cur = current or {}
    rows = []
    for key, label in (("triggers", "Auslöser"), ("conds", "Bedingung"), ("steps", "Schritte"), ("mode", "Ablauf")):
        rows.append({"what": label, "same": json.dumps(orig.get(key), sort_keys=True) == json.dumps(cur.get(key), sort_keys=True)})
    return rows


def next_days(start: date, n: int = 7) -> list[date]:
    return [start + timedelta(days=i) for i in range(n)]


# Für Tests und Anzeige: kurze Beschreibung, warum etwas in HA bleibt
REASON_RE = re.compile(r"^[^\n]{1,200}$")
