(function (root) {
  'use strict';

  const TOTAL = 21;
  const BOARD = {width:400, height:720};
  // Screen-space waypoints on the same ascending perspective plane.
  const TRAIL = [
    [141,647],[202,620],[263,593],[307,559],[249,533],[187,507],[125,481],
    [77,448],[134,421],[195,395],[255,369],[307,339],[263,306],[201,280],
    [139,254],[86,224],[130,191],[191,165],[252,139],[308,111],[266,79]
  ];
  const CAMPS = [
    { name:['晨光营地','Morning Camp'], range:'01–07' },
    { name:['溪谷步道','Creekside Trail'], range:'08–14' },
    { name:['山顶工坊','Summit Forge'], range:'15–21' }
  ];
  const ROLES = ['strider','rider','voyager','pacer'];
  let lastBoard = null;
  const pointStyles = ([x,y]) => `--x:${x/BOARD.width*100}%;--y:${y/BOARD.height*100}%`;
  const BEATS = {
    1: {
      mark: '01',
      name: ['我为什么开始', 'Why I started'],
      brief: ['拍下你第一次用器材训练，顺手说说为什么从今天开始。', 'Film your first workout with the equipment and share why you started.']
    },
    10: {
      mark: '02',
      name: ['什么变容易了', 'What feels easier now'],
      brief: ['拍一段你现在做得更顺手的动作，让器材和动作同时入镜。', 'Film a movement that feels easier now, with the equipment and your movement both in frame.']
    },
    21: {
      mark: '03',
      name: ['21 天后，我留下什么', 'What 21 days taught me'],
      brief: ['拍下最后一次练习，加一句你会继续保持的习惯。', 'Film your final workout and share one habit you want to keep.']
    }
  };
  const ICONS = {
    trail: '<path d="m3 17 4-10 5 6 6-8 3 12M3 20h18"/><circle cx="18" cy="5" r="1"/>',
    camera: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 5-3v10l-5-3"/>',
    checked: '<path d="m5 12 4 4L19 6"/>',
    current: '<circle cx="12" cy="12" r="3.5"/>',
    rested: '<path d="M19 14.5a7.8 7.8 0 0 1-9.5-9.6A7.8 7.8 0 1 0 19 14.5Z"/>',
    future: '<path d="M8 12h8"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>'
  };
  const MARK = {
    checked: ['已打卡', 'Checked in'],
    current: ['今天', 'Today'],
    rested: ['休息', 'Rest day'],
    future: ['未到', 'Upcoming']
  };
  const bindings = new WeakMap();
  const p2 = n => String(n).padStart(2, '0');
  const l = (lang, zh, en) => lang === 'zh' ? zh : en;
  const named = (lang, options) => l(lang, options[0], options[1]);

  function icon(name, size = 14) {
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
  }

  function dayInfo(state, day, lang) {
    const record = state.days[day];
    const current = state.day === day;
    const hit = record?.checkedIn === true;
    const past = state.day > day || (current && !!state.chest);
    const status = hit ? 'checked' : past ? 'rested' : current ? 'current' : 'future';
    const marker = current && !hit && !past ? 'current' : status;
    const dayName = l(lang, `第 ${day} 天`, `Day ${day}`);
    const statusName = named(lang, MARK[status]);
    const beat = BEATS[day];
    const aria = [
      dayName,
      current && status !== 'current' ? named(lang, MARK.current) : '',
      statusName,
      beat ? l(lang, '实拍节点', 'Filming prompt') : ''
    ].filter(Boolean).join(l(lang, '，', ', '));
    return {
      day, dayName, current, hit, status, statusName, marker, beat, aria,
      taskCount: hit && Array.isArray(record.completed) ? record.completed.length : 0,
      canAct: current && !state.chest
    };
  }

  function tile() {
    return `<svg class="qj-tile-drawing" viewBox="0 0 94 64" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path class="qj-tile-shadow" d="M39 12q8-4 16 0l33 15q8 4 1 10L55 55q-8 4-16 0L5 39q-9-5 0-10Z"/>
      <path class="qj-tile-edge" d="M2 25v8q0 4 6 7l32 16q7 3 14 0l32-16q6-3 6-7v-8Z"/>
      <path class="qj-tile-face" d="M40 3q7-3 14 0l32 15q6 3 6 7t-6 7L54 48q-7 3-14 0L8 32q-6-3-6-7t6-7Z"/>
      <path class="qj-tile-rim" d="M41 6q6-2 12 0l30 14q9 5 0 10L53 45q-6 3-12 0L11 30q-9-5 0-10Z"/>
    </svg>`;
  }

  function dayButton(state, day, lang) {
    const info = dayInfo(state, day, lang);
    return `<li class="qj-step" style="${pointStyles(TRAIL[day-1])};--step-z:${TOTAL-day+2}">
      <button type="button" class="qj-day is-${info.status}${info.current ? ' is-current' : ''}${day===21?' is-finish':''}" data-journal-day="${day}" aria-label="${info.aria}" aria-controls="quest-journal-detail" aria-pressed="${info.current}" ${info.current ? 'aria-current="date"' : 'tabindex="-1"'}>
      <span class="qj-slab" aria-hidden="true">${tile()}<span class="qj-day-number">${p2(day)}</span>
      <span class="qj-day-marker">${icon(info.marker,13)}</span></span>
      ${info.beat ? `<span class="qj-day-camera" aria-hidden="true">${icon('camera',11)}</span>` : ''}
      </button>
    </li>`;
  }

  function chest() {
    return `<svg viewBox="0 0 94 84" aria-hidden="true">
      <ellipse cx="48" cy="72" rx="39" ry="9" fill="#283919" opacity=".27"/>
      <path d="m15 59 35 15 30-18-34-15z" fill="#828648"/>
      <path d="M18 34 49 48v24L18 57Z" fill="#9a6027" stroke="#664419" stroke-width="1.4"/>
      <path d="m49 48 29-17v25L49 72Z" fill="#bd7c32" stroke="#6e491c" stroke-width="1.4"/>
      <path d="M18 36c-2-14 2-24 11-26l34 14c9 4 14 10 15 11L49 52Z" fill="#e0a34c" stroke="#76501e" stroke-width="1.5"/>
      <path d="m29 10 27-7c5-1 12 0 16 5l7 8c6 7 6 14-1 19l-29 17c-1-16-8-26-20-28z" fill="#f3c462" stroke="#76501e" stroke-width="1.4"/>
      <path d="M33 11 60 23l8 9-9 5-7-9-27-12Zm-9 25 7 3v25l-7-3Zm35 13 8-4v17l-8 5Z" fill="#ffe490"/>
      <path d="m43 47 10 4v10l-10-4Z" fill="#f4ca73" stroke="#684623" stroke-width="1.6"/>
      <path d="m47 51 3 1v4l-3-1Z" fill="#63461d"/>
      <path d="m9 17 3 5 3-5-3-5zm75 25 3 5 3-5-3-5z" fill="#fff2ad"/>
    </svg>`;
  }

  function board({state,lang}) {
    const active = ROLES.includes(state.role) ? state.role : 'strider';
    const coords = TRAIL.map(pt=>pt.join(',')).join(' ');
    const travelled = TRAIL.slice(0,state.day).map(pt=>pt.join(',')).join(' ');
    const now = TRAIL[state.day-1];
    return `<div class="qj-board" aria-label="${l(lang,'从下往上走的 21 天立体路线','An uphill route with 21 stepping tiles')}">
      <img class="qj-ground" src="assets/game/hopscotch-forest.jpg" width="810" height="1440" alt="" decoding="async">
      <svg class="qj-route" viewBox="0 0 400 720" preserveAspectRatio="none" aria-hidden="true">
        <polyline class="qj-route-base" points="${coords}"/><polyline class="qj-route-walked" points="${travelled}"/>
      </svg>
      <div class="qj-landmark qj-landmark-peak" aria-hidden="true"><b>03</b><span>${named(lang,CAMPS[2].name)}</span></div>
      <div class="qj-landmark qj-landmark-creek" aria-hidden="true"><b>02</b><span>${named(lang,CAMPS[1].name)}</span></div>
      <div class="qj-landmark qj-landmark-start" aria-hidden="true"><b>01</b><span>${named(lang,CAMPS[0].name)}</span></div>
      <div class="qj-summit" aria-hidden="true" style="${pointStyles([278,29])}">${chest()}</div>
      <ol class="qj-steps" aria-label="${l(lang,'21 天踏板','21 daily stepping tiles')}">${TRAIL.map((_,i)=>dayButton(state,i+1,lang)).join('')}</ol>
      <span class="qj-pawn${state.day===TOTAL?' at-summit':''}" data-qj-current="${state.day}" style="${pointStyles(now)}" aria-hidden="true"><span class="qj-portrait"><img src="assets/game/${active}.jpg" width="44" height="44" alt=""></span></span>
    </div>`;
  }

  function detail(state, selected, lang) {
    const d = dayInfo(state, selected, lang);
    const readableStatus = d.current && d.status !== 'current'
      ? l(lang, `今天 · ${d.statusName}`, `Today · ${d.statusName}`)
      : d.statusName;
    const activity = d.hit
      ? l(lang, `已完成 ${d.taskCount} 个冒险任务`, `${d.taskCount} quest task${d.taskCount === 1 ? '' : 's'} completed`)
      : d.canAct
        ? l(lang, '打卡后可领取体力和金币。', 'Check in to collect stamina and coins.')
        : d.status === 'future'
          ? l(lang, '这一天还未开放。', 'This day hasn’t started yet.')
          : l(lang, '这一天没有打卡记录。', 'No check-in recorded for this day.');

    return `<div class="qj-detail-head">
      <strong>${d.dayName}</strong>
      <span class="qj-detail-status is-${d.status}">${icon(d.marker, 13)}${readableStatus}</span>
      </div>
      <p class="qj-day-activity">${activity}</p>
      ${d.beat ? `<div class="qj-shoot">
        <span class="qj-shoot-icon">${icon('camera', 17)}</span>
        <div class="qj-shoot-copy"><span>${l(lang, '拍摄节点', 'FILMING PROMPT')} ${d.beat.mark}</span><strong>${named(lang, d.beat.name)}</strong><p>${named(lang, d.beat.brief)}</p></div>
      </div>` : ''}
      ${d.canAct || selected===TOTAL ? `<div class="qj-actions">
        ${d.beat && d.canAct ? `<button class="btn primary" type="button" data-journal-submit="${selected}">${icon('camera', 15)} ${l(lang, '投稿实拍视频', 'Submit a workout video')}</button>` : ''}
        ${d.canAct ? `<button class="btn ${d.beat ? 'quiet' : 'outline'}" type="button" data-journal-jump="${d.hit ? 'tasks' : 'checkin'}">${d.hit ? l(lang, '看今日任务', 'Today’s tasks') : l(lang, '去打卡', 'Go to check-in')} ${icon('arrow', 14)}</button>` : ''}
        ${selected===TOTAL ? `<button class="btn outline" type="button" data-journal-jump="forge">${l(lang,'查看宝箱工坊','Visit the chest forge')} ${icon('arrow',14)}</button>` : ''}
      </div>` : ''}`;
  }

  function render({ state, lang }) {
    return `<section id="journal" class="panel qj" aria-labelledby="quest-journal-title">
      <header class="qj-head">
        <div class="qj-heading">
          <span class="qj-trail-icon">${icon('trail', 21)}</span>
          <div><p class="micro">21-DAY TRAIL</p><h2 id="quest-journal-title">${l(lang, '21 天冒险地图', '21-day adventure map')}</h2></div>
        </div>
        <div class="qj-count"><strong>${state.checkins}<span> / ${TOTAL}</span></strong><span>${l(lang, '天已打卡', 'days checked in')}</span></div>
      </header>
      <progress class="qj-progress" max="${TOTAL}" value="${state.checkins}" aria-label="${l(lang, '21 天打卡进度', '21-day check-in progress')}"></progress>
      <ul class="qj-legend" aria-label="${l(lang, '日期状态图例', 'Calendar status key')}">
        ${Object.entries(MARK).map(([status, names]) => `<li class="is-${status}">${icon(status, 14)}<span>${named(lang, names)}</span></li>`).join('')}
        <li class="is-camera">${icon('camera', 14)}<span>${l(lang, '拍摄节点', 'Filming prompt')}</span></li>
      </ul>
      <div class="qj-layout">
        ${board({state,lang})}
        <div class="qj-side">
          <div class="qj-side-guide">
            <p class="micro">${l(lang,'路线指南','THE ASCENT')}</p>
            <h3>${l(lang,'从营地跳到山顶。','From camp to summit.')}</h3>
            <p>${l(lang,'从底部的 01 出发。点任意踏板看当天记录，头像跟随当前试玩日。','Start at 01 at the bottom. Select any tile for that day’s details. Your avatar follows the current quest day.')}</p>
          </div>
          <div class="qj-detail" id="quest-journal-detail" role="region" aria-label="${l(lang, '所选日期详情', 'Selected day details')}">${detail(state,state.day,lang)}</div>
          <ol class="qj-stations" aria-label="${l(lang,'路线分段','Trail chapters')}">${CAMPS.map((camp,i)=>`<li><span aria-hidden="true">0${i+1}</span><strong>${named(lang,camp.name)}</strong><small>${camp.range}</small></li>`).join('')}</ol>
        </div>
      </div>
      <p class="sr-only" aria-live="polite" data-journal-announcement></p>
      <p class="qj-note">${l(lang, '拍摄是可选的，不影响打卡和开箱。休息日不扣等级、金币或碎片。', 'Filming is optional and doesn’t change check-ins or chest progress. Rest days preserve levels, coins, and shards.')}</p>
    </section>`;
  }

  function mount(container, { state, lang, onSubmit, onJump }) {
    if (!container) return;
    bindings.get(container)?.abort();
    const bind = new AbortController();
    bindings.set(container, bind);
    const buttons = Array.from(container.querySelectorAll('[data-journal-day]'));
    const details = container.querySelector('#quest-journal-detail');
    const announce = container.querySelector('[data-journal-announcement]');
    if (buttons.length !== TOTAL || !details || !announce) return;
    const pawn=container.querySelector('.qj-pawn');
    const field=container.querySelector('.qj-board');
    const prev=lastBoard;
    lastBoard={role:state.role,day:state.day};
    if (field && pawn && prev?.role===state.role && prev.day+1===state.day &&
        state.day<TOTAL && !root.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      requestAnimationFrame(()=>{
        if(!pawn.isConnected)return;
        const [x,y]=TRAIL[state.day-1], [px,py]=TRAIL[prev.day-1];
        const dx=(px-x)*field.clientWidth/BOARD.width, dy=(py-y)*field.clientHeight/BOARD.height;
        const at=(ox,oy)=>`translate(-50%,-129%) translate(${ox}px,${oy}px)`;
        pawn.animate([{transform:at(dx,dy)},{transform:at(dx*.44,dy*.44-15),offset:.57},{transform:at(0,0)}],{duration:410,easing:'cubic-bezier(.18,.75,.26,1)'});
      });
    }

    function select(day, moveFocus = false) {
      if (!Number.isInteger(day) || day < 1 || day > TOTAL) return;
      for (const node of buttons) {
        const chosen = Number(node.dataset.journalDay) === day;
        node.setAttribute('aria-pressed', String(chosen));
        node.tabIndex = chosen ? 0 : -1;
      }
      details.innerHTML = detail(state, day, lang);
      announce.textContent = dayInfo(state, day, lang).aria;
      if (moveFocus) buttons[day - 1].focus({ preventScroll: true });
    }

    container.addEventListener('click', event => {
      const button = event.target.closest('[data-journal-day], [data-journal-submit], [data-journal-jump]');
      if (!button || !container.contains(button)) return;
      if (button.hasAttribute('data-journal-day')) {
        select(Number(button.dataset.journalDay));
        if (root.matchMedia('(max-width: 640px)').matches && details.getBoundingClientRect().top>root.innerHeight-100) {
          details.scrollIntoView({block:'nearest',behavior:root.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
      } else if (button.hasAttribute('data-journal-submit')) {
        onSubmit?.(button, Number(button.dataset.journalSubmit));
      } else if (button.hasAttribute('data-journal-jump')) {
        onJump?.(button.dataset.journalJump);
      }
    }, { signal: bind.signal });

    container.addEventListener('keydown', event => {
      const button = event.target.closest('[data-journal-day]');
      if (!button || !container.contains(button) || event.altKey || event.ctrlKey || event.metaKey) return;
      const day = Number(button.dataset.journalDay);
      const moves = {
        ArrowRight: day + 1, ArrowLeft: day - 1, ArrowUp: day + 1, ArrowDown: day - 1,
        Home: 1, End: TOTAL
      };
      if (!Object.hasOwn(moves, event.key)) return;
      event.preventDefault();
      select(Math.max(1, Math.min(TOTAL, moves[event.key])), true);
    }, { signal: bind.signal });
  }

  root.QuestJournal = Object.freeze({ render, mount });
})(globalThis);
