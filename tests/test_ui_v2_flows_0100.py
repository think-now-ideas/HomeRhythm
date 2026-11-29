"""0.10.0: UI v2 – Abläufe (Übersicht, neuer Ablauf aus Vorlage als Seite, Reiter Wann/Geräte/Mehr, gesammelt speichern)."""
import asyncio
import json
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Hilfen, MOCK (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]


async def _flows(pg, snap):
    await pg.evaluate(MOCK, snap)
    await _until(pg, "Als Nächstes")
    await pg.evaluate("q('[data-a=v2tab][data-v=flows]').click()")
    return await _until(pg, "REAKTIONEN")


async def test_new_flow_from_template_is_a_page(state, server):
    """„+ Ablauf“ → Vorlage → Seite in UI v2 (kein Dialog); Reiter; Speichern schickt flow/save; Verwerfen bei neu = zurück."""
    snap, _a = state
    pg = await _open(server)
    try:
        t = await _flows(pg, snap)
        assert "ZEITPLÄNE" in t and "Heute" in t
        await pg.evaluate("q('[data-a=fnew]').click()")
        await _until(pg, "Neuer Ablauf")
        await pg.evaluate("document.getElementById('c').shadowRoot.querySelector('#dlg [data-a=ftpl][data-v=cover]').click()")
        t = await _until(pg, "Neu – noch nicht gespeichert")
        assert await pg.evaluate("document.getElementById('c').shadowRoot.getElementById('dlg').innerHTML.trim()") == ""
        assert "Zeiten je Tagesart" in t and "Wann" in t and "Geräte" in t and "Mehr" in t
        await pg.evaluate("q('[data-a=v2ftab][data-v=dev]').click()")
        await _until(pg, "einzeln oder automatisch")
        await pg.evaluate("q('[data-a=v2ftab][data-v=more]').click()")
        await _until(pg, "Auch als Automation")
        await pg.evaluate("""() => { const i = q('input[data-a=ffield][data-f=name]'); i.value = 'Rollläden Test'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=v2fsave]').click()")
        await asyncio.sleep(0.4)
        saves = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/flow/save"]
        assert len(saves) == 1 and saves[0]["flow"]["name"] == "Rollläden Test" and saves[0]["flow"]["type"] == "plan"
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_new_flow_discard(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        await _flows(pg, snap)
        await pg.evaluate("q('[data-a=fnew]').click()")
        await _until(pg, "Neuer Ablauf")
        await pg.evaluate("document.getElementById('c').shadowRoot.querySelector('#dlg [data-a=ftpl][data-v=motion]').click()")
        t = await _until(pg, "Auslöser & Schritte")
        assert "Wenn – eins davon" in t and "Dann – der Reihe nach" in t
        await pg.evaluate("q('[data-a=v2fundo]').click()")
        t = await _until(pg, "REAKTIONEN")
        assert "Neu – noch nicht gespeichert" not in t
        assert await pg.evaluate("document.getElementById('c')._fedit") is None
        assert not [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/flow/save"]
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_flows_narrow(state, server):
    snap, _a = state
    pg = await _open(server, width=380)
    try:
        t = await _flows(pg, snap)
        assert "ZEITPLÄNE" in t and "Heute" not in t  # Seitenleiste auf dem Handy aus
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
