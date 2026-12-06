"""Fenster & Türen je Raum (0.13.0).

Ist ein gewählter Kontakt offen, heizt der Raum nicht: nach einer Verzögerung (kurz Lüften zählt nicht) geht das
Thermostat aus bzw. auf Frostschutz. Nach dem Schließen (wieder mit Verzögerung) gilt der Plan – so, wie er dann
ist. Das „aus“ ist keine Hand-Änderung; eine Hand-Änderung von vorher bleibt erhalten.
"""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Callable

OFF_DELAYS = (0, 30, 60, 120, 300)  # Sekunden bis „aus“
ON_DELAYS = (0, 30, 60, 120)  # Sekunden bis wieder heizen
ACTIONS = ("off", "frost")
LONG_OPEN = timedelta(minutes=30)
CONTACT_CLASSES = ("window", "door", "opening", "garage_door")
DEFAULT: dict[str, Any] = {"contacts": [], "off_delay": 60, "on_delay": 30, "action": "off", "frost": 7.0, "long_warn": True}


def normalize(data: Any, old: Any = None) -> dict[str, Any]:
    """Einstellungen prüfen; fehlt etwas, gilt das Bisherige bzw. der Standard."""
    base = {**DEFAULT, **(old if isinstance(old, dict) else {})}
    if not isinstance(data, dict):
        return base
    out = {**base, **{k: v for k, v in data.items() if k in DEFAULT}}
    out["contacts"] = [c for c in dict.fromkeys(out.get("contacts") or []) if isinstance(c, str) and c.startswith(("binary_sensor.", "input_boolean."))]
    if int(out["off_delay"]) not in OFF_DELAYS:
        raise ValueError("Ungültige Verzögerung bis „aus“")
    if int(out["on_delay"]) not in ON_DELAYS:
        raise ValueError("Ungültige Verzögerung bis „wieder heizen“")
    out["off_delay"], out["on_delay"] = int(out["off_delay"]), int(out["on_delay"])
    if out["action"] not in ACTIONS:
        raise ValueError("Unbekannte Aktion bei offenem Fenster")
    try:
        out["frost"] = max(5.0, min(16.0, round(float(out["frost"]) * 2) / 2))
    except (TypeError, ValueError) as err:
        raise ValueError("Frostschutz-Temperatur ist keine Zahl") from err
    out["long_warn"] = bool(out["long_warn"])
    return out


def evaluate(cfg: dict[str, Any] | None, get_state: Callable[[str], Any], engaged: bool, now: datetime) -> dict[str, Any] | None:
    """Zustand der Fenster eines Raums.

    engaged: war die Heizung wegen Fenster schon aus (Gedächtnis des Controllers, für die Wartezeit nach dem Schließen).
    Rückgabe None = keine Kontakte gewählt. „active“ = Heizung jetzt aus wegen Fenster.
    """
    contacts = list((cfg or {}).get("contacts") or [])
    if not contacts:
        return None
    off_d, on_d = timedelta(seconds=int(cfg["off_delay"])), timedelta(seconds=int(cfg["on_delay"]))
    open_, unavailable, changed = [], [], []
    for eid in contacts:
        st = get_state(eid)
        if st is None or st.state in ("unavailable", "unknown"):
            unavailable.append(eid)  # fehlt der Kontakt, wird geheizt (nie wegen eines Ausfalls kalt)
            continue
        changed.append(st.last_changed)
        if st.state == "on":
            open_.append((eid, st.last_changed))
    info: dict[str, Any] = {"open": [e for e, _ in open_], "unavailable": unavailable, "since": None, "active": False,
                            "off_at": None, "on_at": None, "long": False, "engaged": engaged}
    if open_:
        since = min(t for _, t in open_)
        info["since"] = since
        info["off_at"] = since + off_d
        info["active"] = engaged or now >= since + off_d
        info["engaged"] = info["active"]
        info["long"] = bool(cfg.get("long_warn")) and now - since >= LONG_OPEN
        return info
    if engaged and changed:
        closed = max(changed)
        if now < closed + on_d:
            info.update(active=True, on_at=closed + on_d, engaged=True)
            return info
    info["engaged"] = False
    return info


def next_check(info: dict[str, Any] | None, now: datetime) -> datetime | None:
    """Wann sich „active“ als Nächstes ändert (für einen genauen Zeitpunkt statt auf den Minutentakt zu warten)."""
    if not info:
        return None
    for key in ("off_at", "on_at"):
        t = info.get(key)
        if t and t > now and not (key == "off_at" and info["active"]):
            return t
    return None
