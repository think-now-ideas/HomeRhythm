"""Aus Home-Assistant-Automationen übernehmen (0.11.0) – Anbindung an Home Assistant.

Die Analyse selbst steht in ``importer.py`` (rein, ohne HA). Hier:
- Automationen und ihre Konfiguration aus Home Assistant lesen (``raw_config`` der Automation –
  funktioniert auch bei ``!include`` und Paketen; die Datei wird nicht gelesen und nie geschrieben)
- Vorschläge Schritt für Schritt umsetzen: **anlegen (ruht)** → **umschalten** (HomeRhythm an, alte
  Automationen aus) → **zurück zu HA** jederzeit. Alte Automationen werden nur ausgeschaltet, nie gelöscht.
- Merken, was schon übernommen, später oder bewusst nicht übernommen ist (im HomeRhythm-Speicher)
- Meldungen nach dem Umschalten (2 Tage ohne Fehler / Fehler) und HA-Schaltungen für „Heute“

Sicherheit: Alle Befehle dazu sind nur für Administratoren (websocket_api.py). Ausgeschaltet werden nur
Automationen, die in der Analyse als Quelle eines Vorschlags, als Heizungs-Automation oder als doppelter
Blueprint stehen – keine beliebigen. Templates aus den Automationen werden nie ausgewertet.
"""

from __future__ import annotations

from datetime import datetime, timedelta
import json
import logging
import re
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import area_registry as ar, entity_registry as er, floor_registry as fr
from homeassistant.util import dt as dt_util

from . import flows as F, importer as I
from .const import CONF_HOME_VALUE, CONF_SEASON_ENTITY, CONF_VACATION_ENTITY, CONF_WORKDAY_ENTITY

_LOGGER = logging.getLogger(__name__)

PID_RE = re.compile(r"^p[0-9a-f]{12}$")
STATES = ("ruht", "live", "later", "no")  # ohne Eintrag = neu
OK_AFTER = timedelta(days=2)


