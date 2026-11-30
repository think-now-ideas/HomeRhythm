"""0.12.4 UI v3: rechte Spalte „Heute“ zuklappbar, Filter „aktiv“ (Plan) / „heizt / an jetzt“ (Gerät), Grenzen nur bei Bedarf."""
import asyncio
from pathlib import Path

import pytest

_src = Path(__file__).parent / "test_ui_v2_house_0114.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_house_ns_v3_0124"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Testdaten mit Abläufen (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK2, _with_flows = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK2"], _ns["_with_flows"]
ROOT = "document.getElementById('c').shadowRoot"


async def _v3(pg, snap, prefs=None):
    await pg.evaluate("(p) => localStorage.setItem('home_rhythm_prefs', JSON.stringify(p))", prefs or {"ui": "v3"})
    await pg.evaluate(MOCK2, snap)
    return await _until(pg, "Ansicht")


async def test_v3_side_collapse(state, server):
    """Spalte „Heute“: › klappt zu einer schmalen Leiste „‹ Heute (n)“, Tippen holt sie zurück; gemerkt je Gerät."""
    snap = _with_flows(state[0])
    pg = await _open(server)
    try:
        await _v3(pg, snap)
        assert await pg.evaluate("!!q('#ovright .v3side [data-a=v3side]') && !!q('#ovright .tline')")
        await pg.evaluate("q('[data-a=v3side]').click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("q('.ovgrid').classList.contains('col') && !q('#ovright .tline')")
        lbl = await pg.evaluate("q('#ovright .v3sideb').textContent")
        assert lbl.startswith("‹ Heute"), lbl
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v3Side") is False
        await pg.evaluate("q('#ovright .v3sideb').click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("!q('.ovgrid').classList.contains('col') && !!q('#ovright .tline')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_filter_active_is_plan(state, server):
    """„aktiv“ blendet nur pausierte/ruhende aus (geschlossene Ventile, abgeschaltete Geräte bleiben); alter Wert „act“ → „heizt / an“."""
    snap = _with_flows(state[0])
    snap["flows"]["items"].append({"id": "f9", "name": "Gartenlicht ruht", "icon": "💡", "type": "plan", "kind": "switch", "enabled": False, "state": None,
                                   "log": [], "week": [], "week_marks": [], "resolved": []})
    pg = await _open(server)
    try:
        await _v3(pg, snap, {"ui": "v3", "v3St": "run"})
        t = await pg.evaluate(f"{ROOT}.querySelector('#ovleft').innerText")
        assert "Gartenlicht ruht" not in t and "Abendlicht Flur" in t and "Küche" in t, t  # f2 ist aus, aber aktiv
        await pg.evaluate("q('[data-a=v3view]').click()")
        await asyncio.sleep(0.2)
        chips = await pg.evaluate("[...document.getElementById('c').shadowRoot.querySelectorAll('[data-a=v3st]')].map((b) => b.textContent)")
        assert chips == ["alle", "aktiv", "heizt / an jetzt", "von Hand", "mit Meldung"], chips
        await pg.evaluate("q('[data-a=v3st][data-v=all]').click()")
        await asyncio.sleep(0.2)
        assert "Gartenlicht ruht" in await pg.evaluate(f"{ROOT}.querySelector('#ovleft').innerText")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
    # alter Wert „aktiv jetzt“ (act) wird als „heizt / an jetzt“ gezeigt
    pg = await _open(server)
    try:
        await _v3(pg, snap, {"ui": "v3", "v3St": "act"})
        t = await pg.evaluate(f"{ROOT}.querySelector('.v3sum').innerText")
        assert "heizt / an jetzt" in t, t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


# ------------------------------------------------------------------ Grenzen: v1 unverändert, v2/v3 nur bei Bedarf
pw = pytest.importorskip("playwright.async_api")
CARD = Path(__file__).parent.parent / "custom_components" / "home_rhythm" / "www" / "home-rhythm-card.js"


@pytest.fixture
async def card(tmp_path):
    html = tmp_path / "p.html"
    html.write_text("<!doctype html><meta charset='utf-8'><script>customElements.define('ha-icon', class extends HTMLElement {});"
                    "localStorage.setItem('home_rhythm_prefs', JSON.stringify({ ui: 'v1' }));</script><script>"
                    + CARD.read_text(encoding="utf-8") + "</script><body><home-rhythm-card id='c'></home-rhythm-card></body>", encoding="utf-8")
    async with pw.async_playwright() as p:
        try:
            browser = await p.chromium.launch()
        except Exception as err:  # noqa: BLE001 – Browser nicht installiert
            pytest.skip(f"Chromium nicht verfügbar: {err}")
        pg = await browser.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.goto(html.as_uri())
        pg.errors = errors
        yield pg
        await browser.close()


async def test_limits_compact_v2(card):
    r = await card.evaluate("""() => {
      const el = document.getElementById('c');
      el._data = { now: '2026-11-30T21:00:00+01:00' };
      const none = { ref: 'sunset', offset: -60 }, set = { ref: 'sunset', offset: -60, earliest: '16:00' };
      el._fedit = { flow: { simple: {} }, preview: null };
      el._simObj = () => set;
      const v1 = el._limHtml('rows.mf.open', none);
      el._fedit.v2 = true;
      const empty = el._limHtml('rows.mf.open', none), txt = el._limHtml('rows.mf.open', set);
      const bad = el._limHtml('rows.mf.open', { ref: 'sunset', offset: 0, earliest: '23:00', latest: '18:00' });
      el._fedit.limOpen = ['rows.mf.open'];
      const open = el._limHtml('rows.mf.open', set);
      return { v1, empty, txt, bad, open };
    }""")
    assert 'data-f="earliest"' in r["v1"] and "flim" not in r["v1"]                       # UI v1: Felder wie bisher
    assert 'data-a="flim"' in r["empty"] and "+ Grenze" in r["empty"] and 'data-f="earliest"' not in r["empty"]
    assert "frühestens 16:00" in r["txt"] and "ändern" in r["txt"] and 'data-f="earliest"' not in r["txt"] and "data-year" in r["txt"]
    assert 'data-f="earliest"' in r["bad"] and "liegt nach" in r["bad"]                    # Fehler → Felder offen
    assert 'data-f="earliest"' in r["open"] and 'data-a="flimx"' in r["open"]
    assert card.errors == []
