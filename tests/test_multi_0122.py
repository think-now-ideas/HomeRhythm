"""0.12.2: einfacher Modus mit mehreren Schaltungen (Paare an … aus …) je Tagesart – neutrale Beispiele."""
from pathlib import Path

import pytest

from custom_components.home_rhythm import flows as F
from custom_components.home_rhythm import importer as I

WINTER = F.Sun(8 * 60 + 15, 16 * 60 + 20)
SUMMER = F.Sun(5 * 60, 21 * 60 + 30)

# Beispiel aus dem Wunsch: 07:00 an, 09:00 aus, Sonnenuntergang −1 Std. (frühestens 16:00) an, 23:00 aus
MF = {"like": "own", "open": {"ref": "time", "time": "07:00"}, "close": {"ref": "time", "time": "09:00"},
      "more": [{"open": {"ref": "sunset", "offset": -60, "earliest": "16:00"}, "close": {"ref": "time", "time": "23:00"}}]}


def simple(**kw):
    return {"rows": {"mf": MF, "sa": {"like": "mf"}, "so": {"like": "mf"}}, "close_per_row": True, **kw}


def events(points, raw="mf", sun=WINTER):
    return I._events_for(points, raw, raw, sun)


def test_pairs_become_points_and_follow_like():
    s = F.normalize_simple(simple(), "switch")
    assert len(s["rows"]["mf"]["more"]) == 1 and s["rows"]["sa"]["more"] == []
    pts = F.simple_points(s, "switch")
    win = events(pts)
    assert win == [(420, "on", None, None), (540, "off", None, None), (960, "on", None, None), (1380, "off", None, None)]  # frühestens 16:00 greift
    assert events(pts, "sa") == win  # „wie Mo–Fr“ übernimmt alle Schaltungen
    assert events(pts, "mf", SUMMER)[2] == (20 * 60 + 30, "on", None, None)


def test_more_without_close_per_row_keeps_common_close_for_first_pair():
    s = F.normalize_simple({**simple(close_per_row=False), "close": {"ref": "time", "time": "09:00"}}, "switch")
    assert events(F.simple_points(s, "switch")) == [(420, "on", None, None), (540, "off", None, None), (960, "on", None, None), (1380, "off", None, None)]


def test_more_validation():
    with pytest.raises(ValueError, match="Schaltung 2"):
        F.normalize_simple(simple(rows={"mf": {**MF, "more": [{"open": {"ref": "time", "time": "25:00"}}]}}), "switch")
    with pytest.raises(ValueError, match="schaltet nie"):
        F.normalize_simple(simple(rows={"mf": {**MF, "more": [{"open": {"ref": "none"}, "close": {"ref": "none"}}]}}), "switch")
    with pytest.raises(ValueError, match="höchstens"):
        F.normalize_simple(simple(rows={"mf": {**MF, "more": [{"open": {"ref": "time", "time": "18:00"}}] * (F.MAX_MORE + 1)}}), "switch")
    with pytest.raises(ValueError, match="frühestens"):
        F.normalize_simple(simple(rows={"mf": {**MF, "more": [{"open": {"ref": "sunset", "earliest": "20:00", "latest": "18:00"}}]}}), "switch")


def test_guard_respects_all_pairs():
    s = F.normalize_simple(simple(guard="22:00"), "switch")
    assert not any(p.get("guard") for p in F.simple_points(s, "switch"))  # 23:00 aus liegt nach der Absicherung
    s2 = F.normalize_simple(simple(guard="23:30"), "switch")
    g = [p for p in F.simple_points(s2, "switch") if p.get("guard")]
    assert len(g) == 1 and g[0]["time"] == "23:30"


def test_roundtrip_advanced_to_simple():
    pts = F.simple_points(F.normalize_simple(simple(), "switch"), "switch")
    back = I.to_simple(pts, "switch")
    assert back is not None and back["rows"]["mf"]["more"] and back["close_per_row"]
    again = F.simple_points(back, "switch")
    for sun in (WINTER, SUMMER):
        for raw in F.DAY_TYPES:
            assert events(again, raw, sun) == events(pts, raw, sun)


