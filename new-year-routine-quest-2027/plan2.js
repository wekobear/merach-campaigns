(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const languageKey='merach-three-checkins-lang-v1';
  let lang=localStorage.getItem(languageKey)==='en'?'en':'zh';
  const t=(zh,en)=>lang==='zh'?zh:en;
  const button=(href,label,primary=false)=>`<a class="tq-btn ${primary?'tq-primary tq-challenge-btn':'tq-ghost'}" href="${href}">${label}</a>`;
  let previewUrl='',busy=false;
  const rules=[
    ['参与资格','Eligibility','2027 年 1 月 1–31 日在美国、加拿大或澳大利亚官网购买指定器材，订单未取消或退货，即获参与资格。限当地年满 18 岁居民，每人、每单一次。员工及同住家属不参加，付费创作者仅作示范。','Order eligible equipment from the US, Canadian or Australian MERACH store on January 1–31, 2027. Orders must remain active and unreturned. Residents aged 18 or older may enter once per person and order. Employees and their households are excluded. Paid creators demonstrate only.'],
    ['投稿时间与内容','When and what to submit','收货后通过订单邮件里的投稿链接，最迟 2 月 28 日上传一段本人使用 MERACH 器材的原创运动视频。视频成功接收即完成打卡。','Follow the submission link in your order email after delivery. Upload one original clip of yourself using your MERACH equipment by February 28. A successful submission completes your check-in.'],
    ['评选方式','Judging','三位评委按真实使用、运动过程是否清楚、画面是否清晰打分，总分前十名各获 US$500，每人限一次。若同分，先完成投稿者优先。搬运、AI 生成影像或刷量的作品取消资格。','Three judges score authentic product use, visibility of the workout and image clarity. The ten highest totals win US$500 each, one award per person. Earlier submissions break ties. Reposted or AI-generated footage and manipulated engagement are ineligible.'],
    ['素材授权','Content rights','参与即同意 MERACH 署名转发作品。获奖作品另签授权后可用于广告和产品页，期限 12 个月。','Entering permits credited resharing by MERACH. Use of winning entries in ads and on product pages requires a separate 12-month release.'],
    ['通知与发奖','Notification and delivery','最迟 3 月 31 日发出获奖通知，须在 7 天内回复。现金奖在订单过 30 天退货期后通过 PayPal 支付，加拿大和澳洲按发奖日汇率折算。限量赠品送完为止，符合条件的赠品在完成后 30 天内寄出。','Winners are notified by March 31 and must reply within seven days. Cash awards are paid via PayPal after the 30-day return window, converted at the payment-date rate in Canada and Australia. Gifts are available while supplies last and ship within 30 days of completion.']
  ];
  function home(){
    return `<section class="p2-hero"><div class="p2-copy"><h1>${t('新年运动挑战','New Year Workout Challenge')}</h1><strong class="p2-cash">US$500</strong><span class="p2-count">${t('现金奖 · 10 位获奖者，每人一份','cash prize each · 10 winners')}</span><p>${t('用手机拍下你使用 MERACH 器材运动的一段视频，即可参加评选。','Share one clip of yourself working out with your MERACH equipment for a chance to win.')}</p><div class="p2-actions">${button('#submit',t('已购买，去投稿','Submit my video'),true)}${button('#machines',t('选购活动器材','Shop eligible gear'))}</div></div><img src="assets/new-year-blue-track.webp" width="2846" height="1007" fetchpriority="high" alt=""></section>
    <div class="tm">${ThreeQuestModules.machines(t)}</div>
    <section class="p2-section tq-wrap"><h2>${t('活动奖品','Campaign rewards')}</h2><div class="p2-cards"><article class="p2-card cash"><div><strong>US$500</strong><h3>${t('现金奖 × 10 名','Cash awards × 10')}</h3><p>${t('从有效投稿中评选，每位获奖者获 US$500。','Ten selected entrants receive US$500 each.')}</p></div></article><article class="p2-card p2-gifts"><div><h3>${t('投稿完成礼','Submission gifts')}</h3><p>${t('赠品示意 · 限量，送完为止','Gift examples · While supplies last')}</p><ul>${[
      ['collars','磁吸杠铃卡扣','Magnetic barbell collars','merach-magnetic-olympic-barbell-collars'],
      ['plates','小重量杠铃片','Change weight plates','merach-change-weight-plates'],
      ['dumbbell','可调节哑铃','Adjustable dumbbell','2444-merach-adjustable-dumbbell-white']
    ].map(([image,zh,en,slug])=>`<li><a href="https://merachfit.com/products/${slug}"><img src="assets/gift-${image}.webp" alt="" loading="lazy"><span>${t(zh,en)}</span></a></li>`).join('')}</ul></div></article></div></section>
    <section class="p2-section tq-wrap"><h2>${t('如何参与','How to enter')}</h2><ol class="p2-steps">${[
      [t('购买','Purchase'),t('在活动官网购买指定器材，即获参与资格。','Order eligible gear from a participating MERACH store.')],
      [t('上传','Upload'),t('收货后从订单邮件进入投稿页，上传一段使用器材的运动视频。','After delivery, open the link in your order email and upload one workout video.')],
      [t('评选','Judging'),t('评委从有效视频中选出 10 位获奖者，请留意订单邮箱。','Judges select ten winning entries. Watch your order email for the result.')]
    ].map(([title,body],i)=>`<li><h3>${i+1}. ${title}</h3><p>${body}</p></li>`).join('')}</ol></section>
    <section id="community" aria-label="${t('运动视频','Workout videos')}"></section>
    ${submission()}<section class="tq-wrap p2-section" id="rules"><h2>${t('活动规则','Campaign rules')}</h2>${rules.map(([z,e,zc,ec])=>`<details class="p2-rule"><summary>${t(z,e)}</summary><p>${t(zc,ec)}</p></details>`).join('')}</section>`;
  }
  function submission(){
    if(localStorage.getItem('merach-plan2-receipt'))return `<section id="submit" aria-labelledby="submit-title" tabindex="-1" class="tq-wrap p2-section p2-form"><div><h2 id="submit-title">${t('投稿已接收','Submission received')}</h2><p>${t('本次打卡已完成。请留意订单邮箱中的评选通知。','Your check-in is complete. Watch your order email for judging updates.')}</p></div></section>`;
    return `<section id="submit" aria-labelledby="submit-title" tabindex="-1" class="tq-wrap p2-section p2-form"><div><h2 id="submit-title">${t('上传你的运动视频','Submit your workout video')}</h2><p>${t('拍下你使用器材的真实片段。只需投稿一次，即有机会赢得 US$500。','Share a clip of yourself using your equipment. One submission enters you for a chance at US$500.')}</p></div>
    <form id="entry"><label>${t('订单邮箱','Order email')}<input type="email" required name="email" maxlength="254" autocomplete="email"></label><label>${t('订单号','Order number')}<input required name="order" maxlength="100" pattern=".*[^ ].*"></label><label>${t('下单国家','Order country')}<select required name="country"><option value="">${t('请选择','Select country')}</option><option value="US">${t('美国','United States')}</option><option value="CA">${t('加拿大','Canada')}</option><option value="AU">${t('澳大利亚','Australia')}</option></select></label>
    <label>${t('选择视频','Choose video')}<input required name="video" type="file" accept=".mp4,.mov,.m4v,.webm,video/mp4,video/quicktime,video/webm"><small>MP4 / MOV / M4V / WebM · ≤ 200 MB</small></label><video id="sample" controls playsinline hidden></video>
    <label class="p2-consent"><input type="checkbox" name="collaboration">${t('我愿意通过邮件了解后续训练记录或内容合作（选填）','I’m open to follow-up emails about sharing more workouts or collaborating (optional).')}</label>
    <label style="display:flex;align-items:center;gap:8px"><input required type="checkbox" style="width:18px;min-height:18px">${t('我同意活动规则及署名转发条款','I agree to the rules and credited resharing terms.')}</label><a href="#rules">${t('阅读活动规则','Read campaign rules')}</a><button class="tq-btn tq-primary" type="submit">${t('提交视频','Submit video')}</button><span role="status" class="p2-status" id="status"></span></form></section>`;
  }
  function bindForm(){
    const form=$('entry');if(!form)return;
    const input=form.elements.video;
    input.onchange=()=>{
      const f=input.files[0];input.setCustomValidity('');$('status').textContent='';
      if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl='';$('sample').hidden=true;
      if(!f)return;
      if(!f.size||f.size>200*1024*1024||!(/\.(mp4|mov|m4v|webm)$/i.test(f.name))){input.setCustomValidity(t('请选择不超过 200 MB 的支持格式视频。','Choose a supported video up to 200 MB.'));input.reportValidity();return;}
      previewUrl=URL.createObjectURL(f);$('sample').src=previewUrl;$('sample').hidden=false;
    };
    form.onsubmit=async event=>{
      event.preventDefault();if(busy)return;
      const f=input.files[0],entry=Object.fromEntries(['email','order','country'].map(k=>[k,form.elements[k].value.trim()]));
      entry.collaboration=form.elements.collaboration.checked;
      let id=localStorage.getItem('merach-plan2-id');if(!id){id=crypto.randomUUID();localStorage.setItem('merach-plan2-id',id);}
      const status=$('status');busy=true;form.querySelectorAll('input,button,select').forEach(e=>e.disabled=true);
      status.textContent=t('正在上传…','Uploading…');
      try{
        const ext=f.name.split('.').pop().toLowerCase();
        const res=await fetch('./__routine/single-entry',{method:'POST',headers:{'X-Entry-ID':id,'X-Entry-Details':encodeURIComponent(JSON.stringify(entry)),'Content-Type':({mov:'video/quicktime',webm:'video/webm'})[ext]||'video/mp4'},body:f});
        const data=await res.json();
        if(!res.ok||!data.receipt)throw Error(data.error||'receiver');
        localStorage.setItem('merach-plan2-receipt',data.receipt);render();$('submit').focus();
      }catch(e){status.textContent=e.message==='order_already_entered'?t('此订单已投稿。','This order already has an entry.'):e.message==='invalid_video'?t('文件无法识别为视频，请重新选择。','This file is not a readable video. Choose another file.'):t('视频未确认接收，请检查接收服务后重试。','Receipt could not be confirmed. Check the connection and retry.');}
      finally{busy=false;form.querySelectorAll('input,button,select').forEach(e=>e.disabled=false);}
    };
  }
  // Public creator features from the MERACH storefront, kept in the separate filming examples tab.
  const featuredWorkouts = [
  {
    "author": "raceacrossthestates",
    "heading": [
      "跟着训练计划动起来",
      "Following a training plan"
    ],
    "cover": "assets/workout-raceacrossthestates.webp",
    "video": "https://merachfit.com/cdn/shop/videos/c/vp/29548745adfc4eec8275f314ab46a6c5/29548745adfc4eec8275f314ab46a6c5.HD-1080p-2.5Mbps-84616088.mp4?v=0"
  },
  {
    "author": "mamirosetv",
    "heading": [
      "在家开始跑步",
      "A treadmill session at home"
    ],
    "cover": "assets/workout-mamirosetv.webp",
    "video": "https://merachfit.com/cdn/shop/videos/c/vp/996a2943315744d1be6dce9f3e5b2b93/996a2943315744d1be6dce9f3e5b2b93.HD-1080p-2.5Mbps-84616398.mp4?v=0"
  },
  {
    "author": "joshlevitan",
    "heading": [
      "把划船加入日常训练",
      "Adding rowing to a workout"
    ],
    "cover": "assets/workout-joshlevitan.webp",
    "video": "https://merachfit.com/cdn/shop/videos/c/vp/a6e40c7b865a41628f7058a46e82e20d/a6e40c7b865a41628f7058a46e82e20d.HD-1080p-2.5Mbps-84616660.mp4?v=0"
  },
  {
    "author": "dr.zachcolls",
    "heading": [
      "体验风阻划船",
      "Trying air-resistance rowing"
    ],
    "cover": "assets/workout-dr.zachcolls.webp",
    "video": "https://merachfit.com/cdn/shop/videos/c/vp/b4c315e99630489a8d0ad1ba4d490f04/b4c315e99630489a8d0ad1ba4d490f04.HD-1080p-2.5Mbps-84617915.mp4?v=0"
  }
];
  let unmountGallery, galleryTab='ranking';
  function render(){
    const galleryRect=$('community')?.getBoundingClientRect();
    const viewingGallery=galleryRect && galleryRect.top < innerHeight/2 && galleryRect.bottom > innerHeight/2;
    unmountGallery?.();
    if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl='';
    document.documentElement.lang=t('zh-Hans','en');document.title=t('2027 新年运动挑战 · MERACH','2027 New Year Workout Challenge | MERACH');
    $('header').innerHTML=`<div class="tq-wrap tq-header-inner"><a class="tq-brand" href="#"><img src="assets/merach.png" alt="MERACH"></a><nav class="plan-switch" aria-label="${t('方案切换','Switch version')}"><a href="plan1.html">${t('方案 1','Plan 1')}</a><a href="./" aria-current="page">${t('方案 2','Plan 2')}</a></nav><button class="tq-btn tq-lang" id="lang">${t('EN','中文')}</button></div>`;
    $('main').innerHTML=home();$('footer').textContent='MERACH';
    $('lang').onclick=()=>{if(busy)return;lang=t('en','zh');localStorage.setItem(languageKey,lang);render();};
    unmountGallery=MerachGallery.mount($('community'), {
      lang, examples: featuredWorkouts, approved: globalThis.MerachApprovedClips || [],
      initialTab: galleryTab, onTabChange: key => { galleryTab=key; }
    });
    bindForm();
    if(viewingGallery)window.scrollBy({top:$('community').getBoundingClientRect().top-galleryRect.top,behavior:'instant'});
  }
  function route(){const target=document.getElementById(location.hash.slice(1));if(target)target.scrollIntoView();else window.scrollTo(0,0);}
  render();route();
})();
