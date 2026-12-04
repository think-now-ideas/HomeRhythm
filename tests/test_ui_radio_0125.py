"""0.12.5: Reiter „Funk“ in UI v2/v3 (Einrichtung → Geräte & Funk): Zeitraum, Satz, Grafik A/B, Tabelle, Marken."""
import asyncio
import json
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns_radio"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Hilfen, MOCK (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]

# Funk-Rohdaten wie home_rhythm/radio/range: je Thermostat Stundenzähler und Ereignisse; „Kü<b>che“ prüft das Maskieren
RADIO = """
        if (m.type === "home_rhythm/radio/range") {
          const now = Date.parse(state.now), p = (n) => String(n).padStart(2, "0");
          const key = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}`; };
          const ents = [];
          state.rooms.forEach((r, ri) => (r.climates || []).forEach((c, ci) => {
            const b = {};
            for (let h = 0; h < 30; h++) b[key(now - h * 3600e3)] = { ok: h % 6 === 0 ? 1 : 0, late: h === 5 && ri === 0 ? 1 : 0, lost: h === 9 && ri === 0 ? 1 : 0, dmax: h === 5 ? 900 : 20, off: 0, offs: 0, rv: ri === 0 ? 2 : 0, rvok: ri === 0 ? (h === 3 ? 1 : 2) : 0 };
            b[key(now - 2 * 3600e3)].off = 1; b[key(now - 2 * 3600e3)].offs = 840;
            ents.push({ entity_id: c.entity_id, name: ri === 0 ? "Heizung Kü<b>che" : c.name, room: r.name, room_id: r.id, fritz: false, room_value: ri === 0, limit: 300,
              last_seen: new Date(now - 600e3).toISOString(), offline: false, b,
              ev: ri === 0 ? [{ k: "late", s: new Date(now - 5 * 3600e3).toISOString(), e: new Date(now - 5 * 3600e3 + 900e3).toISOString(), want: "21 °C", tries: 3 },
                              { k: "off", s: new Date(now - 2 * 3600e3).toISOString(), e: new Date(now - 2 * 3600e3 + 840e3).toISOString() }] : [] });
          }));
          return { from: m.start, to: m.end, now: state.now, oldest: new Date(now - 30 * 86400e3).toISOString(), marks: window.MARKS || [], ents };
        }
        if (m.type === "home_rhythm/radio/mark") {
          window.MARKS = window.MARKS || [];
          if (m.do === "add") { const mk = { id: "a1b2c3d4", at: m.at || state.now, name: m.name }; MARKS.push(mk); return { mark: mk, marks: MARKS }; }
          window.MARKS = MARKS.filter((x) => x.id !== m.mark); return { mark: null, marks: MARKS };
        }
        return {};
      },"""
MOCK_RADIO = MOCK.replace("        return {};\n      },", RADIO, 1)
assert MOCK_RADIO != MOCK


async def _funk(pg, snap, ui="v2"):
    await pg.evaluate(MOCK_RADIO, snap)
    if ui == "v3":
        await _until(pg, "Einrichtung")
        await pg.evaluate("q('[data-a=v3tab][data-v=setup]').click()")
    else:
        await _until(pg, "▦ Kacheln")
        await pg.evaluate("q('[data-a=v2tab][data-v=setup]').click()")
    await _until(pg, "Geräte & Funk")
    await pg.evaluate("q('[data-a=v2stab][data-v=devs]').click()")
    await pg.evaluate("q('[data-a=v2sdev][data-v=radio]').click()")
    return await _until(pg, "Funkstreifen je Thermostat")


async def test_funk_view_ranges_graph_table(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        t = await _funk(pg, snap)
        assert "Sollwerten kamen rechtzeitig an" in t and "Alle Thermostate im Zeitraum" in t and "Marken" in t
        assert "ein Kästchen = 1 Std." in t and "Noch keine Marke" in t
        html = await pg.evaluate("document.getElementById('c').shadowRoot.innerHTML")
        assert "Kü&lt;b&gt;che" in html and "Kü<b>che" not in html  # Namen maskiert
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.fk2cells i.warn').length") > 0
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.fk2cells i.bad').length") > 0
        assert "Problem" in t and "1 nie" in t  # verlorener Sollwert → Urteil Problem
        # Zeitraum 7 Tage → 6-Std.-Kästchen, neue Abfrage mit passendem Anfang
        await pg.evaluate("q('[data-a=fk2r][data-v=\"168\"]').click()")
        t = await _until(pg, "ein Kästchen = 6 Std.")
        rq = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/radio/range"]
        from datetime import datetime
        span = datetime.fromisoformat(rq[-1]["end"].replace("Z", "+00:00")) - datetime.fromisoformat(rq[-1]["start"].replace("Z", "+00:00"))
        assert round(span.total_seconds() / 3600) == 168
        # Grafik B
        await pg.evaluate("q('[data-a=fk2v][data-v=B]').click()")
        t = await _until(pg, "Haus gesamt · eine Säule = 6 Std.")
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.fk2col').length")  in (28, 29)
        # Zeile antippen → Einzelheiten
        await pg.evaluate("q('.fk2t tbody tr[data-a=fk2sel]').click()")
        t = await _until(pg, "erst nach 15 Min. übernommen")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_marks_add_and_since_mark(state, server):
    snap, _a = state
    pg = await _open(server)
    try:
        await _funk(pg, snap)
        await pg.evaluate("q('[data-a=fk2add]').click()")
        await _until(pg, "Marke setzen")
        await pg.evaluate("""() => { const i = q('input[data-a=fk2name]'); i.value = 'Stick gewechselt'; }""")
        await pg.evaluate("q('[data-a=fk2save]').click()")
        t = await _until(pg, "seit Marke: Stick gewechselt")
        sent = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/radio/mark"]
        assert sent and sent[0]["do"] == "add" and sent[0]["name"] == "Stick gewechselt"
        assert await pg.evaluate("q('[data-a=fk2r][data-v=mark]').classList.contains('on')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_funk_v3_phone(state, server):
    snap, _a = state
    pg = await _open(server, pref={"ui": "v3"}, width=380)
    try:
        t = await _funk(pg, json.loads(json.dumps(snap)), ui="v3")
        assert "Funkstreifen" in t
        w = await pg.evaluate("() => { const r = document.getElementById('c').shadowRoot; return [...r.querySelectorAll('.fk2 .v2box')].map((b) => b.scrollWidth - b.clientWidth); }")
        assert w and max(w) <= 1, w
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
