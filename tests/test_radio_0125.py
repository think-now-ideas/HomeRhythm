"""0.12.5: Funk – 30 Tage Stundenwerte, 7 Tage Ereignisse, Marken statt „Zählung neu beginnen“, Zeitraum-Abfrage.

Das Thermostat ist nur ein Zustand in Home Assistant; `climate.set_temperature` tut nichts.
"""
from datetime import timedelta

import pytest
from homeassistant.helpers import area_registry as ar, entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm import radio as RD
from custom_components.home_rhythm.const import DOMAIN, STARTUP_GRACE_SECONDS, STUCK_SECONDS
from custom_components.home_rhythm.radio import RadioLog

SCHED = {"wd": [["00:00", "24:00", "nacht"]], "sa": [["00:00", "24:00", "nacht"]], "so": [["00:00", "24:00", "nacht"]]}
EID = "climate.heizung_kueche"
ATTRS = {"current_temperature": 20.7, "hvac_action": "heating", "hvac_modes": ["off", "heat", "auto"], "target_temp_step": 0.5,
         "min_temp": 5, "max_temp": 30}


@pytest.fixture
async def setup(hass, enable_custom_integrations):
    await async_setup_component(hass, "homeassistant", {})

    async def ignore(call):
        return None

    for svc in ("set_temperature", "set_hvac_mode", "set_preset_mode"):
        hass.services.async_register("climate", svc, ignore)
    entry = MockConfigEntry(domain=DOMAIN, data={}, options={})
    entry.add_to_hass(hass)
    area = ar.async_get(hass).async_create("Küche")
    er.async_get(hass).async_get_or_create("climate", "test", "ku", suggested_object_id="heizung_kueche")
    hass.states.async_set(EID, "heat", {**ATTRS, "temperature": 21})
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    ctrl = hass.data[DOMAIN]["controller"]
    await ctrl.async_save_room({"name": "Küche", "area_id": area.id, "climate_entities": [EID], "schedule": SCHED})
    await hass.async_block_till_done()
    ctrl._started_at = dt_util.utcnow() - timedelta(seconds=STARTUP_GRACE_SECONDS + 1)
    return ctrl, next(iter(ctrl.rooms))


def test_keep_30_days_and_events_7_days():
    log, t0 = RadioLog(), dt_util.utcnow()
    log.command_done("climate.x", t0, t0 + timedelta(seconds=30), 1, STUCK_SECONDS, "19 °C")
    log.command_lost("climate.x", t0, t0 + timedelta(minutes=20), 3, "19 °C", "abgelöst")
    log.prune(t0 + timedelta(days=6))
    assert len(log.data["climate.x"]["ev"]) == 1  # Ereignis 6 Tage später noch da (vorher 26 h)
    log.prune(t0 + timedelta(days=8))
    assert log.data["climate.x"]["ev"] == [] and log.data["climate.x"]["b"]  # Ereignis weg, Stundenwert bleibt
    log.prune(t0 + timedelta(days=29))
    assert log.data["climate.x"]["b"]
    log.prune(t0 + timedelta(days=RD.KEEP_DAYS + 1))
    assert log.data["climate.x"]["b"] == {}


def test_marks_add_delete_persist_and_limits():
    log, now = RadioLog(), dt_util.utcnow()
    m = log.add_mark("  Stick   gewechselt ", now - timedelta(hours=2), now)
    assert m["name"] == "Stick gewechselt" and len(m["id"]) == 8
    with pytest.raises(ValueError):
        log.add_mark("", now, now)
    with pytest.raises(ValueError):
        log.add_mark("Zukunft", now + timedelta(hours=1), now)
    with pytest.raises(ValueError):
        log.add_mark("zu alt", now - timedelta(days=40), now)
    log.add_mark("x" * 100, now, now)
    assert len(log.marks[-1]["name"]) == RD.MARK_NAME_LEN
    other = RadioLog()
    other.load({**log.dump(), "marks": [*log.dump()["marks"], {"id": 5, "at": "kaputt", "name": "<b>"}]})
    assert [x["name"] for x in other.marks] == [x["name"] for x in log.marks]  # Kaputtes wird verworfen
    for i in range(RD.MAX_MARKS + 5):
        log.add_mark(f"M{i}", now, now)
    assert len(log.marks) == RD.MAX_MARKS
    assert log.delete_mark(log.marks[0]["id"]) and not log.delete_mark("deadbeef")


