(() => {
  'use strict';
  const titles = {
    strider:{gear:['走步机','Walking Pad'],role:['漫行游侠','Strider'],tone:'sage'},
    rider:{gear:['动感单车','Exercise Bike'],role:['疾风骑士','Rider'],tone:'blue'},
    voyager:{gear:['R50 Pro 风阻划船机','R50 Pro Air Rower'],role:['破浪水手','Voyager'],tone:'sea'},
    q1s:{gear:['Q1S 磁阻划船机','Q1S Magnetic Rower'],role:['竞渡领桨手','Stroke Leader'],tone:'clay',portrait:'pacer',image:'q1s-cutout.png'},
    pacer:{gear:['跑步机','Treadmill'],role:['耐力跑者','Pacer'],tone:'clay'}
  };
  const stories = [
    {short:['开始','Start'],title:['记录你的开始','Show How You Started'], prompt:['把镜头对准你和器材，拍下刚开始的那几下。慢慢来，这是你的第一段。','Set your phone where it can see you and your gear. Take your time and film those first few movements.']},
    {short:['变化','Change'],title:['拍下一个变化','Capture One Change'], prompt:['找一个比上次顺手一点的动作，拍给我们看。这样的小变化，自己往往最先知道。','Film one movement that feels a little easier than last time. You might be the first person to notice.']},
    {short:['进步','Progress'],title:['留下你的进步','Show Your Progress'], prompt:['拍下今天的你，再想想第一次打开镜头的时候。哪一点变化，是你想带进明天的？','Film yourself today and think back to the first time you pressed record. What would you like to take into tomorrow?']}
  ];
  const PKEY='merach-three-checkins-id-v1', RKEY='merach-three-checkins-product-v1', LKEY='merach-three-checkins-lang-v1';
  const MAX_BYTES=200*1024*1024, MAX_STEPS=stories.length;
  const $=id=>document.getElementById(id);
  const main=$('main'), head=$('header'), foot=$('footer'), sticky=$('tq-sticky'), stickyBtn=$('tq-sticky-btn'), dialog=$('quest-dialog'), dialogInner=$('quest-dialog-inner');
  const skip=document.querySelector('.tq-skip');
  const get=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  const put=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
  const productOk=key=>typeof key==='string'&&Object.hasOwn(titles,key);
  const oldId=get(PKEY);
  const identity=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(oldId||'')?oldId:crypto.randomUUID();
  put(PKEY,identity);
  const endpoint='./__routine/participants/'+identity;
  const preferred=get(RKEY);
  let role=productOk(preferred)?preferred:null;
  let language=get(LKEY)==='en'?'en':'zh';
  let receipts=[], receiver='loading', uploading=false, returningFocus=null, objectUrl=null, view='home', zoneWatcher=null;
  const t=(zh,en)=>language==='zh'?zh:en;
  const tr=pair=>t(...pair);
  const p2=i=>String(i).padStart(2,'0');
  const paths={
    arrow:'<path d="m9 5 7 7-7 7"/>', down:'<path d="M12 4v15m-6-6 6 6 6-6"/>', back:'<path d="M20 12H5m6-6-6 6 6 6"/>',
    camera:'<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 5-3v10l-5-3"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    upload:'<path d="M12 16V3m-5 5 5-5 5 5M5 15v5h14v-5"/>',
    flag:'<path d="M5 22V3m0 1c6-4 8 5 15 0l-1 10c-6 4-8-5-14-1"/>',
    star:'<path d="m12 2 2.8 6.8 7.2.6-5.5 4.7 1.8 7-6.3-3.8-6.3 3.8 1.8-7L2 9.4l7.2-.6L12 2Z"/>',
    check:'<path d="m5 12 4 4L19 6"/>', lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    gift:'<path d="M3 8h18v4H3zm2 4v9h14v-9m-7-4v13m0-13C5 8 5 2 8 3c2 0 4 5 4 5zm0 0c7 0 7-6 4-5-2 0-4 5-4 5z"/>'
  };
  const icon=(key,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths[key]}</svg>`;
  function drawChest() {
    return `<svg class="tq-chest" viewBox="0 0 116 94" aria-hidden="true">
      <ellipse cx="59" cy="85" rx="47" ry="6" fill="#13221d" opacity=".42"/>
      <g stroke="#402a19" stroke-width="2.5" stroke-linejoin="round">
        <path d="M9 44h80v37H13z" fill="#99502e"/><path d="m89 44 17-9-3 36-14 10z" fill="#61351f"/>
        <path d="M9 44c0-17 4-27 16-30l60-5c12-1 20 9 21 26l-17 9z" fill="#d18949"/>
        <path d="M72 11c12-2 17 15 17 33l17-9c-1-17-9-27-21-26z" fill="#92542e"/>
        <path d="M9 40h80l17-9v8l-17 9H9zM13 73h76l15-8v7l-15 10H13z" fill="#f7c75b"/>
        <path d="M19 39c0-11 2-21 9-25l8-1c-6 5-9 15-9 26zm50 0c0-13-2-23-8-28l9-1c6 6 9 15 9 29zM20 48h7v25h-7zm51 0h8v25h-8z" fill="#edb749"/>
        <path d="M42 38h18v17l-9 5-9-5z" fill="#ffdc79"/>
      </g><path d="M49 49a3 3 0 1 1 4 0l1 4h-6z" fill="#563a21"/>
      <path d="m98 2 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff2b2"/>
    </svg>`;
  }
  const btn=(label,act,cls='tq-primary',extra='')=>`<button type="button" class="tq-btn ${cls}" data-action="${act}" ${extra}>${label}</button>`;
  const roleLabel=()=>role?tr(titles[role].role):'';
  const gearLabel=()=>role?tr(titles[role].gear):'';
  const doneCount=()=>receipts.length;
  const smooth=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hashFor=(where,target='')=>where==='camp'?(target?`#camp/${target}`:'#camp'):(target?'#'+target:'');
  const parseHash=()=>{const [first,second]=location.hash.slice(1).split('/');return {view:first==='camp'?'camp':'home',target:(first==='camp'?second:first)||''};};
  const closeModal=()=>{if(dialog.open&&!uploading)dialog.close();};
  const announce=message=>{$('tq-live').textContent=message;};

  function validState(value) {
    if(!value||!Array.isArray(value.receipts)||value.receipts.length>MAX_STEPS||!(value.role===null||productOk(value.role))) return false;
    if(value.receipts.length&&!value.role) return false;
    return value.receipts.every((r,i)=>r&&r.step===i+1&&typeof r.id==='string'&&!!r.id);
  }
  let entrySaved=false;
  function useState(value) {
    if(!validState(value)) return false;
    entrySaved=!!value.entrySaved;
    receipts=value.receipts;
    if(value.role&&(receipts.length||!role)){
      role=value.role;
      put(RKEY,role);
    }
    receiver='ready';
    return true;
  }
  async function readServer() {
    const res=await fetch(endpoint,{cache:'no-store',headers:{Accept:'application/json'}});
    if(!res.ok||!res.headers.get('Content-Type')?.includes('application/json')) throw Error('receiver');
    const value=await res.json();
    if(!validState(value)) throw Error('receiver');
    return value;
  }
  async function refresh() {
    try{useState(await readServer());}
    catch{receiver='offline';}
    render();
  }
  // A route is the view (home or camp) plus, optionally, the module it scrolls to: #camp/prizes.
  function settle(route) {
    view=route.view==='camp'&&role?'camp':'home';
    // Legacy camp links to campaign details now open the matching homepage section.
    if(route.view==='camp'&&route.target&&route.target!=='prizes'){
      view='home';
      history.replaceState(null,'',hashFor(view,route.target));
    }
    render();
    if(route.target) scrollToTarget(route.target,false);
    else if(route.view==='camp')scrollToTarget('camp',false);
    else{window.scrollTo(0,0);main.focus({preventScroll:true});}
  }
  function go(where,target='') {
    if(where==='camp'&&!role)return;
    const hash=hashFor(where,target);
    if(location.hash!==hash) history.pushState(null,'',hash||location.pathname+location.search);
    settle({view:where,target});
  }
  function scrollToTarget(target,push=true) {
    const picker=target==='picker';
    const node=picker?main.querySelector('.tq-picker'):document.getElementById(target);
    if(!node)return;
    if(target==='official-rules')node.open=true;
    if(push){const hash=hashFor('home',target);if(location.hash!==hash)history.pushState(null,'',hash);}
    node.scrollIntoView({block:'start',behavior:smooth()?'smooth':'auto'});
    if(picker)(node.querySelector('.tq-product:not(:disabled)'))?.focus({preventScroll:true});
    else if(target==='official-rules')node.querySelector('summary').focus({preventScroll:true});
    else node.focus({preventScroll:true});
  }

  // On phones a single action stays within reach once the picker or the check-in card scrolls away.
  function watchPrimary() {
    if(zoneWatcher)zoneWatcher.disconnect();
    sticky.hidden=true;
    const zone=main.querySelector('.tq-primary-zone'), end=document.getElementById('join');
    if(!zone||!matchMedia('(max-width:899px)').matches||!('IntersectionObserver' in window))return;
    // Hide the bar while the picker or check-in card is at least half in view, and over the closing module.
    const seen=new Map([[zone,1],[end,0]]);
    zoneWatcher=new IntersectionObserver(entries=>{
      for(const entry of entries)seen.set(entry.target,entry.isIntersecting?entry.intersectionRatio:0);
      sticky.hidden=[...seen.values()].some(ratio=>ratio>=.5);
    },{threshold:[0,.5,1]});
    main.querySelectorAll('.tq-primary-zone').forEach(el=>zoneWatcher.observe(el));
    if(end)zoneWatcher.observe(end);
    const heroAction=main.querySelector('.tq-hero-actions');
    if(heroAction)zoneWatcher.observe(heroAction);
  }
  function stickyAction() {
    const done=receipts.length===MAX_STEPS;
    const spec=view==='camp'&&role
      ?done?{label:t('打开宝箱','Open chest'),action:'reward'}:{label:t(`第 ${receipts.length+1} 次打卡`,`Check In ${receipts.length+1}`),action:'upload'}
      :ThreeQuestModules.challengeAction(t,{role,count:receipts.length});
    stickyBtn.textContent=spec.label;
    stickyBtn.dataset.action=spec.action;
    if(spec.target)stickyBtn.dataset.target=spec.target;else delete stickyBtn.dataset.target;
    stickyBtn.disabled=spec.action==='upload'&&receiver==='loading';
  }

  function header() {
    return `<div class="tq-wrap tq-header-inner"><a class="tq-brand" href="./" data-action="home" aria-label="MERACH · ${t('首页','Home')}"><img src="assets/merach.png" alt="MERACH" width="104" height="14"><span aria-hidden="true"></span><b>${t('新年新习惯挑战','The New Routine Challenge')}</b></a>
      ${globalThis.ThreeQuestModules.nav(language)}
      <nav class="plan-switch" aria-label="${t('方案切换','Switch version')}"><a href="plan1.html" aria-current="page">${t('方案 1','Plan 1')}</a><a href="./">${t('方案 2','Plan 2')}</a></nav>
      ${btn(t('EN','中文'),'lang','tq-lang',`aria-label="${t('Switch to English','切换简体中文')}"`)}</div>`;
  }
  function home() {
    const started=doneCount()>0, finished=doneCount()===MAX_STEPS;
    const selection=Object.entries(titles).filter(([key])=>started&&role==='pacer'?key!=='q1s':key!=='pacer').map(([key,item])=>{
      const current=started&&key===role;
      return `<button type="button" class="tq-product tq-${item.tone}${current?' is-current':''}" data-action="product" data-role="${key}" ${started&&key!==role?'disabled':''}>
      ${current?`<span class="tq-product-flag">${finished?t('已完赛','Quest Complete'):t('挑战中','In Progress')}</span>`:''}
      <span class="tq-product-art"><img src="assets/${item.image || key + '.webp'}" alt="" width="480" height="296"><span class="tq-product-hero" aria-hidden="true"><img src="assets/game/${item.portrait||key}.jpg" alt="" width="44" height="44" loading="lazy" decoding="async"></span></span>
      <span class="tq-product-text"><strong>${tr(item.gear)}</strong><small>${tr(item.role)}</small>${icon('arrow',17)}</span>
    </button>`;}).join('');
    return `<section class="tq-home">
      <div class="tq-home-image" aria-hidden="true"></div>
      <div class="tq-wrap tq-home-inner">
        <div class="tq-hero-copy">
          <h1>${t('新年，新习惯。','New Year. New Routine.')}</h1>
          <p class="tq-hero-sub">${t('今天，给自己留几分钟。','Take a few minutes for yourself today.')}</p>
          <p class="tq-lead">${t('在 MERACH 美国、加拿大或澳大利亚官网购买指定器材即报名。收货后上传三段运动视频，每段算一次打卡。','Order eligible gear from the US, Canadian or Australian MERACH store to enter. After delivery, upload three workout clips. Each clip counts as one check-in.')}</p>
          <dl class="tq-facts">
            <div><dt>${t('下单时间','Order window')}</dt><dd>${t('2027 年 1 月 1–31 日','Jan 1–31, 2027')}</dd></div>
            <div><dt>${t('首次打卡截止','First check-in by')}</dt><dd>${t('2 月 28 日','Feb 28')}</dd></div>
          </dl>
          <p class="tq-hero-prizes">${icon('gift',17)}${t('限量完赛礼 · US$500 故事奖','Limited finisher gifts · US$500 story prize')}</p>
          <div class="tq-hero-actions">${ThreeQuestModules.challengeButton(t,{role,count:receipts.length},role&&!finished?t('开始挑战','Start challenge'):undefined)}</div>
        </div>
        <div class="tq-picker tq-primary-zone" tabindex="-1">
          <div class="tq-picker-title"><h2>${started?t('你的挑战器材','Your Gear'):t('购买对应器材参加活动','Choose Your Gear')}</h2></div>
          <p class="tq-small">${finished?t('你已用所选器材完成三次打卡。','You completed all three check-ins with this gear.'):started?t('已按你上传的器材锁定，点「开始挑战」接着拍。','Your quest is linked to this gear. Continue when your next clip is ready.'):t('活动期间购买以下任意一款即算报名。收货后选它开始，角色自动匹配。','Order any of these during the campaign to enter. Once it arrives, pick yours to start.')}</p>
          <div class="tq-products">${selection}</div>
        </div>
      </div>

    </section>`;
  }
  function isometricTile(status,index) {
    return `<svg viewBox="0 0 96 63" class="tq-stone-drawing" aria-hidden="true"><path d="M40 11q8-4 16 0l32 15q10 5 0 12L56 55q-8 4-16 0L7 39q-10-6 0-11Z" fill="#354420" opacity=".42"/><path class="tq-stone-edge" d="M3 24v9q0 4 6 7l32 16q7 3 14 0l32-16q6-3 6-7v-9Z"/><path class="tq-stone-face" d="M41 3q7-3 14 0l32 15q6 3 6 7t-6 7L55 48q-7 3-14 0L9 32q-6-3-6-7t6-7Z"/><path class="tq-stone-rim" d="M42 6q6-2 12 0l30 14q9 5 0 10L54 45q-6 3-12 0L12 30q-9-5 0-10Z"/></svg>
    <span class="tq-stone-ink">${status==='done'?icon('check',17):p2(index)}</span>`;
  }
  function board(count) {
    const finished=count===MAX_STEPS;
    return `<div class="tq-board${finished?' is-cleared':''}">
      <img class="tq-board-image" src="assets/game/hopscotch-forest.jpg" width="810" height="1440" alt="">
      <svg class="tq-board-path" viewBox="0 0 480 325" preserveAspectRatio="none" aria-hidden="true"><path d="M99 250 Q139 228 219 181 Q295 139 345 93" fill="none" stroke="#405b31" stroke-opacity=".65" stroke-width="10" stroke-linecap="round"/><path d="M99 250 Q139 228 219 181 Q295 139 345 93" fill="none" stroke="#f7e18b" stroke-opacity=".87" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/></svg>
      <div class="tq-board-stamp" aria-hidden="true"><span>01 — 03</span><strong>${t('实拍冒险','Filming Quest')}</strong></div>
      <div class="tq-board-stones" role="img" aria-label="${t(`三格冒险地图，已完成 ${count} 格`,`Three-step adventure map, ${count} complete`)}">${[1,2,3].map(index=>{
        const status=index<=count?'done':index===count+1?'now':'next';
        return `<div class="tq-stone tq-stone-${index} is-${status}">${isometricTile(status,index)}${role&&status==='now'?`<span class="tq-pawn"><img src="assets/game/${titles[role].portrait||role}.jpg" alt="" width="44" height="44"></span>`:''}</div>`;
      }).join('')}</div>
      <button type="button" class="tq-chest-btn" data-action="${finished?'reward':'jump'}" ${finished?'aria-haspopup="dialog"':'data-target="prizes"'} aria-label="${finished?t('已解锁，查看完赛礼','Unlocked · See The Finisher Gift'):t('查看完赛礼','See The Finisher Gift')}">${drawChest()}<span>${finished?t('打开宝箱','Open chest'):t('完赛礼','Finisher Gift')}</span></button>
    </div>`;
  }
  function journey() {
    const count=doneCount(), finished=count===MAX_STEPS, current=stories[count];
    const recLabel=t(`${count} / 3 次已打卡`,`${count} of 3 check-ins`);
    return `<section class="tq-wrap tq-camp" id="camp" tabindex="-1">
      <div class="tq-camp-head"><div>
        <h2>${finished?t('挑战完成！','Quest Complete!'):t('我的运动挑战','My Workout Quest')}</h2>
        <p>${finished?t('三段视频都收到了。谢谢你让我们看见，从第一次尝试到今天，你是怎么一步步走过来的。','We’ve received all three clips. Thank you for sharing what it looked like for you, from that first try to today.'):t('每上传成功一段，自动完成一次打卡。','Each successful upload checks in for you.')}</p>
      </div>${role?`<div class="tq-identity tq-${titles[role].tone}"><img src="assets/game/${titles[role].portrait||role}.jpg" alt="" width="46" height="46"><div><strong>${gearLabel()}</strong><small>${roleLabel()}</small></div></div>`:''}</div>
      <div class="tq-quest-grid">
        ${board(count)}
        <div class="tq-progress-card tq-primary-zone">
          <div class="tq-progress-header"><span>${t('打卡进度','Check-In Progress')}</span><strong>${recLabel}</strong></div>
          <progress value="${count}" max="3" aria-label="${recLabel}"></progress>
          <ol class="tq-steps" aria-label="${t('三次打卡','Three check-ins')}">${stories.map((item,i)=>{
            const index=i+1, completed=index<=count, active=index===count+1;
            const status=completed?'done':active?'now':'next';
            return `<li class="is-${status}" ${active?'aria-current="step"':''}><span class="tq-step-number">${completed?icon('check',15):p2(index)}</span><div><strong>${tr(item.short)}</strong><small>${completed?t('打卡成功','Checked In'):active?t('下一段要拍','Next Clip'):t('稍后开始','Upcoming')}</small></div></li>`;
          }).join('')}</ol>
          ${!role?`<div class="tq-action-copy">${ThreeQuestModules.challengeButton(t,{role,count})}</div>`:finished?`<div class="tq-action-copy">${btn(t('打开宝箱','Open chest')+icon('gift',17),'reward','tq-primary','aria-haspopup="dialog"')}<p class="tq-small">${t('当前为本机预览，不进入正式审核，也不发奖。','This is a local preview. Nothing is judged or awarded.')}</p></div>`:
          `<div class="tq-action-copy"><p>${tr(current.prompt)}</p>
          ${btn((receiver==='loading'?t('读取打卡进度…','Checking Your Progress…'):t(`第 ${count+1} 次打卡`,`Check In ${count+1}`))+icon('camera',19),'upload','tq-primary',receiver==='loading'?'disabled':'')}
          <p class="tq-small">${t('人和所选器材同框即可。','Keep yourself and the equipment in the shot.')}</p></div>`}
        </div>
      </div>
    </section>`;
  }
  function render() {
    const disclosureState=[...main.querySelectorAll('.tm-faq details')].map(item=>item.open);
    document.documentElement.lang=t('zh-Hans','en');
    document.title=t('新年，新习惯 · MERACH 新年运动习惯挑战','New Year. New Routine. | The New Routine Challenge | MERACH');
    skip.textContent=t('跳到主要内容','Skip To Content');
    document.querySelector('meta[name=description]').content=t('活动期间通过 MERACH 美国、加拿大或澳大利亚官网购买指定器材，即算报名。收货后拍三段运动视频，每上传成功一段记一次打卡，完成三次即完赛。','To join, order a participating product from the US, Canadian or Australian MERACH store between January 1 and 31, 2027. Once it arrives, film three workout clips. Each one you upload is a check-in.');
    head.innerHTML=header();
    main.innerHTML=home()+journey()+globalThis.ThreeQuestModules.render(language,{role,count:receipts.length});
    main.querySelectorAll('.tm-faq details').forEach((item,index)=>{
      if(index<disclosureState.length)item.open=disclosureState[index];
    });
    QuestUGC.mount($('showcase'),{
      lang:language,
      openDialog:(title,body,trigger)=>show(title,body,trigger,'reference'),
      onSubmit:()=>{
        if(!role){scrollToTarget('picker');return;}
        go('camp');
        if(doneCount()<MAX_STEPS && receiver!=='loading')showUpload(main.querySelector('.tq-action-copy button'));
      }
    });
    foot.innerHTML=globalThis.ThreeQuestModules.footer(language);
    stickyAction();
    watchPrimary();
  }

  function showReward(trigger) {
    if(doneCount()!==MAX_STEPS)return;
    const colors=['#ffdb78','#ff9475','#a6e2cc','#93ccfa'];
    const ribbons=Array.from({length:32},(_,i)=>
      `<i style="left:${(i*37)%100}%;--delay:${(i%7)*65}ms;--drift:${(i%9-4)*12}px;--spin:${i%2?260:-220}deg;background:${colors[i%4]}"></i>`).join('');
    show(t('完赛宝箱已开启','Finisher chest unlocked'),`
      <div class="tq-reward-reveal"><div class="tq-ribbons" aria-hidden="true">${ribbons}</div>
        <img src="assets/finisher-bottle.svg" width="168" height="184" alt="">
        <h3>${t('运动水壶','Sport water bottle')}</h3>
        <p>${t('完赛礼示意','Finisher gift preview')}</p>
      </div>`,trigger,'reward');
  }

  function show(title,body,trigger,kind) {
    returningFocus=trigger;
    dialog.dataset.kind=kind;
    dialogInner.innerHTML=`<header class="tq-modal-head"><h2 id="quest-dialog-title" tabindex="-1">${title}</h2>${btn(icon('close',21),'close','tq-close',`aria-label="${t('关闭','Close')}"`)}</header>${body}`;
    if(!dialog.open)dialog.showModal();
    // Open on the task itself: the file picker for uploading.
    (kind==='upload'?(dialog.querySelector('[name=handle]')||$('tq-clip-file')):$('quest-dialog-title')).focus({preventScroll:true});
  }
  dialog.addEventListener('cancel',event=>{if(uploading)event.preventDefault();});
  dialog.addEventListener('close',()=>{
    dialog.querySelector('video')?.pause();
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
    if(returningFocus?.isConnected)returningFocus.focus();
    returningFocus=null;
  });

  const messageFor = (code='') => {
    if(/size|large|limit|413/i.test(code)) return t('视频超过 200 MB。请选择一个较小的文件。','This video exceeds 200 MB. Choose a smaller file.');
    if(/type|format|video|empty|415|422/i.test(code)) return t('这个文件无法读取为视频，请选择 MP4、MOV、M4V 或 WebM 文件。','This file can’t be read as a video. Choose an MP4, MOV, M4V or WebM file.');
    if(/sequence|stage|step|role|409/i.test(code)) return t('进度已变化，请关闭弹窗后按当前步骤继续。','Your progress has changed. Close this dialog and try the current step.');
    if(/offline|receiver|501|404/i.test(code)) return t('当前预览未连接接收服务。视频未接收，本次未打卡。','The preview receiver is unavailable. No clip or check-in was recorded.');
    return t('未能确认视频接收。请重试，本次打卡未更新。','Could not confirm that the video arrived. Try again. This check-in hasn’t been added.');
  };
  function localType(file) {
    const ext=file.name.split('.').pop().toLowerCase();
    const type={mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm'}[ext];
    return type || (['video/mp4','video/quicktime','video/webm'].includes(file.type)?file.type:null);
  }

  function sendClip(file,type,step,progress,entry) {
    return new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      xhr.open('POST',endpoint+'/clips/'+step);
      xhr.timeout=180000;
      xhr.setRequestHeader('Accept','application/json');
      xhr.setRequestHeader('Content-Type',type);
      xhr.setRequestHeader('X-Quest-Role',role);
      if(entry)xhr.setRequestHeader('X-Quest-Entry',encodeURIComponent(JSON.stringify(entry)));
      xhr.upload.addEventListener('progress',e=>{if(e.lengthComputable&&e.total)progress(Math.round(e.loaded/e.total*100));});
      xhr.addEventListener('load',()=>{
        let data;
        try{data=JSON.parse(xhr.responseText);}catch{}
        if(xhr.status>=200&&xhr.status<300&&validState(data)&&data.receipts.some(r=>r.step===step)){resolve(data);return;}
        reject(new Error(data?.error||String(xhr.status)));
      });
      xhr.addEventListener('timeout',()=>reject(new Error('timeout')));
      xhr.addEventListener('abort',()=>reject(new Error('abort')));
      xhr.addEventListener('error',()=>reject(new Error('network')));
      xhr.send(file);
    });
  }
  function showUpload(trigger) {
    const step=doneCount()+1;
    if(!role||step>MAX_STEPS||uploading)return;
    const prompt=stories[step-1];
    show(t(`第 ${step} 次打卡`,`Check-In ${step} Of 3`),`<div class="tq-upload">
      <p class="tq-upload-reward">${icon('gift',18)}${t('完成三次打卡，有机会赢 US$500 故事奖。','Complete three check-ins for a chance to win a US$500 story prize.')}</p>
      <div class="tq-upload-brief"><strong>${tr(prompt.title)}</strong><p>${tr(prompt.prompt)} ${t('建议 10–30 秒，人和器材同框。','Aim for 10–30 seconds with you and your equipment in frame.')}</p></div>
      <form id="tq-upload-form">
        ${entrySaved?'':`<fieldset class="tq-entry"><legend>${t('订单资料','Order details')}</legend>
          <label>${t('Instagram 账号','Instagram handle')}<input name="handle" required maxlength="31" pattern="@?[A-Za-z0-9_.]{1,30}" autocapitalize="none" placeholder="@yourhandle"></label>
          <label>${t('下单邮箱','Email used for your order')}<input name="email" required type="email" maxlength="254" autocomplete="email" placeholder="you@example.com"></label>
          <label>${t('订单号','Order number')}<input name="order" required maxlength="100" pattern=".*[^ ].*" placeholder="${t('见订单确认邮件','From your order confirmation')}"></label>
          <label>${t('下单国家','Which country did you order in?')}<select name="country" required><option value="">${t('请选择国家','Choose a country')}</option><option value="US">${t('美国','United States')}</option><option value="CA">${t('加拿大','Canada')}</option><option value="AU">${t('澳大利亚','Australia')}</option></select></label></fieldset>` }
        <label class="tq-file" for="tq-clip-file">${icon('upload',25)}<strong id="tq-file-action">${t('选择视频','Choose A Video')}</strong><span id="tq-file-hint">${t('MP4、MOV、M4V 或 WebM · 单个视频最大 200 MB','MP4, MOV, M4V or WebM · Up to 200 MB per video')}</span></label>
        <input id="tq-clip-file" type="file" aria-labelledby="tq-file-action" aria-describedby="tq-file-hint" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm">
        <p id="tq-filename" class="tq-filename" hidden></p>
        <video id="tq-video" preload="metadata" controls playsinline hidden aria-label="${t('视频预览','Video preview')}"></video>
        <p id="tq-preview-hint" class="tq-small" hidden>${t('浏览器无法预览该格式，仍可上传原视频。','This browser cannot preview the file. You can still upload it.')}</p>
        <p id="tq-upload-error" class="tq-upload-error" role="alert" hidden></p>
        <div id="tq-send-meter" class="tq-send-meter" hidden><label for="tq-send-progress" id="tq-send-status">${t('正在上传视频','Uploading video')}</label><progress id="tq-send-progress" value="0" max="100"></progress></div>
        <button type="submit" id="tq-upload-submit" class="tq-btn tq-primary" disabled>${icon('upload',19)} ${t('上传并打卡','Upload And Check In')}</button>
      </form>
    </div>` ,trigger,'upload');
    const form=$('tq-upload-form'), input=$('tq-clip-file'), preview=$('tq-video'), filename=$('tq-filename');
    const error=$('tq-upload-error'), submit=$('tq-upload-submit'), progressWrap=$('tq-send-meter'), close=dialog.querySelector('.tq-close');
    const fileAction=$('tq-file-action'), fileHint=$('tq-file-hint');
    const setError=text=>{error.hidden=!text;error.textContent=text;};
    let file=null, type=null;
    function clear(){
      preview.pause();preview.removeAttribute('src');preview.load();
      if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
      preview.hidden=filename.hidden=true;
      form.classList.remove('has-video');
      fileAction.textContent=t('选择视频','Choose A Video');
      fileHint.hidden=false;
      input.setAttribute('aria-describedby','tq-file-hint');
      $('tq-preview-hint').hidden=true;
      submit.disabled=true;
    }
    preview.addEventListener('error',()=>{if(objectUrl)$('tq-preview-hint').hidden=false;});
    input.addEventListener('change',()=>{
      clear();setError('');
      file=input.files[0]||null; type=file&&localType(file);
      if(!file)return;
      if(!file.size||!type){setError(messageFor('video'));return;}
      if(file.size>MAX_BYTES){setError(messageFor('size'));return;}
      filename.textContent=file.name;filename.hidden=false;
      form.classList.add('has-video');
      fileAction.textContent=t('更换视频','Replace Video');
      fileHint.hidden=true;
      input.removeAttribute('aria-describedby');
      objectUrl=URL.createObjectURL(file);preview.src=objectUrl;preview.hidden=false;
      submit.disabled=false;
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(uploading||!file||!type||!file.size||file.size>MAX_BYTES)return;
      setError('');
      const fields=form.querySelector('.tq-entry');
      const entry=fields?Object.fromEntries(new FormData(form)):null;
      if(fields)fields.disabled=true;
      uploading=true;
      input.disabled=submit.disabled=close.disabled=true;
      progressWrap.hidden=false;
      preview.pause();
      function setProgress(n){
        $('tq-send-progress').value=n;
        $('tq-send-status').textContent=n>=100?t('视频已传输，等待接收确认…','Sent. Waiting for confirmation…'):t(`上传中 ${n}%`,`Uploading ${n}%`);
      }
      setProgress(0);
      try{
        const outcome=await sendClip(file,type,step,setProgress,entry);
        finishCheckin(outcome);
      }catch(ex){
        try{
          const settled=await readServer();
          if(settled.role===role&&settled.receipts.some(r=>r.step===step)){finishCheckin(settled);return;}
          if(settled.receipts.length!==receipts.length){useState(settled);render();}
        }catch{}
        const code=ex.message||'';
        if(/invalid_video|empty_video|file_too_large|^(413|415|422)$/.test(code)){clear();file=null;type=null;input.value='';}
        setError(messageFor(code));
      }finally{
        uploading=false;
        if(fields)fields.disabled=false;
        input.disabled=close.disabled=false;
        submit.disabled=!file;
        progressWrap.hidden=true;
      }
      function finishCheckin(value){
        useState(value);
        uploading=false;
        dialog.close();
        render();
        announce(t(`第 ${step} 次打卡成功。`,`Check-in ${step} complete.`));
        main.querySelector('.tq-action-copy button')?.focus({preventScroll:true});
      }
    });
  }

  skip.addEventListener('click',event=>{event.preventDefault();main.focus();main.scrollIntoView({block:'start'});});
  document.addEventListener('click',event=>{
    const hit=event.target.closest('[data-action]');
    if(!hit||hit.disabled)return;
    const key=hit.dataset.action;
    switch(key){
      case 'home':event.preventDefault();go('home');break;
      case 'camp':go('camp');break;
      case 'product':{
        const chosen=hit.dataset.role;
        if(!productOk(chosen)||(receipts.length&&role!==chosen))return;
        role=chosen;put(RKEY,role);go('camp');break;
      }
      case 'jump':scrollToTarget(hit.dataset.target);break;
      case 'rules':event.preventDefault();scrollToTarget('official-rules');break;
      case 'reward':showReward(hit);break;
      case 'upload':showUpload(hit);break;
      case 'close':closeModal();break;
      case 'lang':{
        if(uploading)return;
        closeModal();
        language=t('en','zh');put(LKEY,language);render();head.querySelector('[data-action="lang"]')?.focus();break;
      }
    }
  });
  window.addEventListener('popstate',()=>{if(!uploading){closeModal();settle(parseHash());}});
  settle(parseHash());
  document.fonts.ready.then(()=>{const {target}=parseHash();if(target)scrollToTarget(target,false);});
  refresh();
})();
