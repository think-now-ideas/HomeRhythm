"""0.11.0: Aus Automationen übernehmen – reine Analyse (importer.py) mit erfundenen, neutralen Beispielen."""
from datetime import date

import pytest

from custom_components.home_rhythm import flows as F
from custom_components.home_rhythm import importer as I

ENV = I.Env(
    resolve=lambda x: {"uuid-workday": "binary_sensor.arbeitstag", "uuid-cover-a": "cover.kueche", "uuid-motion": "binary_sensor.bewegung_hof"}.get(x, x if F.ENTITY_RE.match(str(x)) else None),
    device_entities=lambda d, dom: {"dev-kueche": ["cover.kueche"]}.get(d, []),
    place=lambda e: ("OG", None) if e in ("cover.kueche", "cover.bad") else (None, None),
    device_class=lambda e: "motion" if "bewegung" in e else None,
    season="input_select.jahreszeit", vacation="input_select.urlaub", workday="binary_sensor.arbeitstag",
    home_value="Urlaub zu Hause", vac_options=["kein Urlaub", "Urlaub zu Hause", "Urlaub unterwegs"],
)


def auto(aid, cfg, on=True, entity=None):
    return {"id": aid, "alias": cfg.get("alias", aid), "entity_id": entity or f"automation.{aid}", "on": on, "config": {"id": aid, **cfg}}


def time_auto(aid, at, actions, conds=None, **kw):
    return auto(aid, {"triggers": [{"trigger": "time", "at": at}], "conditions": conds or [], "actions": actions, **kw})


def cover(service, ents, **data):
    return {"action": f"cover.{service}", "target": {"entity_id": ents}, "data": data}


WORK = {"condition": "state", "entity_id": "binary_sensor.arbeitstag", "state": "on"}
FREE = {"condition": "state", "entity_id": "binary_sensor.arbeitstag", "state": "off"}
VAC_HOME = {"condition": "state", "entity_id": "input_select.urlaub", "state": "Urlaub zu Hause"}
NOT_VAC_HOME = {"condition": "or", "conditions": [{"condition": "state", "entity_id": "input_select.urlaub", "state": "kein Urlaub"},
                                                    {"condition": "state", "entity_id": "input_select.urlaub", "state": "Urlaub unterwegs"}]}


def props(res, type_=None):
    return [p for p in res["proposals"] if type_ is None or p["type"] == type_]


def test_four_automations_one_plan_simple_with_day_types():
    autos = [
        time_auto("a1", "06:45:00", [cover("open_cover", ["cover.kueche", "cover.bad"])], [{"condition": "and", "conditions": [WORK, NOT_VAC_HOME]}]),
        time_auto("a2", "08:30:00", [cover("open_cover", ["cover.kueche", "cover.bad"])], [{"condition": "or", "conditions": [FREE, VAC_HOME]}]),
        auto("a3", {"triggers": [{"trigger": "sun", "event": "sunset", "offset": "01:30:00"}],
                    "actions": [cover("close_cover", ["cover.kueche", "cover.bad"])]}),
    ]
    res = I.analyze(autos, ENV)
    (p,) = props(res)
    f = p["flow"]
    assert sorted(p["sources"]) == ["a1", "a2", "a3"]
    assert f["devices"] == ["cover.bad", "cover.kueche"] and f["name"] == "Rollläden OG" and f["enabled"] is False
    assert f["mode"] == "simple"
    rows = f["simple"]["rows"]
    assert rows["mf"]["open"] == {"ref": "time", "time": "06:45"}
    assert rows["sa"]["open"] == {"ref": "time", "time": "08:30"}
    assert rows["vacwd"]["like"] in ("sa", "so") and f["simple"]["close"] == {"ref": "sunset", "offset": 90, "unit": "min"}
    assert any(m["k"] == "join" for m in res["merge"])
    # 0.11.1: „Sonne +90 ODER 23:00“ (zwei Auslöser) = „spätestens 23:00“ + Absicherung 23:00 → bleibt einfach, mit Hinweis
    autos[2]["config"]["triggers"].append({"trigger": "time", "at": "23:00:00"})
    (p2,) = props(I.analyze(autos, ENV))
    s2 = p2["flow"]["simple"]
    assert p2["flow"]["mode"] == "simple" and s2["close"]["latest"] == "23:00" and s2["guard"] == "23:00"
    assert any("spätestens 23:00" in n for n in p2["notes"])


