"""0.14.0: Ablauf-Karte fürs Dashboard (`flow:` / `flows:`, Knopf · Kompakt · Standard · Groß) und Raumkarten im Aussehen von UI v3.

Ablauf-Karten zeigen Ist | Soll wie UI v3, bedienen über flow/switch (ohne Admin), „Gilt bis …“ öffnet das Bedien-Fenster.
"""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_house_0114.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_cards_ns_0140"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
state, server, _open, _close, _until, MOCK2, _with_flows = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK2"], _ns["_with_flows"]

ADD = """([s, cfg, id]) => { const el = document.createElement("home-rhythm-card"); el.setConfig(cfg); el.id = id;
  document.getElementById("sec").appendChild(el); const h = makeHass(s);
  h.states = { "light.flur": { state: "on", attributes: {}, last_changed: "2026-11-29T15:02:00+01:00", context: { id: "c", parent_id: null, user_id: "u" } },
               "cover.rollladen_sued_1": { state: "open", attributes: { current_position: 100 }, last_changed: "2026-11-29T07:00:00+01:00", context: { id: "d", parent_id: null, user_id: null } },
               "cover.rollladen_sued_2": { state: "open", attributes: { current_position: 100 }, last_changed: "2026-11-29T07:00:00+01:00", context: { id: "e", parent_id: null, user_id: null } } };
  el.hass = h; }"""
SH = "(id) => document.getElementById(id).shadowRoot"


def _snap(snap):
    s = _with_flows(snap)
    for it in s["flows"]["items"]:
        it.setdefault("day_labels", ["Mo–Fr"] * 7)
        it.setdefault("wait", None)
    return s


async def _cards(pg, snap, cfgs):
    await pg.evaluate(MOCK2, snap)
    await _until(pg, "Ansicht")
    for i, cfg in enumerate(cfgs):
        await pg.evaluate(ADD, [snap, cfg, f"k{i}"])
    await asyncio.sleep(1.2)
    return [await pg.evaluate(f"document.getElementById('k{i}').shadowRoot.innerHTML") for i in range(len(cfgs))]


