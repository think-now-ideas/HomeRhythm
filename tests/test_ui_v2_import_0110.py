"""0.11.0: UI v2 – Assistent „Aus Automationen übernehmen“, „Heute“ mit HA-Schaltungen, Zeilen bei mittlerer Breite."""
import asyncio
import copy
import json
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_room_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_room_ns"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Hilfen, MOCK (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK"]

WEEK = [{"date": f"2027-03-0{i}", "ha": ["18:00 einschalten", "23:00 ausschalten"], "hr": ["18:00 einschalten", "23:00 ausschalten"], "same": True} for i in range(1, 8)]
SCAN = {
    "total": 6, "own": 0, "read_at": "2027-03-01T09:00:00+01:00", "changed": 0, "on_count": 6, "msgs": [],
    "proposals": [
        {"pid": "p000000000001", "type": "plan", "name": "Licht Wohnzimmer", "icon": "💡", "st": "neu", "flow_id": None, "have": None, "kind": "switch", "mode": "simple", "n": 2,
         "notes": ["„01:10 Fr“ liegt nach Mitternacht – gemeint ist der Vorabend. So übernommen."], "texts": ["täglich · 18:00 → einschalten", "täglich · 23:00 → ausschalten"],
         "olds": [{"aid": "a1", "alias": "Licht <b>an</b>", "on": True, "by_us": False, "others": []},
                  {"aid": "a2", "alias": "Alles aus", "on": True, "by_us": False, "others": [{"pid": "p000000000002", "st": "neu", "name": "Deko"}]}], "cmp": None, "since": None},
        {"pid": "p000000000002", "type": "plan", "name": "Deko", "icon": "💡", "st": "ruht", "flow_id": "f1", "have": None, "kind": "switch", "mode": "advanced", "n": 1, "notes": [],
         "texts": ["täglich · Sonnenuntergang −30 min → einschalten"], "olds": [{"aid": "a2", "alias": "Alles aus", "on": True, "by_us": False, "others": [{"pid": "p000000000001", "st": "neu", "name": "Licht Wohnzimmer"}]}],
         "cmp": {"week": WEEK}, "since": None},
        {"pid": "p000000000003", "type": "react", "name": "Bewegung Hof", "icon": "🚶", "st": "later", "flow_id": None, "have": None, "kind": None, "mode": None, "n": 0, "notes": [],
         "texts": ["Auslöser: Bewegung"], "olds": [{"aid": "a3", "alias": "Bewegung", "on": True, "by_us": False, "others": []}], "cmp": None, "since": None},
    ],
    "keep": [{"aid": "k1", "alias": "MQTT weiterleiten", "reason": "Aktion „mqtt.publish“"}],
    "heat": [{"aid": "h1", "alias": "Heizung nach Modus", "reason": "steuert die Heizung – das macht HomeRhythm selbst", "on": True}],
    "dead": [], "merge": [{"k": "join", "pids": ["p000000000001"], "title": "Licht Wohnzimmer: 2 Automationen → 1 Ablauf", "text": "…", "options": [], "key": "p000000000001", "choice": None, "names": ["Licht Wohnzimmer"]}],
}

EXTRA = """(scan) => {
  const orig = window.makeHass;
  window.makeHass = (state) => { const h = orig(state), send = h.connection.sendMessagePromise;
    h.connection.sendMessagePromise = async (m) => {
      if (m.type === "home_rhythm/ha_import/scan") { SENT.push(m); return JSON.parse(JSON.stringify(scan)); }
      if (m.type === "home_rhythm/ha_import/act") { SENT.push(m); const r = JSON.parse(JSON.stringify(scan)); const p = r.proposals.find((x) => x.pid === m.pid); if (p && m.do === "create") { p.st = "ruht"; p.flow_id = "f9"; } return r; }
      return send(m); };
    return h; };
}"""


def _snap(snap):
    s = copy.deepcopy(snap)
    s["ha_import"] = {"open": 1, "msgs": [], "today": [{"minute": 1080, "name": "Licht Wohnzimmer", "text": "einschalten · 2 Geräte", "kind": "switch", "pid": "p000000000001"}]}
    return s


async def _start(pg, snap):
    await pg.evaluate("window.__addCard = window.addCard; window.addCard = () => {}")
    await pg.evaluate(MOCK, snap)
    await pg.evaluate(EXTRA, SCAN)
    await pg.evaluate("(s) => window.__addCard(s)", snap)
    await _until(pg, "▦ Kacheln")


