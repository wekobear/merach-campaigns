'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const quest = require('../rpg-engine.js');

const { act, create, dayRecord, growth, restore, tierFor } = quest;
const win = (state, type, arg) => {
  const result = act(state, type, arg);
  assert.equal(result.ok, true, result.reason);
  return result.state;
};
const reject = (state, type, reason, arg) => {
  const result = act(state, type, arg);
  assert.deepEqual(result, { ok: false, state, reason });
  assert.equal(result.state, state);
};
const jump = (state, until) => {
  while (state.day < until) state = win(state, 'advance');
  return state;
};

test('classic browser script and Node both expose the four classes', () => {
  const browser = vm.createContext({});
  vm.runInContext(fs.readFileSync(require.resolve('../rpg-engine.js'), 'utf8'), browser);
  for (const role of quest.ROLES) {
    assert.equal(browser.RoutineQuest.create(role).role, role);
    assert.equal(create(role).role, role);
  }
  assert.equal(create('unknown'), null);
});

test('check-in is immutable, daily and required before tasks', () => {
  const fresh = create('strider');
  reject(fresh, 'complete', 'check-in-first', 'warmup');
  reject(fresh, 'supply', 'check-in-first');
  const active = win(fresh, 'checkin');
  assert.deepEqual([active.day, active.checkins, active.coins, active.energy, active.fragments], [1, 1, 20, 3, 0]);
  assert.deepEqual([fresh.day, fresh.checkins, fresh.coins, fresh.energy, fresh.fragments], [1, 0, 0, 0, 0]);
  assert.deepEqual(fresh.days, {});
  reject(active, 'checkin', 'already-checked-in');
  reject(active, 'supply', 'insufficient-coins');
  reject(active, 'complete', 'task-locked', 'elite');
  reject(active, 'complete', 'unknown-task', 'toString');
  const enhanced = win(active, 'complete', 'class');
  assert.deepEqual([enhanced.energy, enhanced.fragments], [1, 2]);
  assert.deepEqual(dayRecord(active).completed, []);
  reject(enhanced, 'complete', 'task-done', 'class');
});

test('a skipped day preserves currency and fragments, clears energy, and cannot be backfilled', () => {
  let state = win(create('rider'), 'checkin');
  state = win(state, 'complete', 'warmup');
  assert.equal(state.energy, 2);
  state = jump(state, 3);
  assert.deepEqual([state.day, state.checkins, state.coins, state.energy, state.fragments], [3, 1, 20, 0, 1]);
  assert.equal(state.days[2], undefined);
  assert.deepEqual(dayRecord(state), { checkedIn: false, completed: [], supply: false });
  state = win(state, 'checkin');
  assert.deepEqual([state.checkins, state.coins, state.energy], [2, 40, 3]);
  assert.equal(state.days[2], undefined);
});

test('supply spends coins once per checked-in day and lets players choose more tasks', () => {
  let state = win(create('pacer'), 'checkin');
  state = win(win(state, 'advance'), 'checkin');
  state = win(state, 'complete', 'class');
  state = win(state, 'supply');
  assert.deepEqual([state.coins, state.energy, state.fragments], [10, 3, 2]);
  reject(state, 'supply', 'supply-used');
  const suppliedFirst = win(win(win(create('pacer'), 'checkin'), 'advance'), 'checkin');
  assert.equal(win(suppliedFirst, 'supply').energy, 5);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);
});

test('elite consumes stamina, unlocks at five check-ins and refreshes next active day', () => {
  let state = create('voyager');
  for (let day = 1; day <= 5; day++) {
    state = win(state, 'checkin');
    if (day < 5) state = win(state, 'advance');
  }
  assert.deepEqual(growth(state), { level: 5, stage: 'crest' });
  state = win(state, 'complete', 'elite');
  assert.deepEqual([state.energy, state.fragments], [0, 4]);
  reject(state, 'complete', 'insufficient-energy', 'warmup');
  state = win(state, 'supply');
  state = win(state, 'complete', 'class');
  state = win(win(state, 'advance'), 'checkin');
  state = win(state, 'complete', 'elite');
  assert.equal(state.fragments, 10);
});

test('exact fragments determine tiers and all three can be forged with missed days', () => {
  assert.deepEqual([0,2,3,17,18,35,36,50].map(tierFor), ['none','none','bronze','bronze','silver','silver','gold','gold']);
  for (const [days, tier] of [[1, 'bronze'], [6, 'silver'], [12, 'gold']]) {
    let state = create('strider');
    for (let day = 1; day <= days; day++) {
      state = win(state, 'checkin');
      state = win(win(state, 'complete', 'warmup'), 'complete', 'class');
      if (day < days) state = win(state, 'advance');
    }
    assert.equal(state.fragments, days * 3);
    reject(state, 'forge', 'too-early');
    state = jump(state, 21);
    assert.equal(state.checkins, days);
    assert.equal(dayRecord(state).checkedIn, false);
    reject(state, 'advance', 'last-day');
    state = win(state, 'forge');
    assert.equal(state.chest, tier);
    assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);
    for (const action of ['forge','advance','checkin','supply','complete']) reject(state, action, 'finished');
  }
});

test('players with insufficient fragments can earn a bronze chest on day 21', () => {
  let state = jump(create('rider'), 21);
  reject(state, 'forge', 'insufficient-fragments');
  state = win(state, 'checkin');
  state = win(win(state, 'complete', 'class'), 'complete', 'warmup');
  assert.equal(win(state, 'forge').chest, 'bronze');
});

test('growth stages use completed check-ins and cap at Lv.14', () => {
  let state = create('voyager');
  const expected = { 0:[1,'starter'], 1:[1,'starter'], 4:[4,'starter'], 5:[5,'crest'], 9:[9,'crest'], 10:[10,'cape'], 13:[13,'cape'], 14:[14,'crown'], 21:[14,'crown'] };
  for (let n = 0; n <= 21; n++) {
    if (expected[n]) assert.deepEqual(Object.values(growth(state)), expected[n]);
    if (n < 21) state = win(n === 0 ? state : win(state, 'advance'), 'checkin');
  }
});

test('restore rejects stale, corrupt or unreachable saves', () => {
  const state = win(create('pacer'), 'checkin');
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);
  for (const patch of [{ role:'wrong' },{ version:0 },{ day:22 },{ day:0 },{ fragments:36 },{ coins:500 },{ chest:'bronze' },
    { days:{ 2:state.days[1] } },{ days:{ 1:{ ...state.days[1], supply:true } } },{ days:{ 1:{ ...state.days[1], completed:['warmup','warmup'] } } }]) {
    assert.equal(restore({ ...state, ...patch }), null);
  }
});
