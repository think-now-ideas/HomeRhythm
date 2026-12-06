"""0.13.0: Fenster & Türen je Raum – Heizung aus bei offenem Fenster, danach zurück zum Plan."""
from datetime import timedelta
from types import SimpleNamespace as NS

import pytest
from homeassistant.helpers import area_registry as ar
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm import window as WIN
from custom_components.home_rhythm.const import DOMAIN

SCHED = {"wd": [["00:00", "24:00", "komfort"]], "sa": [["00:00", "24:00", "komfort"]], "so": [["00:00", "24:00", "komfort"]]}
EID = "climate.kueche_heizung"
WIN1, WIN2 = "binary_sensor.kueche_fenster", "binary_sensor.kueche_tuer"


# ------------------------------------------------------------------ reine Logik
def _st(state, ago_s, now):
    return NS(state=state, last_changed=now - timedelta(seconds=ago_s))


def test_normalize_defaults_and_checks():
    w = WIN.normalize({"contacts": [WIN1, WIN1, "sensor.x"]})
    assert w["contacts"] == [WIN1] and w["off_delay"] == 60 and w["on_delay"] == 30 and w["action"] == "off"
    with pytest.raises(ValueError):
        WIN.normalize({"off_delay": 17})
    with pytest.raises(ValueError):
        WIN.normalize({"action": "boom"})
    assert WIN.normalize({"action": "frost", "frost": 3})["frost"] == 5.0
    assert WIN.normalize(None, {"contacts": [WIN2]})["contacts"] == [WIN2]  # nichts geschickt → bisher


def test_evaluate_delays():
    now = dt_util.utcnow()
    cfg = WIN.normalize({"contacts": [WIN1, WIN2]})
    states = {WIN1: _st("on", 20, now), WIN2: _st("off", 999, now)}
    info = WIN.evaluate(cfg, states.get, False, now)
    assert info["open"] == [WIN1] and not info["active"]  # 20 s offen: kurz Lüften
    states[WIN1] = _st("on", 61, now)
    info = WIN.evaluate(cfg, states.get, False, now)
    assert info["active"] and info["engaged"]
    states[WIN1] = _st("off", 10, now)  # seit 10 s zu → noch 20 s warten
    info = WIN.evaluate(cfg, states.get, True, now)
    assert info["active"] and info["on_at"] > now
    states[WIN1] = _st("off", 31, now)
    info = WIN.evaluate(cfg, states.get, True, now)
    assert not info["active"] and not info["engaged"]


def test_unavailable_contact_never_blocks_heating():
    now = dt_util.utcnow()
    cfg = WIN.normalize({"contacts": [WIN1]})
    info = WIN.evaluate(cfg, {WIN1: _st("unavailable", 999, now)}.get, False, now)
    assert not info["active"] and info["unavailable"] == [WIN1]


def test_no_contacts_no_info():
    assert WIN.evaluate(WIN.normalize({}), lambda e: None, False, dt_util.utcnow()) is None


# ------------------------------------------------------------------ im Controller
@pytest.fixture
async def setup(hass, enable_custom_integrations):
    await async_setup_component(hass, "homeassistant", {})
    calls = []

    async def rec(call):
        calls.append((call.service, dict(call.data)))
        if call.service == "set_hvac_mode":
            st = hass.states.get(EID)
            hass.states.async_set(EID, call.data["hvac_mode"], st.attributes)
        elif call.service == "set_temperature":
            st = hass.states.get(EID)
            hass.states.async_set(EID, call.data.get("hvac_mode", st.state), {**st.attributes, "temperature": call.data["temperature"]})

    for svc in ("set_temperature", "set_hvac_mode", "set_preset_mode"):
        hass.services.async_register("climate", svc, rec)
    hass.states.async_set(EID, "heat", {"current_temperature": 20, "temperature": 21, "hvac_modes": ["off", "heat"], "min_temp": 5, "max_temp": 30})
    hass.states.async_set(WIN1, "off", {"device_class": "window", "friendly_name": "Küche Fenster"})
    hass.states.async_set(WIN2, "off", {"device_class": "door", "friendly_name": "Küche Tür"})
    entry = MockConfigEntry(domain=DOMAIN, data={}, options={})
    entry.add_to_hass(hass)
    area = ar.async_get(hass).async_create("Küche")
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    ctrl = hass.data[DOMAIN]["controller"]
    await ctrl.async_save_room({"name": "Küche", "area_id": area.id, "climate_entities": [EID], "schedule": SCHED,
                                "kind": "direct", "window": {"contacts": [WIN1, WIN2], "off_delay": 60, "on_delay": 30}})
    await hass.async_block_till_done()
    return ctrl, next(iter(ctrl.rooms)), calls


