"""0.15.0: Heizplan an Feiertagen und bei „Urlaub zu Hause“ – eigene Zeilen, Feiertage im Voraus, Heiligabend/Silvester."""
import sys
import types
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.home_rhythm import engine as E
from custom_components.home_rhythm.const import DOMAIN

_src = Path(__file__).parent / "test_auto_like_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_auto_like_ns_0150"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixture „setup“ (tests/ ist kein Paket)
setup = _ns["setup"]

TZ = ZoneInfo("Europe/Berlin")
PLAN = {"wd": [["07:00", "18:00", "komfort"]], "sa": [["09:00", "12:00", "bad"]], "so": []}
XMAS = frozenset({"2026-12-25"})


def _room(**special):
    return {"schedule": {k: [list(b) for b in v] for k, v in PLAN.items()}, "default_level": "absenkung", "special_like": E.normalize_special(special)}


def _at(day, hour=10):
    return datetime(2026, 12, day, hour, tzinfo=TZ)


def _lvl(room, modes, day, hour=10, today=None):
    return E.evaluate(room, modes, _at(day, hour), today=today or date(2026, 12, day)).level


def test_holiday_known_in_advance():
    """Donnerstagabend vor dem Feiertag: nächster Wechsel ist nicht Freitag 7 Uhr."""
    room, m = _room(), E.Modes(holidays=XMAS)
    when, lvl = E.next_plan_change(room, _at(24, 20), m)
    assert (when, lvl) == (datetime(2026, 12, 26, 9, tzinfo=TZ), "bad")
    assert E.next_plan_change(room, _at(24, 20), E.Modes())[0] == datetime(2026, 12, 25, 7, tzinfo=TZ)  # ohne Feiertag
    assert E.manual_until(room, _at(24, 20), m).day == 26


def test_week_and_next_days_show_the_holiday():
    m = E.Modes(holidays=XMAS)
    week = E.week_preview(_room(), m, _at(24))
    assert [d["day_type"] for d in week] == ["wd", "wd", "wd", "wd", "so", "sa", "so"]
    nxt = E.next_days(_room(), m, _at(24))
    assert [d["kind"] for d in nxt] == ["wd", "hol", "sa", "so", "wd", "wd", "wd"] and nxt[0]["today"] and nxt[0]["date"] == "2026-12-24"
    assert set(nxt[1]["slots"]) == {"absenkung"} and nxt[0]["slots"][40] == "komfort" and len(nxt[0]["slots"]) == 96


@pytest.mark.parametrize(("like", "level"), [("house", "absenkung"), ("wd", "komfort"), ("sa", "bad"), ("so", "absenkung")])
def test_holiday_like(like, level):
    assert _lvl(_room(hol=like), E.Modes(holiday_today=True), 25) == level


def test_own_plan_and_reason():
    room = _room(hol="own")
    room["schedule"]["hol"] = [["09:00", "22:00", "nacht"]]
    r = E.evaluate(room, E.Modes(holiday_today=True), _at(25))
    assert (r.level, r.rule, r.reason) == ("nacht", "hol", "Feiertag → eigener Plan")
    assert E.evaluate(_room(), E.Modes(holiday_today=True), _at(25)).reason == "Feiertag → Sonntagsplan"


def test_vacation_at_home_weekday_and_weekend():
    m = E.Modes(home_vacation=True, vacation_as="so")
    assert _lvl(_room(), m, 28) == "absenkung"  # Montag wie Sonntag
    assert _lvl(_room(), m, 26) == "bad"  # Samstag bleibt Samstag
    assert _lvl(_room(ve="so"), m, 26) == "absenkung"
    assert _lvl(_room(vw="wd", ve="vw"), m, 26) == "komfort"  # Wochenende wie Urlaub Mo–Fr
    assert _lvl(_room(vw="wd"), m, 28) == "komfort"


def test_holiday_before_vacation():
    m = E.Modes(home_vacation=True, holiday_today=True, vacation_as="so", holiday_as="wd")
    assert _lvl(_room(), m, 25) == "komfort"
    assert E.evaluate(_room(), m, _at(25)).reason.startswith("Feiertag")


def test_next_days_reasons():
    away = E.next_days(_room(), E.Modes(away=True, vacation_label="Urlaub unterwegs"), _at(24))
    assert {(d["kind"], d["why"]) for d in away} == {("away", "Urlaub unterwegs")}
    today = E.Today("komfort", datetime(2026, 12, 25, tzinfo=TZ))
    nxt = E.next_days(_room(), E.Modes(holidays=XMAS), _at(24), override=today)
    assert nxt[0]["kind"] == "today" and nxt[0]["why"].startswith("Heute anders") and nxt[1]["kind"] == "hol"


def test_normalize_rejects_unknown():
    assert E.normalize_special({"hol": "x", "vw": ["so"], "ve": "house"}) == {"hol": "house", "vw": "house", "ve": "keep"}
    with pytest.raises(ValueError):
        E.normalize_schedule({"hol": [["10:00", "09:00", "komfort"]]})


