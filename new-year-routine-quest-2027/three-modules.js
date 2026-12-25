(() => {
  'use strict';

  // Campaign modules shown under the game, laid out like the first campaign page.
  const IG = 'https://www.instagram.com/merachfit/';
  const CONTACT = 'https://merachfit.com/pages/contact-us';
  const gear = [
    { model:'UltraWalk W60 Plus', type:['走步机','Walking Pad'], img:'strider.webp', href:'https://merachfit.com/products/merach-ultrawalk-w60-plus',
      desc:['最高 12% 坡度，在家走出上坡路段。','Add a hill to your indoor walk with up to 12% incline.'] },
    { model:'Q1S', type:['自供电磁阻划船机','Self-Powered Magnetic Rower'], img:'q1s-cutout.png', href:'https://merachfit.com/products/q1s-self-powered-auto-magnetic-rower',
      desc:['自供电飞轮，支持 16 档磁阻调节。','A self-powered flywheel offers 16 levels of magnetic resistance.'] },
    { model:'NovaRow R50 Pro', type:['风阻划船机','Air Rower'], img:'voyager.webp', href:'https://merachfit.com/products/novarow-r50-air-resistance-rower',
      desc:['背光屏实时显示划行数据，光线较暗时也能看清。','Follow your rowing progress on the backlit display, even in low light.'] },
    { model:'S29 Eco', type:['健身单车','Exercise Bike'], img:'rider.webp', href:'https://merachfit.com/products/s29-heavy-duty-exercise-bike-auto-resistance',
      desc:['踩踏即可供电，骑行中可自动调节阻力。','Pedal to power the bike and let resistance adjust as you ride.'] }
  ];
  const icons = {
    arrow:'<path d="m9 5 7 7-7 7"/>',
    down:'<path d="M12 4v15m-6-6 6 6 6-6"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>'
  };
  const icon=(key,size=16)=>`<svg class="tm-icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
  const jump=(label,target,cls='tq-link')=>`<button type="button" class="${cls}" data-action="jump" data-target="${target}">${label}${icon('arrow',16)}</button>`;
  const laurel=flip=>`<svg class="tm-laurel${flip?' tm-flip':''}" aria-hidden="true"><use href="#tq-laurel"/></svg>`;
  const art=name=>`<svg class="tm-art-drawing" aria-hidden="true"><use href="#tq-art-${name}"/></svg>`;
  const sec=(id,title,body,extra='')=>`<section class="tm-sec" id="${id}" tabindex="-1" aria-labelledby="${id}-title"><div class="tq-wrap">${extra}<h2 class="tm-h2" id="${id}-title">${title}</h2>${body}</div></section>`;

  function prizes(t) {
    const criteria=[
      [t('真实感','Authenticity'), t('真实的运动坚持与居家日常，不需要棚拍广告质感。','Show your actual workouts and what it takes to keep going at home.')],
      [t('故事完整度','Complete Story'), t('从第一次训练、中途的变化到最后的进步，脉络完整。','Show how your workouts change from your first clip to your last.')],
      [t('表达清晰度','Clarity'), t('看完三段视频，能否看懂这段经历？','Can we follow your story across the three clips?')]
    ];
    // Keep each Chinese phrase whole when the heading wraps on a phone.
    return sec('prizes',`${laurel()}<span>${t('<span class="tm-keep">坚持运动，</span><span class="tm-keep">可以收获什么？</span>','<span class="tm-keep">What You Get</span>')}</span>${laurel(true)}`,`
      <p class="tm-subline">${t('也许今天只练了一小会儿。谢谢你在忙碌的一天里，给自己留了这点时间。','Maybe today’s workout was just a few minutes. We’re glad you found that time for yourself.')}</p>
      <div class="tm-prizes">
        <article class="tm-prize tm-prize-gold">
          <span class="tm-tag">${t('每人 US$500，共 10 人','US$500 × 10')}</span>
          <span class="tm-art">${art('cash')}</span>
          <h3 class="tm-val">${t('十个坚持下来的故事','Ten Stories Of Showing Up')}</h3>
          <p class="tm-text">${t('上传开始、变化和进步三段视频，就有机会获奖。我们看重你拍得有多真实。','Upload three clips showing your start, a change, and your progress for a chance to win. We look for an honest account of your experience.')}</p>
        </article>
        <article class="tm-prize">
          <span class="tm-tag">${t('打卡 3 次','3 Check-Ins')}</span>
          <span class="tm-art">${art('gift')}</span>
          <h3 class="tm-val">${t('一份完赛礼','A Finisher Gift')}</h3>
          <p class="tm-text">${t('完成三次打卡即可完赛，可获 MERACH 完赛礼，数量有限，送完为止。','Complete three check-ins to earn a MERACH finisher gift while supplies last.')}</p>
        </article>
        <article class="tm-prize">
          <span class="tm-tag">${t('每周','Weekly')}</span>
          <span class="tm-art">${art('spotlight')}</span>
          <h3 class="tm-val">${t('我们为你加油','We’re Cheering You On')}</h3>
          <p class="tm-text">${t('每周分享大家的打卡视频，也会回复你的问题。','We share weekly check-in highlights and answer your questions.')}</p>
        </article>
      </div>
      <div class="tm-award">
        <svg class="tm-award-mark" viewBox="0 0 300 300" aria-hidden="true"><path fill="currentColor" d="M24 40h66l60 112 60-112h66L150 264 24 40zm94 0h64l-32 62-32-62z"/></svg>
        <div class="tm-award-copy">
          <p class="tm-amount"><span class="tm-gold">US$500</span><small>${t('× 10 名 · 共 US$5,000','× 10 winners · US$5,000 total')}</small></p>
          <p class="tm-text">${t('三位评委按真实感、坚持过程和表达清晰度，为完赛者的三段视频评分。','Three judges score each finisher’s three clips on authenticity, consistency, and clarity.')}</p>
          <p class="tm-merit">${icon('check',14)}<span>${t('按作品内容评奖 — 绝非随机抽奖','Judges select winners on merit.')}</span></p>
        </div>
        <ol class="tm-criteria">${criteria.map(([name,copy],i)=>`<li><span class="tm-num" aria-hidden="true">0${i+1}</span><div><strong>${name}</strong><span>${copy}</span></div></li>`).join('')}</ol>
      </div>
      <div class="tm-notes">
        <div><h3 class="tm-h3">${t('获奖作品素材授权说明','Usage Rights For Prize Winners')}</h3><p class="tm-muted">${t('参加即同意 MERACH 署名转发你的打卡内容。获奖作品另签授权，可在广告和商品页使用 12 个月。','By entering, you allow MERACH to share your check-ins with credit. Winning clips may appear in ads and on product pages for 12 months under a separate release.')}</p></div>
        <div><h3 class="tm-h3">${t('最迟 3 月 31 日通知获奖者','Winners Announced By March 31')}</h3><p class="tm-muted">${t('请留意邮件和 Instagram 私信，并在 7 天内回复。订单满 30 天退货期后通过 PayPal 发奖。','Check your email and Instagram DMs. Reply within 7 days. We’ll send prizes via PayPal after your order’s 30-day return window ends.')}</p></div>
      </div>`);
  }

  function challengeAction(t,state) {
    if (!state.role) return {label:t('选器材','Choose gear'),action:'jump',target:'picker'};
    return {label:state.count===3?t('看记录','View results'):t('继续挑战','Continue'),action:'camp'};
  }

  function challengeButton(t,state,caption) {
    const {label,action,target}=challengeAction(t,state);
    return `<button type="button" class="tq-btn tq-primary tq-challenge-btn" data-action="${action}" ${target?`data-target="${target}"`:''}>${caption||label}${icon('arrow',18)}</button>`;
  }

  function how(t,state) {
    const action=challengeButton(t,state);
    return sec('how',t('三件小事，一个习惯','Three Things. One Habit.'),`
      <ol class="tm-steps">
        <li class="tm-step">
          <h3 class="tm-h3">${t('下单即报名','Order To Enter')}</h3>
          <p class="tm-text">${t('活动期间通过 MERACH 美国、加拿大或澳大利亚官网购买指定器材，即算报名。收货后在本页选好这台器材，角色自动匹配。','Order an eligible product from the MERACH website in the US, Canada, or Australia during the campaign to enter. When your gear arrives, select it here to get your character.')}</p>
          <div class="tm-step-action">${jump(t('查看活动器材','See Participating Gear'),'machines')}</div>
        </li>
        <li class="tm-step">
          <h3 class="tm-h3">${t('拍三段视频','Film Three Clips')}</h3>
          <p class="tm-text">${t('收货后用同一台器材，分别拍下你的开始、变化和进步。人和器材同框，每段建议 10–30 秒。','After delivery, use the same gear to film your start, a change, and your progress. Keep yourself and the equipment in the frame. Aim for 10–30 seconds per clip.')}</p>
          <div class="tm-step-action">${jump(t('看每段拍什么','See What To Film'),'clips')}</div>
        </li>
        <li class="tm-step">
          <h3 class="tm-h3">${t('上传即打卡','Upload To Check In')}</h3>
          <p class="tm-text">${t('每成功上传一段视频，自动记一次打卡。完成三次即完赛，可获完赛礼，并有机会赢得 US$500 故事奖。','Each successful upload counts as one check-in. Complete three check-ins to finish the quest, earn a finisher gift while supplies last, and enter the US$500 story prize competition.')}</p>
          <div class="tm-step-action">${action}</div>
        </li>
      </ol>`);
  }

  function clips(t) {
    const list=[
      [t('第 1 段','Clip 01'), t('为什么开始','Why I Started'), t('希望这个习惯带给你什么？','What do you hope to get from this routine?')],
      [t('第 2 段','Clip 02'), t('什么变轻松了','What’s Getting Easier'), t('练了一段时间，有什么变化？小变化也值得记录。','What’s changed after a few workouts? Even a small change counts.')],
      [t('第 3 段','Clip 03'), t('这段经历教会了我什么','What This Taught Me'), t('有什么是你想继续坚持的？','What will you keep doing?')]
    ];
    return sec('clips',t('三段视频，回看你的变化','See Your Progress In Three Clips'),`
      <div class="tm-spec">
        <p>${t('每段视频算一次打卡，三段完成即完赛。','One clip, one check-in. Three clips finish the quest.')}</p>
        <p>${t('建议隔几天再拍下一段，变化更看得见。','Leave a few days between clips so the change shows.')}</p>
      </div>
      <ol class="tm-milestones">${list.map(([tag,title,prompt])=>`<li><span class="tm-day-tag">${tag}</span><h3 class="tm-h3">${title}</h3><p class="tm-text">${prompt}</p></li>`).join('')}</ol>
      <div class="tm-callout">
        <p><strong>${t('把人和器材拍进同一个画面。','Keep yourself and your equipment in the frame.')}</strong>${t('手机直接拍就可以，建议每段 10–30 秒。',' Your phone camera is fine. Aim for 10–30 seconds per clip.')}</p>
      </div>`);
  }

  function machines(t) {
    return sec('machines',t('用这些设备加入挑战','Join With Any Of These'),`
      <p class="tm-lead">${t('1 月 1–31 日在美国、加拿大或澳大利亚官网购买指定设备，每笔订单限报一次。','Order participating equipment from the MERACH website in the US, Canada, or Australia from January 1 to 31. One entry per order.')}</p>
      <div class="tm-machines">${gear.map(item=>`<a class="tm-machine" href="${item.href}">
        <span class="tm-stage"><img src="assets/${item.img}" alt="" width="480" height="296" loading="lazy"></span>
        <div class="tm-machine-body">
          <span class="tm-tag">${t('活动设备','Participating Gear')}</span>
          <h3 class="tm-h3">${item.model}</h3>
          <span class="tm-type">${t(...item.type)}</span>
          <span class="tm-desc">${t(...item.desc)}</span>
          <span class="tm-shop">${t('查看商品','View Product')}${icon('arrow',15)}</span>
        </div>
      </a>`).join('')}</div>`);
  }

  function dates(t) {
    const list=[
      [t('1 月 1–31 日','Jan 1–31'), t('下单即报名','Place Your Order'), t('在美国、加拿大或澳大利亚官网购买指定器材，即算报名。','Order participating equipment from the MERACH website in the US, Canada, or Australia to enter.')],
      [t('收货后','On Delivery'), t('开始挑战','Start The Challenge'), t('选好器材，拍下第一段视频。','Pick your gear and film your first clip.')],
      [t('三段视频','Three Clips'), t('开始、变化、进步','Start, Change, Progress'), t('依次上传，每段算一次打卡。','Upload the clips in order. Each one counts as a check-in.')],
      [t('2 月 28 日','Feb 28'), t('最迟开始日期','Last Day To Start'), t('第一段视频最迟在这一天上传。','Upload your first clip by this date.')],
      [t('3 月 31 日','Mar 31'), t('获奖通知','Winners Announced'), t('留意邮件和 Instagram 私信。','Check your email and Instagram DMs.')]
    ];
    return sec('dates',t('赛程安排','Campaign Dates'),`
      <ol class="tm-timeline">${list.map(([date,title,copy])=>`<li><span class="tm-time">${date}</span><h3 class="tm-h3">${title}</h3><p class="tm-muted">${copy}</p></li>`).join('')}</ol>`);
  }

  function faq(t) {
    const items=[
      [t('谁可以参加？','Who Can Join?'), `<p>${t('2027 年 1 月 1–31 日在美国、加拿大或澳大利亚官网下单指定产品的当地居民，年满 18 岁，每人、每单限一次。','You can join if you are 18 or older, live in the US, Canada, or Australia, and order a participating product from the local MERACH website from January 1 to 31, 2027. One entry per person and per order.')}</p>`],
      [t('需要每天打卡吗？','Do I Have To Check In Every Day?'), `<p>${t('不需要。全程只有三次打卡，每上传成功一段视频就算一次。','No. There are only three check-ins in total. Each video you upload successfully counts as one.')}</p>`],
      [t('怎样算一次打卡？','What Counts As A Check-In?'), `<p>${t('一段成功上传的运动视频。画面里要有你和正在使用的 MERACH 器材。','Upload one workout video to this page. It should show you using your MERACH equipment.')}</p>`],
      [t('还要发 Instagram 吗？','Do I Have To Post On Instagram?'), `<p>${t('不用。三段视频直接在本页上传，就能参评 US$500 故事奖。','No. Upload all three clips here to enter the US$500 story prize competition.')}</p>`],
      [t('怎么报名？','How Do I Sign Up?'), `<p>${t('活动期间在美国、加拿大或澳大利亚官网购买指定器材，就算报名，不用另外登记。收货后在本页选好器材，就能开始。','Order a participating product from the MERACH website in the US, Canada, or Australia from January 1 to 31 to enter. When your gear arrives, select it on this page to start.')}</p>`],
      [t('你们怎么记录打卡？','How Do You Keep Track Of My Check-Ins?'), `<p>${t('视频上传成功后自动记一次，本页会显示你的打卡进度。','We automatically record each successful upload and show your progress on this page.')}</p>`],
      [t('我能获得什么？','What Do I Get?'), `<p>${t('完成三次打卡可得完赛礼，数量有限，送完为止。十个最真实的三段故事各得 US$500，以美元或等值当地货币支付。','Complete three check-ins to receive a MERACH finisher gift while supplies last. The ten winning entries each receive US$500, paid in USD or the equivalent in your local currency.')}</p>`],
      [t('如果退货了呢？','What If I Return My Order?'), `<p>${t('取消订单或退货会终止资格。订单满 30 天退货期后发放现金奖。','You lose eligibility if you cancel or return your order. We pay cash prizes after the 30-day return window ends.')}</p>`],
      [t('何时通知获奖者？','When Are Winners Announced?'), `<p>${t('最迟 3 月 31 日通过邮件和 Instagram 私信通知，须在 7 天内回复。','We’ll notify winners by March 31 via email and Instagram DMs. Reply within 7 days to claim your prize.')}</p>`]
    ];
    const rules=[
      [t('参加资格','Eligible Orders'), t('2027 年 1 月 1–31 日在美国（美东时间）、加拿大或澳大利亚（当地时间）官网购买至少一款指定产品，订单有效且未退货。仅限三国年满 18 岁的居民，每人、每单一次。员工及其同住家属不得参加，付费创作者仅作示范。','Order at least one participating product from the MERACH website in the US, Canada, or Australia from January 1 to 31, 2027. Use Eastern Time for US orders and local time for Canadian and Australian orders. Orders must remain active and unreturned. The campaign is open to residents of the US, Canada, and Australia aged 18 or older. One entry per person and per order. MERACH employees and their households are not eligible. Paid creators take part as examples only.')],
      [t('报名','Entry'), t('活动期间购买指定器材即算报名，不需要另外填写表单。收货后在本页选择所用器材，最迟 2 月 28 日上传第一段视频。','Ordering a participating product during the campaign is your entry. Nothing else needs to be filled in. Once it arrives, pick your gear on this page. Your first clip must be uploaded by February 28, 2027.')],
      [t('打卡','Check-Ins'), t('每成功上传一段本人使用器材运动的视频记一次打卡，共三次，依次记录开始、变化和进步。不需要每天打卡。','Each successful upload of a video showing you using your MERACH gear counts as a check-in. Upload three clips in order to show your start, a change, and your progress. You don’t need to check in every day.')],
      [t('完赛与完赛礼','Finishing And The Finisher Gift'), t('完成三次打卡即完赛。完赛礼为 MERACH 贴纸包和一件小礼物，数量有限，完赛后 30 天内寄往美、加、澳。','Three check-ins complete the quest. The MERACH sticker pack and small gift are available while supplies last. We ship to the US, Canada, or Australia within 30 days of completion.')],
      [t('故事奖','Story Prize'), t('三段视频作为一份作品，由三位评委按真实感、坚持过程和表达清晰度评分。总分前十各获 US$500，同分时先完成三次打卡者优先。','Three judges score each set of clips as a single entry based on authenticity, consistency, and clarity. The ten highest-scoring entries win US$500 each. If scores are tied, the entrant who completed all three check-ins first wins the tie.')],
      [t('发奖','Payout'), t('订单满 30 天退货期后通过 PayPal 支付美元或按当日汇率折算的当地货币。最迟 3 月 31 日通知获奖，须在 7 天内回复。','Cash prizes are paid through PayPal after the order is past its 30-day return window, in USD or the local-currency equivalent at that day’s rate. Winners are announced by March 31 and must reply within 7 days.')],
      [t('素材授权','Content Usage Rights'), t('参加即同意 MERACH 署名转发打卡内容。获奖作品另签 12 个月广告与产品页使用授权。','By entering, you agree that MERACH may reshare your check-ins with credit. Winning clips are used in ads and on product pages for 12 months under a separate release.')],
      [t('禁止','Not Allowed'), t('转载他人内容、AI 生成影像、购买粉丝或互动以及一人多账号。违规、取消订单或退货可被取消资格。','Use only your own footage. AI-generated footage, purchased followers or engagement, and multiple accounts per person are prohibited. MERACH may disqualify entries that violate these rules or are associated with a cancelled or returned order.')]
    ];
    return sec('faq',t('参加前你可能想知道','Good To Know'),`
      <p class="tm-lead">${t('关于订单、打卡和完赛礼的常见问题。','Questions about your order, check-ins or gifts?')}</p>
      <div class="tm-faq">
        ${items.map(([q,a],i)=>`<details${i===0?' open':''}><summary><span>${q}</span>${icon('plus',16)}</summary><div class="tm-answer">${a}</div></details>`).join('')}
        <details id="official-rules"><summary><span>${t('活动规则（草案）','Official Rules (Draft)')}</span>${icon('plus',16)}</summary>
          <div class="tm-answer">${rules.map(([label,copy])=>`<p><strong>${label}${t('。','. ')}</strong>${copy}</p>`).join('')}
            <p class="tm-draft">${t('三次视频打卡是新方案，以上规则为草案，最终以正式活动规则为准。','This draft describes the three-video check-in format. The final campaign terms apply.')}</p>
            <p>${t('还有疑问？','Questions? ')}<a href="${CONTACT}" target="_blank" rel="noopener noreferrer">${t('联系客服','Contact Support')}</a></p>
          </div>
        </details>
      </div>`);
  }

  function cta(t,state) {
    const done=state.count===3, left=3-state.count;
    const first=!state.role
      ? `<h3 class="tm-h3">${t('从你最自在的那个动作开始吧。','Start with a movement that feels like you.')}</h3><p class="tm-text">${t('活动期间下单即报名。收货后选好器材，上传第一段视频，最迟 2 月 28 日。','Ordering during the campaign is your entry. When your order arrives, pick your gear and upload your first clip by February 28.')}</p>`
      : done
        ? `<h3 class="tm-h3">${t('挑战完成','Quest Complete')}</h3><p class="tm-text">${t('三段视频都已接收。完赛礼和故事奖按活动规则发放。','All three clips are in. See the campaign rules for details on finisher gifts and story prizes.')}</p>`
        : `<h3 class="tm-h3">${t('很高兴你又回来了。','Welcome back.')}</h3><p class="tm-text">${t(`接下来还有 ${left} 段，按自己的节奏拍。每上传成功一段，自动记一次打卡。`,`You have ${left} clip${left===1?'':'s'} to go. Film at your own pace. Each successful upload counts as one check-in.`)}</p>`;
    const main=challengeButton(t,state);
    return `<section class="tm-sec tm-sec-cta" id="join" tabindex="-1" aria-labelledby="join-title"><div class="tq-wrap">
      <h2 class="tm-h2" id="join-title">${t('新年，新习惯。','New Year. New Routine.')}</h2>
      <div class="tm-paths">
        <div class="tm-path">${first}<div class="tm-path-actions">${main}<a class="tq-link" href="${IG}" target="_blank" rel="noopener noreferrer">${t('关注 @merachfit','Follow @merachfit')}${icon('arrow',16)}</a></div></div>
        <div class="tm-path"><h3 class="tm-h3">${t('活动设备','Participating Gear')}</h3><p class="tm-text">${t('1 月 1–31 日在美国、加拿大或澳大利亚官网选购指定产品。','Order from January 1 to 31 on the MERACH website in the US, Canada, or Australia.')}</p>
          <div class="tm-path-actions">${jump(t('浏览麦瑞克设备','Explore MERACH Gear'),'machines','tq-btn tq-ghost')}</div></div>
      </div>
    </div></section>`;
  }

  function render(language,state) {
    const t=(zh,en)=>language==='en'?en:zh;
    return `<div class="tm">${prizes(t)}${how(t,state)}${clips(t)}${QuestUGC.render({lang:language})}${machines(t)}${dates(t)}${faq(t)}${cta(t,state)}</div>`;
  }
  function nav(language) {
    const t=(zh,en)=>language==='en'?en:zh;
    return `<nav class="tq-nav" aria-label="${t('页面导航','Page sections')}">${[['prizes',t('奖品','Prizes')],['how',t('怎么参与','How It Works')],['showcase',t('拍摄参考','Filming tips')],['machines',t('活动设备','Gear')],['dates',t('赛程','Dates')],['faq',t('常见问题','FAQ')]].map(([id,label])=>`<button type="button" data-action="jump" data-target="${id}">${label}</button>`).join('')}</nav>`;
  }
  function footer(language) {
    const t=(zh,en)=>language==='en'?en:zh;
    return `<div class="tq-wrap tq-footer-inner"><img src="assets/merach.png" alt="MERACH" width="104" height="14">
      <ul>
        <li><a href="${IG}" target="_blank" rel="noopener noreferrer">${t('官方 Instagram（@merachfit）','@merachfit On Instagram')}</a></li>
        <li><button type="button" data-action="jump" data-target="faq">${t('常见问题','FAQ')}</button></li>
        <li><button type="button" data-action="rules">${t('活动规则（草案）','Official Rules (Draft)')}</button></li>
        <li><a href="${CONTACT}" target="_blank" rel="noopener noreferrer">${t('联系客服','Contact')}</a></li>
      </ul></div>`;
  }

  globalThis.ThreeQuestModules = Object.freeze({render,nav,footer,machines,challengeAction,challengeButton});
})();
