(() => {
  'use strict';

  const LOCAL_KEY = 'merach-routine-ugc-heat-v1';
  const filmingRefs = [
    {
      id:'walk', role:'strider', cover:'assets/strider.webp',
      equipment:['走步机','Walking pad'],
      heading:['边工作，边多走几步','A few more steps between tasks'],
      teaser:['一镜拍到走步机和日常使用场景。','Show the pad in use as part of your day.'],
      direction:['镜头放在斜侧面，你和走步机都入镜。拍下一小段行走，再说说它最常出现在你的一天里哪个时段。','Frame yourself and the walking pad from the side. Show a short walk, then tell us when you usually use it.']
    },
    {
      id:'ride', role:'rider', cover:'assets/rider.webp',
      equipment:['动感单车','Exercise bike'],
      heading:['下班后，骑一小段','A short ride after work'],
      teaser:['侧拍完整的一段蹬踏。','Capture a few pedal strokes from the side.'],
      direction:['让镜头同时拍到车身和蹬踏动作。保留一段连续骑行，配一句你什么时候、为什么愿意骑上去。','Keep the bike and pedals visible. Film a few uninterrupted strokes, then share when and why you ride.']
    },
    {
      id:'row', role:'voyager', cover:'assets/voyager.webp',
      equipment:['R50 Pro 风阻划船机','R50 Pro Air Rower'],
      heading:['第一桨，到今天这一桨','From my first stroke to today'],
      teaser:['从侧面拍下完整划动。','Show one complete stroke from the side.'],
      direction:['用侧面全景拍下器材和一组划动，避免把把手或脚踏裁出画面。如果要拍前后对比，尽量保持同一机位。','Use a wide side shot that includes the rower and your full stroke. Keep the same framing if you show a before-and-after.']
    },
    {
      id:'q1s', role:'q1s', cover:'assets/q1s-cutout.png',
      equipment:['Q1S 磁阻划船机','Q1S Magnetic Rower'],
      heading:['找到自己的划行节奏','Find your rowing rhythm'],
      teaser:['拍下连续三桨，留下自己的节奏。','Capture three strokes at your own pace.'],
      direction:['将手机固定在器材侧面，让座椅和脚踏都入镜。连续拍三桨，收桨后说一句这次训练的感受。','Place your phone beside the rower with the seat and footrests in frame. Film three consecutive strokes, then share how the session felt.']
    }
  ];

  const approvedClips = globalThis.MerachApprovedClips || [];

  const paths = {
    video:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
    guide:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8m-8 4h8m-8 4h5"/>',
    eye:'<path d="M2 12s3.6-5.5 10-5.5 10 5.5 10 5.5-3.6 5.5-10 5.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    heart:'<path d="M20 8.5c0 4.2-8 8.5-8 8.5S4 12.7 4 8.5a4 4 0 0 1 8-1 4 4 0 0 1 8 1Z"/>',
    heat:'<path d="M12 3c0 3 3 4 3 7 1-1 2-2 2-3 2 2 3 4 3 7a8 8 0 0 1-16 0c0-3 2-6 4-7 0 2 0 3 1 4 1-2 4-4 3-8Z"/>',
    left:'<path d="m14 5-7 7 7 7"/>',
    right:'<path d="m10 5 7 7-7 7"/>',
    plus:'<path d="M4 12h16M12 4v16"/>',
    upload:'<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>'
  };
  const svg = (key,size=18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[key]}</svg>`;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const t = (lang,zh,en) => lang==='zh'?zh:en;
  const text = (lang, pair) => escape(Array.isArray(pair) ? pair[lang==='zh'?0:1] ?? pair[0] : pair);
  const n = value => Number.isSafeInteger(value) && value>=0 ? value : 0;
  const roles = new Set(['strider','rider','voyager','q1s']);
  const source = input => {
    if (typeof input!=='string' || input.includes('..')) return '';
    if (/^assets\/[a-z0-9./_-]+$/i.test(input)) return input;
    try {
      const parsed = new URL(input);
      return parsed.protocol==='https:' && !parsed.username && !parsed.password ? parsed.href : '';
    } catch { return ''; }
  };
  const entries = approvedClips
    .filter(item => item && /^[a-z0-9-]+$/.test(item.id) && source(item.cover) && source(item.video))
    .map(item=>({...item, demo:false, verified:!!item.metrics&&Number.isSafeInteger(item.metrics.views)&&item.metrics.views>=0&&Number.isSafeInteger(item.metrics.likes)&&item.metrics.likes>=0}));
  const showingRefs = entries.length===0;
  const feed = showingRefs ? filmingRefs.map(item=>({...item,demo:true})) : entries;
  const labels = Object.freeze({
    demo:['拍摄示例','FILMING EXAMPLE'],
    approved:['已审核投稿','APPROVED SUBMISSION'],
    views:['打开','Opens'],
    viewsPublic:['观看','Views'],
    likes:['喜欢','Likes'],
    heat:['热度','Heat'],
    previous:['上一组素材','Previous clips'],
    next:['下一组素材','Next clips']
  });

  const interactions=Object.create(null);
  try {
    const raw=JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}');
    for (const item of filmingRefs) {
      if (raw?.[item.id]) interactions[item.id]={opens:n(raw[item.id].opens),liked:raw[item.id].liked===true};
    }
  } catch {}

  function localMetrics(id) {
    return interactions[id] ?? {opens:0,liked:false};
  }
  function save() {
    try { localStorage.setItem(LOCAL_KEY,JSON.stringify(interactions)); } catch {}
  }
  function counts(item) {
    if (item.demo) {
      const local=localMetrics(item.id);
      return {views:local.opens, likes:Number(local.liked), liked:local.liked};
    }
    if (item.verified) return {views:n(item.metrics.views),likes:n(item.metrics.likes),liked:false};
    return null;
  }
  function score(info) { return info?info.views+3*info.likes:-1; }
  function fmt(lang,value) {
    return new Intl.NumberFormat(lang==='zh'?'zh-Hans':'en',{maximumFractionDigits:0}).format(value);
  }

  function itemCard(item,index,lang) {
    const role=roles.has(item.role)?item.role:'strider';
    const info=counts(item);
    const action=item.demo?t(lang,'看拍摄提示','See filming tips'):t(lang,'播放视频','Play video');
    const itemTitle=text(lang,item.heading);
    return `<li class="ugc-card role-${role}" data-ugc-card="${escape(item.id)}">
      <button type="button" class="ugc-thumb${item.demo?'':' ugc-thumb-clip'}" data-ugc-open="${escape(item.id)}" aria-label="${action} · ${itemTitle}">
        <img src="${escape(source(item.cover))}" width="480" height="296" loading="lazy" alt="">
        <span class="ugc-sample">${text(lang,item.demo?labels.demo:labels.approved)}</span>
        <span class="ugc-index" aria-hidden="true">${String(index+1).padStart(2,'0')}</span>
        <span class="ugc-play">${svg(item.demo?'guide':'video',19)} <span>${action}</span></span>
      </button>
      <div class="ugc-card-body">
        <p class="ugc-category">${text(lang,item.equipment)}</p>
        <h3>${itemTitle}</h3>
        <p class="ugc-teaser">${text(lang,item.teaser)}</p>
        <div class="ugc-metrics">
          ${info?`<span class="ugc-count">${svg('eye')}<span data-ugc-views>${fmt(lang,info.views)}</span><span class="tq-sr">${text(lang,item.demo?labels.views:labels.viewsPublic)}</span></span>
          ${item.demo?`<button class="ugc-like" type="button" data-ugc-like="${escape(item.id)}" aria-pressed="${info.liked}" aria-label="${text(lang,labels.likes)} · ${itemTitle}">${svg('heart',19)}<span data-ugc-likes>${fmt(lang,info.likes)}</span></button>`:
            `<span class="ugc-count">${svg('heart',19)}<span>${fmt(lang,info.likes)}</span><span class="tq-sr">${text(lang,labels.likes)}</span></span>`}
          <span class="ugc-heat">${svg('heat',16)} <span>${text(lang,labels.heat)}<strong data-ugc-heat>${fmt(lang,score(info))}</strong></span></span>`:
            `<span class="ugc-heat ugc-pending">${t(lang,'热度待同步','Heat unavailable')}</span>`}
        </div>
      </div>
    </li>`;
  }

  function render({lang}) {
    const hint=showingRefs
      ?t(lang,'当前展示拍摄参考，尚无真实投稿。试玩热度＝本机打开次数＋3×喜欢。','Filming examples only, no real submissions yet. Demo heat = opens on this browser + 3 × likes.')
      :t(lang,'仅展示经审核的视频。热度＝观看数＋3×点赞，未同步指标不计入。','Approved videos only. Heat = views + 3 × likes. Clips without verified metrics are unranked.');
    return `<section class="ugc-section" id="showcase" aria-labelledby="ugc-heading" tabindex="-1">
      <div class="tq-wrap ugc-inner">
        <div class="ugc-head">
          <div>
            <h2 id="ugc-heading">${t(lang,'视频拍摄参考','Filming references')}</h2>
            <p class="ugc-intro">${t(lang,'拍一段你正在使用 MERACH 器材的视频。把人、器材和动作拍进同一个画面，就够了。','Film a short clip using your MERACH equipment. Keep yourself, the gear and the movement in the same shot.')}</p>
          </div>
          <button class="tq-btn tq-primary ugc-submit" type="button" data-ugc-submit>${svg('upload',19)} ${t(lang,'投稿视频','Submit a video')}</button>
        </div>
        <div class="ugc-toolbar">
          <div class="ugc-status">
            <span class="ugc-stage">${showingRefs?t(lang,'拍摄参考 · 试玩','FILMING REFERENCES · DEMO'):t(lang,'已审核素材','APPROVED CLIPS')}</span>
            <p class="ugc-hint" id="ugc-hint">${hint}</p>
          </div>
          <div class="ugc-controls">
            <label class="tq-sr" for="ugc-sort">${t(lang,'素材排序','Sort clips')}</label>
            <select class="ugc-sort" id="ugc-sort">
              <option value="default">${showingRefs?t(lang,'默认顺序','Default order'):t(lang,'最新发布','Latest')}</option>
              <option value="heat">${t(lang,'热度优先','Highest heat')}</option>
            </select>
            <div class="ugc-arrows">
              <button type="button" class="ugc-arrow" data-ugc-scroll="-1" aria-label="${text(lang,labels.previous)}" aria-controls="ugc-track" disabled>${svg('left',19)}</button>
              <button type="button" class="ugc-arrow" data-ugc-scroll="1" aria-label="${text(lang,labels.next)}" aria-controls="ugc-track">${svg('right',19)}</button>
            </div>
          </div>
        </div>
        <ul class="ugc-track" id="ugc-track" tabindex="0" aria-label="${t(lang,'可横向滚动的素材列表','Horizontally scrollable clip list')}" aria-describedby="ugc-hint">
          ${feed.map((item,index)=>itemCard(item,index,lang)).join('')}
          <li class="ugc-end">
            <span class="ugc-end-icon">${svg('video',26)}</span>
            <h3>${t(lang,'下一段镜头，由你来拍。','The next clip is yours.')}</h3>
            <p>${t(lang,'记录你真实使用器材的片段。精选素材经审核后在这里展示。','Capture your real workout. Selected clips appear here after review.')}</p>
            <button class="tq-btn tq-ghost" type="button" data-ugc-submit>${t(lang,'投稿视频','Submit a video')} ${svg('plus',16)}</button>
          </li>
        </ul>
        <p class="tq-sr" data-ugc-feedback role="status" aria-live="polite"></p>
      </div>
    </section>`;
  }

  function mount(root,{lang,onSubmit,openDialog}) {
    if (!root || root.dataset.ugcMounted) return;
    root.dataset.ugcMounted='true';
    const track=root.querySelector('#ugc-track');
    const sort=root.querySelector('#ugc-sort');
    const prev=root.querySelector('[data-ugc-scroll="-1"]');
    const next=root.querySelector('[data-ugc-scroll="1"]');
    const end=root.querySelector('.ugc-end');
    const feedback=root.querySelector('[data-ugc-feedback]');
    const nodes=new Map([...track.querySelectorAll('[data-ugc-card]')].map(card=>[card.dataset.ugcCard,card]));
    const motion=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
    const updateEdge=()=>{
      if (track.clientWidth===0) return;
      prev.disabled=track.scrollLeft<=1;
      next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;
    };
    const refreshCard=(item)=>{
      const card=nodes.get(item.id);
      const info=counts(item);
      if (!card || !info || !item.demo) return;
      card.querySelector('[data-ugc-views]').textContent=fmt(lang,info.views);
      card.querySelector('[data-ugc-likes]').textContent=fmt(lang,info.likes);
      card.querySelector('[data-ugc-heat]').textContent=fmt(lang,score(info));
      card.querySelector('[data-ugc-like]').setAttribute('aria-pressed',String(info.liked));
    };
    const resort=(force=false)=>{
      const list=[...feed];
      if(sort.value==='heat') list.sort((a,b)=>score(counts(b))-score(counts(a)));
      else if(!showingRefs) list.sort((a,b)=>String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')));
      const desired=list.map(item=>item.id);
      const existing=[...track.querySelectorAll('[data-ugc-card]')].map(card=>card.dataset.ugcCard);
      if (!existing.some((id,i)=>id!==desired[i])) return;
      const focus=document.activeElement;
      for (const id of desired) track.insertBefore(nodes.get(id),end);
      if (track.contains(focus)) focus.focus({preventScroll:true});
      if (force) track.scrollTo({left:0,behavior:'instant'});
      requestAnimationFrame(updateEdge);
    };
    sort.addEventListener('change',()=>resort(true));
    track.addEventListener('scroll',updateEdge,{passive:true});
    track.addEventListener('keydown',event=>{
      if(event.target!==track || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      track.scrollBy({left:track.clientWidth*(event.key==='ArrowRight'?0.75:-0.75),behavior:motion()});
    });
    root.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button || !root.contains(button)) return;
      if (button.hasAttribute('data-ugc-submit')) {onSubmit(button);return;}
      if (button.hasAttribute('data-ugc-scroll')) {
        track.scrollBy({left:track.clientWidth*0.75*Number(button.dataset.ugcScroll),behavior:motion()});
        return;
      }
      const id=button.dataset.ugcOpen ?? button.dataset.ugcLike;
      const item=feed.find(entry=>entry.id===id);
      if(!item)return;
      if (button.dataset.ugcLike && item.demo) {
        const previous=localMetrics(id);
        interactions[id]={opens:previous.opens,liked:!previous.liked};
        save();
        refreshCard(item);
        resort();
        feedback.textContent=previous.liked?t(lang,'已取消喜欢。','Like removed.'):t(lang,'已喜欢这条拍摄参考。','Filming example liked.');
        return;
      }
      if (item.demo) {
        const previous=localMetrics(id);
        interactions[id]={opens:n(previous.opens+1),liked:previous.liked};
        save();
        refreshCard(item);
        resort();
        openDialog(text(lang,item.heading),`<div class="ugc-preview role-${item.role}">
          <div class="ugc-preview-art"><img src="${escape(source(item.cover))}" width="480" height="296" alt=""></div>
          <p class="micro">${t(lang,'拍摄参考 · 非实际投稿','FILMING REFERENCE · NOT A USER SUBMISSION')}</p>
          <p>${text(lang,item.direction)}</p>
        </div>`,button);
      } else {
        openDialog(text(lang,item.heading),`<div class="ugc-preview"><video class="ugc-video" aria-label="${text(lang,item.heading)}" controls playsinline preload="metadata" poster="${escape(source(item.cover))}" src="${escape(source(item.video))}"></video><p>${text(lang,item.teaser)}</p></div>`,button);
      }
    });
    resort();
    requestAnimationFrame(updateEdge);
  }

  globalThis.QuestUGC=Object.freeze({render,mount});
})();
