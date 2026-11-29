"""0.10.2: Hinweis „fremd gesteuert“ unterscheidet Zeitplan und Hand; lange Hand-Änderung über dem Plan.

- derselbe Wert an 3 Tagen etwa zur gleichen Zeit ohne HA-Ursache → Hinweis (vermutlich Zeitplan), Text passend zur Art
- wechselnde Werte → nur ein Tipp („wird von Hand verstellt“), kein Hinweis
- „auto“-Wechsel zählen nicht mit (die behandelt die „auto“-Rückstellung aus 0.10.0)
- Hand-Änderung seit ≥ 3 h über dem Plan → manual_long im Raum (nur Anzeige)
"""
from datetime import timedelta

import pytest
from homeassistant.helpers import area_registry as ar, entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm import engine as E
from custom_components.home_rhythm.const import DOMAIN, LONG_MANUAL_SECONDS

SCHED = {"wd": [["00:00", "24:00", "nacht"]], "sa": [["00:00", "24:00", "nacht"]], "so": [["00:00", "24:00", "nacht"]]}
EID = "climate.heizung_bad"
ATTRS = {"current_temperature": 20.0, "hvac_action": "idle", "hvac_modes": ["off", "heat", "auto"], "min_temp": 5, "max_temp": 30}


@pytest.fixture
async def setup(hass, enable_custom_integrations):
    await async_setup_component(hass, "homeassistant", {})
    for svc in ("set_temperature", "set_hvac_mode"):
        hass.services.async_register("climate", svc, lambda call: None)
    entry = MockConfigEntry(domain=DOMAIN, data={}, options={})
    entry.add_to_hass(hass)
    area = ar.async_get(hass).async_create("Bad")
    er.async_get(hass).async_get_or_create("climate", "test", "bad", suggested_object_id="heizung_bad")
    hass.states.async_set(EID, "heat", {**ATTRS, "temperature": 17})
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    ctrl = hass.data[DOMAIN]["controller"]
    await ctrl.async_save_room({"name": "Bad", "area_id": area.id, "climate_entities": [EID], "schedule": SCHED, "kind": "direct"})
    await hass.async_block_till_done()
    return ctrl, next(iter(ctrl.rooms))


def _log(ctrl, values, hour=14, minute=25):
    """Fremde Änderungen am Gerät: je Tag (gestern, vorgestern …) ein Wert um hour:minute."""
    base = dt_util.now().replace(hour=hour, minute=minute, second=0, microsecond=0)
    ctrl.foreign_log[EID] = [
        {"at": (base - timedelta(days=i + 1)).isoformat(), "kind": "device", "name": "am Gerät / extern", "ref": None, "value": v, "minute": hour * 60 + minute}
        for i, v in enumerate(values)
    ]


def _room(ctrl, rid):
    return next(r for r in ctrl.snapshot()["rooms"] if r["id"] == rid)


async def test_hand_pattern_is_only_a_tip(hass, setup):
    ctrl, rid = setup
    _log(ctrl, ["22.5 °C", "22 °C", "23 °C"])
    room = _room(ctrl, rid)
    assert room["hints"] == [], "Drehen von Hand ist kein Hinweis „fremd gesteuert“"
    assert len(room["tips"]) == 1
    tip = room["tips"][0]
    assert "von Hand verstellt" in tip["text"] and "14:30" in tip["text"] and "Fritz" not in tip["text"]
    # ausblendbar wie Hinweise
    await ctrl.async_dismiss_hint(tip["id"])
    assert _room(ctrl, rid)["tips"] == []


async def test_same_value_is_schedule_hint_text_per_kind(hass, setup):
    ctrl, rid = setup
    _log(ctrl, ["19 °C", "19 °C", "19 °C"], hour=17, minute=45)
    room = _room(ctrl, rid)
    assert len(room["hints"]) == 1 and room["tips"] == []
    text = room["hints"][0]["text"]
    assert "auf 19 °C" in text and "Zeitplan" in text and "Fritz" not in text and "Thermostat" in text
    # Art FRITZ!DECT → Fritz!Box im Text
    ctrl.rooms[rid]["kind"] = "fritz"
    assert "Fritz!Box" in _room(ctrl, rid)["hints"][0]["text"]


async def test_auto_values_are_not_counted(hass, setup):
    ctrl, rid = setup
    _log(ctrl, ["auto 19 °C", "auto 19 °C", "auto 21 °C"], hour=17, minute=48)
    room = _room(ctrl, rid)
    assert room["hints"] == [] and room["tips"] == []


async def test_two_days_are_not_enough(hass, setup):
    ctrl, rid = setup
    _log(ctrl, ["19 °C", "19 °C"])
    room = _room(ctrl, rid)
    assert room["hints"] == [] and room["tips"] == []


async def test_long_manual_above_plan(hass, setup):
    ctrl, rid = setup
    now = dt_util.now()
    plan = ctrl.evaluate_room(rid)
    # kurz: noch kein Hinweis
    ctrl.manual[rid] = E.Manual(temperature=plan.temperature + 5, hvac_mode="heat", until=now + timedelta(hours=8), source="am Gerät / extern", since=now - timedelta(hours=1))
    assert _room(ctrl, rid)["manual_long"] is None
    # lang und über dem Plan
    ctrl.manual[rid] = E.Manual(temperature=plan.temperature + 5, hvac_mode="heat", until=now + timedelta(hours=8), source="am Gerät / extern",
                                since=now - timedelta(seconds=LONG_MANUAL_SECONDS + 60))
    ml = _room(ctrl, rid)["manual_long"]
    assert ml and ml["temperature"] == plan.temperature + 5 and ml["plan_temperature"] == plan.temperature and ml["plan_level"]
    # lang, aber kälter als der Plan → kein Hinweis (spart Energie)
    ctrl.manual[rid] = E.Manual(temperature=plan.temperature - 2, hvac_mode="heat", until=now + timedelta(hours=8), source="Benutzer",
                                since=now - timedelta(hours=5))
    assert _room(ctrl, rid)["manual_long"] is None
    # „aus“ von Hand → kein Hinweis
    ctrl.manual[rid] = E.Manual(temperature=None, hvac_mode="off", until=now + timedelta(hours=8), source="Benutzer", since=now - timedelta(hours=5))
    assert _room(ctrl, rid)["manual_long"] is None
