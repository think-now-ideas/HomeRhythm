"""0.10.0: UI v2 – Raum-Seite (Liste, Zeitband gestern–morgen, Reiter Plan mit gesammeltem Speichern)."""
import asyncio
import json
from pathlib import Path

import pytest

_src = Path(__file__).parent / "test_ui_v2_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_0100_ns"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures und Hilfen (tests/ ist kein Paket)
state, server, _open, _close, _until = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"]

# Testseite antwortet auf day_states (alle Räume: Komfort 21 °) und auf den HA-Verlauf (1 h heizen) und merkt sich alle Befehle.
MOCK = """(s) => {
  window.SENT = [];
  window.makeHass = (state) => ({ user: { is_admin: true }, states: {}, callService: async () => {},
    connection: {
      sendMessagePromise: async (m) => {
        SENT.push(JSON.parse(JSON.stringify(m)));
        if (m.type === "home_rhythm/state") return JSON.parse(JSON.stringify(state));
        if (m.type === "home_rhythm/day_states") {
          const rooms = state.rooms.filter((r) => (r.climates || []).length).map((r) => ({ id: r.id, name: r.name }));
          return { rooms, flows: [], slots: Array.from({ length: 96 }, (_, q) => ({ r: rooms.map(() => [q < 28 ? "nacht" : "komfort", q < 28 ? 17 : 21, "heat", null, null, null, false]), f: [] })) };
        }
        if (m.type === "home_rhythm/timeline") {  // 0.10.1: zwei erledigt, zwei kommen noch
          return { today: true, now: 600, events: [
            { minute: 390, cat: "heat", icon: "🔥", title: "Küche", text: "→ Komfort 21 °C" },
            { minute: 420, cat: "cover", icon: "⏰", title: "Rollläden", text: "öffnen · 2 Geräte", flow: "f1" },
            { minute: 1000, cat: "cover", icon: "⏰", title: "Rollläden", text: "schließen · 2 Geräte", flow: "f1" },
            { minute: 1350, cat: "heat", icon: "🔥", title: "Heizung · 3 Räume", text: "→ Nacht 17 °C" }] };
        }
        if (m.type === "recorder/statistics_during_period") {  // je 5 Min. 0,05 m³ ab gestern 0 Uhr
          const out = [], a = Date.parse(m.start_time), b = Date.parse(m.end_time);
          for (let t = a; t < b; t += 300000) out.push({ start: t, end: t + 300000, change: 0.05 });
          return { [m.statistic_ids[0]]: out };
        }
        if (m.type === "history/history_during_period") {
          const end = Date.parse(m.end_time) / 1000, out = {};
          for (const e of m.entity_ids) out[e] = [
            { s: "heat", a: { current_temperature: 19.0, hvac_action: "idle" }, lu: end - 7200 },
            { s: "heat", a: { current_temperature: 19.5, hvac_action: "heating" }, lu: end - 5400 },
            { s: "heat", a: { current_temperature: 20.5, hvac_action: "idle" }, lu: end - 1800 }];
          return out;
        }
        return {};
      },
      subscribeMessage: async () => () => {}, subscribeEvents: async () => () => {} } });
  addCard(s);
}"""


async def _rooms(pg, snap):
    await pg.evaluate(MOCK, snap)
    await _until(pg, "▦ Kacheln")
    await pg.evaluate("q('[data-a=v2tab][data-v=rooms]').click()")
    return await _until(pg, "Bedienen")


