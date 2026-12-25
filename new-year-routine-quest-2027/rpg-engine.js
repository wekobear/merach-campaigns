(function (root) {
  'use strict';

  const VERSION = 1;
  const LAST_DAY = 21;
  const ENERGY_CAP = 5;
  const CHECKIN_COINS = 20;
  const CHECKIN_ENERGY = 3;
  const SUPPLY_COST = 30;
  const SUPPLY_ENERGY = 2;
  const ROLES = Object.freeze(['strider', 'rider', 'voyager', 'pacer']);
  const TASKS = Object.freeze({
    warmup: Object.freeze({ cost: 1, reward: 1, unlock: 1 }),
    class: Object.freeze({ cost: 2, reward: 2, unlock: 1 }),
    elite: Object.freeze({ cost: 3, reward: 4, unlock: 5 })
  });
  const TIERS = Object.freeze({ bronze: 3, silver: 18, gold: 36 });
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function create(role) {
    if (!ROLES.includes(role)) return null;
    return { version: VERSION, role, day: 1, checkins: 0, coins: 0, energy: 0, fragments: 0, days: {}, chest: null };
  }

  function dayRecord(state) {
    const record = state.days[state.day];
    return record
      ? { checkedIn: record.checkedIn, supply: record.supply, completed: [...record.completed] }
      : { checkedIn: false, supply: false, completed: [] };
  }

  function tierFor(fragments) {
    if (fragments >= TIERS.gold) return 'gold';
    if (fragments >= TIERS.silver) return 'silver';
    if (fragments >= TIERS.bronze) return 'bronze';
    return 'none';
  }

  function growth(state) {
    const level = Math.max(1, Math.min(14, state.checkins));
    const stage = level >= 14 ? 'crown' : level >= 10 ? 'cape' : level >= 5 ? 'crest' : 'starter';
    return { level, stage };
  }

  function act(state, type, arg) {
    const fail = reason => ({ ok: false, reason, state });
    if (!state || state.version !== VERSION || !ROLES.includes(state.role)) return fail('invalid-state');
    if (state.chest !== null) return fail('finished');

    const win = updates => ({ ok: true, state: { ...state, ...updates } });
    const today = dayRecord(state);
    const updateDay = (updates, record) => win({ ...updates, days: { ...state.days, [state.day]: record } });

    switch (type) {
      case 'checkin':
        if (today.checkedIn) return fail('already-checked-in');
        return updateDay({ checkins: state.checkins + 1, coins: state.coins + CHECKIN_COINS, energy: CHECKIN_ENERGY }, { ...today, checkedIn: true });
      case 'supply':
        if (!today.checkedIn) return fail('check-in-first');
        if (today.supply) return fail('supply-used');
        if (state.coins < SUPPLY_COST) return fail('insufficient-coins');
        if (state.energy + SUPPLY_ENERGY > ENERGY_CAP) return fail('energy-cap');
        return updateDay({ coins: state.coins - SUPPLY_COST, energy: state.energy + SUPPLY_ENERGY }, { ...today, supply: true });
      case 'complete': {
        if (typeof arg !== 'string' || !hasOwn(TASKS, arg)) return fail('unknown-task');
        if (!today.checkedIn) return fail('check-in-first');
        if (today.completed.includes(arg)) return fail('task-done');
        const task = TASKS[arg];
        if (state.checkins < task.unlock) return fail('task-locked');
        if (state.energy < task.cost) return fail('insufficient-energy');
        return updateDay({ energy: state.energy - task.cost, fragments: state.fragments + task.reward }, { ...today, completed: [...today.completed, arg] });
      }
      case 'advance':
        return state.day >= LAST_DAY ? fail('last-day') : win({ day: state.day + 1, energy: 0 });
      case 'forge': {
        if (state.day !== LAST_DAY) return fail('too-early');
        const chest = tierFor(state.fragments);
        if (chest === 'none') return fail('insufficient-fragments');
        return win({ chest });
      }
      default:
        return fail('invalid-action');
    }
  }

  // A save owns no external data. Rebuild its totals from recorded actions so
  // corrupt storage never resumes an impossible day, balance, or chest.
  function restore(raw) {
    if (!raw || raw.version !== VERSION || !Number.isInteger(raw.day) || raw.day < 1 || raw.day > LAST_DAY ||
        !raw.days || typeof raw.days !== 'object' || Array.isArray(raw.days)) return null;
    let state = create(raw.role);
    if (!state) return null;
    for (const key of Object.keys(raw.days)) {
      const day = Number(key);
      if (!Number.isInteger(day) || day < 1 || day > raw.day || String(day) !== key) return null;
    }

    for (let day = 1; day <= raw.day; day++) {
      if (hasOwn(raw.days, day)) {
        const saved = raw.days[day];
        if (!saved || saved.checkedIn !== true || typeof saved.supply !== 'boolean' || !Array.isArray(saved.completed)) return null;
        state = act(state, 'checkin').state;
        // Supplying immediately after check-in is equivalent to supplying after
        // any number of same-day tasks, which only consume energy.
        if (saved.supply) {
          const resupply = act(state, 'supply');
          if (!resupply.ok) return null;
          state = resupply.state;
        }
        for (const task of saved.completed) {
          const completion = act(state, 'complete', task);
          if (!completion.ok) return null;
          state = completion.state;
        }
      }
      if (day < raw.day) state = act(state, 'advance').state;
    }

    if (raw.chest !== null) {
      const forged = act(state, 'forge');
      if (!forged.ok || raw.chest !== forged.state.chest) return null;
      state = forged.state;
    }
    return ['checkins', 'coins', 'energy', 'fragments'].every(key => state[key] === raw[key]) ? state : null;
  }

  const api = Object.freeze({ create, restore, act, dayRecord, tierFor, growth, TASKS, TIERS, ROLES, LAST_DAY, ENERGY_CAP,
    CHECKIN_COINS, CHECKIN_ENERGY, SUPPLY_COST, SUPPLY_ENERGY });
  root.RoutineQuest = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