def test_newest_mark_starts_yellow_count():
    log, now = RadioLog(), dt_util.utcnow()
    log.command_lost("climate.x", now - timedelta(hours=3), now - timedelta(hours=2), 3, "19 °C", "abgelöst")
    assert log.summary("climate.x", now, STUCK_SECONDS)["level"] == "y"
    log.add_mark("Stick gewechselt", now - timedelta(hours=1), now)
    assert log.summary("climate.x", now, STUCK_SECONDS)["level"] == ""  # Umbau: alte Aussetzer nicht mehr gelb


def test_range_returns_buckets_and_events():
    log, now = RadioLog(), dt_util.utcnow()
    old = now - timedelta(days=10)
    log.command_done("climate.x", old, old + timedelta(seconds=20), 1, STUCK_SECONDS, "19 °C")
    log.command_done("climate.x", now - timedelta(hours=2), now - timedelta(hours=1, minutes=40), 4, STUCK_SECONDS, "21 °C")
    log.went_offline("climate.x", now - timedelta(minutes=30))
    r = log.range("climate.x", now - timedelta(days=3), now, now, STUCK_SECONDS)
    assert sum(b["late"] for b in r["b"].values()) == 1 and sum(b["ok"] for b in r["b"].values()) == 0
    assert [e["k"] for e in r["ev"]] == ["late", "off"] and r["ev"][-1]["e"] is None  # weg – dauert an
    r30 = log.range("climate.x", now - timedelta(days=30), now, now, STUCK_SECONDS)
    assert sum(b["ok"] for b in r30["b"].values()) == 1
    hang = {"since": now - timedelta(minutes=20), "tries": 2, "want": "18 °C"}
    assert any(e["k"] == "hang" for e in log.range("climate.x", now - timedelta(hours=1), now, now, STUCK_SECONDS, hang)["ev"])


async def test_ws_range_and_marks_rights(hass, setup, hass_ws_client, hass_read_only_access_token):
    ctrl, rid = setup
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "home_rhythm/radio/range"})
    r = await client.receive_json()
    assert r["success"]
    res = r["result"]
    assert [e["entity_id"] for e in res["ents"]] == [EID] and res["ents"][0]["room"] == "Küche"
    assert set(res["ents"][0]) >= {"b", "ev", "last_seen", "limit", "fritz", "room_value", "offline"}
    assert "temperature" not in res["ents"][0]  # keine Messwerte
    # Zeitraum weiter zurück als gespeichert wird auf die Zählung begrenzt
    await client.send_json({"id": 2, "type": "home_rhythm/radio/range", "start": "2020-01-01T00:00:00+00:00"})
    r = await client.receive_json()
    assert r["success"] and dt_util.parse_datetime(r["result"]["from"]) >= dt_util.utcnow() - timedelta(days=RD.KEEP_DAYS)
    await client.send_json({"id": 3, "type": "home_rhythm/radio/range", "start": "kein datum"})
    assert not (await client.receive_json())["success"]
    # Marke setzen (Admin)
    await client.send_json({"id": 4, "type": "home_rhythm/radio/mark", "do": "add", "name": "Stick gewechselt"})
    r = await client.receive_json()
    assert r["success"] and r["result"]["mark"]["name"] == "Stick gewechselt"
    mid = r["result"]["mark"]["id"]
    assert ctrl.snapshot()["radio_marks"][0]["id"] == mid
    await client.send_json({"id": 5, "type": "home_rhythm/radio/mark", "do": "add", "name": "x", "evil": 1})
    assert not (await client.receive_json())["success"]  # unbekannte Felder abgelehnt
    await client.send_json({"id": 6, "type": "home_rhythm/radio/mark", "do": "delete", "mark": "../etc"})
    assert not (await client.receive_json())["success"]
    # Nicht-Admin: lesen ja, Marken nein
    ro = await hass_ws_client(hass, hass_read_only_access_token)
    await ro.send_json({"id": 7, "type": "home_rhythm/radio/range"})
    assert (await ro.receive_json())["success"]
    await ro.send_json({"id": 8, "type": "home_rhythm/radio/mark", "do": "delete", "mark": mid})
    r = await ro.receive_json()
    assert not r["success"] and r["error"]["code"] == "unauthorized"
    await client.send_json({"id": 9, "type": "home_rhythm/radio/mark", "do": "delete", "mark": mid})
    assert (await client.receive_json())["success"] and ctrl.radio.marks == []
