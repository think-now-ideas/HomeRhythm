"""0.15.0 UI v3: Heizplan (Wochenplan / Nächste 7 Tage), einklappbar, Feiertag/Urlaub bearbeiten, hausweiter Standard."""
import asyncio
import json
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v3_0131.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v3_0131_ns_0150"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
state, server, _open, _close, _until, _sent = (_ns[k] for k in ("state", "server", "_open", "_close", "_until", "_sent"))

NOW = "2026-12-24T13:15:00+01:00"
NEXT = [{"date": f"2026-12-{d}", "today": d == 24, "kind": k, "why": w, "holiday": h, "slots": [s] * 96} for d, k, w, h, s in (
    (24, "wd", None, None, "komfort"), (25, "hol", None, "1. <b>Weihnachtstag", "absenkung"), (26, "sa", None, "2. Weihnachtstag", "absenkung"),
    (27, "so", None, None, "absenkung"), (28, "away", "Urlaub unterwegs", None, "urlaub"), (29, "away", "Urlaub unterwegs", None, "urlaub"), (30, "wd", None, None, "komfort"))]
MOCK = _ns["MOCK2"].replace('if (m.type === "home_rhythm/day_states")', f'if (m.type === "home_rhythm/preview") return {{ days: [], next: {json.dumps(NEXT)} }};\n        if (m.type === "home_rhythm/day_states")', 1)


async def _start(pg, snap):
    snap = json.loads(json.dumps(snap))
    snap["now"] = NOW
    snap["modes"].update({"holiday_as": "so", "vacation_as": "so", "xmas_eve": False, "new_years_eve": False})
    r = next(r for r in snap["rooms"] if r.get("climates"))
    r["schedule"] = {"wd": [["07:00", "18:00", "komfort"]], "sa": [], "so": []}
    r["default_level"] = "absenkung"
    r.pop("special_like", None)  # Raum aus einer älteren Version
    assert "home_rhythm/preview" in MOCK
    await pg.evaluate("(p) => localStorage.setItem('home_rhythm_prefs', JSON.stringify(p))", {"ui": "v3"})
    await pg.evaluate(MOCK, _ns["_snap"](snap))
    await _until(pg, "Ansicht")
    await pg.evaluate(f"q('[data-a=v3open][data-v=\"r:{r['id']}\"]').click()")
    await _until(pg, "In den nächsten 7 Tagen anders")
    return r["id"]


async def _click(pg, sel):
    await pg.evaluate("(s) => q(s).click()", sel)
    await asyncio.sleep(0.25)


async def _set(pg, sel, val):
    await pg.evaluate("([s, v]) => { const x = q(s); x.value = v; x.dispatchEvent(new Event('change', { bubbles: true })); }", [sel, val])
    await asyncio.sleep(0.25)


async def test_plan_next_days_and_fold(state, server):
    pg = await _open(server, width=390)
    try:
        await _start(pg, state[0])
        t = await pg.evaluate("q('.v3exp').innerText")
        assert "Feiertag\nwie Sonntag" in t and "Urlaub Sa/So\nunverändert" in t
        assert "Fr 25.12.: 1. <b>Weihnachtstag · wie Sonntag" in t  # maskiert, kein HTML
        assert "Mo 28.12. – Di 29.12.: Urlaub unterwegs" in t
        assert await pg.evaluate("q('.hzl.td').innerText") == "Do" and await pg.evaluate("$$ = document.getElementById('c').shadowRoot.querySelectorAll('.hznow').length") == 1
        await _click(pg, ".hzseg [data-a=hzview][data-v=next]")
        t = await pg.evaluate("q('.v3exp').innerText")
        assert "Do 24.12." in t and "2. Weihnachtstag, bleibt Samstag" in t and "An besonderen Tagen" not in t
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.hzbar').length") == 7
        await _click(pg, "[data-a=hzfold][data-v=v3HzPlan]")
        await _click(pg, "[data-a=hzfold][data-v=v3HzHist]")
        t = await pg.evaluate("q('.v3exp').innerText")
        assert "Komfort ganztägig" in t and not await pg.evaluate("!!q('.hzgrid') || !!q('.v3exp .hist')")
        prefs = json.loads(await pg.evaluate("localStorage.getItem('home_rhythm_prefs')"))
        assert prefs["v3HzPlan"] is False and prefs["v3HzHist"] is False and prefs["v3HzView"] == "next"
        assert await pg.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_edit_own_holiday_plan(state, server):
    pg = await _open(server, width=1280)
    try:
        rid = await _start(pg, state[0])
        await _click(pg, f'[data-a=v3edit][data-v="r:{rid}"]')
        assert "Haus-Standard (wie Sonntag)" in await pg.evaluate("q('select[data-a=v2like][data-v=hol]').innerText")
        assert await pg.evaluate("q('[data-a=v3save]').disabled")
        await _set(pg, "select[data-a=v2like][data-v=hol]", "wd")
        assert await pg.evaluate("!!q('[data-a=v2linked][data-v=hol]')")  # blass, nicht antippbar zum Ändern
        await _set(pg, "select[data-a=v2like][data-v=hol]", "own")  # übernimmt die angezeigten Zeiten
        await _click(pg, '[data-a=v2sel][data-v="hol:0"]')
        await _set(pg, "[data-a=v2segf][data-k='0']", "09:00")
        await _click(pg, "[data-a=v3save]")
        room = (await _sent(pg, "home_rhythm/room/save"))[0]["room"]
        assert room["special_like"] == {"hol": "own", "vw": "house", "ve": "keep"}
        assert room["schedule"]["hol"] == [["09:00", "18:00", "komfort"]] and room["schedule"]["wd"] == [["07:00", "18:00", "komfort"]]
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_edit_back_to_house_is_unchanged(state, server):
    pg = await _open(server, width=1280)
    try:
        rid = await _start(pg, state[0])
        await _click(pg, f'[data-a=v3edit][data-v="r:{rid}"]')
        await _set(pg, "select[data-a=v2like][data-v=vw]", "own")
        assert not await pg.evaluate("q('[data-a=v3save]').disabled")
        await _set(pg, "select[data-a=v2like][data-v=vw]", "house")
        assert await pg.evaluate("q('[data-a=v3save]').disabled")
    finally:
        await _close(pg)


async def test_setup_house_default(state, server):
    pg = await _open(server, width=390)
    try:
        await _start(pg, state[0])
        await _click(pg, "[data-a=v3tab][data-v=setup]")
        await _set(pg, "[data-a=hzset][data-k=holiday_as]", "sa")
        await _click(pg, '[data-a=hzday][data-v="christmas_eve_holiday:1"]')
        assert await _sent(pg, "home_rhythm/days/save") == [{"type": "home_rhythm/days/save", "holiday_as": "sa"}, {"type": "home_rhythm/days/save", "christmas_eve_holiday": True}]
        assert "Alle Räume folgen" in await pg.evaluate("document.getElementById('c').shadowRoot.textContent")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
