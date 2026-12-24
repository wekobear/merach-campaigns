(() => {
  'use strict';

  function mount(root, { role, task, day, lang, onWin }) {
    if (!root || typeof onWin !== 'function') return;
    root.classList.add('challenge-root');
    root.replaceChildren();
    const zh = lang === 'zh';
    const t = (en, cn) => zh ? cn : en;
    const phase = Math.min(21, Math.max(1, Number(day) || 1)) - 1;
    let won = false;

    const node = (tag, cls, text = '') => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text) el.textContent = text;
      return el;
    };
    const clue = node('p', 'cq-clue');
    const board = node('div', 'cq-board');
    const tools = node('div', 'cq-tools');
    const status = node('p', 'cq-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-atomic', 'true');
    root.append(clue, board, tools, status);

    function announce(message, tone = 'info') {
      status.textContent = message;
      status.dataset.tone = tone;
    }
    function solve() {
      if (won) return;
      won = true;
      announce(t('Task complete. Fragment reward earned.', '任务完成，获得宝箱碎片。'), 'good');
      onWin();
    }
    function button(text, handler, play = '', cls = '') {
      const el = node('button', `cq-btn ${cls}`.trim(), text);
      el.type = 'button';
      if (play) el.dataset.play = play;
      el.addEventListener('click', () => { if (!won) handler(); });
      return el;
    }
    function line(label, value) {
      const el = node('div', 'cq-line');
      el.append(node('span', 'cq-label', label), node('strong', '', value));
      return el;
    }
    const restart = (handler) => tools.append(button(t('Reset puzzle', '重置谜题'), handler, 'reset', 'cq-subtle'));
    const mode = (name) => { board.dataset.mode = name; };

    function warmup() {
      mode('warmup');
      clue.textContent = t('Build a workout in three parts. Put the warm-up first, then move, then cool down.',
        '把一次训练排成三步。先热身，再进行主训练，最后放松。');
      const parts = [t('Warm up', '热身'), t('Main workout', '主训练'), t('Cool down', '放松')];
      const marks = ['↗','◆','↘'];
      const chosen = [];
      const steps = node('ol', 'cq-order');
      const choices = node('div', 'cq-choices');
      const variants = [[2,0,1],[1,2,0],[2,1,0]];
      const items = new Map();
      for (const i of variants[phase % variants.length]) {
        const b = button(parts[i], () => {
          if (chosen.includes(i)) return;
          if (i !== chosen.length) {
            announce(t('Not this step yet. Use the order in the clue.', '这一步还没到，按上方的顺序试试。'), 'warn');
            return;
          }
          chosen.push(i);
          paint();
          if (chosen.length === 3) solve();
          else announce(t(`Step ${chosen.length} added.`, `已加入第 ${chosen.length} 步。`));
        }, `warmup-${i}`);
        b.prepend(node('span', 'cq-mark', marks[i]));
        b.firstElementChild.setAttribute('aria-hidden', 'true');
        choices.append(b);
        items.set(i, b);
      }
      function paint() {
        steps.replaceChildren(...parts.map((name,i) => {
          const active = chosen.includes(i);
          const step = node('li', active ? 'cq-hit' : '', active ? name : `${i+1}`);
          step.setAttribute('aria-label', active ? name : t(`Step ${i+1}, empty`, `第 ${i+1} 步，未选择`));
          return step;
        }));
        for (const [i,b] of items.entries()) b.setAttribute('aria-disabled', String(chosen.includes(i)));
      }
      board.append(steps, choices);
      restart(() => { chosen.length = 0; paint(); announce(t('Start from step one.', '从第一步重新开始。')); });
      paint();
    }

    function strider() {
      mode('trail');
      const variants = [
        {start:0,goal:8,closed:[1,7]},
        {start:6,goal:2,closed:[7,1]},
        {start:2,goal:6,closed:[1,7]},
        {start:8,goal:0,closed:[7,3]}
      ];
      const { start, goal, closed } = variants[phase % variants.length];
      const path = [start];
      const cells = [];
      clue.textContent = t('Move from START to CAMP. Tap a tile next to you. Move up, down, left or right and go around the rocks.',
        '从起点走到营地。每次只点上下左右相邻的一格，绕开石块。');
      const terrain = node('div', 'cq-trail');
      terrain.setAttribute('role', 'group');
      terrain.setAttribute('aria-label', t('Three by three trail map', '三乘三林径地图'));
      const undo = button(t('Undo last step', '退回上一步'), () => {
        if (path.length < 2) return;
        path.pop();
        paint();
        announce(t('Last step undone.', '已退回一格。'));
      }, 'trail-undo', 'cq-subtle');
      const legend = node('div', 'cq-trail-key');
      for (const [icon,key] of [['◉',t('You','你的位置')],['⚑',t('Camp','营地')],['✕',t('Rock','石块')]]) {
        const row = node('span', '', '');
        row.append(node('b', '', icon), document.createTextNode(` ${key}`));
        legend.append(row);
      }
      function paint() {
        const current = path.at(-1);
        for (const [i,b] of cells.entries()) {
          const state = i === current ? 'here' : i === goal ? 'camp' : closed.includes(i) ? 'rock' : path.includes(i) ? 'passed' : 'open';
          b.dataset.tile = state;
          b.firstElementChild.textContent = {here:'◉',camp:'⚑',rock:'✕',passed:'·',open:'◇'}[state];
          b.lastElementChild.textContent = i === goal ? t('CAMP', '营地') : state === 'here' ? t('YOU', '你在这') :
            state === 'rock' ? t('ROCK', '石块') : !path.includes(i) ? '' : t('TRAIL', '已走');
          b.disabled = closed.includes(i);
          b.setAttribute('aria-label', t(`Row ${Math.floor(i/3)+1}, column ${i%3+1}: `, `第 ${Math.floor(i/3)+1} 行，第 ${i%3+1} 列：`)
            + ({here:t('Your current position','当前位置'),camp:t('Camp','营地'),rock:t('Rock','石块'),
                 passed:t('Already crossed','已走过'),open:t('Open path','可通行')})[state]);
        }
        undo.disabled = path.length < 2;
      }
      for (let i=0;i<9;i++) {
        const b = button('', () => {
          const current = path.at(-1);
          const distance = Math.abs(Math.floor(current/3)-Math.floor(i/3)) + Math.abs(current%3-i%3);
          if (distance !== 1 || path.includes(i) || closed.includes(i)) {
            announce(t('Choose a new tile directly next to you.', '选一格与你相邻、且还没走过的空地。'), 'warn');
            return;
          }
          path.push(i);
          paint();
          if (i === goal) solve();
          else announce(t(`Moved to row ${Math.floor(i/3)+1}, column ${i%3+1}.`, `走到了第 ${Math.floor(i/3)+1} 行、第 ${i%3+1} 列。`));
        }, `trail-${i}`, 'cq-cell');
        const icon = node('span', 'cq-tile-icon');
        icon.setAttribute('aria-hidden', 'true');
        b.append(icon, node('small'));
        terrain.append(b);
        cells.push(b);
      }
      tools.append(undo);
      restart(() => { path.splice(1); paint(); announce(t('Back at the trailhead.', '已回到林径起点。')); });
      board.append(terrain, legend);
      paint();
    }

    function rider() {
      mode('cadence');
      const patterns = [[0,1,0,1],[1,0,0,1],[0,0,1,0],[1,0,1,1],[1,1,0,1],[0,1,1,0]];
      const target = patterns[phase % patterns.length];
      const labels = [t('Low', '低拍'), t('High', '高拍')];
      let index = 0;
      const beats = node('ol', 'cq-beats');
      beats.setAttribute('aria-label', t('Required cadence', '目标节奏'));
      clue.textContent = t('Follow the cadence from left to right. Tap Low or High to match each highlighted beat.',
        '从左往右跟上节奏。当前节拍亮起后，点对应的低拍或高拍。');
      target.forEach((n,i) => {
        const item = node('li', '', labels[n]);
        item.dataset.beat = String(n);
        item.setAttribute('aria-label', t(`Beat ${i+1}: ${labels[n]}`, `第 ${i+1} 拍：${labels[n]}`));
        beats.append(item);
      });
      const controls = node('div', 'cq-choices');
      const summary = line(t('Beats matched', '已匹配节拍'), '');
      function paint() {
        [...beats.children].forEach((item,i) => {
          item.classList.toggle('cq-hit', i < index);
          if (i === index) item.setAttribute('aria-current', 'step');
          else item.removeAttribute('aria-current');
        });
        summary.lastElementChild.textContent = `${index} / ${target.length}`;
      }
      labels.forEach((label,n) => controls.append(button(label, () => {
        if (n !== target[index]) {
          announce(t(`Strike the ${labels[target[index]].toLowerCase()} beat next.`, `下一拍是${labels[target[index]]}，再试一次。`), 'warn');
          return;
        }
        index++;
        paint();
        if (index === target.length) solve();
        else announce(t(`Beat ${index} matched.`, `第 ${index} 拍正确。`));
      }, `beat-${n}`, n === 0 ? 'cq-low' : 'cq-high')));
      board.append(summary, beats, controls);
      restart(() => { index = 0; paint(); announce(t('Cadence restarted.', '已回到第一拍。')); });
      paint();
    }

    function voyager() {
      mode('tide');
      const goals = [[2,3],[3,2],[2,2],[1,3],[3,1]];
      const goal = goals[phase % goals.length];
      const strokes = [0,0];
      const sides = [t('Left oar', '左桨'), t('Right oar', '右桨')];
      const cove = node('div', 'cq-cove');
      const docks = [];
      const counters = node('div', 'cq-strokes');
      const sideCounters = [0,1].map(i => line(sides[i], `0 / ${goal[i]}`));
      const controls = node('div', 'cq-choices');
      const history = [];
      clue.textContent = t('Match each oar’s target to steer into the dock. Tap an oar once for each stroke you need.',
        '让左右两桨各达到目标划桨次数，才对得准码头。每点一次对应的桨，就划一下。');
      const boat = node('div', 'cq-boat');
      boat.setAttribute('aria-hidden', 'true');
      boat.innerHTML = '<svg viewBox="0 0 52 40" width="52" height="40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M3 32h9m28 0h9M13 24l-6 8m32-8 6 8" stroke="#abc5b6" stroke-width="2" stroke-linecap="round"/><path d="M13 23h26l-7 10H20z" fill="#ddbb83" stroke="#f3d6a5" stroke-width="1.5" stroke-linejoin="round"/><path d="M26 4v18M28 6l9 12h-9ZM23 9l-7 9h7Z" stroke="#e5f2d9" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>';
      const water = node('div', 'cq-water');
      water.append(boat);
      const undo = button(t('Undo last stroke', '撤回上一次划桨'), () => {
        if (!history.length) return;
        strokes[history.pop()]--;
        paint();
        announce(t('Stroke undone.', '已撤回一次划桨。'));
      }, 'oar-undo', 'cq-subtle');
      [0,1].forEach(i => {
        const dock = node('div', 'cq-dock');
        dock.setAttribute('aria-hidden', 'true');
        for (let j=0;j<goal[i];j++) dock.append(node('i'));
        docks.push(dock);
        counters.append(sideCounters[i]);
        controls.append(button(`+1 ${sides[i]}`, () => {
          if (strokes[i] === goal[i]) {
            announce(t('That oar is lined up. Try the other side.', '这支桨已经达到目标，试试另一边。'), 'warn');
            return;
          }
          strokes[i]++;
          history.push(i);
          paint();
          if (strokes.every((n,j) => n === goal[j])) solve();
          else announce(t(`${sides[i]}: ${strokes[i]} of ${goal[i]}.`, `${sides[i]} ${strokes[i]} / ${goal[i]}。`));
        }, `oar-${i}`));
      });
      function paint() {
        sideCounters.forEach((counter,i) => {
          counter.lastElementChild.textContent = `${strokes[i]} / ${goal[i]}`;
          counter.classList.toggle('cq-hit', strokes[i] === goal[i]);
          [...docks[i].children].forEach((dot,j) => dot.classList.toggle('cq-hit', j < strokes[i]));
        });
        const tilt = (goal[0] - strokes[0] - (goal[1] - strokes[1])) * 12;
        boat.style.setProperty('--cq-tilt', `${tilt}deg`);
        undo.disabled = !history.length;
      }
      cove.append(docks[0],water,docks[1]);
      board.append(cove,counters,controls);
      tools.append(undo);
      restart(() => { history.length = 0; strokes.fill(0); paint(); announce(t('Ready to row again.', '小船已回到起点。')); });
      paint();
    }

    function pacer() {
      mode('pace');
      const plans = [{total:5, leg:0, zone:1}, {total:6, leg:2, zone:1}, {total:7, leg:1, zone:2}];
      const { total, leg, zone } = plans[phase % plans.length];
      const zones = [t('Walk', '慢走'), t('Jog', '慢跑'), t('Run', '快跑')];
      const legs = [t('Mile 1', '第 1 段'), t('Mile 2', '第 2 段'), t('Mile 3', '第 3 段')];
      const picks = [0,0,0];
      const rows = [];
      const preview = line(t('Plan load / Target', '计划负荷 / 目标'), '');
      const track = node('div', 'cq-meter');
      track.setAttribute('aria-hidden', 'true');
      const fill = node('span');
      const flag = node('b');
      flag.style.left = `${total / 9 * 100}%`;
      track.append(fill,flag);
      clue.textContent = t(`Set a pace for each mile. Reach a total load of ${total} and use ${zones[zone-1].toLowerCase()} for ${legs[leg].toLowerCase()}.`,
        `为三段路线分别定配速。总负荷须为 ${total}，${legs[leg]}必须选「${zones[zone-1]}」。`);
      board.append(preview,track);
      for (const [i,label] of legs.entries()) {
        const group = node('div', 'cq-pace-row');
        const caption = node('span', 'cq-label', label);
        const controls = node('div', 'cq-pace-choices');
        controls.setAttribute('role', 'group');
        controls.setAttribute('aria-label', label);
        group.append(caption,controls);
        for (let v=1;v<=3;v++) {
          const b = button(zones[v-1], () => {
            picks[i] = picks[i] === v ? 0 : v;
            paint();
            announce(t(`Plan load: ${picks.reduce((a,b) => a+b,0)} of ${total}.`,
              `已选负荷 ${picks.reduce((a,b) => a+b,0)}，目标 ${total}。`));
          }, `pace-${i}-${v}`);
          const value = node('small', '', String(v));
          b.append(value);
          controls.append(b);
        }
        rows.push(controls);
        board.append(group);
      }
      function paint() {
        const load = picks.reduce((a,b) => a+b,0);
        preview.lastElementChild.textContent = `${load} / ${total}`;
        fill.style.width = `${load / 9 * 100}%`;
        for (const [i,controls] of rows.entries()) {
          for (const [j,b] of [...controls.children].entries()) b.setAttribute('aria-pressed', String(picks[i] === j+1));
        }
      }
      tools.append(button(t('Check my plan','检查配速方案'), () => {
        if (!picks.every(Boolean)) return announce(t('Choose one pace for each mile.','每一段都需要选一个配速。'), 'warn');
        if (picks[leg] !== zone) return announce(t(`Change the pace for ${legs[leg].toLowerCase()}.`, `先调整${legs[leg]}的配速。`), 'warn');
        if (picks.reduce((a,b) => a+b,0) !== total) return announce(t(`Make the three numbers add up to ${total}.`, `调整配速，让三个数字相加为 ${total}。`), 'warn');
        solve();
      }, 'pace-confirm', 'cq-main'));
      restart(() => { picks.fill(0); paint(); announce(t('Plan cleared.','配速方案已清空。')); });
      paint();
    }

    function elite() {
      mode('runes');
      const options = [
        {symbol:'❧', name:t('Leaf','叶')},
        {symbol:'≋', name:t('Wave','浪')},
        {symbol:'ϟ', name:t('Bolt','电')}
      ];
      const layouts = [[0,1,2],[2,1,0],[1,0,2],[0,2,1],[1,2,0],[2,0,1]];
      const target = layouts[phase % layouts.length];
      const choices = [-1,-1,-1];
      const slots = node('ol','cq-runes');
      const buttons = [];
      clue.textContent = t(
        `Crack the vault. ${options[target[0]].name} is first. ${options[target[2]].name} is to the right of ${options[target[1]].name}. Use every rune once.`,
        `破解遗迹锁。「${options[target[0]].name}」在第一格，「${options[target[2]].name}」在「${options[target[1]].name}」的右边。每种符文只用一次。`);
      for (let i=0;i<3;i++) {
        const li = node('li');
        const b = button('', () => {
          choices[i] = (choices[i] + 1) % 3;
          paint();
          announce(t(`Slot ${i+1}: ${options[choices[i]].name}.`, `第 ${i+1} 格：${options[choices[i]].name}。`));
        }, `rune-${i}`, 'cq-rune-slot');
        const symbol = node('span','cq-rune-icon');
        symbol.setAttribute('aria-hidden','true');
        b.append(symbol,node('span','cq-rune-label'));
        li.append(node('span','cq-label',t(`Slot ${i+1}`,`第 ${i+1} 格`)),b);
        slots.append(li);
        buttons.push(b);
      }
      function paint() {
        buttons.forEach((b,i) => {
          const rune = options[choices[i]];
          b.firstElementChild.textContent = rune?.symbol || '+';
          b.lastElementChild.textContent = rune?.name || t('Choose','选择');
          b.setAttribute('aria-label',
            t(`Slot ${i+1}: ${rune?.name || 'empty'}. Cycle rune.`,`第 ${i+1} 格：${rune?.name || '空'}。点击切换符文。`));
          b.classList.toggle('cq-hit',Boolean(rune));
        });
      }
      board.append(slots,node('p','cq-label',t('Tap any slot to cycle through the runes.','点击一个格子，循环切换叶、浪、电。')));
      tools.append(button(t('Unlock vault','打开遗迹锁'), () => {
        if (choices.some(i => i === -1)) return announce(t('Choose a rune for all three slots.','给三个格子都选一个符文。'), 'warn');
        if (new Set(choices).size < 3) return announce(t('Use each rune only once.','每种符文只能用一次。'), 'warn');
        if (!choices.every((n,i) => n === target[i])) return announce(t('The runes are in the wrong order. Read the clue and try again.','符文顺序不对。对照上方提示再试一次。'), 'warn');
        solve();
      }, 'rune-confirm', 'cq-main'));
      restart(() => { choices.fill(-1); paint(); announce(t('Runes cleared.', '符文已清空。')); });
      paint();
    }

    if (task === 'warmup') return warmup();
    if (task === 'elite') return elite();
    if (task === 'class') return ({strider, rider, voyager, pacer})[role]?.();
    clue.textContent = t('This task is not available.', '这项任务暂不可用。');
  }

  globalThis.QuestChallenges = Object.freeze({ mount });
})();