def test_workday_without_vacation_is_exact_for_vacation_at_home():
    """HA-Workday kennt keinen Urlaub: „Werktags 9 Uhr aus“ gilt auch bei Urlaub zu Hause an einem Werktag."""
    autos = [time_auto("t1", "09:00:00", [{"action": "switch.turn_off", "target": {"entity_id": "switch.fernseher"}}], [WORK])]
    (p,) = props(I.analyze(autos, ENV))
    pt = p["flow"]["points"] if p["flow"]["mode"] == "advanced" else F.simple_points(p["flow"]["simple"], "switch")
    types = {t for x in pt for t in x.get("types", [])}
    assert {"mf", "vacwd"} <= types and "sa" not in types and "hol" not in types


def test_season_condition_and_helper_chain_and_intermediate_value():
    autos = [
        time_auto("h1", "08:31:00", [cover("set_cover_position", ["cover.kueche"], position=2),
                                      {"action": "input_boolean.turn_on", "target": {"entity_id": "input_boolean.sommer"}}],
                  [{"condition": "state", "entity_id": "input_select.jahreszeit", "state": ["Heißphase"]}]),
        auto("h2", {"triggers": [{"trigger": "state", "entity_id": ["input_boolean.sommer"], "from": ["off"], "to": ["on"]}],
                    "conditions": [{"condition": "state", "entity_id": "input_select.jahreszeit", "state": ["Heißphase"]}],
                    "actions": [cover("set_cover_position", ["cover.kueche"], position=1)]}),
    ]
    res = I.analyze(autos, ENV)
    (p,) = props(res)
    assert sorted(p["sources"]) == ["h1"]  # h2 ist in h1 aufgegangen (Kette)
    pts = p["flow"]["points"] if "points" in p["flow"] else []
    assert [x.get("position") for x in pts] == [1]
    assert p["flow"]["conds"]["items"][0]["key"] == "season"
    assert any("Zwischenwert" in n for n in p["notes"]) and any("Hilfsschalter" in n for n in p["notes"])
    assert not [k for k in res["keep"] if k["aid"] == "h2"]


def test_weekday_after_midnight_note_and_advanced():
    autos = [time_auto("w1", "01:10:00", [{"action": "switch.turn_off", "target": {"entity_id": "switch.abendlicht"}}], [{"condition": "time", "weekday": ["fri", "sat"]}]),
             time_auto("w2", "18:00:00", [{"action": "switch.turn_on", "target": {"entity_id": "switch.abendlicht"}}])]
    (p,) = props(I.analyze(autos, ENV))
    assert p["flow"]["mode"] == "advanced"
    assert any(x["days"] == "custom" and x["weekdays"] == [4, 5] for x in p["flow"]["points"])
    assert any("Kalendertag" in n for n in p["notes"])


def test_reaction_with_called_automation_blink_and_sun_or():
    target = auto("blink", {"triggers": [], "actions": [
        {"action": "switch.turn_on", "target": {"entity_id": ["switch.hof_a", "switch.hof_b"]}}, {"delay": {"minutes": 3}},
        {"action": "switch.turn_off", "target": {"entity_id": ["switch.hof_a", "switch.hof_b"]}}, {"delay": {"seconds": 0.05}},
        {"action": "switch.turn_on", "target": {"entity_id": ["switch.hof_b", "switch.hof_a"]}}, {"delay": {"seconds": 0.05}},
        {"action": "switch.turn_off", "target": {"entity_id": ["switch.hof_a", "switch.hof_b"]}}, {"delay": {"seconds": 0.05}},
        {"action": "switch.turn_on", "target": {"entity_id": ["switch.hof_a", "switch.hof_b"]}}, {"delay": "00:00:10"},
        {"action": "switch.turn_off", "target": {"entity_id": ["switch.hof_a", "switch.hof_b"]}}]}, entity="automation.licht_3_minuten")
    mover = auto("move", {"triggers": [{"trigger": "device", "type": "occupied", "domain": "binary_sensor", "device_id": "d", "entity_id": "uuid-motion"}],
                          "conditions": [{"condition": "sun", "before": "sunrise", "after": "sunset"}],
                          "actions": [{"action": "automation.trigger", "data": {"skip_condition": True}, "target": {"entity_id": "automation.licht_3_minuten"}}]})
    res = I.analyze([target, mover], ENV)
    (p,) = props(res, "react")
    f = p["flow"]
    assert sorted(p["sources"]) == ["blink", "move"]
    assert f["triggers"] == [{"kind": "state", "entity": "binary_sensor.bewegung_hof", "to": "on"}] and f["icon"] == "🚶"
    assert f["conds"]["items"] == [{"key": "sun", "op": "is", "value": "down"}]  # ODER über Mitternacht = dunkel
    assert [s["do"] for s in f["steps"]] == ["on", "wait", "blink", "wait", "off"]
    assert f["steps"][2]["times"] == 2 and f["steps"][2]["pause"] == 3
    assert not res["keep"]


