"""0.10.0: Thermostat auf „auto“ (eigener Wochenplan im Gerät) und verknüpfte Tagesarten („wie Mo–Fr“).

„auto“: Bei Art „Thermostat direkt“ ist ein Sollwert-Wechsel im Gerätemodus „auto“ keine Hand-Änderung.
HomeRhythm stellt einmal auf „heat“ zurück; nach AUTO_RESET_MAX-mal in 24 h hört es auf und meldet es.
"""
from datetime import timedelta

import pytest
from homeassistant.helpers import area_registry as ar, entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm.const import AUTO_RESET_MAX, DOMAIN, STARTUP_GRACE_SECONDS

SCHED = {"wd": [["00:00", "24:00", "nacht"]], "sa": [["00:00", "24:00", "nacht"]], "so": [["00:00", "24:00", "nacht"]]}
EID = "climate.heizung_wohnzimmer"
ATTRS = {"current_temperature": 20.7, "hvac_action": "heating", "hvac_modes": ["off", "heat", "auto"], "target_temp_step": 0.5,
         "min_temp": 5, "max_temp": 30}


@pytest.fixture
async def setup(hass, enable_custom_integrations):
    await async_setup_component(hass, "homeassistant", {})
    calls = []

    async def record(call):
        calls.append((call.service, dict(call.data)))

    for svc in ("set_temperature", "set_hvac_mode", "set_preset_mode"):
        hass.services.async_register("climate", svc, record)
    entry = MockConfigEntry(domain=DOMAIN, data={}, options={})
    entry.add_to_hass(hass)
    area = ar.async_get(hass).async_create("Wohnzimmer")
    er.async_get(hass).async_get_or_create("climate", "test", "wz", suggested_object_id="heizung_wohnzimmer")
    hass.states.async_set(EID, "heat", {**ATTRS, "temperature": 17})
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    ctrl = hass.data[DOMAIN]["controller"]
    await ctrl.async_save_room({"name": "Wohnzimmer", "area_id": area.id, "climate_entities": [EID], "schedule": SCHED, "kind": "direct"})
    await hass.async_block_till_done()
    ctrl._started_at = dt_util.utcnow() - timedelta(seconds=STARTUP_GRACE_SECONDS + 1)
    rid = next(iter(ctrl.rooms))
    await ctrl.async_update(apply=True)
    await hass.async_block_till_done()
    _age(ctrl)
    calls.clear()
    return ctrl, rid, calls


def _age(ctrl):
    """Echo-Fenster der letzten eigenen Befehle vorbei lassen (das Test-Gerät meldet ohne HA-Kontext)."""
    for last in ctrl._last_sent.values():
        last["at"] -= timedelta(minutes=20)
        last.pop("prev", None)


async def _device_auto(hass, temp):
    """Gerät (ohne HA-Kontext) steht auf „auto“ und meldet den Sollwert aus seinem eigenen Wochenplan."""
    hass.states.async_set(EID, "auto", {**ATTRS, "temperature": temp})
    await hass.async_block_till_done()


async def test_auto_is_not_manual_and_is_reset_to_heat(hass, setup):
    ctrl, rid, calls = setup
    await _device_auto(hass, 21)
    assert not ctrl.manual, "Wechsel aus dem Gerätezeitplan darf keine Hand-Änderung sein"
    assert ("set_hvac_mode", {"entity_id": EID, "hvac_mode": "heat"}) in calls
    room = next(r for r in ctrl.snapshot()["rooms"] if r["id"] == rid)
    assert room["climates"][0]["auto"]["resets"] == 1
    assert any("zurück auf Heizen" in (f.get("note") or "") for f in room["foreign"])


