"""0.11.0: Aus Automationen übernehmen – im Test-HA: lesen, anlegen (ruht), umschalten, zurück, Sammel-Automation, Rechte."""
import pytest
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm.const import DOMAIN

AUTOS = [
    {"id": "abend_an", "alias": "Abendlicht an", "triggers": [{"trigger": "time", "at": "18:00:00"}],
     "actions": [{"action": "input_boolean.turn_on", "target": {"entity_id": ["input_boolean.stehlampe", "input_boolean.lichterkette"]}}]},
    # Sammel-Automation: schaltet Geräte aus zwei Vorschlägen
    {"id": "alles_aus", "alias": "Alles aus 23 Uhr", "triggers": [{"trigger": "time", "at": "23:00:00"}],
     "actions": [{"action": "input_boolean.turn_off", "target": {"entity_id": ["input_boolean.stehlampe", "input_boolean.lichterkette", "input_boolean.deko"]}}]},
    {"id": "deko_an", "alias": "Deko an", "triggers": [{"trigger": "sun", "event": "sunset", "offset": "-00:30:00"}],
     "actions": [{"action": "input_boolean.turn_on", "target": {"entity_id": "input_boolean.deko"}}]},
    {"id": "heizung", "alias": "Heizung nach Modus", "triggers": [{"trigger": "state", "entity_id": "input_boolean.urlaub"}],
     "actions": [{"action": "climate.set_hvac_mode", "target": {"entity_id": "climate.x"}, "data": {"hvac_mode": "off"}}]},
    {"id": "mqtt_bleibt", "alias": "MQTT", "triggers": [{"trigger": "state", "entity_id": "input_boolean.urlaub"}],
     "actions": [{"action": "persistent_notification.create", "data": {"message": "x"}}]},
]


