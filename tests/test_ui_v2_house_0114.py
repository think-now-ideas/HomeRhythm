"""0.11.4: Haus zeigt Räume und Abläufe – nach Art gruppiert (abschaltbar), Filter Art/Zustand, Vorschau auch für Abläufe."""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns_0114"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Hilfen, MOCK (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]

# day_states mit Abläufen: Zeitpläne bis 07:00 zu/aus, danach offen/an
_OLD = 'return { rooms, flows: [], slots: Array.from({ length: 96 }, (_, q) => ({ r: rooms.map(() => [q < 28 ? "nacht" : "komfort", q < 28 ? 17 : 21, "heat", null, null, null, false]), f: [] })) };'
_NEW = """const flows = ((state.flows || {}).items || []).filter((x) => x.type === "plan").map((x) => ({ id: x.id, name: x.name, icon: x.icon, kind: x.kind, enabled: x.enabled, why: "Mo–Fr" }));
          const st = (k, q) => q < 28 ? (k === "cover" ? "closed" : "off") : (k === "cover" ? "open" : "on");
          return { rooms, flows, slots: Array.from({ length: 96 }, (_, q) => ({ r: rooms.map(() => [q < 28 ? "nacht" : "komfort", q < 28 ? 17 : 21, "heat", null, null, null, false]),
            f: flows.map((x) => x.enabled ? [st(x.kind, q), q < 28 ? 420 : null, q < 28 ? (x.kind === "cover" ? "öffnen" : "einschalten") : null] : [null, null, null]) })) };"""
assert _OLD in MOCK
MOCK2 = MOCK.replace(_OLD, _NEW)
ROOT = "document.getElementById('c').shadowRoot"


def _with_flows(snap):
    """Testdaten um zwei Zeitpläne (Rollläden offen, Licht aus) und eine Reaktion ergänzen."""
    import copy
    s = copy.deepcopy(snap)
    wk = [["closed"] * 28 + ["open"] * 68 for _ in range(7)]
    s["flows"]["items"] = [
        {"id": "f1", "name": "Rollläden Süd", "icon": "🪟", "type": "plan", "kind": "cover", "enabled": True, "state": "open",
         "next": {"at": "2026-11-29T17:00:00+01:00", "text": "schließen"}, "log": [], "week": wk, "week_marks": [[] for _ in range(7)], "resolved": [{"entity_id": "cover.rollladen_sued_1", "name": "Rollladen Süd 1"}, {"entity_id": "cover.rollladen_sued_2", "name": "Rollladen Süd 2"}]},
        {"id": "f2", "name": "Abendlicht Flur", "icon": "💡", "type": "plan", "kind": "switch", "enabled": True, "state": "off",
         "next": {"at": "2026-11-29T18:00:00+01:00", "text": "einschalten"}, "log": [], "week": wk, "week_marks": [[] for _ in range(7)], "resolved": [{"entity_id": "light.flur", "name": "Flur"}]},
        {"id": "f3", "name": "Bewegung Hof", "icon": "🚶", "type": "react", "enabled": True, "trigger_texts": ["Bewegung erkannt"], "log": [], "steps": [{}]},
    ]
    return s


async def _house(pg, snap):
    await pg.evaluate(MOCK2, snap)
    return await _until(pg, "nach Art gruppieren")


async def test_house_shows_flows_grouped_and_filter(state, server):
    snap = _with_flows(state[0])
    plans = [x for x in snap["flows"]["items"] if x["type"] == "plan"]
    assert plans, "Testdaten brauchen mindestens einen Zeitplan"
    pg = await _open(server)
    try:
        t = await _house(pg, snap)
        assert "HEIZUNG" in t and "Küche" in t
        for x in plans:
            assert x["name"] in t
        n_fl = await pg.evaluate(f"{ROOT}.querySelectorAll('.v2 .hgrid .hfl').length")
        assert n_fl == len(snap["flows"]["items"])
        # Art-Filter: nur Heizung → keine Abläufe; gemerkt
        await pg.evaluate("q('[data-a=v2hart][data-v=heat]').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate(f"{ROOT}.querySelectorAll('.v2 .hgrid .hfl').length") == 0
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v2HArt") == ["heat"]
        await pg.evaluate("q('[data-a=v2hart][data-v=\"\"]').click()")
        await asyncio.sleep(0.2)
        # Gruppierung aus → keine Art-Überschriften, alles in einer Liste
        await pg.evaluate("""() => { const c = q('input[data-a=v2hgrp]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        t = await pg.evaluate(f"{ROOT}.querySelector('.v2 .hgrid > div').innerText")
        assert "HEIZUNG" not in t and "Küche" in t and plans[0]["name"] in t
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v2HGroup") is False
        # Zeilen
        await pg.evaluate("q('[data-a=v2lay][data-v=rows]').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate(f"{ROOT}.querySelectorAll('.v2 .rows .rv.hfl').length") == n_fl
        assert not pg.errors, pg.errors
        # Ablauf antippen → Ablauf-Seite (die Seite selbst braucht vollständigere Testdaten als hier)
        await pg.evaluate(f"{ROOT}.querySelector('.v2 .hgrid .rv.hfl').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("document.getElementById('c')._v2.tab") == "flows"
    finally:
        await _close(pg)


async def test_house_preview_flows(state, server):
    """Vorschau 06:00 → Zeitpläne zeigen den Plan (zu/aus), Etikett „anders als jetzt“, Kopf zählt offen/an."""
    snap = _with_flows(state[0])
    pg = await _open(server)
    try:
        await _house(pg, snap)
        await pg.evaluate("q('[data-a=v2prev]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("""() => { const r = q('input[data-a=tlrange]'); r.value = 24; r.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.5)
        t = await pg.evaluate(f"{ROOT}.querySelector('.v2').innerText")
        assert "Vorschau" in t and "als Nächstes 07:00" in t
        assert "Abläufe voraussichtlich" in t
        names = await pg.evaluate(f"[...{ROOT}.querySelectorAll('.v2 .hfl .fst')].map((x) => x.innerText)")
        assert names and all(n in ("zu", "aus") for n in names), names
        assert await pg.evaluate(f"{ROOT}.querySelectorAll('.v2 .hfl.pvchg').length") == 1  # Rollläden: jetzt offen, dann zu
        # Filter „aktiv dann“: um 06:00 ist kein Ablauf offen/an
        await pg.evaluate("q('[data-a=v2hf][data-v=act]').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate(f"{ROOT}.querySelectorAll('.v2 .hgrid .hfl').length") == 0
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