class ImportManager:
    """Hält den Stand des Imports und setzt Vorschläge um."""

    def __init__(self, hass: HomeAssistant, ctrl: Any) -> None:
        self.hass = hass
        self.ctrl = ctrl
        self.items: dict[str, dict[str, Any]] = {}  # pid → {st, flow, orig, sources, since, hash, ok_seen}
        self.turned_off: dict[str, str] = {}  # aid → wann von HomeRhythm ausgeschaltet
        self.choices: dict[str, int] = {}  # Zusammenlegen: Schlüssel → gewählte Option
        self.seen: dict[str, str] = {}  # aid → Fingerabdruck beim letzten „neu lesen“
        self.read_at: str | None = None
        self.changed = 0  # neu/geändert seit dem letzten Lesen
        self._cache: dict[str, Any] | None = None
        self._cache_at: datetime | None = None
        self._has_id: dict[str, bool] = {}

    # ------------------------------------------------------------------ Speichern
    def load(self, data: Any) -> None:
        data = data if isinstance(data, dict) else {}
        for pid, it in (data.get("items") or {}).items():
            if PID_RE.match(str(pid)) and isinstance(it, dict) and it.get("st") in STATES:
                self.items[pid] = {k: it.get(k) for k in ("st", "flow", "orig", "sources", "since", "hash", "ok_seen", "extra", "adopted")}
        self.turned_off = {str(k): str(v) for k, v in (data.get("turned_off") or {}).items()}
        self.choices = {str(k): int(v) for k, v in (data.get("choices") or {}).items() if isinstance(v, int)}
        self.seen = {str(k): str(v) for k, v in (data.get("seen") or {}).items()}
        self.read_at = data.get("read_at")

    def dump(self) -> dict[str, Any]:
        return {"items": self.items, "turned_off": self.turned_off, "choices": self.choices, "seen": self.seen, "read_at": self.read_at}

    def invalidate(self) -> None:
        self._cache = None

    # ------------------------------------------------------------------ Lesen
    def _automations(self) -> list[dict[str, Any]]:
        try:
            from homeassistant.components.automation import DATA_COMPONENT  # noqa: PLC0415
        except ImportError:
            return []
        comp = self.hass.data.get(DATA_COMPONENT)
        if comp is None:
            return []
        out = []
        self._has_id = {}
        for ent in comp.entities:
            cfg = getattr(ent, "raw_config", None)
            st = self.hass.states.get(ent.entity_id)
            aid = ent.unique_id or ent.entity_id
            self._has_id[aid] = bool(ent.unique_id)  # nur mit id: lässt sich im HA-Editor öffnen
            # Von uns ausgeschaltete Automationen zählen für die Analyse weiter als „an“ – sonst verschwände der Vorschlag
            on = bool(st and st.state == "on") or aid in self.turned_off
            out.append({"id": aid, "alias": (st.attributes.get("friendly_name") if st else None) or ent.name,
                        "entity_id": ent.entity_id, "on": on, "is_on": bool(st and st.state == "on"), "config": cfg if isinstance(cfg, dict) else {}})
        return out

    def _env(self) -> I.Env:
        hass, o = self.hass, self.ctrl.options
        reg = er.async_get(hass)
        areas, floors = ar.async_get(hass), fr.async_get(hass)

        def resolve(x: Any) -> str | None:
            if not isinstance(x, str) or not x:
                return None
            try:
                eid = er.async_resolve_entity_id(reg, x)
            except Exception:  # noqa: BLE001 – unbekannte Form
                return None
            return eid if eid and F.ENTITY_RE.match(eid) else None

        def device_entities(device_id: str, domain: str | None) -> list[str]:
            return [e.entity_id for e in er.async_entries_for_device(reg, device_id) if (domain is None or e.domain == domain) and not e.disabled_by]

        def place(eid: str) -> tuple[str | None, str | None]:
            entry = reg.async_get(eid)
            area_id = self.ctrl._area_of(entry) if entry else None  # noqa: SLF001
            area = areas.async_get_area(area_id) if area_id else None
            floor = floors.async_get_floor(area.floor_id) if area and area.floor_id else None
            return (floor.name if floor else None, area.name if area else None)

        def device_class(eid: str) -> str | None:
            st = hass.states.get(eid)
            return st.attributes.get("device_class") if st else None

        vac = o.get(CONF_VACATION_ENTITY) or None
        vst = hass.states.get(vac) if vac else None
        return I.Env(resolve=resolve, device_entities=device_entities, name=self.ctrl._name, place=place, device_class=device_class,  # noqa: SLF001
                     season=o.get(CONF_SEASON_ENTITY) or None, vacation=vac, workday=o.get(CONF_WORKDAY_ENTITY) or None,
                     home_value=o.get(CONF_HOME_VALUE) or None, vac_options=list(vst.attributes.get("options") or []) if vst else [])

    def analysis(self) -> dict[str, Any]:
        """Analyse (zwischengespeichert, bis sich Automationen oder Abläufe ändern)."""
        now = dt_util.utcnow()
        if self._cache is None or self._cache_at is None or now - self._cache_at > timedelta(seconds=60):
            runner = self.ctrl.runner
            # eigene, aus dem Import angelegte Abläufe zählen nicht als „gibt es schon“
            mine = {it.get("flow") for it in self.items.values() if not it.get("adopted")}
            existing = {fid: f for fid, f in (runner.flows if runner else {}).items() if fid not in mine}
            self._cache = I.analyze(self._automations(), self._env(), existing)
            self._cache_at = now
        return self._cache

    # ------------------------------------------------------------------ Ergebnis für die Karte
    def _proposals(self, res: dict[str, Any]) -> list[dict[str, Any]]:
        """Vorschläge mit gewählten Zusammenlegungen (zwei gleiche Reaktionen → eine mit beiden Auslösern)."""
        props = {p["pid"]: {**p, "flow": dict(p["flow"]), "sources": list(p["sources"]), "extra": []} for p in res["proposals"]}
        for m in res["merge"]:
            if m["k"] != "same" or self.choices.get(self._mkey(m)) != 0:
                continue
            if m.get("aid") and m["pids"][0] in props:  # doppelter Blueprint: mit abschalten
                props[m["pids"][0]]["extra"].append(m["aid"])
            elif len(m["pids"]) == 2 and all(p in props for p in m["pids"]):
                a, b = props[m["pids"][0]], props.pop(m["pids"][1])
                trig = a["flow"]["triggers"] + [t for t in b["flow"]["triggers"] if t not in a["flow"]["triggers"]]
                a["flow"] = F.normalize_flow({**a["flow"], "triggers": trig[: F.MAX_TRIGGERS]})
                a["sources"] = list(dict.fromkeys(a["sources"] + b["sources"]))
                a["notes"] = a["notes"] + [f"Zusammengelegt mit „{b['flow']['name']}“ – beide Auslöser."]
        return list(props.values())

    def _remap(self, plist: list[dict[str, Any]]) -> None:
        """Angelegte/umgestellte Vorschläge behalten, wenn sich ihre ID geändert hat (z. B. nach einem Update der Analyse):
        gleicher Typ, gleiche Geräte, gleiche Bedingung → derselbe Vorschlag."""
        known = {p["pid"] for p in plist}
        free = [p for p in plist if p["pid"] not in self.items]
        for pid in [x for x, it in self.items.items() if x not in known and it.get("st") in ("ruht", "live") and it.get("orig")]:
            it = self.items[pid]
            o = it["orig"]
            match = next((p for p in free if p["flow"]["type"] == o.get("type") and I._flow_entities(p["flow"]) == I._flow_entities(o)  # noqa: SLF001
                          and p["flow"].get("conds") == o.get("conds")), None)
            if match is None:
                match = next((p for p in free if p["flow"]["type"] == o.get("type") and I._flow_entities(p["flow"]) == I._flow_entities(o)), None)  # noqa: SLF001
            if match is not None:
                self.items[match["pid"]] = self.items.pop(pid)
                free.remove(match)

    @staticmethod
    def _mkey(m: dict[str, Any]) -> str:
        return "|".join(m["pids"]) + ("|" + m["aid"] if m.get("aid") else "")

    def _state_of(self, p: dict[str, Any], autos: dict[str, Any]) -> str:
        it = self.items.get(p["pid"])
        if not it:
            return "have" if p.get("have") else "neu"
        if it["st"] in ("ruht", "live") and it.get("flow") not in self.ctrl.runner.flows:
            self.items.pop(p["pid"], None)  # Ablauf in der Karte gelöscht → wieder Vorschlag
            return "have" if p.get("have") else "neu"
        if it["st"] == "no" and any(autos.get(a, {}).get("hash") != (it.get("hash") or {}).get(a) for a in p["sources"]):
            self.items.pop(p["pid"], None)  # Automation geändert → „nicht übernehmen“ gilt nicht mehr
            return "neu"
        return it["st"]

    def _days(self) -> list[tuple]:
        runner, today = self.ctrl.runner, dt_util.now().date()
        out = []
        for d in I.next_days(today + timedelta(days=1)):
            out.append((d, self.ctrl.sun_for(d), runner.ctx(d, sun_up=True), runner.ctx(d - timedelta(days=1), sun_up=True)))
        return out

    def result(self, refresh: bool = False) -> dict[str, Any]:
        if refresh:
            self.invalidate()
        res = self.analysis()
        autos = res["autos"]
        if refresh:
            self.changed = sum(1 for a, info in autos.items() if self.seen.get(a) != info["hash"]) if self.seen else 0
            self.seen = {a: info["hash"] for a, info in autos.items()}
            self.read_at = dt_util.now().isoformat()
            self.ctrl.schedule_save()
        runner = self.ctrl.runner
        days = None
        props = []
        users: dict[str, list[str]] = {}
        plist = self._proposals(res)
        self._remap(plist)
        for p in plist:
            for a in p["sources"] + p["extra"]:
                users.setdefault(a, []).append(p["pid"])
        states = {p["pid"]: self._state_of(p, autos) for p in plist}
        for p in plist:
            st = states[p["pid"]]
            it = self.items.get(p["pid"]) or {}
            fid = it.get("flow") or p.get("have")
            cur = runner.flows.get(fid) if fid else None
            orig = it.get("orig") or p["flow"]
            cmp = None
            if cur is not None:
                if orig["type"] == "plan":
                    days = days or self._days()
                    cmp = {"week": I.compare_week(orig, cur, days)}
                else:
                    cmp = {"react": I.compare_react(orig, cur)}
            olds = []
            for a in p["sources"] + p["extra"]:
                info = autos.get(a, {})
                others = [x for x in users.get(a, []) if x != p["pid"]]
                ast = self.hass.states.get(info.get("entity_id") or "")
                olds.append({"aid": a, "alias": info.get("alias", a), "on": bool(ast and ast.state == "on"), "by_us": a in self.turned_off, "edit": self.edit_url(a),
                             "others": [{"pid": x, "st": states.get(x), "name": next((q["flow"]["name"] for q in plist if q["pid"] == x), x)} for x in others]})
            props.append({"pid": p["pid"], "type": p["flow"]["type"], "name": p["flow"]["name"], "icon": p["flow"].get("icon"), "st": st, "flow_id": fid,
                          "have": p.get("have"), "notes": p["notes"], "texts": self._texts(p["flow"]), "olds": olds, "cmp": cmp, "since": it.get("since"),
                          "kind": p["flow"].get("kind"), "mode": p["flow"].get("mode"), "n": len(p["flow"].get("devices") or []),
                          "conflict": self.conflicts(p["pid"])})
        merge = [{**m, "key": self._mkey(m), "choice": self.choices.get(self._mkey(m)), "names": [next((q["name"] for q in props if q["pid"] == x), "") for x in m["pids"]]}
                 for m in res["merge"]]
        def is_on(aid: str) -> bool:
            st = self.hass.states.get(autos.get(aid, {}).get("entity_id") or "")
            return bool(st and st.state == "on")
        return {"proposals": props, "keep": [{**k, "edit": self.edit_url(k["aid"])} for k in res["keep"]],
                "heat": [{**h, "on": is_on(h["aid"]), "edit": self.edit_url(h["aid"])} for h in res["heat"]],
                "dead": [{**k, "edit": self.edit_url(k["aid"])} for k in res["dead"]], "merge": merge, "total": res["total"], "own": res["own"], "read_at": self.read_at, "changed": self.changed,
                "on_count": sum(1 for a in autos if is_on(a)), "msgs": self.messages()}

    def edit_url(self, aid: str) -> str:
        """Editor-Seite der Automation in HA (nur mit id; sonst die Automationsliste). Nur Pfade innerhalb von HA."""
        if self._has_id.get(aid) and re.match(r"^[A-Za-z0-9_\-]{1,100}$", aid):
            return f"/config/automation/edit/{aid}"
        return "/config/automation/dashboard"

    @staticmethod
    def _core(flow: dict[str, Any] | None) -> str:
        if not flow:
            return ""
        keys = ("points", "conds", "devices", "overrides") if flow.get("type") == "plan" else ("triggers", "steps", "conds", "mode")
        return json.dumps({k: flow.get(k) for k in keys}, sort_keys=True, default=str)

    def conflicts(self, pid: str) -> list[dict[str, Any]]:
        """0.11.3: Live-Ablauf in HomeRhythm geändert, aber eine alte Automation ist noch an (wartet / bleibt) → schaltet wie bisher."""
        it = self.items.get(pid) or {}
        runner = self.ctrl.runner
        if it.get("st") != "live" or it.get("flow") not in runner.flows or self._core(runner.flows[it["flow"]]) == self._core(it.get("orig")):
            return []
        autos = (self._cache or {}).get("autos") or {}
        out = []
        for a in (it.get("sources") or []) + (it.get("extra") or []):
            info = autos.get(a) or {}
            st = self.hass.states.get(info.get("entity_id") or "")
            if st is not None and st.state == "on":
                out.append({"aid": a, "alias": info.get("alias", a), "edit": self.edit_url(a)})
        return out

    def _texts(self, flow: dict[str, Any]) -> list[str]:
        names = self.ctrl.runner._names() if self.ctrl.runner else {}  # noqa: SLF001
        if flow["type"] == "plan":
            out = []
            if flow.get("conds", {}).get("items"):
                out.append("Zeitplan gilt nur, wenn " + F.group_text(flow["conds"], names))
            for p in flow["points"]:
                if p["days"] == "type" and set(p.get("types", [])) >= set(F.DAY_TYPES):
                    p = {**p, "days": "daily"}  # alle Tagesarten = täglich (lesbarer)
                out.append(F.point_text(p) + (f" – nur wenn {F.group_text(p['conds'], names)}" if p["conds"]["items"] else ""))
            return out
        out = ["Auslöser: " + ", ".join(self.ctrl.runner._trigger_text(t, names) for t in flow["triggers"])]  # noqa: SLF001
        if flow["conds"]["items"]:
            out.append("nur wenn " + F.group_text(flow["conds"], names))
        return out + [F.step_text(s, names) for s in flow["steps"]]

    def summary(self) -> dict[str, Any]:
        """Kurzfassung für den Zustand der Karte (alle Nutzer): Anzahl offen + Meldungen. Keine Konfigurationen."""
        try:
            res = self.analysis()
            plist = self._proposals(res)
            self._remap(plist)
            autos = res["autos"]
            open_n = sum(1 for p in plist if self._state_of(p, autos) in ("neu", "have"))
        except Exception as err:  # noqa: BLE001 – die Karte soll auch ohne Import laufen
            _LOGGER.debug("HomeRhythm: Import-Analyse fehlgeschlagen: %s", err)
            return {"open": 0, "msgs": [], "today": [], "ruht": [], "flows": {}}
        ruht = [it["flow"] for it in self.items.values() if it.get("st") == "ruht" and it.get("flow")]
        # 0.11.2: welcher Ablauf stammt aus dem Import (für den Schalter „aktiv“ an der Ablauf-Kachel)
        flows = {it["flow"]: {"pid": pid, "st": it["st"]} for pid, it in self.items.items() if it.get("st") in ("ruht", "live") and it.get("flow")}
        return {"open": open_n, "msgs": self.messages(), "today": self.today_ha(), "ruht": ruht, "flows": flows}

    def messages(self) -> list[dict[str, Any]]:
        """Nach dem Umschalten: 2 Tage ohne Fehler → ok (einmal), Fehler seit dem Umschalten → bad."""
        out = []
        now = dt_util.now()
        runner = self.ctrl.runner
        for pid, it in self.items.items():
            if it["st"] != "live" or it.get("flow") not in runner.flows:
                continue
            since = dt_util.parse_datetime(it.get("since") or "")
            if since is None:
                continue
            flow = runner.flows[it["flow"]]
            bad = [x for x in runner.logs.get(it["flow"], []) if x["kind"] == "bad" and (dt_util.parse_datetime(x["at"]) or now) >= since]
            if bad:
                out.append({"pid": pid, "kind": "bad", "flow": it["flow"], "name": flow["name"], "text": bad[-1]["text"], "at": bad[-1]["at"]})
            elif cf := self.conflicts(pid):
                out.append({"pid": pid, "kind": "warn", "flow": it["flow"], "name": flow["name"], "edit": cf[0]["edit"],
                            "text": f"„{cf[0]['alias']}“ ist in Home Assistant noch an und schaltet wie bisher – der Ablauf wurde in HomeRhythm geändert."})
            elif now - since >= OK_AFTER and not it.get("ok_seen"):
                out.append({"pid": pid, "kind": "ok", "flow": it["flow"], "name": flow["name"], "text": f"läuft seit {(now - since).days} Tagen ohne Fehler"})
        return out

    def today_ha(self, day=None) -> list[dict[str, Any]]:
        """Was Home Assistant heute noch selbst schaltet (Vorschläge, die nicht live sind; nur eingeschaltete Automationen)."""
        try:
            res = self.analysis()
        except Exception:  # noqa: BLE001
            return []
        runner, day = self.ctrl.runner, day or dt_util.now().date()
        sun, ctx, prev = self.ctrl.sun_for(day), runner.ctx(day, sun_up=True), runner.ctx(day - timedelta(days=1), sun_up=True)
        autos = res["autos"]
        out = []
        for p in res["proposals"]:
            it = self.items.get(p["pid"]) or {}
            if it.get("st") == "live" or p["flow"]["type"] != "plan":
                continue
            if not any((st := self.hass.states.get(autos.get(a, {}).get("entity_id") or "")) is not None and st.state == "on" for a in p["sources"]):
                continue  # HA schaltet hier nichts mehr (alle alten Automationen aus)
            for m, _i, pt in F.day_events("ha", p["flow"], day, sun, ctx, prev, check_plan=True):
                act = F.ACTION_NAMES[pt["action"]] + (f" {pt['position']} %" if pt["action"] == "position" else "")
                out.append({"minute": m, "name": p["flow"]["name"], "text": f"{act} · {len(p['flow']['devices'])} Gerät{'e' if len(p['flow']['devices']) != 1 else ''}",
                            "kind": p["flow"]["kind"], "pid": p["pid"]})
        return sorted(out, key=lambda x: x["minute"])

    # ------------------------------------------------------------------ Aktionen
    async def async_act(self, pid: str, do: str) -> dict[str, Any]:
        if not PID_RE.match(pid or ""):
            raise ValueError("Unbekannter Vorschlag")
        res = self.analysis()
        plist_l = self._proposals(res)
        self._remap(plist_l)
        plist = {p["pid"]: p for p in plist_l}
        p = plist.get(pid)
        it = self.items.get(pid)
        runner = self.ctrl.runner
        if p is None and do not in ("back", "remove", "new"):
            raise ValueError("Vorschlag gibt es nicht mehr – bitte neu lesen")
        if do == "create":
            if it and it["st"] in ("ruht", "live"):
                raise ValueError("Schon angelegt")
            fid = await runner.async_save_flow({**p["flow"], "enabled": False})
            self.items[pid] = {"st": "ruht", "flow": fid, "orig": p["flow"], "sources": p["sources"], "extra": p["extra"], "since": None, "hash": None}
        elif do == "adopt":  # gibt es schon in HomeRhythm – nur alte abschalten
            if not p.get("have"):
                raise ValueError("Kein passender Ablauf vorhanden")
            self.items[pid] = {"st": "ruht", "flow": p["have"], "orig": p["flow"], "sources": p["sources"], "extra": p["extra"], "since": None, "hash": None, "adopted": True}
            return await self.async_act(pid, "switch")
        elif do == "switch":
            if not it or it["st"] != "ruht":
                raise ValueError("Erst anlegen")
            it["st"], it["since"], it["ok_seen"] = "live", dt_util.now().isoformat(), False
            it["sources"], it["extra"] = (p["sources"], p["extra"]) if p else (it["sources"], it.get("extra") or [])
            await runner.async_set_enabled(it["flow"], True)
            await self._sync_automations(plist)
        elif do == "switch_group":  # 0.11.3: alle Vorschläge, die sich alte Automationen teilen, gemeinsam umschalten
            group = self._group(pid, plist)
            for q in group:
                qi = self.items.get(q)
                if qi is None or qi.get("st") not in ("ruht", "live"):
                    if plist[q].get("have"):
                        self.items[q] = {"st": "ruht", "flow": plist[q]["have"], "orig": plist[q]["flow"], "sources": plist[q]["sources"], "extra": plist[q]["extra"], "since": None, "hash": None, "adopted": True}
                    else:
                        fid = await runner.async_save_flow({**plist[q]["flow"], "enabled": False})
                        self.items[q] = {"st": "ruht", "flow": fid, "orig": plist[q]["flow"], "sources": plist[q]["sources"], "extra": plist[q]["extra"], "since": None, "hash": None}
            for q in group:
                qi = self.items[q]
                if qi["st"] == "ruht":
                    qi["st"], qi["since"], qi["ok_seen"] = "live", dt_util.now().isoformat(), False
                    await runner.async_set_enabled(qi["flow"], True)
            await self._sync_automations(plist)
        elif do == "back":
            if not it or it["st"] != "live":
                raise ValueError("Ist nicht umgeschaltet")
            it["st"], it["since"] = "ruht", None
            if it.get("flow") in runner.flows:
                await runner.async_set_enabled(it["flow"], False)
            await self._sync_automations(plist)
        elif do == "remove":
            if not it or it["st"] != "ruht":
                raise ValueError("Nur ein ruhender Ablauf kann entfernt werden")
            if it.get("flow") in runner.flows and not it.get("adopted"):
                await runner.async_delete_flow(it["flow"])
            self.items.pop(pid, None)
        elif do in ("later", "no"):
            if it and it["st"] in ("ruht", "live"):
                raise ValueError("Ist schon angelegt")
            autos = res["autos"]
            self.items[pid] = {"st": do, "flow": None, "orig": None, "sources": p["sources"], "since": None,
                               "hash": {a: autos.get(a, {}).get("hash") for a in p["sources"]}}
            await self._sync_automations(plist)  # Sammel-Automationen, die nur noch auf diesen warteten, bleiben an
        elif do == "new":
            if it and it["st"] in ("later", "no"):
                self.items.pop(pid, None)
        elif do == "ok_seen":
            if it:
                it["ok_seen"] = True
        else:
            raise ValueError("Unbekannte Aktion")
        self.invalidate()
        await self.ctrl.async_save()
        self.ctrl.notify_update()
        return self.result()

    def _group(self, pid: str, plist: dict[str, dict[str, Any]]) -> list[str]:
        """Dieser Vorschlag + alle, die sich (auch über Umwege) eine alte Automation mit ihm teilen – ohne „später“/„bleibt in HA“."""
        def free(q: str) -> bool:
            return (self.items.get(q) or {}).get("st") not in ("later", "no")
        group, todo = [], [pid]
        while todo:
            q = todo.pop()
            if q in group or q not in plist or not free(q):
                continue
            group.append(q)
            srcs = set(plist[q]["sources"])
            todo += [r for r, p in plist.items() if r not in group and srcs & set(p["sources"])]
        return group

    async def _sync_automations(self, plist: dict[str, dict[str, Any]]) -> None:
        """Alte Automation aus, wenn **alle** Vorschläge, die sie bedient, live sind; sonst (wieder) an, falls wir sie ausgeschaltet hatten."""
        users: dict[str, list[str]] = {}
        for pid, p in plist.items():
            for a in p["sources"] + p.get("extra", []):
                users.setdefault(a, []).append(pid)
        for pid, it in self.items.items():  # auch übernommene Vorschläge, die es nach Änderungen so nicht mehr gibt
            for a in (it.get("sources") or []) + (it.get("extra") or []):
                if pid not in users.setdefault(a, []):
                    users[a].append(pid)
        autos = self.analysis()["autos"]
        for a, pids in users.items():
            want_off = all((self.items.get(x) or {}).get("st") == "live" for x in pids)
            info = autos.get(a)
            if not info or not info.get("entity_id"):
                continue
            st = self.hass.states.get(info["entity_id"])
            if want_off and st is not None and st.state == "on":
                await self._turn(info["entity_id"], False)
                self.turned_off[a] = dt_util.now().isoformat()
            elif not want_off and a in self.turned_off:
                await self._turn(info["entity_id"], True)
                self.turned_off.pop(a, None)

    async def _turn(self, entity_id: str, on: bool) -> None:
        await self.hass.services.async_call("automation", "turn_on" if on else "turn_off", {"entity_id": entity_id, **({} if on else {"stop_actions": False})},
                                            blocking=True, context=self.ctrl.own_context())
        _LOGGER.info("HomeRhythm: Automation %s %s (Import)", entity_id, "eingeschaltet" if on else "ausgeschaltet")

    async def async_automation(self, aid: str, on: bool) -> dict[str, Any]:
        """Heizungs-Automation oder doppelten Blueprint aus/an – nur solche aus der Analyse."""
        res = self.analysis()
        allowed = {h["aid"] for h in res["heat"]} | {m["aid"] for m in res["merge"] if m.get("aid")}
        info = res["autos"].get(aid)
        if aid not in allowed or not info or not info.get("entity_id"):
            raise ValueError("Diese Automation schaltet der Assistent nicht")
        await self._turn(info["entity_id"], on)
        if on:
            self.turned_off.pop(aid, None)
        else:
            self.turned_off[aid] = dt_util.now().isoformat()
        self.invalidate()
        await self.ctrl.async_save()
        self.ctrl.notify_update()
        return self.result()

    async def async_choose(self, key: str, choice: int) -> dict[str, Any]:
        res = self.analysis()
        m = next((x for x in res["merge"] if self._mkey(x) == key), None)
        if m is None or not 0 <= choice < max(1, len(m["options"])):
            raise ValueError("Unbekannte Auswahl")
        for pid in m["pids"]:
            if (self.items.get(pid) or {}).get("st") in ("ruht", "live"):
                raise ValueError("Schon angelegt – Zusammenlegen nur vor dem Anlegen")
        self.choices[key] = choice
        self.invalidate()
        await self.ctrl.async_save()
        return self.result()

    def since_text(self, iso: str | None) -> str:
        t = dt_util.parse_datetime(iso or "")
        return dt_util.as_local(t).strftime("%d.%m. %H:%M") if isinstance(t, datetime) else ""
