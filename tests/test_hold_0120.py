"""0.12.0 „Gilt bis“ für Zeitpläne: von Hand bis Uhrzeit / für Minuten, übernächster Schaltpunkt, Neustart, Rechte."""
from datetime import timedelta

import pytest
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed

from custom_components.home_rhythm.const import DOMAIN


@pytest.fixture
async def setup(hass: HomeAssistant, enable_custom_integrations):
    await async_setup_component(hass, "homeassistant", {})
    await async_setup_component(hass, "input_boolean", {"input_boolean": {"lampe1": {}, "lampe2": {}}})
    entry = MockConfigEntry(domain=DOMAIN, data={}, options={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return hass.data[DOMAIN]["controller"]


async def save(ctrl):
    flow = {"type": "plan", "kind": "switch", "name": "Abendlicht", "devices": ["input_boolean.lampe1", "input_boolean.lampe2"], "mode": "simple",
            "simple": {"rows": {"mf": {"like": "own", "open": {"ref": "time", "time": "16:00"}}, "sa": {"like": "mf"}, "so": {"like": "mf"}, "hol": {"like": "mf"}},
                       "close": {"ref": "time", "time": "23:00"}}}
    return await ctrl.runner.async_save_flow(flow, sync=False)


async def tick(hass, freezer, minutes):
    for _ in range(minutes):
        freezer.tick(timedelta(minutes=1))
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done(wait_background_tasks=True)


def state(hass, e="input_boolean.lampe1"):
    return hass.states.get(e).state


async def test_hold_until_time_skips_point_then_back_to_plan(hass, setup, freezer):
    ctrl = setup
    freezer.move_to(dt_util.now().replace(hour=15, minute=50, second=0, microsecond=0))
    fid = await save(ctrl)
    await ctrl.runner.async_switch_all(fid, "off")
    until = (dt_util.now().replace(hour=16, minute=30)).isoformat()
    assert await ctrl.runner.async_hold(fid, until) == until
    await tick(hass, freezer, 12)  # 16:00 → ausgelassen
    assert state(hass) == "off"
    assert any("ausgelassen" in x["text"] for x in ctrl.runner.logs[fid])
    await tick(hass, freezer, 31)  # 16:30 vorbei → zurück zum Plan (an)
    assert state(hass) == "on" and state(hass, "input_boolean.lampe2") == "on"
    assert fid not in ctrl.runner.hold
    assert any("zurück zum Plan" in x["text"] for x in ctrl.runner.logs[fid])


async def test_hold_minutes_and_next2(hass, setup, freezer):
    ctrl = setup
    freezer.move_to(dt_util.now().replace(hour=10, minute=0, second=0, microsecond=0))
    fid = await save(ctrl)
    iso = await ctrl.runner.async_hold(fid, minutes=90)
    assert abs((dt_util.parse_datetime(iso) - dt_util.now()).total_seconds() - 5400) < 2
    # übernächster = nächsten auslassen (wie bisher „überspringen“), Halten endet
    assert await ctrl.runner.async_hold(fid, "next2") is None
    assert fid in ctrl.runner.skip and fid not in ctrl.runner.hold
    assert await ctrl.runner.async_hold(fid, "next") is None
    assert fid not in ctrl.runner.skip
    with pytest.raises(ValueError):
        await ctrl.runner.async_hold(fid, "2020-01-01T10:00:00+00:00")  # Vergangenheit
    with pytest.raises(ValueError):
        await ctrl.runner.async_hold(fid, "quatsch")


async def test_hold_survives_restart(hass, setup, freezer):
    ctrl = setup
    freezer.move_to(dt_util.now().replace(hour=15, minute=50, second=0, microsecond=0))
    fid = await save(ctrl)
    until = dt_util.now().replace(hour=16, minute=20).isoformat()
    await ctrl.runner.async_hold(fid, until)
    data = ctrl.runner.storage_data()
    assert data["flows"]["hold"][fid] == until
    # wie nach einem Neustart: Zeitgeber weg, Zustand aus dem Speicher, neu aufziehen
    r = ctrl.runner
    r._hold_clear(fid)
    r.hold[fid] = until
    r._rearm_holds()
    await tick(hass, freezer, 31)
    assert fid not in r.hold and state(hass) == "on"


async def test_ws_hold_no_admin_needed_and_validates(hass, setup, hass_ws_client, hass_read_only_access_token):
    ctrl = setup
    fid = await save(ctrl)
    ws = await hass_ws_client(hass, hass_read_only_access_token)
    await ws.send_json({"id": 1, "type": "home_rhythm/flow/hold", "flow_id": fid, "minutes": 30})
    msg = await ws.receive_json()
    assert msg["success"], msg
    assert ctrl.runner.hold[fid]
    await ws.send_json({"id": 2, "type": "home_rhythm/flow/hold", "flow_id": fid, "minutes": 5000})
    msg = await ws.receive_json()
    assert not msg["success"]
    await ws.send_json({"id": 3, "type": "home_rhythm/flow/hold", "flow_id": "gibtsnicht", "until": "next"})
    msg = await ws.receive_json()
    assert not msg["success"]


async def test_ws_ui_set_admin_only_and_saved(hass, setup, hass_ws_client, hass_read_only_access_token):
    ctrl = setup
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "home_rhythm/ui/set", "show": ["v3", "v1"], "default": "v3"})
    msg = await ws.receive_json()
    assert msg["success"], msg
    assert ctrl.ui_set == {"show": ["v1", "v3"], "default": "v3"}
    assert ctrl.snapshot()["ui_set"]["default"] == "v3"
    await ws.send_json({"id": 2, "type": "home_rhythm/ui/set", "show": ["v1"], "default": "v3"})
    assert not (await ws.receive_json())["success"]
    ro = await hass_ws_client(hass, hass_read_only_access_token)
    await ro.send_json({"id": 1, "type": "home_rhythm/ui/set", "show": ["v1"], "default": "v1"})
    assert not (await ro.receive_json())["success"]
