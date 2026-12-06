"""0.13.1 UI v3: Schalter „aktiv / pausiert“ (bzw. „Übernehmen …“) in der aufgeklappten Ablauf-Zeile und im Reiter „Mehr“.

Bis 0.13.0 gab es den Schalter nur in UI v1/v2. Speichern im Editor darf einen inzwischen geänderten Zustand nicht zurückdrehen.
"""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_house_0114.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_house_ns_v3_0131"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Testdaten mit Abläufen (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK2, _with_flows = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK2"], _ns["_with_flows"]
ROOT = "document.getElementById('c').shadowRoot"


def _snap(snap, imported=None):
    s = _with_flows(snap)
    s["flows"]["items"].append({"id": "f9", "name": "Fernseher", "icon": "📺", "type": "plan", "kind": "switch", "enabled": False, "state": None,
                                "log": [], "week": [], "week_marks": [], "resolved": [{"entity_id": "switch.tv", "name": "TV"}]})
    base = {"wait": None, "week_ticks": [], "points": [], "conds": {"op": "and", "items": []}, "cond_text": "", "overlaps": [], "point_texts": [], "day_labels": []}
    for it in s["flows"]["items"]:
        if it["type"] == "plan":
            for k, v in base.items():
                it.setdefault(k, v)
    s["ha_import"] = {"open": 0, "msgs": [], "today": [], "flows": imported or {}}
    return s


async def _v3(pg, snap):
    await pg.evaluate("(p) => localStorage.setItem('home_rhythm_prefs', JSON.stringify(p))", {"ui": "v3"})
    await pg.evaluate(MOCK2, snap)
    return await _until(pg, "Ansicht")


async def _sent(pg, typ):
    return [m for m in await pg.evaluate("SENT") if m["type"] == typ]


async def test_v3_switch_in_expanded_row(state, server):
    """Aufgeklappte Zeile: Schalter neben Bedienen/Bearbeiten, zeigt „pausiert“, Antippen schaltet sofort (flow/enabled)."""
    pg = await _open(server)
    try:
        await _v3(pg, _snap(state[0]))
        assert not await pg.evaluate("!!q('.v3fsw')")  # zugeklappt: kein Schalter in der Zeile (Entscheidung 06.12.)
        await pg.evaluate("q('[data-a=v3open][data-v=\"f:f9\"]').click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("!!q('.v3exp .v3fsw input[data-a=fenabled][data-v=f9]') && !q('.v3exp .v3fsw input[data-a=fenabled]').checked")
        assert "pausiert" in await pg.evaluate("q('.v3exp .v3fsw').textContent")
        h = await pg.evaluate("q('.v3exp .v3fsw .fsw').getBoundingClientRect().height")
        assert h >= 40, h  # Tippfläche
        await pg.evaluate("q('.v3exp .v3fsw input[data-a=fenabled]').click()")
        await asyncio.sleep(0.3)
        assert await _sent(pg, "home_rhythm/flow/enabled") == [{"type": "home_rhythm/flow/enabled", "flow_id": "f9", "enabled": True}]
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_switch_in_more_tab_and_save_keeps_state(state, server):
    """Bearbeiten → Mehr: Schalter unter „Zustand“ („wirkt sofort“); Speichern nimmt den aktuellen Zustand, nicht den beim Öffnen."""
    pg = await _open(server, width=1280)
    try:
        await _v3(pg, _snap(state[0]))
        await pg.evaluate("q('[data-a=v3open][data-v=\"f:f2\"]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=v3edit][data-v=\"f:f2\"]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=v2ftab][data-v=more]').click()")
        await asyncio.sleep(0.3)
        t = await pg.evaluate("q('.v3edit .fzst').innerText")
        assert "Zustand" in t and "aktiv" in t and "Wirkt sofort" in t, t
        assert await pg.evaluate("q('.v3edit .fzst input[data-a=fenabled][data-v=f2]').checked")
        # Name ändern (Editor wird „geändert“), danach pausiert jemand den Ablauf – Speichern darf ihn nicht wieder aktivieren
        await pg.evaluate("(() => { const i = q('.v3edit input[data-a=ffield][data-f=name]'); i.value = 'Abendlicht Diele'; i.dispatchEvent(new Event('input', {bubbles: true})); i.dispatchEvent(new Event('change', {bubbles: true})); })()")
        await asyncio.sleep(0.2)
        await pg.evaluate("document.getElementById('c')._data.flows.items.find((x) => x.id === 'f2').enabled = false")
        await pg.evaluate("q('[data-a=v3save]').click()")
        await asyncio.sleep(0.4)
        saves = await _sent(pg, "home_rhythm/flow/save")
        assert saves and saves[-1]["flow"]["name"] == "Abendlicht Diele" and saves[-1]["flow"]["enabled"] is False, saves
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_imported_resting_shows_take_over(state, server):
    """Aus HA übernommen und ruhend: „Übernehmen …“ statt Schalter (Zeile und Reiter Mehr), öffnet die Bestätigung im Assistenten."""
    pg = await _open(server, width=1280)
    try:
        await _v3(pg, _snap(state[0], {"f9": {"pid": "p000000000002", "st": "ruht"}}))
        await pg.evaluate("q('[data-a=v3open][data-v=\"f:f9\"]').click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("!!q('.v3exp [data-a=v2impsw][data-v=p000000000002]') && !q('.v3exp input[data-a=fenabled]')")
        await pg.evaluate("q('[data-a=v3edit][data-v=\"f:f9\"]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("q('[data-a=v2ftab][data-v=more]').click()")
        await asyncio.sleep(0.3)
        t = await pg.evaluate("q('.v3edit .fzst').innerText")
        assert "Übernehmen …" in t and "nicht gelöscht" in t, t
        await pg.evaluate("q('.v3edit .fzst [data-a=v2impsw]').click()")
        await asyncio.sleep(0.4)
        assert await _sent(pg, "home_rhythm/ha_import/scan")  # Assistent öffnet und lädt (Inhalt prüft test_ui_v2_import_0110)
        pg.errors[:] = [e for e in pg.errors if "length" not in e]  # Testseite liefert für scan keine Vorschläge
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_no_switch_for_non_admin(state, server):
    """Nicht-Admins: kein Schalter (Abläufe ein-/ausschalten ist Einrichtung)."""
    s = _snap(state[0])
    pg = await _open(server)
    try:
        await pg.evaluate("(p) => localStorage.setItem('home_rhythm_prefs', JSON.stringify(p))", {"ui": "v3"})
        await pg.evaluate(MOCK2.replace("is_admin: true", "is_admin: false"), s)
        await _until(pg, "Ansicht")
        await pg.evaluate("q('[data-a=v3open][data-v=\"f:f9\"]').click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("!!q('.v3exp') && !q('.v3fsw')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