async def test_save_keeps_own_plan_when_sender_does_not_know_it(hass, setup):
    ctrl, rid, _ = setup
    own = [["08:00", "22:00", "komfort"]]
    await ctrl.async_save_room({"id": rid, "schedule": {**PLAN, "hol": own, "vw": own}, "special_like": {"hol": "own"}})
    r = ctrl.rooms[rid]
    assert r["schedule"]["hol"] == own and "vw" not in r["schedule"]  # vw folgt dem Haus-Standard, eigene Zeiten entfallen
    await ctrl.async_save_room({"id": rid, "schedule": PLAN})  # UI v1 kennt die Zeilen nicht
    assert ctrl.rooms[rid]["schedule"]["hol"] == own and ctrl.rooms[rid]["special_like"]["hol"] == "own"
    await ctrl.async_save_room({"id": rid, "special_like": {"hol": "sa"}})
    assert "hol" not in ctrl.rooms[rid]["schedule"]


async def _workday(hass, ctrl, monkeypatch, names):
    MockConfigEntry(domain="workday", data={"country": "DE"}).add_to_hass(hass)
    hass.states.async_set("binary_sensor.workday", "on")
    hass.config_entries.async_update_entry(ctrl.entry, options={**ctrl.entry.options, "workday_entity": "binary_sensor.workday"})
    monkeypatch.setattr(ctrl.runner, "holiday_name", lambda d: names.get(d.isoformat()))


async def test_controller_holidays_and_christmas_eve(hass, setup, monkeypatch, freezer, hass_ws_client):
    ctrl, rid, _ = setup
    ws = await hass_ws_client(hass)  # vor dem Zeitsprung anmelden (Token)
    freezer.move_to("2026-12-24 20:00:00+00:00")  # Test-HA: US/Pacific → 24.12. mittags
    await _workday(hass, ctrl, monkeypatch, {"2026-12-25": "1. Weihnachtstag", "2026-12-26": "2. Weihnachtstag"})
    m = ctrl.modes()
    assert m.holidays == XMAS and not m.holiday_today  # Samstag zählt nicht
    await ws.send_json({"id": 1, "type": "home_rhythm/preview", "room": {**ctrl.rooms[rid], "schedule": PLAN}, "room_id": rid})
    nxt = (await ws.receive_json())["result"]["next"]
    assert [(d["kind"], d["holiday"]) for d in nxt[:3]] == [("wd", None), ("hol", "1. Weihnachtstag"), ("sa", "2. Weihnachtstag")]
    await ws.send_json({"id": 2, "type": "home_rhythm/days/save", "christmas_eve_holiday": True, "holiday_as": "sa"})
    assert (await ws.receive_json())["success"]
    m = ctrl.modes()
    assert m.holiday_today and m.holiday_as == "sa" and "2026-12-24" in m.holidays
    await ws.send_json({"id": 3, "type": "home_rhythm/state"})
    modes = (await ws.receive_json())["result"]["modes"]
    assert modes["holiday_name"] == "Heiligabend" and modes["xmas_eve"] and not modes["new_years_eve"]


async def test_vacation_at_home_is_no_holiday_in_preview(hass, setup, monkeypatch, freezer):
    """Vorschau (Zeitregler, „Heute“): Urlaub zu Hause gilt bei Abläufen als frei, ist aber kein Feiertag."""
    freezer.move_to("2026-12-20 12:00:00+00:00")  # am 25.12. selbst entscheidet der Workday-Sensor, nicht die Feiertagsliste
    ctrl, rid, _ = setup
    await _workday(hass, ctrl, monkeypatch, {"2026-12-25": "1. Weihnachtstag"})
    kinds = {d: ctrl.runner.day_states(date.fromisoformat(d), {"vacation": "Urlaub zu Hause"})["heat_kind"] for d in ("2026-12-25", "2026-12-26", "2026-12-28")}
    assert kinds == {"2026-12-25": "hol", "2026-12-26": "ve", "2026-12-28": "vw"}


async def test_no_workday_no_holidays(hass, setup, monkeypatch):
    ctrl, _, _ = setup
    monkeypatch.setattr(ctrl.runner, "holiday_name", lambda d: "Feiertag")
    assert not ctrl.modes().holidays and not ctrl.modes().holiday_today


async def test_days_save_admin_only_and_strict(hass, setup, hass_ws_client, hass_read_only_access_token):
    ws = await hass_ws_client(hass, hass_read_only_access_token)
    await ws.send_json({"id": 1, "type": "home_rhythm/days/save", "holiday_as": "wd"})
    assert (await ws.receive_json())["error"]["code"] == "unauthorized"
    ws = await hass_ws_client(hass)
    for i, bad in enumerate(({"holiday_as": "x"}, {"away_temp": 5}, {"christmas_eve_holiday": "ja"}), 1):
        await ws.send_json({"id": i, "type": "home_rhythm/days/save", **bad})
        assert not (await ws.receive_json())["success"]


@pytest.mark.parametrize("options", [{"country": "DE", "province": "NW"}, {"country": "DE", "country_settings": {"province": "NW", "language": "de"}}])
async def test_province_old_and_new_workday_format(hass, setup, monkeypatch, options):
    """0.15.1: Bundesland vor und ab HA 2026.12 (dort in „country_settings“)."""
    ctrl, _, _ = setup
    seen = []
    fake = types.SimpleNamespace(country_holidays=lambda country, subdiv, years, language: seen.append((country, subdiv, years)) or {date(2027, 5, 27): "Fronleichnam"})
    monkeypatch.setitem(sys.modules, "holidays", fake)
    MockConfigEntry(domain="workday", options=options).add_to_hass(hass)
    assert ctrl.runner.holiday_name(date(2027, 5, 27)) == "Fronleichnam"
    assert seen == [("DE", "NW", 2027)]
