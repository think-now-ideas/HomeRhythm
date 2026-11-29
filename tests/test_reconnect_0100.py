"""0.10.0: Nach einer Unterbrechung (App aus dem Hintergrund) nie „[object Object]“ – Daten stehen lassen, selbst neu laden."""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_ns_rc"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
state, server, _open, _close, _until = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"]

# Testseite: home_rhythm/state lässt sich per window.FAIL scheitern lassen (wie bei abgerissener Verbindung: Objekt ohne message)
PAGE = """([s, ui]) => {
  localStorage.setItem("home_rhythm_prefs", JSON.stringify({ ui }));
  window.FAIL = 0; window.CALLS = 0;
  window.makeHass = (state) => ({ user: { is_admin: true }, states: {}, callService: async () => {},
    connection: {
      addEventListener: (ev, cb) => { if (ev === "ready") window.READY = cb; },
      sendMessagePromise: async (m) => {
        if (m.type === "home_rhythm/state") { window.CALLS++; if (window.FAIL > 0) { window.FAIL--; throw { code: 3 }; } return JSON.parse(JSON.stringify(state)); }
        if (m.type === "home_rhythm/day_states") return {};
        return {};
      },
      subscribeMessage: async () => () => {}, subscribeEvents: async () => () => {} } });
  addCard(s);
}"""


async def test_first_load_fails_readable_then_recovers(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate("window.FAIL = 1")
        await pg.evaluate(PAGE.replace("window.FAIL = 0;", "window.FAIL = 1;"), [snap, "v1"])
        t = await _until(pg, "wird erneut versucht")
        assert "[object Object]" not in t and "Verbindung zu Home Assistant unterbrochen" in t
        assert await pg.evaluate("!!window.__homeRhythmStore(document.getElementById('c')._hass)._rt")  # Neuversuch geplant
        await pg.evaluate("window.READY()")  # Verbindung wieder da
        t = await _until(pg, "Übersicht")
        assert "wird erneut versucht" not in t
    finally:
        await _close(pg)


async def test_short_outage_keeps_data(state, server):
    for ui in ("v1", "v2"):
        snap, _a = state
        pg = await _open(server)
        try:
            await pg.evaluate(PAGE, [snap, ui])
            await _until(pg, "Wochenplan")
            await pg.evaluate("window.FAIL = 1; window.__homeRhythmStore(document.getElementById('c')._hass).fetch()")
            await asyncio.sleep(0.5)
            t = await pg.evaluate("document.getElementById('c').shadowRoot.getElementById('main').innerText")
            assert "Wochenplan" in t and "[object Object]" not in t and "erneut versucht" not in t
        finally:
            await _close(pg)