async def test_assistant_entry_list_detail_and_create(state, server):
    snap, _a = state
    pg = await _open(server, width=1100)
    try:
        await _start(pg, _snap(snap))
        await pg.evaluate("q('[data-a=v2tab][data-v=flows]').click()")
        t = await _until(pg, "Aus HA übernehmen")
        assert "📥 Aus HA übernehmen · 1 offen" in t
        assert "aus HA" in t and "🏠 HA" in t  # Heute in Abläufe: HA-Schaltung mit Etikett und Filter
        await pg.evaluate("q('[data-a=v2haf]').click()")
        t = await _until(pg, "ausgeblendet")
        assert "1 Schaltung aus HA ausgeblendet" in t
        await pg.evaluate("q('[data-a=v2imp]').click()")
        t = await _until(pg, "Vorschläge aus 6 Automationen")
        assert "OFFEN (1)" in t and "ANGELEGT · RUHT (1)" in t and "SPÄTER / BLEIBT IN HA (1)" in t
        assert "Licht Wohnzimmer" in t and "Vorabend" in t and "Anlegen (ruht)" in t and "Alles aus" in t
        assert "<b>an</b>" not in await pg.evaluate("q('.hcol').innerHTML") and "Licht &lt;b&gt;an&lt;/b&gt;" in await pg.evaluate("q('.hcol').innerHTML")
        await pg.evaluate("q('[data-a=v2haiact][data-d=create]').click()")
        await asyncio.sleep(0.3)
        acts = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/ha_import/act"]
        assert acts == [{"type": "home_rhythm/ha_import/act", "pid": "p000000000001", "do": "create"}]
        # ruhender Vorschlag: 7-Tage-Vergleich und Umschalten mit Bestätigung
        await pg.evaluate("q('[data-a=v2haisel][data-v=p000000000002]').click()")
        t = await _until(pg, "Nächste 7 Tage")
        assert "7 gleich" in t and "Umschalten …" in t
        await pg.evaluate("q('[data-a=v2haiconf][data-v=p000000000002]').click()")
        t = await _until(pg, "bleibt an")
        assert "schaltet auch Licht Wohnzimmer" in t and "nicht gelöscht" in t
        for k in ("heat", "keep", "merge"):
            await pg.evaluate(f"q('[data-a=v2haisel][data-v={k}]').click()")
        t = await _until(pg, "Zusammenlegen?")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_assistant_narrow_list_then_detail(state, server):
    snap, _a = state
    pg = await _open(server, width=380)
    try:
        await _start(pg, _snap(snap))
        await pg.evaluate("q('[data-a=v2tab][data-v=flows]').click()")
        await _until(pg, "Aus HA übernehmen")
        await pg.evaluate("q('[data-a=v2imp]').click()")
        t = await _until(pg, "OFFEN (1)")
        assert "Anlegen (ruht)" not in t
        await pg.evaluate("q('[data-a=v2haisel][data-v=p000000000001]').click()")
        t = await _until(pg, "Anlegen (ruht)")
        assert "‹ Liste" in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_house_rows_mid_width_name_has_room(state, server):
    """iPad mit HA-Menü und „Heute“ offen: Zeilen zweizeilig, Name mindestens ~100 px, nichts überlappt."""
    snap, _a = state
    pg = await _open(server, pref={"v2Lay": "rows"}, width=1000)
    try:
        await _start(pg, _snap(snap))
        await asyncio.sleep(0.3)
        boxes = await pg.evaluate("""() => [...document.getElementById('c').shadowRoot.querySelectorAll('.rv .nm b')].map((b) => {
            const r = b.getBoundingClientRect(), n = b.parentElement.getBoundingClientRect(), v = b.closest('.rv').querySelector('.v').getBoundingClientRect(); return { w: n.width, right: Math.max(r.right, n.right), vleft: v.left }; })""")
        assert boxes
        for b in boxes:
            assert b["w"] >= 100 and b["right"] <= b["vleft"] + 1, b  # Namensspalte breit genug, endet vor der Temperatur
        t = await pg.evaluate("txt()")
        assert "aus HA" in t  # Haus → Heute zeigt HA-Schaltung
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_0112_switch_on_imported_flows(state, server):
    """0.11.2: ruhender übernommener Ablauf → „Von HA übernehmen …“ statt Kästchen; live → Pausieren fragt „Zurück zu HA?“."""
    snap, _a = state
    s = _snap(snap)
    base = {"type": "plan", "kind": "switch", "icon": "💡", "wait": None, "week": [], "week_marks": [], "week_ticks": [], "resolved": [], "log": [], "points": [],
            "conds": {"op": "and", "items": []}, "cond_text": "", "overlaps": [], "point_texts": [], "day_labels": [], "next": None, "state": None}
    s["flows"]["items"] = [{**base, "id": "fa", "name": "Deko", "enabled": False}, {**base, "id": "fb", "name": "Licht Wohnzimmer", "enabled": True}]
    ids = ["fa", "fb"]
    s["ha_import"]["flows"] = {ids[0]: {"pid": "p000000000002", "st": "ruht"}}
    if len(ids) > 1:
        s["ha_import"]["flows"][ids[1]] = {"pid": "p000000000001", "st": "live"}
    pg = await _open(server, width=1100)
    try:
        await _start(pg, s)
        await pg.evaluate("q('[data-a=v2tab][data-v=flows]').click()")
        t = await _until(pg, "Übernehmen …")
        assert "HA schaltet noch" in t and "aktiv" in t and " an\n" not in t
        await pg.evaluate("q('[data-a=v2impsw]').click()")
        t = await _until(pg, "umschalten")
        assert "nicht gelöscht" in t  # Bestätigung im Assistenten offen
        if len(ids) > 1:
            msgs = []
            pg.on("dialog", lambda d: (msgs.append(d.message), asyncio.ensure_future(d.accept())))
            await pg.evaluate("q('[data-a=v2impclose]').click()")
            await _until(pg, "Übernehmen …")
            await pg.evaluate(f"(() => {{ const i = q('input[data-a=fenabled][data-v={ids[1]}]'); i.click(); }})()")
            await asyncio.sleep(0.4)
            assert msgs and "Zurück zu Home Assistant" in msgs[0]
            acts = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/ha_import/act"]
            assert acts[-1]["do"] == "back"
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_0113_links_group_and_conflict(state, server):
    snap, _a = state
    scan = json.loads(json.dumps(SCAN))
    for p in scan["proposals"]:
        for o in p["olds"]:
            o["edit"] = f"/config/automation/edit/{o['aid']}"
    live = scan["proposals"][2]
    live.update(st="live", type="plan", conflict=[{"aid": "a3", "alias": "Bewegung", "edit": "/config/automation/edit/a3"}])
    scan["msgs"] = [{"pid": live["pid"], "kind": "warn", "name": live["name"], "text": "„Bewegung“ ist in Home Assistant noch an", "edit": "/config/automation/edit/a3", "flow": "f3"}]
    pg = await _open(server, width=1100)
    try:
        await pg.evaluate("window.__addCard = window.addCard; window.addCard = () => {}")
        await pg.evaluate(MOCK, _snap(snap))
        await pg.evaluate(EXTRA, scan)
        await pg.evaluate("(s) => window.__addCard(s)", _snap(snap))
        await _until(pg, "▦ Kacheln")
        await pg.evaluate("q('[data-a=v2tab][data-v=flows]').click()")
        await _until(pg, "Aus HA übernehmen")
        await pg.evaluate("q('[data-a=v2imp]').click()")
        t = await _until(pg, "Home Assistant schaltet noch mit")
        assert "In HA öffnen" in t
        # alte Automation als Link in den HA-Editor
        assert await pg.evaluate("q('.haw [data-a=nav]').dataset.v") == "/config/automation/edit/a1"
        # Bestätigung: Vorschlag 1 teilt „Alles aus“ mit „Deko“ (ruht) → Zusammen umschalten (2)
        await pg.evaluate("q('[data-a=v2haiact][data-d=create]').click()")
        await asyncio.sleep(0.3)
        await pg.evaluate("q('[data-a=v2haisel][data-v=p000000000002]').click()")
        await _until(pg, "Umschalten …")
        await pg.evaluate("q('[data-a=v2haiconf][data-v=p000000000002]').click()")
        t = await _until(pg, "Zusammen umschalten (2)")
        assert "Nur diesen" in t
        await pg.evaluate("q('[data-a=v2haiact][data-d=switch_group]').click()")
        await asyncio.sleep(0.3)
        acts = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/ha_import/act"]
        assert acts[-1] == {"type": "home_rhythm/ha_import/act", "pid": "p000000000002", "do": "switch_group"}
        # Ansicht des live-Vorschlags mit Konflikt-Kasten
        await pg.evaluate("q('[data-a=v2haisel][data-v=p000000000003]').click()")
        t = await _until(pg, "Achtung: Home Assistant schaltet noch mit")
        assert "„Bewegung“ ist noch an" in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
