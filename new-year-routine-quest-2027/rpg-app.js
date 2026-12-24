(() => {
  'use strict';
  const C = globalThis.RoutineQuest;
  const $ = id => document.getElementById(id);
  const main = $('main'), header = $('header'), footer = $('footer'), dialog = $('dialog');
  const SAVE = 'merach-routine-rpg-v1';
  const LANG = 'merach-routine-rpg-lang';
  const read = key => { try {return localStorage.getItem(key);} catch {return null;} };
  const write = (key, value) => { try {if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, value);} catch {} };
  let lang = read(LANG) === 'en' ? 'en' : 'zh';
  let state = null;
  try { state = C.restore(JSON.parse(read(SAVE))); } catch {}
  let choice = state?.role ?? 'strider';
  let closingFocus = null;
  let noticeTimer;
  const t = (zh, en) => lang === 'zh' ? zh : en;
  const txt = arr => t(...arr);
  const d2 = day => String(day).padStart(2,'0');
  const iconPaths = {
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    back:'<path d="M20 12H5m6-6-6 6 6 6"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    coin:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9m-2.3-7.7h4.6m-4.6 6.4h4.6"/>',
    energy:'<path d="M13 2 5 13h6l-1 9 9-12h-6l1-8Z"/>',
    gem:'<path d="m12 2 8 6-3 10-5 4-5-4L4 8l8-6Zm-8 6 8 3 8-3m-8 3v11"/>',
    flame:'<path d="M12 2c2 4 2 6 1 8 2 0 3-2 4-3 4 5 4 13-5 14-7 0-10-6-6-10 0 2 1 3 2 3-1-5 1-8 4-12Z"/>',
    flag:'<path d="M5 22V3m0 1c6-4 8 5 15 0l-1 10c-6 4-8-5-14-1"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    bag:'<path d="M9 8 6 3h12l-3 5m-6 0c-7 5-8 13 3 13s10-8 3-13M8 8h8"/>',
    camp:'<path d="M3 20 12 4l9 16H3Zm9-9-5 9m5-9 5 9M4 8l2-2m12 0 2 2"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    box:'<path d="M3 10h18v10H3zM3 10l3-5h12l3 5M3 14h18m-11-1h4v4h-4z"/>',
    strider:'<path d="M19 5c0 9-5 15-12 12S5 8 19 5ZM5 20l10-9"/>',
    rider:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16M7 7l10 10M17 7 7 17"/>',
    voyager:'<path d="M4 19c3-3 4 2 7 0s5-2 8 0m-7-4 6-11 2 1-6 11m-9-2 3 2 3-3"/>',
    pacer:'<path d="m2 20 8-13 4 6 3-4 5 11H2Zm7-10 2 2 1-1"/>'
  };
  const icon = (name, size = 20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name] || iconPaths.flag}</svg>`;
  const roles = {
    strider:{name:['漫行游侠','Strider'], meta:['森林步道 · 健走','Forest trail · Walk'], line:['沿着路标探索林径，把每一步走稳。','Follow the trail markers and find your stride.'], task:['林径寻路','Trail Navigation'], hint:['找到通往营地的安全路线。','Find a safe route back to camp.'], gear:[['林地行囊','Trail Pack'],['苔绿纹章','Moss Crest'],['林风斗篷','Woodwind Cape'],['常青之冠','Evergreen Crown']]},
    rider:{name:['疾风骑士','Rider'], meta:['山地公路 · 骑行','Mountain road · Ride'], line:['用稳定踏频，在弯道里找到自己的节奏。','Keep a steady cadence through every turn.'], task:['山道节拍','Switchback Cadence'], hint:['复现今天的踏频节拍。','Repeat today’s pedaling pattern.'], gear:[['启程头盔','Trail Helmet'],['疾风齿轮','Wind Cog'],['追风披风','Headwind Cape'],['山道之冠','Switchback Crown']]},
    voyager:{name:['破浪水手','Voyager'], meta:['潮汐水道 · 划船','Tidal river · Row'], line:['左右桨配合，让船稳稳穿过水流。','Balance both oars and glide across the current.'], task:['潮汐控桨','Tide & Oar'], hint:['平衡左右划桨，让船行进到目标。','Balance your oars to reach the target.'], gear:[['远航木桨','Voyage Oar'],['潮汐铜章','Tidal Crest'],['逆流披风','Undertow Cape'],['渡海之冠','Cerulean Crown']]},
    pacer:{name:['耐力跑者','Pacer'], meta:['日落山脊 · 跑步','Sunset ridge · Run'], line:['在快慢之间分配力气，留一点给最后一段。','Manage your pace and save some for the final stretch.'], task:['山脊配速','Ridge Pacing'], hint:['按路况选配速，稳稳抵达终点。','Choose a pace for each stretch of the route.'], gear:[['启跑护腕','Starting Wrap'],['余烬徽章','Ember Crest'],['赤岭披风','Red Ridge Cape'],['远峰之冠','Summit Crown']]}
  };
  const roleName = role => txt(roles[role].name);
  const tiers = {
    none:{name:['尚未达到铜箱','Below Bronze'],desc:['至少集齐 3 枚碎片，可从第 21 天当天继续赚取。','Collect at least 3 shards. You can still earn them on Day 21.'],metal:'#a6a69b',dark:'#414941',bright:'#cbcbb6'},
    bronze:{name:['铜宝箱','Bronze Chest'],desc:['获得「启程之印」纪念徽章。','Earn the First Steps emblem.'],metal:'#bd7f5b',dark:'#684331',bright:'#f2ac76',mark:['启程之印','First Steps']},
    silver:{name:['银宝箱','Silver Chest'],desc:['获得「回归之印」纪念徽章。','Earn the Comeback emblem.'],metal:'#9cbdc3',dark:'#4e6b72',bright:'#dbf5ee',mark:['回归之印','Comeback']},
    gold:{name:['金宝箱','Gold Chest'],desc:['获得「山巅之印」纪念徽章。','Earn the Summit emblem.'],metal:'#dca950',dark:'#78602d',bright:'#f9dc85',mark:['山巅之印','Summit']}
  };
  const nameTier = tier => txt(tiers[tier].name);
  const ordinal = ['starter','crest','cape','crown'];
  const gates = [1,5,10,14];
  const taskMeta = {
    warmup:{name:['营地热身','Camp Warm-up'], hint:['排好热身顺序，先把身体唤醒。','Put the warm-up steps in the right order.'], icon:'flame'},
    elite:{name:['遗迹符文','Ruin Rune Lock'], hint:['解开古老的符文机关，拿到更多碎片。','Solve the rune lock to earn extra shards.'], icon:'gem'}
  };

  function chestArt(tier='gold',opened=false) {
    const {metal,dark,bright}=tiers[tier];
    return `<svg class="chest-art" viewBox="0 0 240 160" aria-hidden="true">
    <ellipse cx="120" cy="137" rx="87" ry="9" fill="#000" opacity=".27"/>
    <path d="m26 123 22 13h144l22-13-22-16H48Z" fill="#2a3028" stroke="${dark}" stroke-width="2"/>
    <path d="M46 80h148l-4 46-14 10H64l-14-10Z" fill="${dark}" stroke="${metal}" stroke-width="2"/>
    <path d="M56 89h128l-4 31-11 6H71l-11-6Z" fill="${metal}" opacity=".47"/>
    ${opened? `<path d="M49 79 40 54 51 37h138l11 17-9 25Z" fill="${dark}" stroke="${metal}" stroke-width="2"/>
    <path d="m57 45-6 12 7 13h124l7-13-6-12Z" fill="${metal}" opacity=".6"/>
    <ellipse class="loot-light" cx="120" cy="83" rx="62" ry="9" fill="${bright}"/>
    <path class="loot-light" d="m80 77 8-26m64 26-8-26m-24 20V32m54 50 15-17m-123 17L51 65" fill="none" stroke="${bright}" stroke-width="2"/>`:
    `<path d="M43 83v-7c0-27 16-41 38-41h78c22 0 38 14 38 41v7Z" fill="${metal}" stroke="${bright}" stroke-width="2.3"/>
    <path d="M55 73c3-17 14-27 30-27h70c16 0 27 10 30 27Z" fill="${dark}" opacity=".63"/>`}
    <path d="M42 80h156v8H42zM65 39h9v88h-9zm101 0h9v88h-9z" fill="${bright}" opacity="${opened?'.65':'.93'}"/>
    <path d="M103 75h34v32h-34z" fill="${dark}" stroke="${bright}" stroke-width="2"/>
    <path d="m120 80 9 11-9 11-9-11Z" fill="${bright}"/>
    ${tier==='gold'? `<path d="m24 65 4 5 4-5-4-5Zm184-15 5 6 5-6-5-6Zm-26-27 5 5 5-5-5-5Z" fill="${bright}"/>` : ''}
    </svg>`;
  }

  const arrow = () => icon('arrow',17);
  const btn = (label, href, cls = 'primary', extra='') => `<a class="btn ${cls}" href="${href}" ${extra}>${label}${arrow()}</a>`;
  const action = (label,key, cls='primary',extra='') => `<button class="btn ${cls}" type="button" data-action="${key}" ${extra}>${label}</button>`;
  const eyebrow = (left, right='') => `<div class="eyebrow"><span class="rune" aria-hidden="true">✦</span> ${left}${right?` <span class="eyebrow-divider">/</span> ${right}`:''}</div>`;
  const frag = n => `<span class="count gem">${icon('gem',16)} ${n}</span>`;
  const nCheckins = n => t(`${n} 天已打卡`,`${n} check-in${n===1?'':'s'}`);
  function route() {
    const hash = location.hash.slice(1);
    if (hash === 'camp' || hash === 'forge') return state ? hash : 'choose';
    if (hash === 'choose') return 'choose';
    return 'home';
  }
  function jump(to, focus = true) {
    const hash = to==='home' ? '#home' : '#'+to;
    if (location.hash!==hash) history.pushState(null,'',hash);
    render();
    window.scrollTo({top:0,behavior:'instant'});
    if (focus) main.focus({preventScroll:true});
  }
  function notice(message) {
    const el = $('notice');
    el.textContent = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(()=>{el.textContent='';},3300);
  }
  function save() { write(SAVE,state ? JSON.stringify(state) : null); }

  function chrome(view) {
    const inGame = view==='camp'||view==='forge';
    header.innerHTML=`<div class="wrap topbar">
      <a href="#home" data-route="home" class="wordmark" aria-label="MERACH · ${t('回到首页','Home')}"><img src="assets/merach.png" alt="MERACH" width="104" height="14"><span class="brand-rule"></span><span class="edition">ROUTINE QUEST</span></a>
      <nav aria-label="${t('主要导航','Main navigation')}">
        ${inGame?`<a data-route="camp" href="#camp" ${view==='camp'?'aria-current="page"':''}>${t('冒险营地','Camp')}</a><a data-route="forge" href="#forge" ${view==='forge'?'aria-current="page"':''}>${t('宝箱工坊','Forge')}</a>`:`<a class="showcase-link" href="#showcase" data-action="section" data-section="showcase">${t('运动素材','Video showcase')}</a><a class="how-link" href="#how" data-action="section" data-section="how">${t('怎么玩','How to play')}</a>`}
        <button type="button" class="language" data-action="language" aria-label="${t('Switch to English','切换到简体中文')}">${t('EN','中文')}</button>
      </nav>
    </div>`;
    footer.innerHTML=`<div class="wrap foot-inner"><a href="#home" data-route="home" class="wordmark"><img src="assets/merach.png" alt="MERACH" width="104" height="14"></a><span>${t('21 天冒险 · 网页游戏试玩','21-DAY QUEST · WEB PLAYTEST')}</span><a href="../new-year-challenge-2027/">${t('查看原活动打卡页','Original challenge page')} ↗</a></div>`;
  }

  function home() {
    const steps = [
      ['flag','选你的冒险者','Pick your adventurer','四个人物各有职业任务和装备成长路线。','Four characters, each with their own challenge and gear path.'],
      ['energy','打卡，补满开局资源','Check in for energy','每天打卡一次，领取 20 金币与 3 点体力。','Check in once a day for 20 coins and 3 stamina.'],
      ['gem','做任务，收集碎片','Play to earn shards','消耗体力完成小游戏。也能用金币换一次补给。','Spend stamina on minigames, or trade coins for a resupply.'],
      ['box','第 21 天合成宝箱','Forge a chest on Day 21','按碎片数开出铜、银、金箱。错过几天也能开箱。','Forge a Bronze, Silver or Gold chest from your shards. Missed days are fine.']
    ];
    return `<section class="hero">
      <div class="hero-scrim"></div><div class="wrap hero-inner"><div class="hero-copy">
        ${eyebrow('2027 NEW ROUTINE QUEST',t('新年运动挑战','NEW YEAR CHALLENGE'))}
        <h1>${t('练一次，<br><em>前进一步。</em>','Show up.<br><em>Go one step further.</em>')}</h1>
        <p class="hero-summary">${t('选择一位冒险者，边打卡边做任务。用真实运动视频，留下自己使用器材的变化。','Choose an adventurer, check in and play. Share a real workout video that shows how you use your equipment and what changes along the way.')}</p>
        <div class="hero-actions">${btn(state?t('继续我的冒险','Continue my quest'):t('选择打卡角色','Choose my character'),state?'#camp':'#choose','primary','data-route="'+(state?'camp':'choose')+'"')}<a href="#showcase" class="thin-link" data-action="section" data-section="showcase">${t('看运动视频','See workout videos')} ↓</a></div>
        <p class="hero-note">${t('允许休息 · 漏打卡不回退 · 宝箱不要求全勤','Rest days welcome. Keep your progress. No perfect streak required.')}</p>
      </div><div class="region-chip"><span>01</span><div>FIRST LIGHT VALLEY<small>${t('序章 · 晨光谷','PROLOGUE / NEW ROUTINE WORLD')}</small></div></div></div>
    </section>
    ${globalThis.QuestUGC.render({lang})}
    <section class="wrap how" id="how" tabindex="-1">
      <div class="section-head">${eyebrow(t('冒险手册','QUEST HANDBOOK'))}<h2>${t('四步走到宝箱前。','Four steps to the chest.')}</h2><p>${t('21 天是日历期限。每一次回来，都保留之前攒下的进度。','The quest runs for 21 calendar days. Every time you return, your progress is still here.')}</p></div>
      <div class="steps">${steps.map(([i,zh,en,pz,pe],k)=>`<article><span class="step-pin">${icon(i,22)}</span><span class="step-number">0${k+1}</span><h3>${t(zh,en)}</h3><p>${t(pz,pe)}</p></article>`).join('')}</div>
    </section>
    <section class="wrap home-bottom"><div class="bottom-panel"><div>${eyebrow(t('每次练习都算数','EVERY WORKOUT COUNTS'))}<h2>${t('你的冒险，从选角色开始。','Your quest begins with a character.')}</h2></div>${btn(state?t('返回冒险营地','Return to your camp'):t('去选角色','Choose a character'),state?'#camp':'#choose','primary','data-route="'+(state?'camp':'choose')+'"')}</div></section>`;
  }

  function choose() {
    if (state) return `<section class="wrap room"><div class="panel empty">${eyebrow(t('已有进行中的冒险','A QUEST IS ALREADY SAVED'))}<h1>${t('你的角色已经就位。','Your character is ready.')}</h1><p>${t('继续当前冒险，或在营地的试玩工具里重开换角色。','Continue or restart from the playtest tools in camp.')}</p>${btn(t('继续冒险','Continue'), '#camp','primary','data-route="camp"')}</div></section>`;
    const chars = C.ROLES.map((id,i)=>`<label class="role-card role-${id}">
      <input type="radio" name="role" value="${id}" ${id===choice?'checked':''}><span class="role-chrome"><span class="role-art"><img src="assets/game/${id}.jpg" alt="" width="768" height="512"><span class="role-order">0${i+1}</span><span class="role-tick">${icon('check',18)}</span></span>
      <span class="role-copy"><span class="role-kicker">${icon(id,17)} ${txt(roles[id].meta)}</span><strong>${roleName(id)}</strong><span class="role-description">${txt(roles[id].line)}</span><span class="role-task">${t('专属','CLASS')} / ${txt(roles[id].task)}</span></span></span>
    </label>`).join('');
    return `<section class="wrap room choice-room">
      <a class="backlink" href="#home" data-route="home">${icon('back',16)}${t('回到首页','Back to home')}</a>
      <div class="section-head">${eyebrow('CHARACTER SELECT',t('4 个职业','4 CLASSES'))}<h1>${t('选择你的冒险者。','Choose your adventurer.')}</h1><p>${t('从四种运动职业选一个。每位角色有自己的玩法、装备和成长里程碑，宝箱门槛相同。','Pick from four movement classes. Each has its own minigame and equipment, with the same chest thresholds.')}</p></div>
      <fieldset class="role-grid"><legend class="sr-only">${t('选择职业','Choose a class')}</legend>${chars}</fieldset>
      <div class="role-confirm"><div><span class="micro" id="choice-label">${t('当前选择','SELECTED')}</span><strong id="picked">${roleName(choice)}</strong></div>${action(t('启程 · 第 1 天','Start · Day 1')+arrow(),'start')}</div>
    </section>`;
  }

  function camp() {
    const s=state, r=C.dayRecord(s), g=C.growth(s), stage=ordinal.indexOf(g.stage);
    const tier=C.tierFor(s.fragments);
    const nextTier = Object.keys(C.TIERS).find(k => s.fragments < C.TIERS[k]);
    const allowSupply=r.checkedIn&&!r.supply&&s.coins>=C.SUPPLY_COST&&s.energy<=C.ENERGY_CAP-C.SUPPLY_ENERGY&&!s.chest;
    const taskCard = key => {
      const task=C.TASKS[key], def=key==='class'?{name:roles[s.role].task,hint:roles[s.role].hint,icon:s.role}:taskMeta[key];
      const done=r.completed.includes(key), locked=s.checkins<task.unlock;
      const ready=r.checkedIn&&!done&&!locked&&!s.chest&&s.energy>=task.cost;
      const label = done?t('今日完成','Done today'):s.chest?t('本轮已结算','Quest complete'):key==='elite'&&locked?t(`累计打卡 ${task.unlock} 天解锁`,`Unlock after ${task.unlock} check-ins`):!r.checkedIn?t('打卡后开启','Check in to unlock'):s.energy<task.cost?t('体力不足','Need more stamina'):t('开始任务','Play task');
      return `<article class="task-card ${done?'done':''}">
        <span class="task-icon">${icon(done?'check':def.icon,23)}</span>
        <div class="task-info"><div class="micro">${key==='class'?t('职业专属','CLASS SKILL'):key==='elite'?t('进阶任务','ELITE QUEST'):t('日常任务','DAILY QUEST')}</div><h3>${txt(def.name)}</h3><p>${txt(def.hint)}</p><div class="loot-label"><span class="count energy">${icon('energy',16)} ${task.cost} ${t('体力','stamina')}</span>${frag('+'+task.reward)} <span>${t('碎片','shards')}</span></div></div>
        ${action(label+(ready?arrow():''),'task',ready?'task-go':'task-off',`data-task="${key}" ${ready?'':'disabled'}`)}
      </article>`;
    };
    return `<section class="wrap room camp-room">
      <div class="camp-title"><div>${eyebrow('ADVENTURE CAMP',`${t('第','DAY')} ${d2(s.day)} <span class="muted">/ 21</span>`)}<h1>${t('冒险营地','Adventure Camp')}</h1><p>${s.chest?t('这一轮冒险已结算。回看你的旅程或打开宝箱工坊。','Your quest is complete. Revisit your journey or view your chest.'):t('打卡给你今天的体力。怎么用，由你决定。','Check in for today’s stamina, then decide how to spend it.')}</p></div>
      ${btn(t('宝箱工坊','Chest Forge'),'#forge','outline','data-route="forge"')}</div>
      <div class="camp-grid">
        <aside class="player panel role-${s.role}">
          <div class="player-art"><img src="assets/game/${s.role}.jpg" width="768" height="512" alt=""><span class="lv-badge">${icon(s.role,16)} LV.${g.level}</span></div>
          <div class="player-body"><div class="micro">${txt(roles[s.role].meta)}</div><h2>${roleName(s.role)}</h2><div class="gear-current">${icon('flag',17)} ${txt(roles[s.role].gear[stage])}</div>
          <ol class="growth" aria-label="${t('装备成长','Gear progression')}">${gates.map((level,i)=>`<li class="${i===stage?'current':i<stage?'earned':'future'}"><span>${i<stage?icon('check',14):i===stage?'✦':icon('lock',14)}</span><div><small>LV.${level}</small><strong>${txt(roles[s.role].gear[i])}</strong></div></li>`).join('')}</ol>
          <p class="small">${stage<3?t(`再打卡 ${gates[stage+1]-s.checkins} 天解锁下件装备。`,`${gates[stage+1]-s.checkins} more check-ins to unlock your next gear.`):t('已解锁全部职业装备。','All class gear unlocked.')}</p></div>
        </aside>
        <div class="camp-main">
          <div class="player-compact role-${s.role}"><img src="assets/game/${s.role}.jpg" width="48" height="48" alt=""><div><strong>${roleName(s.role)} <span>LV.${g.level}</span></strong><small>${txt(roles[s.role].gear[stage])}</small></div></div>
          <div class="resources panel" aria-label="${t('冒险资源','Quest resources')}">
            <div><span class="resource-icon coin">${icon('coin',21)}</span><div><div class="micro">${t('金币','COINS')}</div><strong id="coins">${s.coins}</strong></div></div>
            <div><span class="resource-icon energy">${icon('energy',21)}</span><div><div class="micro">${t('体力','STAMINA')}</div><div class="energy-meter" role="meter" aria-label="${t('体力','Stamina')}" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${s.energy}">${Array.from({length:C.ENERGY_CAP},(_,i)=>`<i class="${i<s.energy?'filled':''}"></i>`).join('')}<strong id="energy">${s.energy}/5</strong></div></div></div>
            <div><span class="resource-icon gem">${icon('gem',21)}</span><div><div class="micro">${t('碎片','SHARDS')}</div><strong id="fragments">${s.fragments}</strong></div></div>
          </div>
          <div id="checkin-card" class="log-card panel ${r.checkedIn?'logged':''}">
            <div class="log-copy">${eyebrow(r.checkedIn?t('今日已打卡','CHECKED IN TODAY'):t('你的今日签到','TODAY’S CHECK-IN'))}<h2>${r.checkedIn?t('今天的资源已领取','Today’s rewards collected'):t('做一次运动打卡','Log today’s workout')}</h2><p>${r.checkedIn?t('可开始任务。每天只能领一次打卡奖励。','You can play tasks now. Check-in rewards are once a day.'):t('把今天的运动记下来，领取金币和体力。','Log some movement to collect coins and stamina.')}</p></div>
            <div class="log-actions"><div class="loot-label"><span class="count coin">${icon('coin',17)} +20</span><span class="count energy">${icon('energy',17)} +3</span></div>${action(s.chest?t('本轮已结算','Quest complete'):r.checkedIn?t('已打卡','Checked in')+icon('check',17):t('今日打卡','Check in today')+arrow(),'checkin','primary',r.checkedIn||s.chest?'disabled':'id="checkin"')}</div>
          </div>
          ${globalThis.QuestJournal.render({state:s,lang})}
          <div class="board-head" id="tasks-heading" tabindex="-1"><div>${eyebrow(t('消耗体力 · 收集碎片','SPEND STAMINA · EARN SHARDS'))}<h2>${t('今日任务','Today’s tasks')}</h2></div></div>
          <div class="task-list" id="tasks">${['warmup','class','elite'].map(taskCard).join('')}</div>
          <div class="supply panel"><span class="task-icon">${icon('bag',23)}</span><div><strong>${t('营地补给','Camp supplies')}</strong><p>${r.supply?t('今日补给已兑换。','Today’s supply already claimed.'):t('30 金币换 2 点体力，每天一次，最多持有 5 点。','Trade 30 coins for 2 stamina, once per day. Max 5 stamina.')}</p></div>
          ${action(r.supply?t('已兑换','Claimed'):t('兑换补给','Resupply'),'supply','outline',allowSupply?'':'disabled')}</div>
          <div class="supply panel camp-capture"><span class="task-icon">${icon('flag',23)}</span><div><strong>${t('留一段自己的运动实拍','Capture one real workout')}</strong><p>${t('拍到你和器材同框。投稿独立于打卡和宝箱。','Keep you and the equipment in frame. Sharing is separate from check-ins and chests.')}</p></div>
          ${action(t('投稿视频','Share a video'),'submit-video','outline')}</div>
        </div>
      </div>
      <div class="camp-bottom">
        <section class="panel chest-peek"><div><p class="micro">${t('当前碎片对应','CURRENT PROJECTED REWARD')}</p><h2>${nameTier(tier)}</h2><p class="small">${nextTier?t(`再集 ${C.TIERS[nextTier]-s.fragments} 枚碎片可达${nameTier(nextTier)}。`,`${C.TIERS[nextTier]-s.fragments} more shards to reach ${nameTier(nextTier)}.`):t('已达到最高档。第 21 天即可结算。','Top tier reached. Forge it on Day 21.')}</p></div><div class="peek-art">${chestArt(tier==='none'?'bronze':tier,!!s.chest)}</div>${btn(t('查看合成进度','View forge progress'),'#forge','textbtn','data-route="forge"')}</section>
      </div>
      <section class="panel demo" aria-label="${t('试玩工具','Playtest tools')}">
        <div><div class="micro">${t('原型试玩','PLAYTEST CONTROLS')}</div><p>${t('只推进试玩日期，不代替实际运动打卡。','These controls move the demo clock. They do not log real workouts.')}</p></div>
        <div class="demo-actions">${s.day<21&&!s.chest?action(t('推进到次日','Advance one day')+arrow(),'advance','outline'):''}${s.day<21&&!s.chest?action(t('快进至第 21 天','Skip to Day 21'),'fast-forward','quiet'):''}${action(t('重开换角色','Restart / change class'),'restart','quiet')}</div>
      </section>
    </section>`;
  }

  function forge() {
    const s=state, tier=C.tierFor(s.fragments), done=s.chest, can=s.day===C.LAST_DAY&&tier!=='none';
    const artTier=tier==='none'?'bronze':tier;
    if(done) return `<section class="wrap room forge-room">
      <article class="forge-hero result-panel tier-${done}">
       <div>${eyebrow(t('第 21 天 · 冒险完成','DAY 21 · QUEST COMPLETE'))}<h1 id="result-heading">${t(`你打开了${nameTier(done)}！`,`You opened a ${nameTier(done)}!`)}</h1><p class="result-medal">${icon('flag',20)} ${txt(tiers[done].mark)}</p><p>${t(`${roleName(s.role)} · ${s.checkins} 天打卡 · ${s.fragments} 枚碎片。你的每一次回来，都留在这趟旅程里。`,`${roleName(s.role)} · ${nCheckins(s.checkins)} · ${s.fragments} shards. Every time you came back made this journey yours.`)}</p><div class="forge-actions">${btn(t('回顾我的旅程','Revisit my journey'),'#camp','outline','data-route="camp"')}${action(t('重开一轮','Play again'),'restart','quiet')}</div></div>
       <div class="forge-art">${chestArt(done,true)}</div>
      </article><p class="prototype-caption">${t('这是试玩勋章，不对应现金或实物奖品。','This is a playtest emblem, not a physical or cash prize.')}</p>
    </section>`;
    return `<section class="wrap room forge-room">
      <a class="backlink" href="#camp" data-route="camp">${icon('back',16)}${t('返回营地','Back to Camp')}</a>
      <div class="forge-hero panel tier-${artTier}"><div>${eyebrow('CHEST FORGE',t('第 21 天开启','OPENS ON DAY 21'))}<h1>${t('宝箱工坊','Chest Forge')}</h1><p>${t('把一路攒下的碎片合成一只宝箱。按当前碎片数自动合成能拿到的最高等级，不要求全勤。','Forge one chest from the shards you’ve collected. You receive the highest tier you’ve reached, without needing a perfect streak.')}</p>
        <div class="forge-meter"><div><span class="count gem">${icon('gem',19)} <strong>${s.fragments}</strong> ${t('碎片','shards')}</span><span>${t(`第 ${s.day} / 21 天`,`DAY ${s.day} / 21`)}</span></div><progress value="${Math.min(36,s.fragments)}" max="36" aria-label="${t('碎片进度','Shard progress')}"></progress></div>
        ${action(can?t(`合成${nameTier(tier)}`,`Forge ${nameTier(tier)}`)+arrow():s.day<21?t('第 21 天开放合成','Forge opens on Day 21'):t('至少需要 3 枚碎片','At least 3 shards needed'),'forge-confirm','primary',can?'':'disabled')}
        ${s.day===21&&tier==='none'?`<p class="small">${t('今天仍能打卡、做任务获取碎片。','You can still check in and earn shards today.')}</p>`:''}
      </div><div class="forge-art">${chestArt(artTier)}</div></div>
      <div class="tier-grid">${Object.keys(C.TIERS).map(key=>`<article class="panel tier-card tier-${key} ${key===tier?'qualifies':''}"><div class="tier-top"><span class="micro">${key.toUpperCase()}</span>${s.fragments>=C.TIERS[key]?`<span class="pill">${t('已达标','REACHED')}</span>`:''}</div>${chestArt(key)}<h2>${nameTier(key)}</h2><p class="tier-goal">${frag(C.TIERS[key])} ${t('枚碎片起','shards')}</p><p class="small">${txt(tiers[key].desc)}</p></article>`).join('')}</div>
      <p class="prototype-caption">${t('三档是数字纪念徽章的试玩设计。原活动礼品与奖金单独按正式规则处理。','These tiers are demo emblems. Campaign gifts and prizes are handled separately under the official rules.')}</p>
    </section>`;
  }

  function render() {
    document.documentElement.lang = t('zh-Hans','en');
    const view = route();
    document.body.dataset.view = view;
    chrome(view);
    main.innerHTML = view==='home'?home():view==='choose'?choose():view==='camp'?camp():forge();
    if(view==='home')globalThis.QuestUGC.mount($('showcase'),{lang,openDialog,onSubmit:openSubmission});
    if(view==='camp')globalThis.QuestJournal.mount($('journal'),{state,lang,onSubmit:openSubmission,onJump:goToCampPart});
  }

  function closeDialog() { if(dialog.open) dialog.close(); }
  dialog.addEventListener('close',()=>{ if (closingFocus?.isConnected) closingFocus.focus({preventScroll:true}); closingFocus=null; });
  function openDialog(title,body,trigger) {
    closingFocus=trigger;
    $('dialog-body').innerHTML=`<header class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" aria-label="${t('关闭','Close')}" type="button" data-action="close">${icon('close',22)}</button></header>${body}`;
    if(!dialog.open) dialog.showModal();
  }
  function openSubmission(trigger,day) {
    const moment=[1,10,21].includes(day)?day:undefined;
    const config={lang,day:moment,role:state?.role};
    const module=globalThis.QuestSubmission;
    openDialog(t('投稿你的运动视频','Share your workout video'),module.markup(config),trigger);
    module.mount($('video-submission'),config);
  }
  function anchorTo(el,focus=true) {
    if(!el)return;
    if(focus){if(!el.hasAttribute('tabindex')&&el.tagName!=='BUTTON')el.tabIndex=-1;el.focus({preventScroll:true});}
    el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function goToCampPart(part) {
    if(part==='checkin')anchorTo($('checkin')||$('checkin-card'));
    if(part==='tasks')anchorTo($('tasks-heading'));
    if(part==='forge')jump('forge');
  }
  function confirm(title,explanation,cta,key,trigger) {
    openDialog(title,`<p class="dialog-note">${explanation}</p><div class="dialog-actions">${action(t('先返回','Go back'),'close','outline')}${action(cta,key)}</div>`,trigger);
  }
  function apply(key,arg) {
    const result = C.act(state,key,arg);
    if(!result.ok) { notice(t('当前无法执行这个操作。','This action is not available right now.')); return false; }
    state=result.state;
    save();
    render();
    return true;
  }
  function useTask(key,trigger) {
    if (!C.act(state,'complete',key).ok) return;
    const task=C.TASKS[key];
    const label=key==='class'?txt(roles[state.role].task):txt(taskMeta[key].name);
    const activeDay=state.day;
    openDialog(label,`<p class="dialog-note"><span class="count energy">${icon('energy',17)} −${task.cost} ${t('体力','stamina')}</span> ${frag('+'+task.reward)} ${t('碎片 · 通关后结算','shards · Applied only on success')}</p><div id="challenge"></div>`,trigger);
    globalThis.QuestChallenges.mount($('challenge'),{role:state.role,task:key,day:activeDay,lang,onWin(){
      if (!dialog.open||state.day!==activeDay) return;
      closeDialog();
      if (apply('complete',key)) {
        notice(t(`任务完成！ +${task.reward} 碎片，消耗 ${task.cost} 体力。`,`Task complete! +${task.reward} shards, −${task.cost} stamina.`));
        const next=main.querySelector('[data-action="task"]:not(:disabled), [data-action="supply"]:not(:disabled), [data-action="advance"], [href="#forge"]');
        if(next) next.focus({preventScroll:true});
      }
    }});
  }

  document.addEventListener('change',e=>{
    if(e.target.name==='role'&&C.ROLES.includes(e.target.value)){
      choice=e.target.value;
      $('picked').textContent=roleName(choice);
    }
  });
  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-route], [data-action]');
    if(!target) return;
    if(target.tagName==='A'&&(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)) return;
    const go=target.dataset.route;
    if(go) {e.preventDefault();jump(go);return;}
    switch(target.dataset.action){
      case 'section': {
        e.preventDefault();
        const section=target.dataset.section;
        if(!['how','showcase'].includes(section))break;
        if(location.hash!=='#'+section)history.pushState(null,'','#'+section);
        anchorTo($(section));
        break;
      }
      case 'submit-video': openSubmission(target,state?.day);break;
      case 'language':
        closeDialog();
        lang=t('en','zh');write(LANG,lang);render();
        header.querySelector('[data-action="language"]').focus({preventScroll:true});break;
      case 'close': closeDialog();break;
      case 'start':
        if (!state) {state=C.create(choice);save();}
        jump('camp'); notice(t(`${roleName(state.role)}已加入冒险。`,`${roleName(state.role)} joined the quest.`)); break;
      case 'checkin':
        if(apply('checkin')) {
          notice(t('打卡成功！+20 金币，+3 体力。','Checked in! +20 coins, +3 stamina.'));
          main.querySelector('#journal [aria-current="date"]')?.focus({preventScroll:true});
        }
        break;
      case 'task': useTask(target.dataset.task,target);break;
      case 'supply':
        if(apply('supply')) { notice(t('补给到账。+2 体力。','Supplied. +2 stamina.')); main.querySelector('[data-action="task"]:not(:disabled)')?.focus({preventScroll:true}); }
        break;
      case 'advance': {
        const advance=()=>{closeDialog();if(apply('advance')){anchorTo($('journal'),false);main.querySelector('#journal [aria-current="date"]')?.focus({preventScroll:true});notice(t(`来到第 ${state.day} 天。`,`Day ${state.day} has begun.`));}};
        if(!C.dayRecord(state).checkedIn||state.energy>0) {
          pendingAdvance=advance;
          confirm(t('前往下一天？','Advance to tomorrow?'),t('今天将结束。未打卡记为休息，剩余体力清空，金币和碎片保留。','Today will close. No check-in means a rest day. Stamina resets, but coins and shards stay.'),t('确认推进','Advance'), 'advance-confirmed',target);
        } else advance();
        break;
      }
      case 'advance-confirmed': pendingAdvance?.(); pendingAdvance=null; break;
      case 'fast-forward': confirm(t('快进到第 21 天？','Skip to Day 21?'),t('中间未打卡的日期记为休息。不会补发奖励，但仍可在第 21 天打卡、做任务，再合成宝箱。','Unvisited days count as rest days and give no rewards. You can still check in and play on Day 21 before forging.'),t('快进到第 21 天','Skip to Day 21'),'skip-confirmed',target);break;
      case 'skip-confirmed':
        closeDialog();
        while(state.day<C.LAST_DAY) {const r=C.act(state,'advance');if(!r.ok)break;state=r.state;}
        save();jump('forge');break;
      case 'forge-confirm': confirm(t('现在合成宝箱？','Forge your chest now?'),t('会按当前碎片数结算最高档。一旦合成，就结束这一轮，不能再补做任务。','You will receive the highest tier reached. Forging ends this run, so you can’t play any more tasks.'),t('确认合成','Forge now'),'forge-now',target);break;
      case 'forge-now':
        closeDialog();if (apply('forge')) {window.scrollTo({top:0,behavior:'instant'}); main.focus({preventScroll:true});notice(t(`已打开${nameTier(state.chest)}。`,`Opened ${nameTier(state.chest)}.`));}break;
      case 'restart': confirm(t('重开冒险？','Restart the quest?'),t('此浏览器里的当前试玩进度、金币和碎片都会清除。','This clears this browser’s demo progress, coins and shards.'),t('清除并重新选角色','Clear and choose a class'),'restart-now',target);break;
      case 'restart-now': closeDialog();state=null;save();jump('choose');break;
    }
  });
  let pendingAdvance=null;
  const handleRoute=()=>{
    closeDialog();
    render();
    const hash=location.hash.slice(1);
    if(['how','showcase'].includes(hash))anchorTo($(hash),false);
    else window.scrollTo({top:0,behavior:'instant'});
  };
  window.addEventListener('popstate',handleRoute);
  window.addEventListener('hashchange',handleRoute);
  render();
  if(['#how','#showcase'].includes(location.hash))requestAnimationFrame(()=>anchorTo($(location.hash.slice(1)),false));
})();
