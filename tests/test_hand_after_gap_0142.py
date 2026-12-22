"""0.14.2: Am Thermostat gedreht – nach oder während eines Funk-Aussetzers.

Vorher: Nach „nicht erreichbar“ galt 3 Minuten lang jede Änderung als Echo (auch ohne eigenen Befehl), und ein während
des Aussetzers gedrehter Wert wurde verworfen. Nach RESYNC_SECONDS kam der alte Handwert zurück.
"""
from datetime import timedelta
from pathlib import Path

import pytest
from homeassistant.util import dt as dt_util

_src = Path(__file__).parent / "test_auto_like_0100.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_auto_like_ns"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)
setup, EID, ATTRS, _age = _ns["setup"], _ns["EID"], _ns["ATTRS"], _ns["_age"]


async def _rep(hass, temp, state="heat"):
    """Meldung des Geräts ohne HA-Ursache."""
    hass.states.async_set(EID, state, {**ATTRS, "temperature": temp})
    await hass.async_block_till_done()


async def _gone(hass):
    hass.states.async_set(EID, "unavailable", {})
    await hass.async_block_till_done()


async def _later(hass, ctrl, calls, minutes=11):
    """Zeit vergehen lassen (prev bleibt erhalten) und abgleichen; zurück kommen die gesendeten Sollwerte."""
    for last in ctrl._last_sent.values():
        last["at"] -= timedelta(minutes=minutes)
    await ctrl.async_update(apply=True)
    await hass.async_block_till_done()
    return [c[1]["temperature"] for c in calls if c[0] == "set_temperature"]


def _temps(ctrl):
    return [m.temperature for m in ctrl.manual.values()]


@pytest.fixture
async def hand20(hass, setup):
    """Vormittags am Gerät auf 20 ° gedreht (Plan durchgehend Nacht)."""
    ctrl, rid, calls = setup
    await _rep(hass, 20)
    assert _temps(ctrl) == [20]
    _age(ctrl)
    calls.clear()
    return ctrl, rid, calls


async def test_turn_back_without_gap(hass, hand20):
    ctrl, _, calls = hand20
    await _rep(hass, 18)
    assert _temps(ctrl) == [18]
    assert await _later(hass, ctrl, calls) == []


async def test_turn_shortly_after_gap(hass, hand20):
    """Ablauf aus der Praxis: kurz weg, dann 22,5 und 18 gedreht – der alte Wert darf nicht zurückkommen."""
    ctrl, _, calls = hand20
    await _gone(hass)
    await _rep(hass, 20)
    await ctrl.async_update(apply=True)
    assert not calls
    await _rep(hass, 22.5)
    await _rep(hass, 18)
    assert _temps(ctrl) == [18]
    assert await _later(hass, ctrl, calls) == []


async def test_turned_while_gone(hass, hand20):
    ctrl, _, calls = hand20
    await _gone(hass)
    await _rep(hass, 18)
    assert _temps(ctrl) == [18]
    assert await _later(hass, ctrl, calls) == []


async def test_turn_shortly_after_room_saved(hass, hand20):
    ctrl, rid, calls = hand20
    await ctrl.async_save_room({**ctrl.rooms[rid]})
    await hass.async_block_till_done()
    await _rep(hass, 18)
    assert _temps(ctrl) == [18]
    assert await _later(hass, ctrl, calls) == []


@pytest.mark.parametrize(("temp", "state"), [(16, "auto"), (18, "off"), (30, "heat"), (20, "heat")])
async def test_gap_exceptions_keep_running_value(hass, hand20, temp, state):
    """„auto“, „aus“, Höchstwert und unveränderter Wert nach einem Aussetzer sind keine neue Hand-Änderung."""
    ctrl, _, calls = hand20
    await _gone(hass)
    await _rep(hass, temp, state)
    assert _temps(ctrl) == [20]
    sent = await _later(hass, ctrl, calls)
    assert set(sent) == (set() if temp == 20 else {20})


async def test_gap_with_pending_command(hass, setup):
    """War noch ein eigener Befehl unterwegs, gilt er – der Wert nach dem Aussetzer ist dann nicht eindeutig."""
    ctrl, rid, calls = setup
    await ctrl.async_card_manual(rid, temperature=21)
    await hass.async_block_till_done()
    calls.clear()
    await _gone(hass)
    await _rep(hass, 19)
    assert _temps(ctrl) == [21]
    assert 21 in await _later(hass, ctrl, calls)


async def test_gap_during_startup(hass, hand20):
    ctrl, _, calls = hand20
    ctrl._started_at = dt_util.utcnow()
    await _gone(hass)
    await _rep(hass, 18)
    assert _temps(ctrl) == [20]
    assert 20 in await _later(hass, ctrl, calls)


async def test_real_echo_still_ignored_and_logged_once(hass, setup):
    """Träge Geräte: alter Wert nach eigenem Befehl bleibt ohne Wirkung, steht aber (einmal) im Protokoll."""
    ctrl, rid, calls = setup
    await ctrl.async_card_manual(rid, temperature=21)
    await hass.async_block_till_done()
    n = len(ctrl.foreign_log.get(EID, []))
    for _ in range(2):
        await _rep(hass, 21)
        await _rep(hass, 17)  # Wert von vor dem Befehl
    assert _temps(ctrl) == [21]
    new = ctrl.foreign_log[EID][n:]
    assert len(new) == 1 and new[0]["ignored"] and "nicht übernommen" in new[0]["note"]
    assert 21 in await _later(hass, ctrl, calls)


async def test_ignored_entries_do_not_count_as_pattern(hass, setup):
    ctrl, rid, _ = setup
    now = dt_util.now()
    ctrl.foreign_log[EID] = [
        {"at": (now - timedelta(days=d)).isoformat(), "kind": "device", "name": "x", "ref": None, "value": "17 °C", "minute": 600, "ignored": True}
        for d in (1, 2, 3)
    ]
    assert ctrl._recurring(EID, ctrl.rooms[rid]) == ([], [])
    for e in ctrl.foreign_log[EID]:
        e.pop("ignored")
    assert ctrl._recurring(EID, ctrl.rooms[rid])[0]
