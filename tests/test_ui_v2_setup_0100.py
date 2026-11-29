"""0.10.0: UI v2 – Einrichtung (7 Bereiche, Energie & Gas gesammelt speichern, „Bearbeiten“ führt zur Raum-Seite)."""
import asyncio
import json
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns2"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Hilfen, MOCK (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]


async def _setup(pg, snap):
    await pg.evaluate(MOCK, snap)
    await _until(pg, "Als Nächstes")
    await pg.evaluate("q('[data-a=v2tab][data-v=setup]').click()")
    return await _until(pg, "Energie & Gas")


async def test_setup_sections(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        await _setup(pg, snap)
        for k, word in [("rooms", "Raum ohne Vorschlag anlegen"), ("modes", "Voraussetzungen"), ("levels", "Stufen speichern"), ("devs", "Gerät, Raum, Modell"),
                        ("view", "Start-Reiter"), ("save", "Export (JSON)")]:
            await pg.evaluate(f"q('[data-a=v2stab][data-v={k}]').click()")
            await _until(pg, word)
        # „Bearbeiten“ eines Bereichs → Raum-Seite in UI v2 (kein Dialog)
        await pg.evaluate("q('[data-a=v2stab][data-v=rooms]').click()")
        await _until(pg, "Raum ohne Vorschlag")
        await pg.evaluate("q('[data-a=edit]').click()")
        t = await _until(pg, "Bedienen")
        assert "Gestern bis morgen" in t
        assert await pg.evaluate("document.getElementById('c').shadowRoot.getElementById('dlg').innerHTML.trim()") == ""
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_energy_save(state, server):
    snap, _a = state
    snap = json.loads(json.dumps(snap))
    snap.setdefault("energy", {})["settings"] = {"gas_sensor": "", "gas_ww_sensor": "", "gas_kwh_per_m3": 10.0, "gas_price": 12.0, "boiler_efficiency": 92,
                                                  "power_price": 30, "hysteresis": 0.5, "outdoor_aggregate": "mean", "outdoor_minutes": 30, "winter_below": 15, "hot_above": 26, "outdoor_entities": []}
    pg = await _open(server)
    try:
        await _setup(pg, snap)
        await pg.evaluate("q('[data-a=v2stab][data-v=energy]').click()")
        await _until(pg, "Umrechnung")
        assert await pg.evaluate("!q('[data-a=v2esave]')")
        await pg.evaluate("""() => { const i = q('input[data-a=v2eset][data-k=gas_kwh_per_m3]'); i.value = '10.6'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await _until(pg, "Geändert")
        await pg.evaluate("q('[data-a=v2esave]').click()")
        await asyncio.sleep(0.3)
        saves = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/energy/save"]
        assert len(saves) == 1 and saves[0]["settings"]["gas_kwh_per_m3"] == 10.6
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_setup_narrow(state, server):
    snap, _a = state
    pg = await _open(server, width=380)
    try:
        await _setup(pg, snap)
        assert await pg.evaluate("getComputedStyle(q('.v2 .rlist')).display") == "none"
        await pg.evaluate("(() => { const x = q('select[data-a=v2stabsel]'); x.value = 'save'; x.dispatchEvent(new Event('change', { bubbles: true })); })()")
        await _until(pg, "Export (JSON)")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
