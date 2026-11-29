"""0.10.1: „Heute“ im Haus (Erledigtes ausblendbar, Filter) und zusammenklappbare rechte Spalte."""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns4"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]

SIDE = "document.getElementById('c').shadowRoot.querySelector('.v2 .side')"


async def test_today_done_and_filter(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        t = await _until(pg, "erledigt")
        assert "2 erledigt – ausblenden" in t and "jetzt" in t and "Heizung · 3 Räume" in t
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.v2 .side .nx.done').length") == 2
        # Erledigtes ausblenden – gemerkt
        await pg.evaluate("q('[data-a=v2done]').click()")
        t = await _until(pg, "heute schon erledigt")
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.v2 .side .nx.done').length") == 0
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v2Done") is False
        # Filter Rollläden
        await pg.evaluate("q('[data-a=v2tf][data-v=cover]').click()")
        await asyncio.sleep(0.2)
        side = await pg.evaluate(f"{SIDE}.innerText")
        assert "schließen" in side and "Heizung · 3 Räume" not in side
        # Eintrag eines Ablaufs antippen → Abläufe
        await pg.evaluate("document.getElementById('c').shadowRoot.querySelector('.v2 .side .nx[data-a=v2flow]').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("document.getElementById('c')._v2.tab") == "flows"
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_side_collapsible(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        await _until(pg, "erledigt")
        w0 = await pg.evaluate("q('.v2 .hgrid > div').getBoundingClientRect().width")
        await pg.evaluate("q('.v2 .sidex').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate(f"!{SIDE}") and await pg.evaluate("!!q('.v2 .sideb')")
        w1 = await pg.evaluate("q('.v2 .hgrid > div').getBoundingClientRect().width")
        assert w1 > w0 + 150  # Räume bekommen den Platz
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v2Side_house") is False
        # Abläufe: eigene Einstellung
        await pg.evaluate("q('[data-a=v2tab][data-v=flows]').click()")
        await _until(pg, "REAKTIONEN")
        assert await pg.evaluate(f"!!{SIDE}")
        await pg.evaluate("q('.v2 .sideb') ? null : q('.v2 .sidex').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("!!q('.v2 .sideb')")
        # wieder einblenden
        await pg.evaluate("q('[data-a=v2tab][data-v=house]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('.v2 .sideb').click()")
        await _until(pg, "erledigt")
        assert await pg.evaluate(f"!!{SIDE}")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