def test_unsupported_stays_in_ha_with_reason_and_heating_separate():
    autos = [
        auto("mq", {"triggers": [{"trigger": "mqtt", "topic": "x"}], "actions": [{"action": "mqtt.publish", "data": {"topic": "y"}}]}),
        auto("tpl", {"triggers": [{"trigger": "time", "at": "07:00:00"}], "conditions": [{"condition": "template", "value_template": "{{ true }}"}],
                     "actions": [{"action": "switch.turn_on", "target": {"entity_id": "switch.x"}}]}),
        auto("heat", {"triggers": [{"trigger": "state", "entity_id": "input_select.urlaub"}],
                      "actions": [{"choose": [{"conditions": [], "sequence": [{"action": "climate.set_hvac_mode", "target": {"label_id": "heizung"}, "data": {"hvac_mode": "off"}}]}]}]}),
        auto("bp", {"use_blueprint": {"path": "x/y.yaml", "input": {"light": {"entity_id": ["switch.x"]}}}}),
        auto("off", {"triggers": [{"trigger": "time", "at": "07:00:00"}], "actions": [{"action": "switch.turn_on", "target": {"entity_id": "switch.y"}}]}, on=False),
        auto("home_rhythm_abc", {"triggers": [{"trigger": "time", "at": "07:00:00"}], "actions": [{"action": "switch.turn_on", "target": {"entity_id": "switch.z"}}]}),
    ]
    res = I.analyze(autos, ENV)
    reasons = {k["aid"]: k["reason"] for k in res["keep"]}
    assert "mqtt" in reasons["mq"] and "Template" in reasons["tpl"] and "Blueprint" in reasons["bp"]
    assert [h["aid"] for h in res["heat"]] == ["heat"]
    assert [d["aid"] for d in res["dead"]] == ["off"]
    assert res["own"] == 1 and not props(res)


def test_same_reactions_and_existing_flow():
    def water(aid, trig):
        return auto(aid, {"triggers": [trig], "actions": [{"action": "switch.turn_on", "target": {"entity_id": "switch.ventil"}}, {"delay": {"minutes": 30}},
                                                            {"action": "switch.turn_off", "target": {"entity_id": "switch.ventil"}}]})
    res = I.analyze([water("w1", {"trigger": "state", "entity_id": "input_button.giessen"}), water("w2", {"trigger": "state", "entity_id": "input_boolean.giessen", "to": "on"})], ENV)
    assert [m["k"] for m in res["merge"]] == ["same"]
    existing = {"vorhanden": {"type": "plan", "kind": "switch", "devices": ["switch.deko"]}}
    res2 = I.analyze([time_auto("x", "17:00:00", [{"action": "switch.turn_on", "target": {"entity_id": "switch.deko"}}])], ENV, existing)
    assert props(res2)[0]["have"] == "vorhanden"


@pytest.mark.parametrize("raw,sec", [("00:03:00", 180), (90, 90), ({"minutes": 2, "seconds": 5}, 125), ("-00:15:00", -900), ("01:30", 5400)])
def test_seconds(raw, sec):
    assert I._seconds(raw) == sec


def test_templates_never_accepted():
    for bad in ("{{ 3 }}", {"minutes": "{{ x }}"}):
        with pytest.raises(I.Unsupported):
            I._seconds(bad)
    autos = [time_auto("t", "07:00:00", [{"action": "switch.turn_on", "target": {"entity_id": "{{ states('x') }}"}}])]
    assert I.analyze(autos, ENV)["keep"][0]["reason"]


def test_compare_week_detects_difference():
    autos = [time_auto("a", "18:00:00", [{"action": "switch.turn_on", "target": {"entity_id": "switch.deko"}}])]
    flow = props(I.analyze(autos, ENV))[0]["flow"]
    other = F.normalize_flow({**flow, "simple": {**flow["simple"], "rows": {**flow["simple"]["rows"], "mf": {**flow["simple"]["rows"]["mf"], "open": {"ref": "time", "time": "18:30"}}}}})
    d = date(2027, 3, 1)  # Montag
    days = [(d, F.Sun(400, 1100), F.Ctx(daytype="mf", prev_daytype="so", day=d), F.Ctx(daytype="so", day=d))]
    assert I.compare_week(flow, flow, days)[0]["same"]
    assert not I.compare_week(flow, other, days)[0]["same"]


