(function (root) {
  'use strict';
  const memory = new Map();
  const products = {
    strider:['健走机','Walking pad'], rider:['动感单车','Exercise bike'],
    voyager:['划船机','Rowing machine'], pacer:['跑步机','Treadmill'],
    other:['其他 MERACH 器材','Other MERACH equipment']
  };
  const prompts = {
    1:['拍第一次开始运动的样子。让人和器材一起入镜，再用一句话讲为什么开始。','Film your first workout with you and the equipment in the frame. Say why you are starting.'],
    10:['拍一个现在变顺手的动作。让观众看到你实际怎么使用器材。','Show one movement that feels easier now, including how you use the equipment.'],
    21:['用一段实拍回顾坚持后的变化，说说你想保留哪个习惯。','Show a real workout, describe what changed and name the habit you’ll keep.'],
    general:['拍一段自己实际使用 MERACH 器材的画面。建议竖拍 10–30 秒，同时拍到人和器材。','Film yourself using your MERACH equipment. Aim for 10–30 seconds in portrait with both you and the equipment visible.']
  };
  const dbName='merach-quest-video-drafts-v1';
  const storeName='video-drafts';
  const dbOpen=() => new Promise((resolve,reject)=>{
    if(!root.indexedDB){reject(new Error('Storage unavailable'));return;}
    const req=root.indexedDB.open(dbName,1);
    req.onupgradeneeded=()=>req.result.createObjectStore(storeName);
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(new Error('Storage blocked'));
  });
  async function dbRun(mode,operation) {
    const db=await dbOpen();
    try {
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(storeName,mode);
        const rq=operation(tx.objectStore(storeName));
        tx.oncomplete=()=>resolve(rq.result);
        tx.onabort=tx.onerror=()=>reject(tx.error);
      });
    } finally { db.close(); }
  }

  function linkOK(input) {
    try {
      const url=new URL(input.trim());
      if(url.protocol!=='https:'||url.username||url.password||url.port||!['www.instagram.com','instagram.com'].includes(url.hostname))return null;
      if(!/^\/(?:[\w.]+\/)?(?:reel|p)\/[\w-]+\/?$/i.test(url.pathname))return null;
      return 'https://www.instagram.com'+url.pathname;
    } catch {return null;}
  }
  function markup({lang,day}) {
    const t=(zh,en)=>lang==='zh'?zh:en;
    const prompt=prompts[day] || prompts.general;
    return `<div class="submission" id="video-submission">
      <div class="submission-brief"><p class="micro">${prompts[day]?t(`第 ${day} 天 · 拍摄提示`,`DAY ${day} / FILMING PROMPT`):t('拍摄提示','FILMING PROMPT')}</p><p>${t(...prompt)}</p></div>
      <form id="video-draft-form" novalidate>
        <label for="video-product">${t('你在用什么器材？','Which equipment are you using?')}</label>
        <select id="video-product" name="product" required aria-describedby="video-error"><option value="">${t('请选择器材','Choose your equipment')}</option>${Object.entries(products).map(([key,p])=>`<option value="${key}">${t(...p)}</option>`).join('')}</select>
        <fieldset class="submission-source"><legend>${t('视频来源','Video source')}</legend>
          <label><input type="radio" name="video-source" value="file" checked> <span>${t('本机视频','Video file')}</span></label>
          <label><input type="radio" name="video-source" value="link"> <span>${t('Instagram 链接','Instagram link')}</span></label>
        </fieldset>
        <div class="submission-field" id="video-file-field">
          <label for="video-file">${t('选择运动实拍视频','Choose your workout video')}</label>
          <input type="file" id="video-file" accept="video/*,.mov,.m4v,.mp4,.webm" aria-describedby="video-error">
          <p class="submission-file-name small" id="video-file-name" hidden></p>
          <video id="video-preview" controls preload="metadata" playsinline hidden></video>
          <p class="small" id="video-preview-fallback" hidden>${t('浏览器暂时无法播放此格式，仍可保存原视频草稿。','This browser could not play the format. You can still save the source video in your draft.')}</p>
        </div>
        <div class="submission-field" id="video-link-field" hidden>
          <label for="video-link">${t('公开的 Reel 或帖子视频链接','Public Reel or video post link')}</label>
          <input type="url" id="video-link" inputmode="url" autocomplete="off" placeholder="https://www.instagram.com/reel/..." aria-describedby="video-error">
        </div>
        <label class="submission-permission"><input id="video-permission" type="checkbox"> <span>${t('将来提交审核时，我愿意让这段视频参与活动精选。','If I later submit this clip for review, I’d like it considered for the showcase.')}</span></label>
        <p class="submission-error" id="video-error" role="alert" hidden></p>
        <button type="submit" class="btn primary" id="video-save">${t('保存本机视频草稿','Save video draft on this device')}</button>
        <p class="small submission-scope">${t('这一步只保存草稿，不会上传、送审或公开。','This saves a draft only. It won’t upload, submit or publish anything.')}</p>
        <p class="submission-status" id="video-status" role="status" hidden></p>
      </form>
    </div>`;
  }

  function mount(el,{lang,day,role}) {
    const t=(zh,en)=>lang==='zh'?zh:en;
    const key=prompts[day]?`day-${day}`:'general';
    const find=id=>el.querySelector('#'+id);
    const form=find('video-draft-form'), product=find('video-product'), fileInput=find('video-file');
    const preview=find('video-preview'), name=find('video-file-name'), urlIn=find('video-link');
    const message=find('video-error'), status=find('video-status'), save=find('video-save');
    let selectedFile=null, activeUrl=null, changed=false, active=true;
    const putError=(text,input)=>{
      [...form.querySelectorAll('[aria-invalid]')].forEach(x=>x.removeAttribute('aria-invalid'));
      message.textContent=text;
      message.hidden=!text;
      if(input){ input.setAttribute('aria-invalid','true'); input.focus(); }
    };
    const putStatus=(text)=>{status.textContent=text;status.hidden=!text;};
    const source=()=>form.elements['video-source'].value;
    function toggleSource(){
      find('video-file-field').hidden=source()!=='file';
      find('video-link-field').hidden=source()!=='link';
      if(source()==='link')preview.pause();
    }
    function clearMedia(){
      preview.pause();
      preview.removeAttribute('src');
      if(activeUrl)URL.revokeObjectURL(activeUrl);
      activeUrl=null;
    }
    function loadFile(file){
      clearMedia();
      find('video-preview-fallback').hidden=true;
      selectedFile=file;
      name.textContent=file?.name||'';
      name.hidden=!file;
      preview.hidden=!file;
      if(file){activeUrl=URL.createObjectURL(file);preview.src=activeUrl;}
    }
    const closing=()=>{
      active=false;
      clearMedia();
    };
    el.closest('dialog')?.addEventListener('close',closing,{once:true});
    if(Object.hasOwn(products,role)) product.value=role;
    preview.addEventListener('error',()=>{if(activeUrl&&selectedFile)find('video-preview-fallback').hidden=false;});
    form.addEventListener('input',()=>{changed=true;putStatus('');putError('');});
    form.addEventListener('change',e=>{
      if(e.target.name==='video-source') toggleSource();
      if(e.target!==fileInput)return;
      const file=fileInput.files[0];
      if(!file)return;
      if(!file.size || !(file.type.startsWith('video/')||(!file.type&&/\.(mp4|mov|m4v|webm)$/i.test(file.name)))) {
        fileInput.value='';
        loadFile(null);
        putError(t('请选择一个可读取的视频文件。','Choose a readable video file.'),fileInput);
        return;
      }
      loadFile(file);
    });
    form.addEventListener('submit',async e=>{
      e.preventDefault(); putError(''); putStatus('');
      if(!Object.hasOwn(products,product.value)){putError(t('请选择你使用的器材。','Choose your equipment.'),product);return;}
      const kind=source(), link=kind==='link'?linkOK(urlIn.value):null;
      if(kind==='file'&&!selectedFile){putError(t('请先选择视频。','Choose a video file.'),fileInput);return;}
      if(kind==='link'&&!link){putError(t('请粘贴有效的 Instagram Reel 或帖子链接。','Paste a valid Instagram Reel or post URL.'),urlIn);return;}
      const data={product:product.value,kind,link,file:kind==='file'?selectedFile:null,showcase:find('video-permission').checked};
      save.disabled=true;
      memory.set(key,data);
      let persisted=false;
      try { await dbRun('readwrite',store=>store.put(data,key));persisted=true; } catch {}
      if(!active)return;
      save.disabled=false;
      putStatus(persisted?t('草稿已保存在此浏览器，未上传。','Draft saved in this browser. Nothing was uploaded.'):t('草稿暂留在此页面，刷新会清除。未上传。','Draft kept for this page session only. Nothing was uploaded.'));
    });

    (async()=>{
      let data=memory.get(key);
      if(!data)try{ data=await dbRun('readonly',store=>store.get(key)); }catch{}
      if(!data||!active||changed)return;
      if(Object.hasOwn(products,data.product))product.value=data.product;
      form.elements['video-source'].value=data.kind==='link'?'link':'file';
      if(data.kind==='link'&&linkOK(data.link||''))urlIn.value=data.link;
      if(data.kind==='file'&&data.file instanceof Blob)loadFile(data.file);
      find('video-permission').checked=!!data.showcase;
      toggleSource();
      putStatus(t('已恢复此设备上的草稿。','Draft restored for this device.'));
    })();
  }

  root.QuestSubmission=Object.freeze({markup,mount});
})(globalThis);
