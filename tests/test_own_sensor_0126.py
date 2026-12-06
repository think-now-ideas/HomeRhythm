"""0.12.6: Thermostat regelt nach dem eigenen Fühler, obwohl „extern“ eingestellt ist.

Typischer Fall: Ein Thermostat fällt auf seinen Fühler am Heizkörper zurück (z. B. 23,6 ° statt Raumwert 19,9 °),
Zigbee2MQTT zeigt weiter „remote_temperature“; den Wert erneut zu senden reicht nicht. Erst die Quelle neu setzen
und den Wert senden holt es zurück; danach meldet es den Raumwert wieder als Ist.
"""
from datetime import timedelta

import pytest
from homeassistant.helpers import area_registry as ar, device_registry as dr, entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm import roomtemp as RT
from custom_components.home_rhythm.const import DOMAIN

SCHED = {"wd": [["00:00", "24:00", "komfort"]], "sa": [["00:00", "24:00", "komfort"]], "so": [["00:00", "24:00", "komfort"]]}
EID = "climate.wz_heizung"
NUM = "number.wz_heizung_external_temperature_input"
SEL = "select.wz_heizung_temperature_sensor_select"
SENSOR = "sensor.wz_raum_temperatur"
OPTS = ["local_temperature", "remote_temperature", "remote_source_offline"]


def _climate(hass, cur, state="heat"):
    hass.states.async_set(EID, state, {"current_temperature": cur, "temperature": 22, "hvac_action": "idle",
                                       "hvac_modes": ["off", "heat", "auto"], "min_temp": 5, "max_temp": 30})


async def _make(hass, maker):
    await async_setup_component(hass, "homeassistant", {})
    calls = []

    async def rec(call):
        calls.append((call.domain, call.service, dict(call.data)))

    for svc in ("set_temperature", "set_hvac_mode", "set_preset_mode"):
        hass.services.async_register("climate", svc, rec)
    other = MockConfigEntry(domain="mqtt")
    other.add_to_hass(hass)
    dev = dr.async_get(hass).async_get_or_create(config_entry_id=other.entry_id, identifiers={("mqtt", "trv1")},
                                                 manufacturer=maker, model="TRV")
    reg = er.async_get(hass)
    reg.async_get_or_create("climate", "mqtt", "trv1_c", suggested_object_id="wz_heizung", device_id=dev.id)
    reg.async_get_or_create("number", "mqtt", "trv1_external_temperature_input", suggested_object_id="wz_heizung_external_temperature_input", device_id=dev.id)
    reg.async_get_or_create("select", "mqtt", "trv1_temperature_sensor_select", suggested_object_id="wz_heizung_temperature_sensor_select", device_id=dev.id)
    _climate(hass, 23.6)
    hass.states.async_set(NUM, "19.9", {"min": 0, "max": 99.9})
    hass.states.async_set(SEL, "remote_temperature", {"options": OPTS})
    hass.states.async_set(SENSOR, "19.9", {"unit_of_measurement": "°C"})
    entry = MockConfigEntry(domain=DOMAIN, data={}, options={})
    entry.add_to_hass(hass)
    area = ar.async_get(hass).async_create("Wohnzimmer")
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    # erst nach dem Start: HomeRhythm bringt eine eigene select-Plattform mit, deren Dienst sonst den Mock ersetzt
    hass.services.async_register("number", "set_value", rec)
    hass.services.async_register("select", "select_option", rec)
    ctrl = hass.data[DOMAIN]["controller"]
    await ctrl.async_save_room({"name": "Wohnzimmer", "area_id": area.id, "climate_entities": [EID], "schedule": SCHED,
                                "kind": "direct", "temp_source": "sensors", "temp_sensors": [SENSOR]})
    await hass.async_block_till_done()
    rid = next(iter(ctrl.rooms))
    return ctrl, rid, calls


@pytest.fixture
async def sonoff(hass, enable_custom_integrations):
    return await _make(hass, "SONOFF")


@pytest.fixture
async def other(hass, enable_custom_integrations):
    return await _make(hass, "Irgendwer")


async def _tick(hass, ctrl, freezer, minutes):
    freezer.tick(timedelta(minutes=minutes))
    hass.states.async_set(SENSOR, "19.9", {"unit_of_measurement": "°C"}, force_update=True)  # Sensor lebt
    await ctrl._async_room_temps(dt_util.now())
    await hass.async_block_till_done()


def _sel_calls(calls):
    return [c for c in calls if c[:2] == ("select", "select_option")]


def _num_calls(calls):
    return [c for c in calls if c[:2] == ("number", "set_value")]


def _room(ctrl, rid):
    return next(r for r in ctrl.snapshot()["rooms"] if r["id"] == rid)


def test_own_sensor_rule():
    assert RT.own_sensor(23.6, 19.9, "remote_temperature", True)
    assert not RT.own_sensor(20.5, 19.9, "remote_temperature", True)  # < 1 °C: Rundung, Verzögerung
    assert not RT.own_sensor(23.6, 19.9, "remote_temperature", False)  # spiegelt nicht → nie raten
    assert RT.own_sensor(None, 19.9, "remote_source_offline", False)
    assert RT.own_sensor(None, 19.9, "local_temperature", False)