async def test_flow_cards_all_layouts(state, server):
    snap = _snap(state[0])
    pg = await _open(server, width=1280)
    try:
        html = await _cards(pg, snap, [{"flow": "f2", "layout": "knopf"}, {"flow": "f2", "layout": "compact"}, {"flow": "f2"},
                                       {"flow": "f1", "layout": "tablet"}, {"flows": ["f1", "f2", "f3"], "layout": "compact", "title": "Erdgeschoss"},
                                       {"flow": "gibtsnicht"}])
        kn, comp, std, tab, multi, miss = html
        # Abendlicht Flur: Plan „aus“, Flur ist von Hand an → orange, ✋
        assert 'class="kn fckn' in kn and 'data-a="knav"' in kn and "Plan: aus" in kn and "✋" in kn
        assert "fc-compact" in comp and ">Ist<" in comp and ">Soll<" in comp and "v3ist-h" in comp and "von Hand seit" in comp
        assert "fc-standard" in std and 'data-a="fcall" data-v="f2|on"' in std and 'data-a="fapply"' in std and "Gilt bis …" in std and "nach Plan wäre jetzt" in std
        assert "fc-tablet" in tab and "Alle öffnen" in tab and "fcbig" in tab
        assert multi.count('class="fcrow') == 3 and "Erdgeschoss" in multi and "wartet" in multi
        assert "nicht gefunden" in miss
        # Knopf: Größe 1, Knopf-Form
        assert await pg.evaluate("document.getElementById('k0').getCardSize()") == 1
        assert await pg.evaluate("document.getElementById('k0').hasAttribute('knopf')")
        # „Alle an“ schickt flow/switch, „Gilt bis …“ öffnet das Bedien-Fenster
        await pg.evaluate(f"({SH})('k2').querySelector('[data-a=fcall][data-v=\"f2|on\"]').click()")
        await asyncio.sleep(0.4)
        sent = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/flow/switch"]
        assert {"type": "home_rhythm/flow/switch", "flow_id": "f2", "action": "on"} in sent, sent
        await pg.evaluate(f"({SH})('k2').querySelector('[data-a=qflow]').click()")
        await asyncio.sleep(0.4)
        assert "GILT BIS" in await pg.evaluate(f"({SH})('k2').querySelector('#qdlg').innerText")
        assert "Ablauf öffnen" not in await pg.evaluate(f"({SH})('k2').querySelector('#qdlg').innerText")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_flow_card_rejects_foreign_switch(state, server):
    """Sicherheit: „fcall“ schaltet nur Abläufe der eigenen Karte und nur bekannte Aktionen."""
    snap = _snap(state[0])
    pg = await _open(server, width=1280)
    try:
        await _cards(pg, snap, [{"flow": "f2"}])
        await pg.evaluate(f"""(() => {{ const r = ({SH})('k0'); const b = document.createElement('button'); b.dataset.a = 'fcall'; b.dataset.v = 'f1|on';
          r.querySelector('.fc').appendChild(b); b.click(); const c = document.createElement('button'); c.dataset.a = 'fcall'; c.dataset.v = 'f2|toggle'; r.querySelector('.fc').appendChild(c); c.click(); }})()""")
        await asyncio.sleep(0.4)
        assert not [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/flow/switch"]
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_room_card_v3_look_with_until(state, server):
    snap = _snap(state[0])
    room = next(r for r in snap["rooms"] if r.get("climates"))
    pg = await _open(server, width=1280)
    try:
        comp, std, tab = await _cards(pg, snap, [{"room": room["id"], "layout": "compact"}, {"room": room["id"]}, {"room": room["id"], "layout": "tablet"}])
        assert "fc-compact" in comp and 'class="fclvl"' in comp and 'data-a="qroom"' in comp
        assert "fc-standard" in std and 'data-a="rcstep"' in std and "Gilt bis …" in std
        assert "fc-tablet" in tab and "fcbig" in tab and "fcpm big" in tab
        await pg.evaluate(f"({SH})('k1').querySelector('.fcq[data-a=qroom]').click()")
        await asyncio.sleep(0.4)
        assert "GILT BIS" in await pg.evaluate(f"({SH})('k1').querySelector('#qdlg').innerText")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_editor_flow_and_ui(state, server):
    """Editor: „Was zeigt die Karte?“ → Ablauf (Liste), Mehrere Abläufe (Häkchen), Ganze Ansicht mit Oberfläche und passenden Start-Reitern."""
    snap = _snap(state[0])
    pg = await _open(server, width=1280)
    try:
        await pg.evaluate(MOCK2, snap)
        await _until(pg, "Ansicht")
        await pg.evaluate("""([s]) => { const e = document.createElement('home-rhythm-card-editor'); e.id = 'ed'; window.CFG = [];
          e.addEventListener('config-changed', (ev) => { window.CFG.push(ev.detail.config); e.setConfig(ev.detail.config); });
          document.getElementById('sec').appendChild(e); e.setConfig({ type: 'custom:home-rhythm-card' }); e.hass = makeHass(s); }""", [snap])
        await asyncio.sleep(0.6)
        E = "document.getElementById('ed').shadowRoot"
        t = await pg.evaluate(f"{E}.textContent")
        assert "Was zeigt die Karte?" in t and "Oberfläche" in t
        await pg.evaluate(f"{E}.querySelector('[data-ui=v3]').click()")
        await asyncio.sleep(0.3)
        opts = await pg.evaluate(f"[...{E}.querySelectorAll('select[data-k=view] option')].map((o) => o.value)")
        assert opts == ["", "house", "setup"], opts
        await pg.evaluate(f"{E}.querySelector('[data-what=flow]').click()")
        await asyncio.sleep(0.3)
        await pg.evaluate(f"(() => {{ const s = {E}.querySelector('select[data-k=flow]'); s.value = 'f2'; s.dispatchEvent(new Event('change')); }})()")
        await asyncio.sleep(0.3)
        cfg = (await pg.evaluate("window.CFG"))[-1]
        assert cfg.get("flow") == "f2" and "ui" in cfg and "view" not in cfg, cfg
        await pg.evaluate(f"{E}.querySelector('[data-k=layout][data-v=tablet]').click()")
        await pg.evaluate(f"{E}.querySelector('[data-what=multi]').click()")
        await asyncio.sleep(0.3)
        await pg.evaluate(f"{E}.querySelector('input[data-fm=f1]').click()")
        await asyncio.sleep(0.3)
        cfg = (await pg.evaluate("window.CFG"))[-1]
        assert cfg.get("flows") == ["f1", "f2"] and "flow" not in cfg, cfg
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