def test_weekday_plus_vacation():
    autos = [time_auto("m", "06:45:00", [cover("open_cover", ["cover.kueche"])], [NOT_VAC_HOME, {"condition": "time", "weekday": ["mon", "tue", "wed", "thu", "fri"]}])]
    (p,) = props(I.analyze(autos, ENV))
    pts = p["flow"]["points"]
    assert pts[0]["days"] == "custom" and pts[0]["weekdays"] == [0, 1, 2, 3, 4]
    assert p["flow"]["conds"]["items"] == [{"key": "vacation", "op": "is", "value": ["Urlaub unterwegs", "kein Urlaub"]}]


def test_0111_morning_off_same_day_is_simple():
    """0.11.1: 06:45 an, 09:00 aus (Fernseher) – Ausschalten am selben Vormittag ist kein „Vorabend“ → einfacher Zeitplan."""
    on = lambda aid, at, conds: time_auto(aid, at, [{"action": "switch.turn_on", "target": {"entity_id": "switch.tv"}}], conds)  # noqa: E731
    off = lambda aid, at, conds: time_auto(aid, at, [{"action": "switch.turn_off", "target": {"entity_id": "switch.tv"}}], conds)  # noqa: E731
    autos = [on("t1", "06:45:00", [{"condition": "and", "conditions": [WORK, NOT_VAC_HOME]}]), on("t2", "08:30:00", [{"condition": "or", "conditions": [FREE, VAC_HOME]}]),
             off("t3", "09:00:00", [WORK]), off("t4", "11:00:00", [FREE])]
    (p,) = props(I.analyze(autos, ENV))
    f = p["flow"]
    assert f["mode"] == "simple", p
    d = date(2027, 3, 1)  # Montag
    ev = [(F.hm(m), x["action"]) for m, _i, x in F.day_events("x", f, d, F.Sun(400, 1100), F.Ctx(daytype="mf", prev_daytype="so", day=d), F.Ctx(daytype="so", day=d))]
    assert ev == [("06:45", "on"), ("09:00", "off")]
    # Vorabend bleibt Vorabend: 18:00 an, 00:30 aus
    s = F.normalize_simple({"rows": {"mf": {"like": "own", "open": {"ref": "time", "time": "18:00"}, "close": {"ref": "time", "time": "00:30"}}}, "close_per_row": True}, "switch")
    pts = F.simple_points(s, "switch")
    assert any(x["action"] == "off" and x.get("prev") for x in pts)
    # Erweitert → Einfach rechnet zurück
    assert I.to_simple(F.simple_points(f["simple"], "switch"), "switch") is not None


def test_0111_conditional_points_become_own_simple_plan():
    """Schaltpunkte mit eigener Bedingung (Heißphase) → eigener einfacher Zeitplan mit „Zeitplan gilt nur, wenn …“."""
    heat = [{"condition": "state", "entity_id": "input_select.jahreszeit", "state": ["Heißphase"]}]
    autos = [time_auto("o", "07:00:00", [cover("open_cover", ["cover.kueche"])]), time_auto("c", "22:00:00", [cover("close_cover", ["cover.kueche"])]),
             time_auto("h", "08:31:00", [cover("set_cover_position", ["cover.kueche"], position=5)], heat)]
    ps = props(I.analyze(autos, ENV))
    assert len(ps) == 2 and all(p["flow"]["mode"] == "simple" for p in ps)
    hp = next(p for p in ps if p["flow"]["conds"]["items"])
    main = next(p for p in ps if not p["flow"]["conds"]["items"])
    assert hp["flow"]["name"].endswith("· Heißphase") and hp["sources"] == ["h"] and hp["pid"] != main["pid"]
    # Rest ohne Ein-/Ausschalten bleibt zusammen (kein halber Zeitplan)
    autos2 = [time_auto("on", "18:00:00", [{"action": "switch.turn_on", "target": {"entity_id": "switch.x"}}], [{"condition": "state", "entity_id": "input_select.urlaub", "state": "Urlaub unterwegs"}]),
              time_auto("off", "23:00:00", [{"action": "switch.turn_off", "target": {"entity_id": "switch.x"}}])]
    assert len(props(I.analyze(autos2, ENV))) == 1
