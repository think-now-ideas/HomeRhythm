"""0.10.0: Raumkarten und Knöpfe in UI v2 (Standard ist v2, `ui: v1` behält die bisherige Karte – z. B. für HomeCockpit)."""
import asyncio
import json
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns3"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]

ADD = """([s, cfg, id]) => { const el = document.createElement("home-rhythm-card"); el.setConfig(cfg); el.id = id;
  document.getElementById("sec").appendChild(el); el.hass = makeHass(s); }"""


async def _cards(pg, snap, cfgs):
    await pg.evaluate(MOCK, snap)  # große Karte lädt UI v2
    await _until(pg, "▦ Kacheln")
    for i, cfg in enumerate(cfgs):
        await pg.evaluate(ADD, [snap, cfg, f"k{i}"])
    await asyncio.sleep(1.0)
    return [await pg.evaluate(f"document.getElementById('k{i}').shadowRoot.innerHTML") for i in range(len(cfgs))]


async def test_room_cards_v2_and_v1(state, server):
    snap, _a = state
    room = next(r for r in snap["rooms"] if r.get("climates"))
    pg = await _open(server)
    try:
        html = await _cards(pg, snap, [{"room": room["id"], "layout": "knopf"}, {"room": room["id"], "layout": "knopf", "ui": "v1"},
                                       {"room": room["id"]}, {"room": room["id"], "ui": "v1"}, {"room": room["id"], "layout": "compact"}])
        knopf2, knopf1, std2, std1, comp2 = html
        assert 'class="kn ' in knopf2 and "→" in knopf2 and 'data-a="knav"' in knopf2   # gleiche Form, v2-Zeile
        assert 'class="kn ' in knopf1 and "k2tag" not in knopf1                          # bisheriger Knopf
        # seit 0.14.0 im Aussehen von UI v3 (Ist | Soll, Stufe, −/+, Schnellwahl, „Gilt bis …“)
        assert 'class="v3 fc fc-standard"' in std2 and 'data-a="knav"' in std2 and 'data-a="rcstep"' in std2 and "Gilt bis …" in std2 and ">Ist<" in std2
        assert 'class="rc rcs"' in std1 and "fc-standard" not in std1
        assert 'class="v3 fc fc-compact"' in comp2 and 'data-a="rcstep"' not in comp2 and ">Soll<" in comp2
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_non_admin_sees_no_settings(state, server):
    """Sicherheit/Bedienung: Nicht-Admins sehen Räume und Abläufe, aber keine Einstellungsreiter und keine Einrichtung."""
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK.replace("is_admin: true", "is_admin: false"), snap)
        await _until(pg, "▦ Kacheln")
        await pg.evaluate("q('[data-a=v2tab][data-v=rooms]').click()")
        t = await _until(pg, "Einstellungen ändern nur Administratoren")
        assert await pg.evaluate("!q('[data-a=v2rtab]') && !q('[data-a=v2lvl]')")
        await pg.evaluate("q('[data-a=v2tab][data-v=setup]').click()")
        await _until(pg, "nur für Administratoren")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
