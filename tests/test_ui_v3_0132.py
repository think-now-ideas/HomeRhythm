"""0.13.2 UI v3: Ablauf-Zeilen zeigen Ist | Soll wie die Räume.

Ist = echter Zustand der Geräte (aus hass.states), Soll = was der Plan jetzt will. Weicht Ist ab, wird es orange (✋ von Hand)
bzw. lila (🤖 Automation – Kontext mit parent_id); das eigene Symbol bekommt Ring und Plakette. Reine Anzeige.
"""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v3_0131.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v3_ns_0132"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Testdaten (tests/ ist kein Paket)
state, server, _open, _close, _snap, _v3 = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_snap"], _ns["_v3"]

SET = """([states]) => { const c = document.getElementById('c'); c._hass = { ...c._hass, states: { ...c._hass.states, ...states } }; c._render(); }"""
ROW = "(k) => { const r = q(`[data-a=v3open][data-v=\"${k}\"]`); const n = r.querySelectorAll('.num');" \
      " return { ist: n[0].childNodes[0].textContent.trim(), istCls: n[0].className, soll: n[1].childNodes[0].textContent.trim()," \
      " fx: r.querySelector('.fx2 small').textContent, bdg: (r.querySelector('.v3bdg') || {}).textContent || '', ring: !!r.querySelector('.v3ring')," \
      " off: r.querySelector('.v3fi').classList.contains('isoff') }; }"


def _st(state, parent=None, at="2026-11-29T15:02:00+01:00", **attr):
    return {"state": state, "attributes": attr, "last_changed": at, "context": {"id": "x", "parent_id": parent, "user_id": None}}


async def test_v3_flow_row_ist_soll_and_hand(state, server):
    pg = await _open(server, width=1280)
    try:
        await _v3(pg, _snap(state[0]))
        await asyncio.sleep(0.3)
        r = await pg.evaluate(ROW, "f:f2")
        assert r["soll"] in ("an", "aus"), r
        want_on = r["soll"] == "an"
        # wie geplant → keine Markierung
        await pg.evaluate(SET, [{"light.flur": _st("on" if want_on else "off")}])
        r = await pg.evaluate(ROW, "f:f2")
        assert r["ist"] == r["soll"] and "v3ist-h" not in r["istCls"] and r["bdg"] == "", r
        assert r["ring"] == want_on and r["off"] == (not want_on), r
        # von Hand anders → orange, ✋, „von Hand seit“
        await pg.evaluate(SET, [{"light.flur": _st("off" if want_on else "on")}])
        r = await pg.evaluate(ROW, "f:f2")
        assert r["ist"] != r["soll"] and "v3ist-h" in r["istCls"] and r["bdg"] == "✋" and "von Hand seit" in r["fx"], r
        # Automation → lila, 🤖
        await pg.evaluate(SET, [{"light.flur": _st("off" if want_on else "on", parent="p1")}])
        r = await pg.evaluate(ROW, "f:f2")
        assert "v3ist-a" in r["istCls"] and r["bdg"] == "🤖" and "Automation" in r["fx"], r
        # aufgeklappt: Gerät mit Zustand, Hinweis „nach Plan wäre jetzt …“, „Jetzt wie geplant“
        await pg.evaluate("q('[data-a=v3open][data-v=\"f:f2\"]').click()")
        await asyncio.sleep(0.3)
        t = await pg.evaluate("q('.v3exp').innerText")
        assert "nach Plan wäre jetzt" in t and "Flur ·" in t and "Jetzt wie geplant" in t, t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_flow_row_partial_position_unavailable(state, server):
    pg = await _open(server, width=1280)
    try:
        await _v3(pg, _snap(state[0]))
        await asyncio.sleep(0.3)
        await pg.evaluate(SET, [{"cover.rollladen_sued_1": _st("open", current_position=40), "cover.rollladen_sued_2": _st("open", current_position=40)}])
        r = await pg.evaluate(ROW, "f:f1")
        if r["soll"] == "offen":
            assert r["ist"] == "40 %" and r["bdg"] == "", r
        await pg.evaluate(SET, [{"cover.rollladen_sued_1": _st("open"), "cover.rollladen_sued_2": _st("unavailable")}])
        r = await pg.evaluate(ROW, "f:f1")
        assert r["ist"] == "1/2 offen", r
        if r["soll"] == "offen":
            assert r["bdg"] == "⚠️" and "1 nicht erreichbar" in r["fx"], r
        # pausierter Ablauf: Soll „–“, keine Markierung, echter Zustand trotzdem sichtbar
        await pg.evaluate(SET, [{"switch.tv": _st("on")}])
        r = await pg.evaluate(ROW, "f:f9")
        assert r["soll"] == "–" and r["ist"] == "an" and r["bdg"] == "", r
        # Reaktion: wartet | –
        n = await pg.evaluate("[...q('[data-a=v3open][data-v=\"f:f3\"]').querySelectorAll('.num')].map((x) => x.childNodes[0].textContent.trim())")
        assert n == ["wartet", "–"], n
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