@pytest.fixture
async def setup(hass, enable_custom_integrations):
    await async_setup_component(hass, "homeassistant", {})
    await async_setup_component(hass, "input_boolean", {"input_boolean": {k: {} for k in ("stehlampe", "lichterkette", "deko", "urlaub")}})
    await async_setup_component(hass, "automation", {"automation": AUTOS})
    entry = MockConfigEntry(domain=DOMAIN, data={}, options={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return hass.data[DOMAIN]["controller"]


async def _ws(client, **msg):
    await client.send_json_auto_id(msg)
    return await client.receive_json()


def _p(res, name):
    return next(p for p in res["proposals"] if p["name"] == name)


async def test_flow_create_switch_back(hass, setup, hass_ws_client):
    ctrl = setup
    client = await hass_ws_client(hass)
    res = (await _ws(client, type="home_rhythm/ha_import/scan", refresh=True))["result"]
    assert res["total"] == 5 and [h["aid"] for h in res["heat"]] == ["heizung"]
    assert {k["aid"] for k in res["keep"]} == {"mqtt_bleibt"}
    licht = next(p for p in res["proposals"] if {o["aid"] for o in p["olds"]} == {"abend_an", "alles_aus"})
    deko = next(p for p in res["proposals"] if {o["aid"] for o in p["olds"]} == {"deko_an", "alles_aus"})
    assert licht["st"] == "neu" and licht["texts"]

    # anlegen: ruht, HA schaltet weiter
    res = (await _ws(client, type="home_rhythm/ha_import/act", pid=licht["pid"], do="create"))["result"]
    fid = _p(res, licht["name"])["flow_id"]
    assert ctrl.runner.flows[fid]["enabled"] is False and _p(res, licht["name"])["st"] == "ruht"
    assert _p(res, licht["name"])["cmp"]["week"][0]["same"]  # 7-Tage-Vergleich vorhanden und gleich

    # umschalten: eigene Automation aus, Sammel-Automation wartet auf „Deko“
    res = (await _ws(client, type="home_rhythm/ha_import/act", pid=licht["pid"], do="switch"))["result"]
    await hass.async_block_till_done()
    assert ctrl.runner.flows[fid]["enabled"] is True
    assert hass.states.get("automation.abendlicht_an").state == "off"
    assert hass.states.get("automation.alles_aus_23_uhr").state == "on"
    olds = {o["aid"]: o for o in _p(res, licht["name"])["olds"]}
    assert olds["alles_aus"]["others"][0]["st"] == "neu"

    # Deko auch umstellen → jetzt geht die Sammel-Automation aus
    await _ws(client, type="home_rhythm/ha_import/act", pid=deko["pid"], do="create")
    await _ws(client, type="home_rhythm/ha_import/act", pid=deko["pid"], do="switch")
    await hass.async_block_till_done()
    assert hass.states.get("automation.alles_aus_23_uhr").state == "off"

    # zurück zu HA: Ablauf ruht, beide alten wieder an (Automationen bleiben erhalten)
    res = (await _ws(client, type="home_rhythm/ha_import/act", pid=licht["pid"], do="back"))["result"]
    await hass.async_block_till_done()
    assert ctrl.runner.flows[fid]["enabled"] is False
    assert hass.states.get("automation.abendlicht_an").state == "on"
    assert hass.states.get("automation.alles_aus_23_uhr").state == "on"
    # bleibt nach Neustart gespeichert
    assert ctrl.ha_import.dump()["items"][licht["pid"]]["st"] == "ruht"


async def test_later_heat_and_rights(hass, setup, hass_ws_client, hass_read_only_access_token):
    client = await hass_ws_client(hass)
    res = (await _ws(client, type="home_rhythm/ha_import/scan"))["result"]
    pid = res["proposals"][0]["pid"]
    res = (await _ws(client, type="home_rhythm/ha_import/act", pid=pid, do="later"))["result"]
    assert next(p for p in res["proposals"] if p["pid"] == pid)["st"] == "later"
    res = (await _ws(client, type="home_rhythm/ha_import/act", pid=pid, do="new"))["result"]
    assert next(p for p in res["proposals"] if p["pid"] == pid)["st"] == "neu"
    # Heizungs-Automation abschalten: erlaubt; eine beliebige andere: nicht
    await _ws(client, type="home_rhythm/ha_import/automation", aid="heizung", on=False)
    await hass.async_block_till_done()
    assert hass.states.get("automation.heizung_nach_modus").state == "off"
    bad = await _ws(client, type="home_rhythm/ha_import/automation", aid="mqtt_bleibt", on=False)
    assert not bad["success"] and hass.states.get("automation.mqtt").state == "on"
    bad = await _ws(client, type="home_rhythm/ha_import/act", pid="../x", do="create")
    assert not bad["success"]
    # Nicht-Admins: nichts lesen, nichts schalten
    ro = await hass_ws_client(hass, hass_read_only_access_token)
    for msg in ({"type": "home_rhythm/ha_import/scan"}, {"type": "home_rhythm/ha_import/act", "pid": pid, "do": "create"},
                {"type": "home_rhythm/ha_import/automation", "aid": "heizung", "on": True}):
        r = await _ws(ro, **msg)
        assert not r["success"] and r["error"]["code"] == "unauthorized"
    # Zustand der Karte (alle Nutzer): nur Anzahl, keine Konfiguration
    snap = setup.snapshot()["ha_import"]
    assert set(snap) == {"open", "msgs", "today", "ruht", "flows"} and snap["open"] >= 1


async def test_remove_integration_turns_automations_back_on(hass, setup, hass_ws_client):
    """Wird HomeRhythm entfernt, gehen die vom Import ausgeschalteten Automationen wieder an."""
    client = await hass_ws_client(hass)
    res = (await _ws(client, type="home_rhythm/ha_import/scan"))["result"]
    deko = next(p for p in res["proposals"] if {o["aid"] for o in p["olds"]} == {"deko_an", "alles_aus"})
    await _ws(client, type="home_rhythm/ha_import/act", pid=deko["pid"], do="create")
    await _ws(client, type="home_rhythm/ha_import/act", pid=deko["pid"], do="switch")
    await hass.async_block_till_done()
    assert hass.states.get("automation.deko_an").state == "off"
    await setup.async_save()
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    assert hass.states.get("automation.deko_an").state == "on"


async def test_0113_switch_group_conflict_and_edit_link(hass, setup, hass_ws_client):
    """0.11.3: Zusammen umschalten (geteilte Sammel-Automation geht sofort aus), Hinweis bei Änderung, Link in den HA-Editor."""
    ctrl = setup
    client = await hass_ws_client(hass)
    res = (await _ws(client, type="home_rhythm/ha_import/scan"))["result"]
    licht = next(p for p in res["proposals"] if {o["aid"] for o in p["olds"]} == {"abend_an", "alles_aus"})
    assert {o["edit"] for o in licht["olds"]} == {"/config/automation/edit/abend_an", "/config/automation/edit/alles_aus"}
    res = (await _ws(client, type="home_rhythm/ha_import/act", pid=licht["pid"], do="switch_group"))["result"]
    await hass.async_block_till_done()
    assert {p["st"] for p in res["proposals"] if p["type"] == "plan"} == {"live"}
    for eid in ("automation.abendlicht_an", "automation.alles_aus_23_uhr", "automation.deko_an"):
        assert hass.states.get(eid).state == "off"
    # Deko zurück zu HA → Sammel-Automation wieder an; Licht in HomeRhythm ändern → Hinweis „HA schaltet noch mit“
    deko = next(p for p in res["proposals"] if {o["aid"] for o in p["olds"]} == {"deko_an", "alles_aus"})
    await _ws(client, type="home_rhythm/ha_import/act", pid=deko["pid"], do="back")
    await hass.async_block_till_done()
    assert hass.states.get("automation.alles_aus_23_uhr").state == "on"
    fid = next(p for p in res["proposals"] if p["pid"] == licht["pid"])["flow_id"]
    f = dict(ctrl.runner.flows[fid])
    f["simple"] = {**f["simple"], "close": {"ref": "time", "time": "22:30"}}
    await ctrl.runner.async_save_flow({**f, "id": fid})
    res = (await _ws(client, type="home_rhythm/ha_import/scan"))["result"]
    p = next(x for x in res["proposals"] if x["pid"] == licht["pid"])
    assert p["conflict"] and p["conflict"][0]["aid"] == "alles_aus"
    assert any(m["kind"] == "warn" and m["pid"] == licht["pid"] for m in res["msgs"])
