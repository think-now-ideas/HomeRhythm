"""0.12.0 „Gilt bis“ im Bedien-Fenster: Raum mit freien Stunden / Uhrzeit, Zeitplan mit übernächstem Schaltpunkt / Uhrzeit."""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_house_0114.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_house_ns_0120"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Testdaten mit Abläufen (tests/ ist kein Paket)
state, server, _open, _close, _house, _with_flows = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_house"], _ns["_with_flows"]
ROOT = "document.getElementById('c').shadowRoot"


async def _sent(pg, typ):
    return await pg.evaluate(f"SENT.filter((m) => m.type === '{typ}')")


async def test_room_dialog_free_hours_and_time(state, server):
    snap = _with_flows(state[0])
    pg = await _open(server)
    try:
        await _house(pg, snap)
        await pg.evaluate("q('.v2 [data-a=ctl]').click()")
        await asyncio.sleep(0.3)
        t = await pg.evaluate(f"{ROOT}.textContent")
        assert "GILT BIS" in t and "Std." in t
        # freie Stunden: 3 → minutes 180
        await pg.evaluate("""() => { const i = q('input[data-a=quhrs]'); i.value = '3'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        assert "gilt bis" in await pg.evaluate(f"{ROOT}.querySelector('.qhint').innerText")
        await pg.evaluate("q('[data-a=qapply]').click()")
        await asyncio.sleep(0.4)
        m = (await _sent(pg, "home_rhythm/room/manual"))[-1]
        assert 178 <= m["minutes"] <= 180, m
        # Uhrzeit → until ISO
        await pg.evaluate("q('.v2 [data-a=ctl]').click()")
        await asyncio.sleep(0.3)
        await pg.evaluate("""() => { const i = q('input[data-a=quat]'); i.value = '06:30'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=qapply]').click()")
        await asyncio.sleep(0.4)
        m = (await _sent(pg, "home_rhythm/room/manual"))[-1]
        assert m.get("until", "").endswith("Z") and "minutes" not in m, m
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_flow_dialog_hold(state, server):
    snap = _with_flows(state[0])
    snap["flows"]["items"][0]["next2"] = {"at": "2026-11-30T07:00:00+01:00", "text": "öffnen"}
    pg = await _open(server)
    try:
        await _house(pg, snap)
        await pg.evaluate("q('[data-a=v2fctl][data-v=f1]').click()")
        await asyncio.sleep(0.3)
        t = await pg.evaluate(f"{ROOT}.textContent")
        assert "übernächster" in t and "überspringen" not in t, (pg.errors, await pg.evaluate("[document.getElementById('c')._q, !!q('[data-a=v2fctl][data-v=f1]')]"))
        await pg.evaluate("q('[data-a=quntil][data-v=next2]').click()")
        await asyncio.sleep(0.2)
        assert "ausgelassen" in await pg.evaluate(f"{ROOT}.querySelector('.qhint').innerText")
        await pg.evaluate("q('[data-a=qapply]').click()")
        await asyncio.sleep(0.4)
        assert (await _sent(pg, "home_rhythm/flow/hold"))[-1]["until"] == "next2"
        await pg.evaluate("q('[data-a=v2fctl][data-v=f1]').click()")
        await asyncio.sleep(0.3)
        await pg.evaluate("""() => { const i = q('input[data-a=quat]'); i.value = '21:15'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=qapply]').click()")
        await asyncio.sleep(0.4)
        h = (await _sent(pg, "home_rhythm/flow/hold"))[-1]
        assert h["until"].endswith("Z") and "minutes" not in h, h
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
