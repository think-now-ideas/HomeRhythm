"""0.12.0 UI v3: Liste wie v1 mit Etiketten, Ansicht/Gruppen (3 Ebenen), Aufklappen, Bearbeiten-Modus, Einrichtung, Umschalter."""
import asyncio
from pathlib import Path

_src = Path(__file__).parent / "test_ui_v2_house_0114.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v2_house_ns_v3"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Testdaten mit Abläufen (tests/ ist kein Paket)
state, server, _open, _close, _until, MOCK2, _with_flows = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_until"], _ns["MOCK2"], _ns["_with_flows"]
ROOT = "document.getElementById('c').shadowRoot"


async def _v3(pg, snap, prefs=None):
    await pg.evaluate("(p) => localStorage.setItem('home_rhythm_prefs', JSON.stringify(p))", prefs or {"ui": "v3"})
    await pg.evaluate(MOCK2, snap)
    return await _until(pg, "Ansicht")


async def _txt(pg):
    return await pg.evaluate(f"{ROOT}.querySelector('.v3').innerText")


async def test_v3_list_groups_filter(state, server):
    snap = _with_flows(state[0])
    pg = await _open(server)
    try:
        t = await _v3(pg, snap)
        t = await _txt(pg)
        assert "RÄUME" in t and "ABLÄUFE" in t and "Küche" in t and "Rollläden Süd" in t
        assert "HEUTE" in t.upper()  # Zeitleiste rechts wie UI v1
        assert await pg.evaluate("[...q('.vtabs').querySelectorAll('button')].map((b) => b.textContent)") == ["Haus", "Einrichtung"]
        # Ansicht aufklappen, 1. Ebene Art → Überschrift HEIZUNG
        await pg.evaluate("q('[data-a=v3view]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("""() => { const s = q('select[data-a=v3g][data-v="0"]'); s.value = 'art'; s.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.3)
        t = await _txt(pg)
        assert "HEIZUNG" in t and "RÄUME" not in t
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v3G[0]") == "art"
        # Filter Art: nur Heizung
        await pg.evaluate("q('[data-a=v3art][data-v=heat]').click()")
        await asyncio.sleep(0.2)
        t = await _txt(pg)
        assert "Rollläden Süd" not in t and "Küche" in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_expand_and_edit_mode(state, server):
    snap = _with_flows(state[0])
    pg = await _open(server)
    try:
        await _v3(pg, snap)
        await pg.evaluate("q('.v3r[data-v^=\"r:\"]').click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("!!q('.v3exp .histhd') && !!q('[data-a=v3edit]')")
        await pg.evaluate("q('[data-a=v3edit]').click()")
        await asyncio.sleep(0.3)
        t = await _txt(pg)
        assert "Bearbeiten:" in t and "Regeln" in t and "Geräte" in t
        assert await pg.evaluate("q('[data-a=v3save]').disabled")  # unverändert → Speichern aus
        await pg.evaluate("q('[data-a=v2rtab][data-v=more]').click()")
        await asyncio.sleep(0.2)
        assert "Raum entfernen" in await _txt(pg)
        await pg.evaluate("q('[data-a=v3cancel]').click()")
        await asyncio.sleep(0.2)
        assert "Bearbeiten:" not in await _txt(pg)
        # Ablauf aufklappen: Bedienen + Bearbeiten (Editor selbst im echten HA geprüft – die Testdaten hier sind kein vollständiger Ablauf)
        await pg.evaluate("q('.v3r[data-v=\"f:f1\"]').click()")
        await asyncio.sleep(0.2)
        assert await pg.evaluate("!!q('[data-a=v3edit][data-v=\"f:f1\"]') && !!q('.v3exp [data-a=qflow]')")
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_switch_settings(state, server):
    snap = _with_flows(state[0])
    snap["ui_set"] = {"show": ["v2", "v3"], "default": "v3"}
    pg = await _open(server)
    try:
        await _v3(pg, snap, {})  # nichts auf dem Gerät gewählt → Standard v3
        assert await pg.evaluate("[...q('.v3 .ui').querySelectorAll('button')].map((b) => b.textContent)") == ["UI v2", "UI v3"]
        await pg.evaluate("q('[data-a=v3tab][data-v=setup]').click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("[...document.getElementById('c').shadowRoot.querySelectorAll('[data-a=v2stab]')].find((x) => x.textContent.includes('Anzeige')).click()")
        await asyncio.sleep(0.2)
        await pg.evaluate("""() => { const c = q('input[data-a=v3uishow][data-v=v1]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }""")
        await asyncio.sleep(0.3)
        m = await pg.evaluate("SENT.filter((x) => x.type === 'home_rhythm/ui/set').pop()")
        assert m["show"] == ["v1", "v2", "v3"] and m["default"] == "v3", m
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)


async def test_v3_gas_line_and_share(state, server):
    """Gas wieder sichtbar: Zeile unter dem Kopf (heute · gestern · €), aufgeklappt 2-Stunden-Balken; Anteil im aufgeklappten Raum."""
    snap = _with_flows(state[0])
    snap.setdefault("energy", {})["gas"] = {"heating": {"entity_id": "sensor.gas_heute", "name": "Gas", "unit": "m³", "problem": None}, "water": None, "kwh_per_m3": 10}
    snap["energy"]["gas_ct"] = 10
    pg = await _open(server)
    try:
        await _v3(pg, snap)
        t = await _until(pg, "Gas heute")
        assert "gestern" in t and "14,4 m³" in t
        await pg.evaluate("q('[data-a=v3gas]').click()")
        await asyncio.sleep(0.3)
        assert await pg.evaluate("document.getElementById('c').shadowRoot.querySelectorAll('.v3gas .gbars i').length") >= 12
        assert await pg.evaluate("JSON.parse(localStorage.getItem('home_rhythm_prefs')).v3GasOpen") is True
        await pg.evaluate("q('.v3r[data-v^=\"r:\"]').click()")
        t = await _until(pg, "des Hauses")
        assert "Gas heute ≈" in t
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