def test_unpairable_stays_advanced():
    pts = [{"days": "daily", "ref": "time", "time": t, "action": a} for t, a in (("07:00", "on"), ("12:00", "on"), ("22:00", "off"))]
    assert I.to_simple(pts, "switch") is None
    assert "Paaren" in I.why_not_simple(pts, "switch")


def test_cover_pairs_midday_shade():
    s = F.normalize_simple({"rows": {"mf": {"like": "own", "open": {"ref": "time", "time": "07:00"}, "close": {"ref": "time", "time": "12:00"},
                                              "more": [{"open": {"ref": "time", "time": "15:00", "position": 40}, "close": {"ref": "sunset", "offset": 0}}]}},
                            "close_per_row": True}, "cover")
    ev = events(F.simple_points(s, "cover"))
    assert ev == [(420, "open", None, None), (720, "close", None, None), (900, "position", 40, None), (980, "close", None, None)]


# ------------------------------------------------------------------ Karte: Editor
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
        except Exception as err:  # noqa: BLE001
            pytest.skip(f"Chromium nicht verfügbar: {err}")
        pg = await browser.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.goto(html.as_uri())
        pg.errors = errors
        yield pg
        await browser.close()


async def test_card_simple_pairs(card):
    r = await card.evaluate("""() => {
      const el = document.getElementById('c');
      el._data = { now: '2026-11-30T11:00:00+01:00', flows: { meta: { simple_rows: { mf: 'Mo–Fr', sa: 'Samstag', so: 'Sonntag' },
        simple_like: { mf: ['own'], sa: ['own', 'mf'], so: ['own', 'mf', 'sa'] }, simple_like_names: { own: 'eigene Zeiten', mf: 'wie Mo–Fr' } } } };
      el._editHasLights = () => false;
      const f = { kind: 'switch', mode: 'simple', simple: null };
      el._fedit = { flow: f, preview: { sun: [{ rise: 495, set: 980 }] } };
      el._todayIdx = () => 0;
      const h0 = el._simpleHtml(f);
      // „+ weitere Schaltung“ wie ein Klick: gemeinsames Ausschalten wird je Tagesart
      const s = f.simple, r = s.rows.mf;
      s.close_per_row = true; for (const k of Object.keys(s.rows)) s.rows[k].close = JSON.parse(JSON.stringify(s.close));
      r.open = { ref: 'time', time: '07:00' }; r.close = { ref: 'time', time: '09:00' };
      r.more = [{ open: { ref: 'sunset', offset: -60, earliest: '16:00' }, close: { ref: 'time', time: '23:00' } }];
      const h1 = el._simpleHtml(f);
      r.more.push({ open: { ref: 'time', time: '08:00' }, close: { ref: 'time', time: '10:00' } });
      const h2 = el._simpleHtml(f);
      const sum = el._foldSummaries({ ...f, devices: [] }).times;
      return { h0, h1, h2, sum };
    }""")
    assert 'data-a="fsmadd" data-v="mf"' in r["h0"] and "+ weitere Schaltung (an … aus …)" in r["h0"] and "1. Schaltung" not in r["h0"]
    assert "1. Schaltung" in r["h1"] and "2. Schaltung" in r["h1"] and 'data-a="fsmdel" data-v="mf" data-i="0"' in r["h1"]
    assert 'data-p="rows.mf.more.0.open"' in r["h1"] and 'data-f="earliest"' in r["h1"] and 'value="16:00"' in r["h1"]
    assert "disabled" in r["h1"].split("je Tagesart unterschiedlich")[0].split("<label")[-1]  # Haken gesperrt bei mehreren Schaltungen
    assert "überschneiden" not in r["h1"] and "überschneiden sich heute" in r["h2"]
    assert "Mo–Fr 3 Schaltungen" in r["sum"]
    assert card.errors == []