async def test_room_page_band_and_history(state, server):
    """Räume: Liste, Kopf, Zeitband aus day_states (3 Tage) und Verlauf, geheizte Stunden, Reiter."""
    snap, _a = state
    pg = await _open(server)
    try:
        t = await _rooms(pg, snap)
        assert "Küche" in t and "Bad 2" in t and "Gestern bis morgen" in t
        assert "Plan" in t and "Regeln" in t and "Geräte" in t and "Mehr" in t
        t = await _until(pg, "geheizt 1,0 h")
        assert "geheizt 1,0 h" in t
        sent = await pg.evaluate("SENT")
        days = {m["date"] for m in sent if m["type"] == "home_rhythm/day_states"}
        assert len(days) == 3  # gestern, heute, morgen
        hist = [m for m in sent if m["type"] == "history/history_during_period"]
        assert hist and hist[0]["no_attributes"] is False and hist[0]["entity_ids"]
        assert await pg.evaluate("q('.v2 .band svg').querySelectorAll('rect[data-a=v2seg]').length") >= 2
        assert await pg.evaluate("!!q('.v2 .band svg polyline')")  # Ist-Linie
        # Abschnitt im Band antippen → Erklärung mit Sprung in den Plan
        await pg.evaluate("q('rect[data-a=v2seg]').dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))")
        t = await _until(pg, "Im Plan ändern")
        assert "Im Plan ändern" in t
        # anderer Raum aus der Liste
        await pg.evaluate("[...document.getElementById('c').shadowRoot.querySelectorAll('.rlist button')].find((b) => b.innerText.includes('Bad 2')).click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("q('.v2 .rhead h2').innerText") == "Bad 2"
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_room_plan_edit_and_save(state, server):
    """Plan: Stufe wärmer, Abschnitt ändern, neuer Abschnitt in einer Lücke → erst „Geändert“, dann ein room/save."""
    snap, _a = state
    pg = await _open(server)
    try:
        await _rooms(pg, snap)
        name = await pg.evaluate("q('.v2 .rhead h2').innerText")
        room = next(r for r in snap["rooms"] if r["name"] == name)
        assert await pg.evaluate("!q('.v2 .save')")
        await pg.evaluate("q('[data-a=v2lvl][data-v=\"komfort:0.5\"]').click()")
        t = await _until(pg, "Geändert")
        assert f"{room['levels']['komfort'] + 0.5:.1f}".replace(".", ",") in t
        # ersten Abschnitt Mo–Fr wählen und Beginn ändern
        await pg.evaluate("q('[data-a=v2sel][data-v=\"wd:0\"]').click()")
        await _until(pg, "Abschnitt löschen")
        await pg.evaluate("""() => { const i = q('input[data-a=v2segf][data-k="0"]'); i.value = '05:15'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        # gestrichelt im Band
        assert await pg.evaluate("!!q('.v2 .band svg rect[stroke-dasharray]')")
        await pg.evaluate("q('[data-a=v2sel][data-v=\"\"]').click()")
        await pg.evaluate("q('[data-a=v2save]').click()")
        await asyncio.sleep(0.4)
        saves = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/room/save"]
        assert len(saves) == 1
        r = saves[0]["room"]
        assert r["id"] == room["id"] and r["levels"]["komfort"] == room["levels"]["komfort"] + 0.5
        assert r["schedule"]["wd"][0][0] == "05:15"
        assert "result" not in r and "climates" not in r  # nur Einstellungen, keine Zustandsdaten
        assert await pg.evaluate("!q('.v2 .save')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_room_plan_gap_copy_and_undo(state, server):
    """Lücke antippen legt einen Abschnitt an; „wie Mo–Fr“ verknüpft (zieht mit); Verwerfen stellt alles zurück."""
    snap, _a = state
    pg = await _open(server)
    try:
        await _rooms(pg, snap)
        before = await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.pdt .wb button:not(.gap)').length")
        if await pg.evaluate("!!q('[data-a=v2gap]')"):  # nur wenn der Plan Lücken hat
            await pg.evaluate("q('[data-a=v2gap]').click()")
            await _until(pg, "Abschnitt löschen")
            assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.pdt .wb button:not(.gap)').length") == before + 1
        await pg.evaluate("(() => { const x = q('select[data-a=v2like][data-v=sa]'); x.value = 'wd'; x.dispatchEvent(new Event('change', { bubbles: true })); })()")
        await asyncio.sleep(0.2)
        same = await pg.evaluate("(() => { const r = document.getElementById('c')._editor.room; return JSON.stringify(r.schedule.sa) === JSON.stringify(r.schedule.wd) && r.schedule_like.sa === 'wd'; })()")
        assert same
        # verknüpfter Tag: Abschnitte nicht einzeln wählbar, Mo–Fr ändern zieht Samstag mit
        assert await pg.evaluate("!q('[data-a=v2sel][data-v^=\"sa:\"]') && !!q('[data-a=v2linked][data-v=sa]')")
        await pg.evaluate("q('[data-a=v2sel][data-v=\"wd:0\"]').click()")
        await pg.evaluate("""() => { const i = q('input[data-a=v2segf][data-k="0"]'); i.value = '04:45'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("document.getElementById('c')._editor.room.schedule.sa[0][0]") == "04:45"
        # „Geändert“ zählt nur echte Unterschiede: eine Stufe ändern
        await pg.evaluate("q('[data-a=v2lvl][data-v=\"nacht:-0.5\"]').click()")
        t = await _until(pg, "Geändert")
        assert "Geändert" in t
        await pg.evaluate("q('[data-a=v2undo]').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("!q('.v2 .save')")
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.pdt .wb button:not(.gap)').length") == before
        assert not [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/room/save"]
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_room_narrow(state, server):
    """Handy: keine Raumliste, „‹ Haus“ führt zurück, Band für ±12 Stunden."""
    snap, _a = state
    pg = await _open(server, width=380)
    try:
        t = await _rooms(pg, snap)
        assert "Letzte und nächste 12 Stunden" in t
        assert await pg.evaluate("getComputedStyle(q('.v2 .rlist')).display") == "none"
        await pg.evaluate("q('.rhead [data-a=v2tab][data-v=house]').click()")
        await _until(pg, "▦ Kacheln")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_room_settings_tabs(state, server):
    """Reiter Regeln, Geräte, Mehr nutzen die Editor-Teile aus UI v1; Änderungen landen gesammelt im selben room/save."""
    snap, _a = state
    pg = await _open(server)
    try:
        await _rooms(pg, snap)
        await pg.evaluate("q('[data-a=v2rtab][data-v=rules]').click()")
        t = await _until(pg, "Raumregeln")
        assert "Hand-Änderung" in t and "Party-Raum" in t
        await pg.evaluate("q('[data-a=addrule]').click()")
        await _until(pg, "Geändert")
        await pg.evaluate("q('[data-a=v2rtab][data-v=dev]').click()")
        t = await _until(pg, "Thermostate")
        assert "Better Thermostat" in t and "Bedienteile" in t and "Luftfeuchte" in t
        await pg.evaluate("q('[data-a=v2rtab][data-v=more]').click()")
        t = await _until(pg, "Von außen geändert")
        assert "Funk" in t and "HomeRhythm steuert diesen Raum" in t and "Raum entfernen" in t
        await pg.evaluate("""() => { const i = q('input[data-a=field][data-f=name]'); i.value = 'Küche neu'; i.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=v2save]').click()")
        await asyncio.sleep(0.4)
        saves = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/room/save"]
        assert len(saves) == 1
        r = saves[0]["room"]
        assert r["name"] == "Küche neu" and len(r["rules"]) == 1
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_house_modes_and_preview(state, server):
    """Haus: „Modi ▾“ zeigt die Hausmodi; „🕐 Vorschau“ rechnet mit day_states + angenommen; Zuklappen = zurück auf jetzt."""
    snap, _a = state
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        await _until(pg, "▦ Kacheln")
        await pg.evaluate("q('[data-a=v2modes]').click()")
        t = await _until(pg, "Ereignis")
        assert "Jahreszeit" in t and "Anlass" in t
        await pg.evaluate("q('[data-a=v2prev]').click()")
        await _until(pg, "Angenommen")
        await pg.evaluate("q('[data-a=tlstep][data-v=\"60\"]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=assume][data-k=holiday][data-v=\"1\"]').click()")
        t = await _until(pg, "Feiertag – Sonntagsplan (angenommen)")
        assert "(Vorschau)" in t and "heizen voraussichtlich" in t
        sent = await pg.evaluate("SENT")
        assert any(m["type"] == "home_rhythm/day_states" and (m.get("assume") or {}).get("holiday") == "1" for m in sent)
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.mini s.pv').length") > 0
        await pg.evaluate("q('[data-a=v2prev]').click()")
        t = await _until(pg, "▦ Kacheln")
        assert "(angenommen)" not in t and await pg.evaluate("!q('.v2 .house .tag.v')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_gas_facts(state, server):
    """Gas-Sensor gewählt: Kopf zeigt Gas heute/gestern aus der HA-Statistik, Balken je 2 Stunden, Anteil im Raum."""
    snap, _a = state
    snap = json.loads(json.dumps(snap))
    snap.setdefault("energy", {})["gas"] = {"heating": {"entity_id": "sensor.gas_heute", "name": "Gas", "unit": "m³", "problem": None}, "water": None, "kwh_per_m3": 10}
    snap["energy"]["gas_ct"] = 10
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        t = await _until(pg, "Gas heute")
        assert "gestern" in t and "14,4 m³" in t  # 24 h × 12 × 0,05 m³
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.gbars i').length") >= 12
        sent = [m for m in await pg.evaluate("SENT") if m["type"] == "recorder/statistics_during_period"]
        assert sent and sent[0]["period"] == "5minute" and sent[0]["types"] == ["change"]
        await pg.evaluate("q('[data-a=v2tab][data-v=rooms]').click()")
        t = await _until(pg, "des Hauses")
        assert "Gas heute ≈" in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_gas_sensor_problem(state, server):
    """Sensor ohne Zustandsklasse: keine Zahlen, sondern „Sensor prüfen ⚠“."""
    snap, _a = state
    snap = json.loads(json.dumps(snap))
    snap.setdefault("energy", {})["gas"] = {"heating": {"entity_id": "sensor.gas", "name": "Gas", "unit": "m³", "problem": "keine Zustandsklasse"}, "water": None, "kwh_per_m3": 10}
    pg = await _open(server)
    try:
        await pg.evaluate(MOCK, snap)
        t = await _until(pg, "Sensor prüfen")
        assert "Gas heute" not in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