async def test_fallback_detected_and_fixed(hass, sonoff, freezer):
    """HA zeigt „remote“, Thermostat misst 23,6 °, Raum 19,9 °."""
    ctrl, rid, calls = sonoff
    await _tick(hass, ctrl, freezer, 1)
    assert not _sel_calls(calls)  # erst abwarten (Wert evtl. unterwegs)
    calls.clear()
    await _tick(hass, ctrl, freezer, 10)
    sel = _sel_calls(calls)
    assert sel and sel[0][2] == {"entity_id": SEL, "option": "remote_temperature"}  # obwohl HA schon „remote“ zeigt
    num = _num_calls(calls)
    assert num and num[-1][2]["value"] == 19.9
    assert calls.index(sel[0]) < calls.index(num[-1])  # erst Quelle, dann Wert
    room = _room(ctrl, rid)
    own = room["climates"][0]["own"]
    assert own["active"] and own["fixes"] == 1 and own["current"] == 23.6
    assert any("eigenen Fühler" in c for c in ctrl.room_temp_info(rid, ctrl.rooms[rid])["checks"])
    # nicht öfter als alle 15 Min.
    calls.clear()
    await _tick(hass, ctrl, freezer, 5)
    assert not _sel_calls(calls)
    await _tick(hass, ctrl, freezer, 11)
    assert _sel_calls(calls)
    assert _room(ctrl, rid)["climates"][0]["own"]["fixes"] == 2


async def test_recovers_and_message_goes_away(hass, sonoff, freezer):
    ctrl, rid, calls = sonoff
    await _tick(hass, ctrl, freezer, 1)
    await _tick(hass, ctrl, freezer, 10)
    assert _room(ctrl, rid)["climates"][0]["own"]["active"]
    _climate(hass, 19.9)  # übernimmt wieder den Raumwert
    await _tick(hass, ctrl, freezer, 1)
    own = _room(ctrl, rid)["climates"][0]["own"]
    assert own and not own["active"] and own["fixes"] == 1  # Zählung bleibt 24 Std. sichtbar
    assert not any("eigenen Fühler" in c for c in ctrl.room_temp_info(rid, ctrl.rooms[rid])["checks"])


async def test_unknown_maker_not_guessed_but_learned(hass, other, freezer):
    """Thermostate anderer Hersteller: erst wenn sie den Raumwert einmal als Ist zeigen, wird eine Abweichung gewertet."""
    ctrl, rid, calls = other
    await _tick(hass, ctrl, freezer, 1)
    await _tick(hass, ctrl, freezer, 20)
    assert not _sel_calls(calls)
    assert _room(ctrl, rid)["climates"][0]["own"] is None
    _climate(hass, 19.9)
    await _tick(hass, ctrl, freezer, 1)  # gelernt: zeigt den Raumwert
    _climate(hass, 23.6)
    await _tick(hass, ctrl, freezer, 1)
    await _tick(hass, ctrl, freezer, 10)
    assert _sel_calls(calls)


async def test_device_reports_offline_fix_at_once(hass, other, freezer):
    ctrl, rid, calls = other
    hass.states.async_set(SEL, "remote_source_offline", {"options": OPTS})
    await _tick(hass, ctrl, freezer, 1)
    assert _sel_calls(calls) and _num_calls(calls)


async def test_unknown_input_still_sent(hass, sonoff, freezer):
    """Eingang „unbekannt“ (nach Z2M-Neustart) darf das Senden nicht dauerhaft verhindern."""
    ctrl, rid, calls = sonoff
    _climate(hass, 19.9)
    hass.states.async_set(NUM, "unknown", {"min": 0, "max": 99.9})
    await _tick(hass, ctrl, freezer, 1)
    assert _num_calls(calls)


async def test_off_thermostat_left_alone(hass, sonoff, freezer):
    ctrl, rid, calls = sonoff
    _climate(hass, 23.6, state="off")
    await _tick(hass, ctrl, freezer, 1)
    await _tick(hass, ctrl, freezer, 20)
    assert not _sel_calls(calls)


async def test_resend_every_30_minutes_unchanged(hass, sonoff, freezer):
    """Gleicher Raumwert wird alle 30 Min. erneut gesendet (Sonoff verwirft ihn sonst nach 2 Std.) – nicht öfter."""
    ctrl, rid, calls = sonoff
    _climate(hass, 19.9)
    await _tick(hass, ctrl, freezer, 1)
    calls.clear()
    for _ in range(24):  # 2 Std. in 5-Min.-Schritten
        await _tick(hass, ctrl, freezer, 5)
    n = len(_num_calls(calls))
    assert 3 <= n <= 4
    assert all(c[2]["value"] == 19.9 for c in _num_calls(calls))


def test_internal_temperatures_not_offered():
    """0.12.7: Chip-/CPU-Temperaturen (z. B. Zigbee-Stick) sind keine Raumfühler."""
    from types import SimpleNamespace as NS
    from custom_components.home_rhythm.controller import _internal_temp
    st = lambda n: NS(attributes={"friendly_name": n})
    ent = lambda eid, cat=None: NS(entity_id=eid, entity_category=cat, original_name=None)
    assert _internal_temp(ent("sensor.stick_core_chip_temperatur"), st("Stick Core-Chip-Temperatur"))
    assert _internal_temp(ent("sensor.stick_zigbee_chip_temperatur"), st("Stick Zigbee-Chip-Temperatur"))
    assert _internal_temp(ent("sensor.x_temp", "diagnostic"), st("X Temperatur"))
    assert not _internal_temp(ent("sensor.kueche_temperatur"), st("Küche Temperatur"))
    assert not _internal_temp(ent("sensor.balkontuer_temperatur"), st("Balkontür Temperatur"))
