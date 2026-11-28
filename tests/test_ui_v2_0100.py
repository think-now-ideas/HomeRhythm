"""0.10.0: Umschalter UI v1 / UI v2 und Haus-Ansicht von UI v2 (Karte in Chromium, Dateien über einen kleinen Webserver)."""
import asyncio
import json
from pathlib import Path

import pytest

_src = Path(__file__).parent / "test_card_0913.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_card_0913_ns"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # state-Fixture (tests/ ist kein Paket)
state = _ns["state"]
WWW = Path(__file__).parent.parent / "custom_components" / "home_rhythm" / "www"
pw = pytest.importorskip("playwright.async_api")

PAGE = """<!doctype html><html><head><meta charset="utf-8"><style>
html { --primary-color:#03a9f4; --card-background-color:#fff; --primary-text-color:#212121; --secondary-text-color:#727272; --divider-color:#e0e0e0; }
body { margin:0; }</style><script>customElements.define("ha-icon", class extends HTMLElement {});%PREF%</script>
<script src="home-rhythm-card.js"></script></head><body><div id="sec" style="width:%W%px"></div>
<script>
window.CALLS = {};
window.makeHass = (state) => ({ user: { is_admin: false }, states: {}, callService: async () => {},
  connection: {
    sendMessagePromise: async (m) => { CALLS[m.type] = (CALLS[m.type] || 0) + 1; return m.type === "home_rhythm/state" ? JSON.parse(JSON.stringify(state)) : {}; },
    subscribeMessage: async () => () => {}, subscribeEvents: async () => () => {} } });
window.addCard = (state, cfg) => { const el = document.createElement("home-rhythm-card"); el.setConfig(cfg || {}); el.id = "c"; document.getElementById("sec").appendChild(el); el.hass = makeHass(state); };
window.txt = () => document.getElementById("c").shadowRoot.getElementById("main").innerText.replace(/\\s+/g, " ").trim();
window.q = (sel) => document.getElementById("c").shadowRoot.querySelector(sel);
</script></body></html>"""


@pytest.fixture
def server():
    """Statische Dateien wie in HA: Karte + home-rhythm-v2.js nebeneinander unter http:// (dynamischer Import braucht
    http://). Kein echter Webserver (Sockets sind in den HA-Tests gesperrt) – Playwright beantwortet die Anfragen selbst."""
    files = {f: (WWW / f).read_text(encoding="utf-8") for f in ("home-rhythm-card.js", "home-rhythm-v2.js")}
    return files, "http://hr.test"


async def _open(server, pref=None, width=1000):
    files, base = server
    page = PAGE.replace("%PREF%", f"localStorage.setItem('home_rhythm_prefs', JSON.stringify({json.dumps(pref)}));" if pref else "localStorage.clear();").replace("%W%", str(width))
    p = await pw.async_playwright().start()
    try:
        browser = await p.chromium.launch()
    except Exception as err:  # noqa: BLE001 – Browser nicht installiert
        await p.stop()
        pytest.skip(f"Chromium nicht verfügbar: {err}")
    pg = await browser.new_page(viewport={"width": width + 40, "height": 900})
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))

    async def answer(route):
        name = route.request.url.split("?")[0].rsplit("/", 1)[-1]
        if name == "p.html":
            await route.fulfill(status=200, content_type="text/html", body=page)
        elif name in files:
            await route.fulfill(status=200, content_type="application/javascript", body=files[name])
        else:
            await route.fulfill(status=404, body="")
    await pg.route(f"{base}/**", answer)
    await pg.goto(f"{base}/p.html")
    pg._pw, pg._browser = p, browser
    return pg


async def _close(pg):
    await pg._browser.close()
    await pg._pw.stop()


async def _until(pg, text, tries=40):
    for _ in range(tries):
        t = await pg.evaluate("txt()")
        if text in t:
            return t
        await asyncio.sleep(0.1)
    return await pg.evaluate("txt()")


async def test_v2_default_house(state, server):
    """Ohne Einstellung startet UI v2 mit Haus, Kacheln und den Räumen; Symbol öffnet das Bedien-Fenster."""
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate("(s) => addCard(s)", snap)
        t = await _until(pg, "Als Nächstes")
        assert "Haus" in t and "Räume" in t and "Abläufe" in t and "Einrichtung" in t
        assert "Küche" in t and "Bad 2" in t
        assert "UI v1" in t and "UI v2" in t
        assert await pg.evaluate("!!q('.v2 .tiles .tile')")
        # Bad hat ein nicht erreichbares Thermostat → genau ein Etikett, als Wort
        assert "nicht erreichbar" in t
        # Meldungen statt Zähler
        assert await pg.evaluate("!!q('.mel')")
        await pg.evaluate("q('.mel').click()")
        t = await _until(pg, "JETZT HANDELN")
        assert "ANSEHEN" in t
        # Zeilen-Ansicht, gemerkt
        await pg.evaluate("q('[data-a=v2lay][data-v=rows]').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("!!q('.v2 .rows .rv')")
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v2Lay") == "rows"
        # Symbol = Bedien-Fenster (wie UI v1)
        await pg.evaluate("q('.v2 .cico').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("q('#qdlg').open")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v2_switch_to_v1_and_back(state, server):
    """Umschalter: UI v1 zeigt die bisherigen Reiter; die Wahl wird gemerkt; zurück zu UI v2."""
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate("(s) => addCard(s)", snap)
        await _until(pg, "Als Nächstes")
        await pg.evaluate("q('[data-a=uiset][data-v=v1]').click()")
        t = await _until(pg, "Heizung & Klima")
        assert "Funk" in t and "Geräte" in t
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).ui") == "v1"
        await pg.evaluate("q('[data-a=uiset][data-v=v2]').click()")
        t = await _until(pg, "Als Nächstes")
        assert "Haus" in t
        # UI v1 rechnet in der Übersicht mit day_states, die diese Testseite nur als {} liefert (wie in test_card_0917)
        assert not [e for e in pg.errors if "reading '" not in e], pg.errors
    finally:
        await _close(pg)


async def test_v2_card_option_and_roomcards(state, server):
    """Karten-Option ui: v1 gilt, solange am Gerät nichts gewählt ist; Raumkarten bleiben vorerst UI v1."""
    snap, a = state
    pg = await _open(server)
    try:
        await pg.evaluate("(s) => addCard(s, { ui: 'v1' })", snap)
        t = await _until(pg, "Heizung & Klima")
        assert "Als Nächstes" not in t
    finally:
        await _close(pg)
    pg = await _open(server)
    try:
        await pg.evaluate("([s, area]) => addCard(s, { area, layout: 'knopf' })", [snap, a["kueche"]])
        t = await _until(pg, "Küche")
        assert "Küche" in t and "UI v2" not in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v2_narrow(state, server):
    """Handybreite: Reiter in voller Breite, keine Fehler."""
    snap, _a = state
    pg = await _open(server, width=380)
    try:
        await pg.evaluate("(s) => addCard(s)", snap)
        await _until(pg, "Als Nächstes")
        assert await pg.evaluate("!!q('.v2.narrow')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