async def test_auto_gives_up_after_limit(hass, setup):
    ctrl, rid, calls = setup
    for i in range(AUTO_RESET_MAX):
        await _device_auto(hass, 21 + i * 0.5)
        hass.states.async_set(EID, "heat", {**ATTRS, "temperature": 17})  # zurückgestellt
        await hass.async_block_till_done()
        _age(ctrl)
    assert len(ctrl._auto_resets[EID]) == AUTO_RESET_MAX
    calls.clear()
    await _device_auto(hass, 22)
    assert not ctrl.manual
    assert not [c for c in calls if c[0] == "set_hvac_mode"], "nach dem Limit nicht mehr dagegen ansenden"
    await ctrl.async_update(apply=True)
    await hass.async_block_till_done()
    assert not calls, "auch der regelmäßige Abgleich lässt das Gerät in Ruhe"
    info = next(r for r in ctrl.snapshot()["rooms"] if r["id"] == rid)["climates"][0]["auto"]
    assert info["gave_up_until"]
    # 24 h nach dem letzten Zurückstellen gilt wieder: zurück auf Heizen
    ctrl._auto_resets[EID] = [t - timedelta(hours=25) for t in ctrl._auto_resets[EID]]
    ctrl._auto_gaveup[EID] -= timedelta(hours=25)
    _age(ctrl)
    await _device_auto(hass, 21)
    assert ("set_hvac_mode", {"entity_id": EID, "hvac_mode": "heat"}) in calls


async def test_keep_device_mode_leaves_auto_alone(hass, setup):
    """Wer „auto“ bewusst nutzt: „Thermostat-Modus nicht ändern“ – dann wie bisher (Hand-Änderung, kein Zurückstellen)."""
    ctrl, rid, calls = setup
    await ctrl.async_save_room({**ctrl.rooms[rid], "keep_device_mode": True})
    await hass.async_block_till_done()
    _age(ctrl)
    calls.clear()
    await _device_auto(hass, 21)
    assert ctrl.manual
    assert not [c for c in calls if c[0] == "set_hvac_mode"]


async def test_other_kinds_unchanged(hass, setup):
    """FRITZ!DECT, Better Thermostat, andere Regel-Integrationen: „auto“ bedeutet dort anderes – unverändert."""
    ctrl, rid, calls = setup
    await ctrl.async_save_room({**ctrl.rooms[rid], "kind": "integration"})
    await hass.async_block_till_done()
    _age(ctrl)
    calls.clear()
    await _device_auto(hass, 21)
    assert not ctrl._auto_resets and ctrl.manual  # wie bisher: Hand-Änderung


async def test_like_copies_and_follows(hass, setup):
    ctrl, rid, _ = setup
    wd = [["06:00", "22:00", "komfort"]]
    await ctrl.async_save_room({**ctrl.rooms[rid], "schedule": {**SCHED, "wd": wd}, "schedule_like": {"sa": "wd", "so": "sa"}})
    r = ctrl.rooms[rid]
    assert r["schedule_like"] == {"sa": "wd", "so": "sa"}
    assert r["schedule"]["sa"] == wd and r["schedule"]["so"] == wd
    # Mo–Fr ändern → Samstag und Sonntag ziehen mit
    wd2 = [["07:00", "22:00", "komfort"]]
    await ctrl.async_save_room({**r, "schedule": {**r["schedule"], "wd": wd2}})
    r = ctrl.rooms[rid]
    assert r["schedule"]["sa"] == wd2 and r["schedule"]["so"] == wd2


async def test_like_unlinks_when_day_edited_alone(hass, setup):
    """Ändert jemand den verknüpften Tag selbst (z. B. im Editor von UI v1), löst sich die Verknüpfung."""
    ctrl, rid, _ = setup
    wd = [["06:00", "22:00", "komfort"]]
    await ctrl.async_save_room({**ctrl.rooms[rid], "schedule": {**SCHED, "wd": wd}, "schedule_like": {"sa": "wd"}})
    r = ctrl.rooms[rid]
    sa = [["08:00", "23:00", "komfort"]]
    await ctrl.async_save_room({**r, "schedule": {**r["schedule"], "sa": sa}})
    r = ctrl.rooms[rid]
    assert "sa" not in r["schedule_like"] and r["schedule"]["sa"] == sa


async def test_like_ignores_unknown(hass, setup):
    ctrl, rid, _ = setup
    await ctrl.async_save_room({**ctrl.rooms[rid], "schedule_like": {"sa": "so", "so": "xx", "wd": "sa"}})
    assert ctrl.rooms[rid]["schedule_like"] == {}
