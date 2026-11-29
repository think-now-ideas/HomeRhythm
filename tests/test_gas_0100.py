"""0.10.0: Gas-Sensoren in den Optionen; der Zustand meldet Einheit und Probleme (ohne Zustandsklasse keine Statistik)."""
import pytest
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm.const import DOMAIN


@pytest.fixture
async def ctrl_with(hass, enable_custom_integrations):
    async def make(options, states):
        await async_setup_component(hass, "homeassistant", {})
        for eid, (val, attrs) in states.items():
            hass.states.async_set(eid, val, attrs)
        entry = MockConfigEntry(domain=DOMAIN, data={}, options=options)
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        return hass.data[DOMAIN]["controller"]
    return make


async def test_gas_ok_and_water(ctrl_with):
    ctrl = await ctrl_with({"gas_sensor": "sensor.gas_h", "gas_ww_sensor": "sensor.gas_w", "gas_kwh_per_m3": 10.3},
                           {"sensor.gas_h": ("8.9", {"unit_of_measurement": "m³", "state_class": "total_increasing", "friendly_name": "Gas Heizung"}),
                            "sensor.gas_w": ("1.2", {"unit_of_measurement": "kWh", "state_class": "total"})})
    g = ctrl.snapshot()["energy"]["gas"]
    assert g["heating"] == {"entity_id": "sensor.gas_h", "name": "Gas Heizung", "unit": "m³", "problem": None}
    assert g["water"]["unit"] == "kWh" and g["water"]["problem"] is None
    assert g["kwh_per_m3"] == 10.3


async def test_gas_problems(ctrl_with):
    ctrl = await ctrl_with({"gas_sensor": "sensor.gas_h", "gas_ww_sensor": "sensor.fehlt"},
                           {"sensor.gas_h": ("8.9", {"unit_of_measurement": "m³"})})
    g = ctrl.snapshot()["energy"]["gas"]
    assert "Zustandsklasse" in g["heating"]["problem"]
    assert g["water"]["problem"] == "nicht gefunden"


async def test_gas_none(ctrl_with):
    ctrl = await ctrl_with({}, {})
    g = ctrl.snapshot()["energy"]["gas"]
    assert g["heating"] is None and g["water"] is None and g["kwh_per_m3"] == 10.0


async def test_energy_save_ws(hass, ctrl_with, hass_ws_client):
    """Einrichtung in UI v2: Energie & Gas speichern (Admin), gleiches Schema wie der Optionen-Dialog; Fehler lesbar."""
    ctrl = await ctrl_with({}, {"sensor.gas_h": ("8.9", {"unit_of_measurement": "m³", "state_class": "total_increasing"})})
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "home_rhythm/energy/save", "settings": {"gas_sensor": "sensor.gas_h", "gas_kwh_per_m3": 10.4, "gas_price": 11.5}})
    res = await ws.receive_json()
    assert res["success"], res
    await hass.async_block_till_done()
    entry = hass.config_entries.async_entries("home_rhythm")[0]
    assert entry.options["gas_sensor"] == "sensor.gas_h" and entry.options["gas_kwh_per_m3"] == 10.4 and entry.options["gas_price"] == 11.5
    await ws.send_json({"id": 2, "type": "home_rhythm/energy/save", "settings": {"gas_kwh_per_m3": 99}})
    res = await ws.receive_json()
    assert not res["success"] and "gas_kwh_per_m3" in res["error"]["message"]
    # Sensor wieder entfernen
    await ws.send_json({"id": 3, "type": "home_rhythm/energy/save", "settings": {"gas_sensor": ""}})
    res = await ws.receive_json()
    assert res["success"], res
    await hass.async_block_till_done()
    assert hass.config_entries.async_entries("home_rhythm")[0].options["gas_sensor"] == ""
    snap = hass.data["home_rhythm"]["controller"].snapshot()
    assert snap["energy"]["settings"]["gas_kwh_per_m3"] == 10.4


async def test_energy_save_security(hass, ctrl_with, hass_ws_client, hass_read_only_access_token):
    """Sicherheit: nur Admins; nur Felder des Energie-Schritts – andere Optionen lassen sich darüber nicht ändern."""
    await ctrl_with({"season_entity": "input_select.jahreszeit"}, {})
    ws = await hass_ws_client(hass, hass_read_only_access_token)
    await ws.send_json({"id": 1, "type": "home_rhythm/energy/save", "settings": {"gas_price": 50}})
    res = await ws.receive_json()
    assert not res["success"] and res["error"]["code"] == "unauthorized"
    ws2 = await hass_ws_client(hass)
    await ws2.send_json({"id": 2, "type": "home_rhythm/energy/save", "settings": {"season_entity": "input_select.boese", "gas_price": 13}})
    res = await ws2.receive_json()
    assert res["success"], res
    await hass.async_block_till_done()
    opts = hass.config_entries.async_entries("home_rhythm")[0].options
    assert opts["season_entity"] == "input_select.jahreszeit" and opts["gas_price"] == 13