async def _later(hass, ctrl, freezer, seconds):
    freezer.tick(timedelta(seconds=seconds))
    await ctrl.async_update(apply=True)
    await hass.async_block_till_done()


async def test_window_open_turns_off_then_back_to_plan(hass, setup, freezer):
    ctrl, rid, calls = setup
    assert hass.states.get(EID).state == "heat"
    hass.states.async_set(WIN1, "on", {"device_class": "window", "friendly_name": "Küche Fenster"})
    await hass.async_block_till_done()
    assert hass.states.get(EID).state == "heat"  # noch nicht: kurz Lüften zählt nicht
    room = next(r for r in ctrl.snapshot()["rooms"] if r["id"] == rid)
    assert room["window_state"]["open"] == ["Küche Fenster"] and not room["window_state"]["active"]
    await _later(hass, ctrl, freezer, 61)
    assert hass.states.get(EID).state == "off"
    assert ctrl.results[rid].rule == "window"
    assert rid not in ctrl.manual and not any(k.startswith(f"{rid}|") for k in ctrl.manual)  # keine Hand-Änderung
    room = next(r for r in ctrl.snapshot()["rooms"] if r["id"] == rid)
    assert room["window_state"]["active"] and "Fenster offen seit" in room["result"]["reason"]
    # zu – 30 s Wartezeit, dann Plan (Komfort 21 °)
    hass.states.async_set(WIN1, "off", {"device_class": "window", "friendly_name": "Küche Fenster"})
    await hass.async_block_till_done()
    assert hass.states.get(EID).state == "off"
    await _later(hass, ctrl, freezer, 31)
    st = hass.states.get(EID)
    assert st.state == "heat" and st.attributes["temperature"] == 21
    assert ctrl.results[rid].rule != "window"


async def test_short_airing_does_nothing(hass, setup, freezer):
    ctrl, rid, calls = setup
    hass.states.async_set(WIN2, "on", {"device_class": "door"})
    await _later(hass, ctrl, freezer, 20)
    hass.states.async_set(WIN2, "off", {"device_class": "door"})
    await _later(hass, ctrl, freezer, 60)
    assert hass.states.get(EID).state == "heat"
    assert not any(c[0] == "set_hvac_mode" and c[1].get("hvac_mode") == "off" for c in calls)


async def test_manual_change_during_open_window_not_kept(hass, setup, freezer):
    """Jemand dreht bei offenem Fenster am Thermostat: wird nicht als Hand-Änderung übernommen (Fenster hat Vorrang)."""
    ctrl, rid, calls = setup
    hass.states.async_set(WIN1, "on", {"device_class": "window"})
    await _later(hass, ctrl, freezer, 61)
    assert hass.states.get(EID).state == "off"
    st = hass.states.get(EID)
    hass.states.async_set(EID, "heat", {**st.attributes, "temperature": 25})
    await hass.async_block_till_done()
    assert not any(k.startswith(rid) for k in ctrl.manual)


async def test_frost_action(hass, setup, freezer):
    ctrl, rid, calls = setup
    room = dict(ctrl.rooms[rid])
    room["window"] = {**room["window"], "action": "frost", "frost": 8}
    await ctrl.async_save_room(room)
    hass.states.async_set(WIN1, "on", {"device_class": "window"})
    await _later(hass, ctrl, freezer, 61)
    st = hass.states.get(EID)
    assert st.state == "heat" and st.attributes["temperature"] == 8


async def test_contact_list_in_snapshot(hass, setup):
    ctrl, rid, calls = setup
    names = {c["entity_id"]: c for c in ctrl.snapshot()["contact_sensors"]}
    assert WIN1 in names and names[WIN2]["device_class"] == "door"
