"""0.15.2: Nachprüfen & wiederholen – „wird wiederholt“ statt „Fehler“, Erfolg wird protokolliert, Grund steht in der Zeile."""
import asyncio
from datetime import datetime, timedelta
from pathlib import Path

import pytest
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import async_fire_time_changed

_src = Path(__file__).parent / "test_ui_v3_0131.py"
_ns: dict = {"__file__": str(_src), "__name__": "test_ui_v3_ns_0152"}
exec(compile(_src.read_text(encoding="utf-8"), str(_src), "exec"), _ns)  # Fixtures, Testdaten (tests/ ist kein Paket)
state, server, _open, _close, _snap, _v3 = _ns["state"], _ns["server"], _ns["_open"], _ns["_close"], _ns["_snap"], _ns["_v3"]
_h: dict = {"__file__": __file__, "__name__": "test_hold_ns_0152"}
exec(compile((Path(__file__).parent / "test_hold_0120.py").read_text(encoding="utf-8"), "test_hold_0120.py", "exec"), _h)
setup = _h["setup"]
L1, L2 = "input_boolean.lampe1", "input_boolean.lampe2"


async def _start(hass, ctrl, freezer, deaf):
    """Ablauf 16:00 an mit „nachprüfen“; Geräte in `deaf` (Name → Zahl) überhören so viele Befehle."""
    freezer.move_to(dt_util.now().replace(hour=15, minute=59, second=0, microsecond=0))
    flow = {"type": "plan", "kind": "switch", "name": "Abendlicht", "devices": [L1, L2], "mode": "simple",
            "simple": {"rows": {"mf": {"like": "own", "open": {"ref": "time", "time": "16:00"}}, "sa": {"like": "mf"}, "so": {"like": "mf"}, "hol": {"like": "mf"}},
                       "close": {"ref": "time", "time": "23:00"}, "verify": True}}
    fid = await ctrl.runner.async_save_flow(flow, sync=False)
    orig, sent = ctrl.runner._switch, []

    async def _switch(eid, *a):
        sent.append(eid)
        if deaf.get(eid, 0) > 0:
            deaf[eid] -= 1
            return
        await orig(eid, *a)

    ctrl.runner._switch = _switch
    return fid, sent


async def _tick(hass, freezer, minutes):
    for _ in range(minutes * 2):
        freezer.tick(timedelta(seconds=30))
        async_fire_time_changed(hass, dt_util.utcnow())
        await hass.async_block_till_done(wait_background_tasks=True)


def _kinds(ctrl, fid):
    return [x["kind"] for x in ctrl.runner.logs[fid]]


async def test_second_try_works(hass, setup, freezer):
    fid, sent = await _start(hass, setup, freezer, {L1: 1})
    await _tick(hass, freezer, 7)
    assert _kinds(setup, fid) == ["ok", "retry"], setup.runner.logs[fid]
    await _tick(hass, freezer, 6)
    last = setup.runner.logs[fid][-1]
    assert _kinds(setup, fid) == ["ok", "retry", "ok"] and "im 2. Versuch" in last["text"] and "lampe1" in last["text"] and "lampe2" not in last["text"], last
    assert sent.count(L1) == 2 and sent.count(L2) == 1
    await _tick(hass, freezer, 12)
    assert len(setup.runner.logs[fid]) == 3  # danach ist Ruhe


async def test_all_tries_fail(hass, setup, freezer):
    fid, sent = await _start(hass, setup, freezer, {L1: 9})
    await _tick(hass, freezer, 18)
    assert _kinds(setup, fid) == ["ok", "retry", "retry", "bad"] and "aufgegeben" in setup.runner.logs[fid][-1]["text"]
    assert sent.count(L1) == 3


async def test_no_retry_needed_stays_quiet(hass, setup, freezer):
    fid, _ = await _start(hass, setup, freezer, {})
    await _tick(hass, freezer, 12)
    assert _kinds(setup, fid) == ["ok"]


@pytest.mark.parametrize("back", [False, True])
async def test_unreachable_device_stays_error(hass, setup, freezer, back):
    """Ein nicht erreichbares Gerät wird nicht wiederholt – der Erfolg eines anderen darf seinen Fehler nicht verdecken."""
    fid, _ = await _start(hass, setup, freezer, {L1: 1})
    hass.states.async_set(L2, "unavailable")
    await _tick(hass, freezer, 7)
    assert _kinds(setup, fid) == ["bad", "bad"]
    if back:
        hass.states.async_set(L2, "on")
    await _tick(hass, freezer, 6)
    last = setup.runner.logs[fid][-1]
    assert "im 2. Versuch" in last["text"] and last["kind"] == ("ok" if back else "bad") and ("nicht erreicht" in last["text"]) != back, last


ROW = """() => { const r = q('[data-a=v3open][data-v="f:f2"]'), t = r.querySelector('.v3nm .tag'), e = r.querySelector('.v3why');
  return { tag: t ? t.textContent : '', cls: t ? t.className : '', err: e ? e.textContent : '', ecls: e ? e.className : '', b: !!r.querySelector('.fx2 b') }; }"""


@pytest.mark.parametrize(("kind", "age", "tag"), [("bad", 60, "Fehler"), ("retry", 2, "wird wiederholt"), ("retry", 30, ""), ("ok", 2, "")])
async def test_v3_row_shows_state_and_reason(state, server, kind, age, tag):
    pg = await _open(server, width=1280)
    try:
        s = _snap(state[0])
        it = next(x for x in s["flows"]["items"] if x["id"] == "f2")
        at = datetime.fromisoformat(s["now"]) - timedelta(minutes=age)
        it["log"] = [{"at": at.isoformat(), "kind": kind, "text": "Lampe <b>x</b> nicht wie geplant"}]
        await _v3(pg, s)
        await asyncio.sleep(0.3)
        r = await pg.evaluate(ROW)
        assert r["tag"] == tag, r
        assert ("Lampe <b>x</b> nicht wie geplant" in r["err"]) == bool(tag) and not r["b"], r  # Grund sichtbar und maskiert
        if tag:
            assert (" er " in f' {r["ecls"]} ') == (kind == "bad"), r
        assert not pg.errors, pg.errors
    finally:
        await _close(pg)
