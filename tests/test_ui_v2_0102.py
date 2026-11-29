"""0.10.2: UI v2 – Tipp und lange Hand-Änderung, Verlauf 3/7 Tage, Ventil, ⧉, Vorschau-Linie im Ablauf, ct/kWh, neuer Raum."""
import asyncio
import json
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns5"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]


def _snap(snap):
    snap = json.loads(json.dumps(snap))
    r = next(x for x in snap["rooms"] if x.get("climates"))
    r["tips"] = [{"id": "hand:climate.x:14:30", "entity_id": r["climates"][0]["entity_id"], "kind": "hand_pattern",
                  "text": "Wird an 3 Tagen gegen 14:30 am Thermostat von Hand verstellt (22.5 °C, 22 °C) – passt der Plan zu dieser Zeit?"}]
    r["manual_long"] = {"since": snap["now"], "until": snap["now"], "temperature": 23, "plan_temperature": 18, "plan_level": "Absenkung"}
    r["hints"] = []
    return snap, r


async def _rooms(pg, snap):
    await pg.evaluate(MOCK, snap)
    await _until(pg, "▦ Kacheln")
    await pg.evaluate("q('[data-a=v2tab][data-v=rooms]').click()")
    return await _until(pg, "Bedienen")


async def test_tip_and_long_manual(state, server):
    snap, _a = state
    snap, r = _snap(snap)
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        await _until(pg, "▦ Kacheln")
        await pg.evaluate("q('[data-a=v2mel]').click()")
        t = await _until(pg, "ANSEHEN")
        assert "Tipp" in t and "von Hand verstellt" in t and "Plan wäre Absenkung 18,0 °" in t
        assert "fremd gesteuert" not in t, "Ein Tipp ist kein Etikett „fremd gesteuert“"
        await pg.evaluate(f"q('[data-a=v2tab][data-v=rooms]').click()")
        await pg.evaluate(f"document.getElementById('c')._v2.room = {json.dumps(r['id'])}; document.getElementById('c')._render()")
        t = await _until(pg, "💡")
        assert "von Hand auf 23,0 °" in t and "Zurück zum Plan" in t and "Plan ansehen" in t and "ausblenden" in t
        await pg.evaluate("q('.v2hint [data-a=clear]').click()")
        await asyncio.sleep(0.2)
        assert [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/manual/clear" and m["room_id"] == r["id"]]
        await pg.evaluate("q('.v2hint.tip [data-a=dismiss]').click()")
        await asyncio.sleep(0.2)
        assert [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/hint/dismiss" and m["hint_id"].startswith("hand:")]
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_band_3_and_7_days(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        t = await _rooms(pg, snap)
        assert "Gestern bis morgen" in t and "7 Tage" in t
        await pg.evaluate("q('[data-a=v2bdays][data-v=\"3\"]').click()")
        t = await _until(pg, "Letzte 3 Tage")
        assert "h geheizt" in t
        hist = [m for m in await pg.evaluate("SENT") if m["type"] == "history/history_during_period"]
        spans = [(json.loads(json.dumps(m))["end_time"], m["start_time"]) for m in hist]
        from datetime import datetime
        assert any((datetime.fromisoformat(e.replace("Z", "+00:00")) - datetime.fromisoformat(s.replace("Z", "+00:00"))).days == 3 for e, s in spans)
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v2BandDays") == 3
        await pg.evaluate("q('[data-a=v2bdays][data-v=\"7\"]').click()")
        await _until(pg, "Letzte 7 Tage")
        await pg.evaluate("q('[data-a=v2bdays][data-v=\"1\"]').click()")
        await _until(pg, "Gestern bis morgen")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_valve_in_devices_tab(state, server):
    snap, _a = state
    snap = json.loads(json.dumps(snap))
    r = next(x for x in snap["rooms"] if x.get("climates"))
    r["climates"][0]["heat"] = {"heating": True, "since": snap["now"], "pct": 45, "pct_source": "counted", "stuck": False}
    pg = await _open(server)
    try:
        await _rooms(pg, snap)
        await pg.evaluate(f"document.getElementById('c')._v2.room = {json.dumps(r['id'])}; document.getElementById('c')._render()")
        await pg.evaluate("q('[data-a=v2rtab][data-v=dev]').click()")
        t = await _until(pg, "Ventil")
        assert "45 % der letzten Stunde geheizt" in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_flows_overlap_and_preview_line(state, server):
    """⧉ auf Kachel und Zeile; blaue Vorschau-Linie im Ablauf-Zeitband (Bausteine direkt aufgerufen)."""
    snap, _a = state
    item = {"id": "f1", "name": "Rollläden OG", "type": "plan", "kind": "cover", "enabled": True, "icon": "⏰",
            "overlaps": [{"n": 1, "name": "Abendlicht"}], "week": [["closed"] * 96] * 7, "week_marks": [[{"m": 420, "a": "open"}]] * 7,
            "resolved": [{"entity_id": "cover.a", "name": "Rollladen A", "state": "closed"}], "log": []}
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        await _until(pg, "▦ Kacheln")
        tile = await pg.evaluate("(it) => document.getElementById('c')._v2FTile(it)", item)
        row = await pg.evaluate("(it) => document.getElementById('c')._v2FRow(it)", item)
        assert "⧉ auch in Abendlicht" in tile and "⧉ auch in Abendlicht" in row
        no = await pg.evaluate("(it) => document.getElementById('c')._v2FTile({...it, overlaps: []})", item)
        assert "⧉" not in no
        # Vorschau aus: keine blaue Linie; Vorschau an (3 h später): Linie
        band0 = await pg.evaluate("(it) => document.getElementById('c')._v2FBand(it, false)", item)
        assert "#1976d2" not in band0
        await pg.evaluate("q('[data-a=v2prev]').click()")
        await pg.evaluate("(() => { const c = document.getElementById('c'); c._tlMin = (c._nowMin() + 180) % 1440; })()")
        band1 = await pg.evaluate("(it) => document.getElementById('c')._v2FBand(it, false)", item)
        assert "#1976d2" in band1 and "Vorschau" in band1
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_gas_heat_price(state, server):
    snap, _a = state
    snap = json.loads(json.dumps(snap))
    snap.setdefault("energy", {})["gas"] = {"heating": {"entity_id": "sensor.gas_heute", "name": "Gas", "unit": "m³", "problem": None}, "water": None, "kwh_per_m3": 10}
    snap["energy"]["gas_ct"] = 10
    snap["energy"]["heat_cost_gas"] = 10.75
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        t = await _until(pg, "Wärme aus Gas")
        assert "≈ 10,8 ct/kWh" in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_new_room_page(state, server):
    snap, _a = state
    snap = json.loads(json.dumps(snap))
    # ein freies Thermostat im Bereich „Keller“
    free = {**snap["climates"][0], "entity_id": "climate.heizung_keller", "name": "Heizung Keller", "area_id": "keller", "wrapped_by": None}
    snap["climates"].append(free)
    snap["areas"].append({"id": "keller", "name": "Keller", "floor_id": None})
    pg = await _open(server)
    try:
        await _rooms(pg, snap)
        await pg.evaluate("q('.v2 .rlist [data-a=add]').click()")
        t = await _until(pg, "Neuer Raum")
        assert "Anlegen" in t and "Startplan" in t and "mindestens ein Thermostat" in t
        assert await pg.evaluate("q('[data-a=v2newsave]').disabled")
        # Bereich wählen → Name und Thermostat vorgeschlagen
        await pg.evaluate("(() => { const s = q('.v2 select[data-f=area_id]'); s.value = 'keller'; s.dispatchEvent(new Event('change', { bubbles: true })); })()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("q('.v2 input[data-f=name]').value") == "Keller"
        assert not await pg.evaluate("q('[data-a=v2newsave]').disabled")
        await pg.evaluate("q('[data-a=v2newsave]').click()")
        await asyncio.sleep(0.3)
        saves = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/room/save"]
        assert saves and saves[0]["room"]["climate_entities"] == ["climate.heizung_keller"] and saves[0]["room"]["name"] == "Keller"
        assert not saves[0]["room"].get("id")
        assert await pg.evaluate("document.getElementById('c')._v2.newRoom") is False
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_new_room_from_setup_and_cancel(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        await _until(pg, "▦ Kacheln")
        await pg.evaluate("document.getElementById('c')._v2Click('v2setup', 'rooms')")
        await _until(pg, "Räume anlegen")
        await pg.evaluate("q('.v2 [data-a=add]').click()")
        await _until(pg, "Neuer Raum")
        assert await pg.evaluate("document.getElementById('c')._v2.tab") == "rooms"
        assert not await pg.evaluate("!!document.getElementById('c').shadowRoot.querySelector('#dlg dialog[open]')"), "kein Fenster aus UI v1"
        await pg.evaluate("q('[data-a=v2newcancel]').click()")
        t = await _until(pg, "Bedienen")
        assert "Neuer Raum" not in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
