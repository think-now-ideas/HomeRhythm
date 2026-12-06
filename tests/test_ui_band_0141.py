"""0.14.1: Tagesband bei Räumen (Karten: `timeline`, UI v3 Liste: Ansicht → Tagesband), Standard unverändert."""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_cards_0140.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_band_ns_0141"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
state, server, _open, _close, _until, MOCK2, _snap, _cards = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK2"], _ns["_snap"], _ns["_cards"]


async def test_card_timeline_option(state, server):
    snap = _snap(state[0])
    room = next(r for r in snap["rooms"] if r.get("climates"))
    pg = await _open(server, width=1280)
    try:
        await _cards(pg, snap, [{"room": room["id"], "layout": "compact"}, {"room": room["id"], "layout": "compact", "timeline": True},
                                {"flow": "f2", "layout": "compact"}, {"flow": "f2", "layout": "compact", "timeline": False}])
        await asyncio.sleep(1.0)  # day_states nachgeladen
        html = [await pg.evaluate(f"document.getElementById('k{i}').shadowRoot.innerHTML") for i in range(4)]
        assert 'class="mbar"' not in html[0]          # Standard: Raum ohne Band (unverändert)
        assert 'class="mbar"' in html[1]              # eingeschaltet
        assert 'class="mbar"' in html[2]              # Ablauf: Standard mit Band
        assert 'class="mbar"' not in html[3]          # abgewählt
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_list_band_toggle(state, server):
    snap = _snap(state[0])
    pg = await _open(server, width=1280)
    try:
        await pg.evaluate("(p) => localStorage.setItem('home_rhythm_prefs', JSON.stringify(p))", {"ui": "v3"})
        await pg.evaluate(MOCK2, snap)
        await _until(pg, "Ansicht")
        await asyncio.sleep(0.5)
        cnt = "(k) => [...document.getElementById('c').shadowRoot.querySelectorAll(`.v3r[data-v^='${k}:'] .mbar`)].length"
        assert await pg.evaluate(cnt, "r") == 0 and await pg.evaluate(cnt, "f") > 0
        await pg.evaluate("q('[data-a=v3view]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=v3band][data-v=r]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=v3band][data-v=f]').click()")
        await asyncio.sleep(0.4)
        assert await pg.evaluate(cnt, "r") > 0 and await pg.evaluate(cnt, "f") == 0
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_mixed_rooms_and_flows(state, server):
    """0.14.1: Sammelkarte „Mehrere“ mit Räumen und Abläufen; −/+ wirkt auf den angetippten Raum."""
    snap = _snap(state[0])
    rooms = [r for r in snap["rooms"] if r.get("climates") and r.get("enabled", True)][:2]
    assert len(rooms) == 2
    pg = await _open(server, width=1280)
    try:
        html = await _cards(pg, snap, [{"rooms": [r["id"] for r in rooms], "flows": ["f2"], "title": "Wohnen"},
                                       {"rooms": [rooms[0]["id"]], "flows": ["f1", "f2"], "layout": "knopf"},
                                       {"rooms": [rooms[0]["id"]], "flows": ["f2"], "layout": "compact"}])
        std, kn, comp = html
        assert "Wohnen" in std and std.count('class="fcitem"') == 3 and std.count('data-a="rcstep"') == 4 and 'data-a="fcall"' in std
        assert kn.count('class="kn fckn') == 3 and 'class="fckg"' in kn
        assert comp.count('class="fcrow') == 2
        # „+“ beim zweiten Raum → room/manual für genau diesen Raum
        await pg.evaluate(f"document.getElementById('k0').shadowRoot.querySelector('[data-a=rcstep][data-v=\"1\"][data-r=\"{rooms[1]['id']}\"]').click()")
        await asyncio.sleep(1.4)
        sent = [m for m in await pg.evaluate("SENT") if m["type"] == "home_rhythm/room/manual"]
        assert sent and sent[-1]["room_id"] == rooms[1]["id"], sent
        # Editor zeigt „Mehrere“ mit beiden Gruppen
        await pg.evaluate("""([s]) => { const e = document.createElement('home-rhythm-card-editor'); e.id = 'ed'; document.getElementById('sec').appendChild(e);
          e.setConfig({ type: 'custom:home-rhythm-card', rooms: [s.rooms[0].id], flows: ['f2'] }); e.hass = makeHass(s); }""", [snap])
        await asyncio.sleep(0.5)
        t = await pg.evaluate("document.getElementById('ed').shadowRoot.textContent")
        assert "Räume (Heizung)" in t and "Abläufe" in t
        assert await pg.evaluate("document.getElementById('ed').shadowRoot.querySelector('[data-what=multi]').classList.contains('on')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


def _tl_snap(state):
    snap = _snap(state)
    room = next(r for r in snap["rooms"] if r.get("climates"))
    room["area_id"] = "wohnzimmer"
    for it in snap["flows"]["items"]:
        for x in it.get("resolved", []):
            x["area_id"] = {"cover.rollladen_sued_1": "wohnzimmer", "cover.rollladen_sued_2": "kueche", "light.flur": "flur"}.get(x["entity_id"])
    return snap, room


async def test_timeline_card_selection(state, server):
    """0.14.1 Zeitleisten-Karte: Raum bringt Abläufe mit Geräten im Raum (Teilmenge mit „nur … · 1 von 2“), Abwahl je Ablauf/Gerät."""
    snap, room = _tl_snap(state[0])
    pg = await _open(server, width=1280)
    try:
        html = await _cards(pg, snap, [{"timeline_card": "list", "rooms": [room["id"]]},
                                       {"timeline_card": "list", "rooms": [room["id"]], "exclude": ["flow:f1"]},
                                       {"timeline_card": "list", "rooms": [room["id"]], "exclude": ["dev:f1|cover.rollladen_sued_1"]},
                                       {"timeline_card": "both", "rooms": [room["id"]], "flows": ["f2"]},
                                       {"timeline_card": "list"}])
        await asyncio.sleep(1.0)
        html = [await pg.evaluate(f"document.getElementById('k{i}').shadowRoot.innerHTML") for i in range(5)]
        a, b, c, d, e = html
        assert "Rollläden" in a and "nur Rollladen Süd 1 · 1 von 2" in a and "jetzt" in a
        assert "Rollläden" not in b and "Rollläden" not in c
        assert 'class="tlbands"' in d and f'data-v="r:{room["id"]}"' in d and 'data-v="f:f1"' in d and 'data-v="f:f2"' in d
        assert "Heizung · 3 Räume" in e and "2 Geräte" in e  # nichts gewählt = alles, unverändert
        # Erledigtes aufklappen, Band antippen zeigt Text
        await pg.evaluate("document.getElementById('k4').shadowRoot.querySelector('[data-a=tldone]').click()")
        await asyncio.sleep(0.3)
        assert "→ Komfort 21 °C" in await pg.evaluate("document.getElementById('k4').shadowRoot.innerHTML")
        await pg.evaluate("document.getElementById('k3').shadowRoot.querySelector('[data-a=tlband][data-v=\"f:f1\"]').dispatchEvent(new MouseEvent('click', {bubbles: true, composed: true, clientX: 9999}))")
        await asyncio.sleep(0.3)
        assert "Rollläden Süd:" in await pg.evaluate("document.getElementById('k3').shadowRoot.querySelector('.tltip').textContent")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_timeline_editor_tree(state, server):
    snap, room = _tl_snap(state[0])
    pg = await _open(server, width=1280)
    try:
        await pg.evaluate(MOCK2, snap)
        await _until(pg, "Ansicht")
        await pg.evaluate("""([s]) => { const e = document.createElement('home-rhythm-card-editor'); e.id = 'ed'; window.CFG = [];
          e.addEventListener('config-changed', (ev) => { window.CFG.push(ev.detail.config); e.setConfig(ev.detail.config); });
          document.getElementById('sec').appendChild(e); e.setConfig({ type: 'custom:home-rhythm-card' }); e.hass = makeHass(s); }""", [snap])
        await asyncio.sleep(0.5)
        E = "document.getElementById('ed').shadowRoot"
        await pg.evaluate(f"{E}.querySelector('[data-what=tl]').click()")
        await asyncio.sleep(0.3)
        await pg.evaluate(f"{E}.querySelector('input[data-tlr=\"{room['id']}\"]').click()")
        await asyncio.sleep(0.3)
        t = await pg.evaluate(f"{E}.textContent")
        assert "Heizung" in t and "Rollläden Süd" in t and "1 von 2 im Raum" in t and "kommt über den Raum" in t
        await pg.evaluate(f"{E}.querySelector('input[data-tlx=\"room:{room['id']}\"]').click()")
        await asyncio.sleep(0.3)
        cfg = (await pg.evaluate("window.CFG"))[-1]
        assert cfg["timeline_card"] == "list" and cfg["rooms"] == [room["id"]] and cfg["exclude"] == [f"room:{room['id']}"], cfg
        assert "layout" not in cfg and "flow" not in cfg, cfg
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
