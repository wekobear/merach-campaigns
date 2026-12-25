(() => {
  const root = document.getElementById('community');

  // Same sample films as the campaign's leaderboard/preview.ts. Never submit votes.
  const clips = [
    { id: 'run', title: 'A mile after work', author: 'mia.moves', likes: 1284,
      date: 'Jan 12, 2027', equipment: 'Treadmill', collection: 'treadmills', cover: '../assets/ranking/rank-run.webp',
      film: '996a2943315744d1be6dce9f3e5b2b93.HD-1080p-2.5Mbps-84616398' },
    { id: 'row', title: 'Morning rows', author: 'leo.row', likes: 985,
      date: 'Jan 10, 2027', equipment: 'Rowing Machine', collection: 'rowing-machines', cover: '../assets/ranking/rank-row.webp',
      film: 'a6e40c7b865a41628f7058a46e82e20d.HD-1080p-2.5Mbps-84616660' },
    { id: 'ride', title: 'Living room ride', author: 'anna.fit', likes: 853,
      date: 'Jan 14, 2027', equipment: 'Indoor Cycling Bike', collection: 'indoor-cycling-bikes', cover: '../assets/ranking/rank-ride.webp',
      film: 'd1deb5b226064e7e80e15a24e65a3708.HD-1080p-2.5Mbps-85951559' },
    { id: 'walk', title: 'Lunch break walk', author: 'noah.walk', likes: 716,
      date: 'Jan 15, 2027', equipment: 'Walking Pad', collection: 'walking-pad', cover: '../assets/ranking/rank-walk.webp',
      film: '5ec23aef17f24d88a32d790be32c5438.HD-1080p-7.2Mbps-84517941' },
    { id: 'hill', title: 'Weekend climb', author: 'kai.ride', likes: 692,
      date: 'Jan 16, 2027', equipment: 'Indoor Cycling Bike', collection: 'indoor-cycling-bikes', cover: 'assets/board/hill.jpg',
      film: 'a846309a16c84e5ba0ce938998de80b8.HD-1080p-2.5Mbps-85951558' },
    { id: 'sprint', title: 'Ten-minute row', author: 'zoe.row', likes: 581,
      date: 'Jan 17, 2027', equipment: 'Air Rower', collection: 'rowing-machines', cover: 'assets/board/sprint.jpg',
      film: 'b4c315e99630489a8d0ad1ba4d490f04.HD-1080p-2.5Mbps-84617915' },
    { id: 'steps', title: 'After-dinner walk', author: 'nico.steps', likes: 462,
      date: 'Jan 15, 2027', equipment: 'Walking Pad', collection: 'walking-pad', cover: 'assets/board/steps.jpg',
      film: 'da9e648feb174c38bad92a43d51ce2a0.HD-1080p-7.2Mbps-84517942' },
    { id: 'pace', title: 'Keeping pace', author: 'lily.runs', likes: 395,
      date: 'Jan 18, 2027', equipment: 'Indoor Cycling Bike', collection: 'indoor-cycling-bikes', cover: 'assets/board/pace.jpg',
      film: '29548745adfc4eec8275f314ab46a6c5.HD-1080p-2.5Mbps-84616088' }
  ];
  // Keep example reactions independent of contest likes even when the film is shared.
  // Likes and dates are sample data. Durations come from the video metadata.
  const examples = [
    ['run', 58, '01:00'], ['row', 32, '00:41'], ['ride', 46, '00:27'],
    ['walk', 27, '00:04'], ['hill', 33, '00:21'], ['sprint', 21, '01:17'],
    ['pace', 39, '00:43']
  ].map(([id, likes, duration]) => ({
    ...clips.find(clip => clip.id === id), id: 'example-' + id, sourceId: id, likes, duration
  }));
  const entries = new Map([...clips, ...examples].map(clip => [clip.id, clip]));
  let updateBoard, updateExamples;
  const storageKey = 'merach.na.2027.sampleLikes';
  let likes = new Set(['row']);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) likes = new Set(saved.filter(id => entries.has(id)));
  } catch { /* Private browsing can disable storage. */ }

  function rank(number) {
    return `<span class="wv-rank" data-rank="${number}">${number}<span aria-hidden="true">★<i>★</i>★</span></span>`;
  }

  function count(clip) {
    return (clip.likes + Number(likes.has(clip.id))).toLocaleString('en-US');
  }

  function boardEntries(items) {
    return items.map(clip => ({ ...clip, liked: likes.has(clip.id), count: count(clip) }));
  }

  function likeButton(clip) {
    return `<button type="button" class="wv-like" data-like="${clip.id}" aria-pressed="${likes.has(clip.id)}"
      aria-label="Like ${clip.title}"><span aria-live="polite">${count(clip)}</span></button>`;
  }

  function toggleLike(id) {
    if (likes.has(id)) likes.delete(id);
    else likes.add(id);
    root.querySelectorAll(`[data-like="${id}"]`).forEach(button => {
      button.setAttribute('aria-pressed', likes.has(id));
      button.firstElementChild.textContent = count(entries.get(id));
    });
    if (entries.get(id).sourceId) updateExamples(boardEntries(examples));
    else updateBoard?.(boardEntries(clips));
    try { localStorage.setItem(storageKey, JSON.stringify([...likes])); } catch { /* Keep the in-memory state. */ }
  }

  function byline(clip) {
    return `<span class="wv-meta"><strong>${clip.title}</strong><span>@${clip.author}</span></span>`;
  }

  function dialog(id) {
    return `<dialog class="wv-modal" id="${id}" aria-labelledby="${id}-title">
      <button class="wv-close" type="button" aria-label="Close" autofocus>×</button>
      <div class="wv-sheet"></div>
    </dialog>`;
  }

  root.setAttribute('aria-labelledby', 'wv-heading');
  root.innerHTML = `
    <h2 id="wv-heading">Workout Videos</h2>
    <div class="wv-tabs" role="tablist" aria-label="Workout videos">
      <button type="button" role="tab" id="wv-liked" aria-controls="wv-panel">Most liked</button>
      <button type="button" role="tab" id="wv-examples" aria-controls="wv-panel">Filming examples</button>
    </div>
    <div id="wv-panel" role="tabpanel">
      <p class="wv-hint"></p>
      <div class="wv-pair">
        <div class="wv-feature">
          <button type="button" data-clip="run" aria-haspopup="dialog">
            <span class="wv-blur"></span><span class="wv-photo"></span><span class="wv-shade"></span>
            ${rank(1)}
            ${byline(clips[0])}<span class="wv-play"></span>
          </button>
          ${likeButton(clips[0])}
        </div>
        <ol class="wv-list" start="2">
          ${clips.slice(1, 4).map((clip, i) => `
            <li>
              <button type="button" data-clip="${clip.id}" aria-haspopup="dialog">
                ${rank(i + 2)}<span class="wv-thumb"><img src="assets/f9a6bc86f3dc7f2d.png" alt=""></span>${byline(clip)}
              </button>
              ${likeButton(clip)}
            </li>`).join('')}
        </ol>
      </div>
      <div class="wv-expand">
        <section id="wv-board" aria-label="Full leaderboard" tabindex="-1" hidden></section>
        <button class="wv-full" type="button" aria-expanded="false" aria-controls="wv-board">View full leaderboard</button>
      </div>
      <section id="wv-gallery" aria-label="Creator spotlight" hidden></section>
    </div>
    ${dialog('wv-preview')}`;

  const panel = root.querySelector('#wv-panel');
  const expansion = panel.querySelector('.wv-expand');
  const gallery = root.querySelector('#wv-gallery');
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const board = root.querySelector('#wv-board');
  const full = root.querySelector('.wv-full');
  const preview = root.querySelector('#wv-preview');

  function selectTab(active) {
    tabs.forEach(tab => {
      tab.setAttribute('aria-selected', tab === active);
      tab.tabIndex = tab === active ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', active.id);
    const showingExamples = active.id === 'wv-examples';
    panel.querySelector('.wv-hint').textContent = showingExamples
      ? 'See how creators film their workouts. Examples are not ranked.'
      : 'Ranked by likes. Judges pick winners.';
    panel.querySelector('.wv-pair').hidden = showingExamples;
    expansion.hidden = showingExamples;
    gallery.hidden = !showingExamples;
    if (showingExamples) {
      setExpanded(false);
      if (!updateExamples) updateExamples = mountCards(gallery, examples, 'examples');
    }
  }
  tabs.forEach(tab => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const target = event.key.startsWith('Arrow') ? tabs.find(other => other !== tab)
        : event.key === 'Home' ? tabs[0] : tabs.at(-1);
      selectTab(target);
      target.focus();
    });
  });
  function mountCards(host, items, layout) {
    return MerachBoard.mount(host, boardEntries(items), {
      play: (id, autoplay) => showPreview(entries.get(id), true, autoplay),
      toggle: toggleLike
    }, layout);
  }

  function setExpanded(expanded) {
    board.hidden = !expanded;
    full.setAttribute('aria-expanded', expanded);
    full.textContent = expanded ? 'Show less' : 'View full leaderboard';
    if (expanded && !updateBoard) {
      updateBoard = mountCards(board, clips, 'leaderboard');
    }
    if (expanded) {
      if (full.matches(':focus-visible')) board.focus({ preventScroll: true });
      expansion.scrollIntoView({ block: 'nearest' });
    }
  }
  full.addEventListener('click', () => setExpanded(board.hidden));
  function openLinkedTab() {
    if (location.hash === '#wv-examples') selectTab(tabs[1]);
    if (location.hash === '#wv-liked' || location.hash === '#wv-board') selectTab(tabs[0]);
    if (location.hash === '#wv-board') setExpanded(true);
  }
  selectTab(tabs[0]);
  window.addEventListener('hashchange', openLinkedTab);
  openLinkedTab();

  function showPreview(clip, fromBoard = false, autoplay = false) {
    const example = Boolean(clip.sourceId);
    const cover = fromBoard ? clip.cover : 'assets/f9a6bc86f3dc7f2d.png';
    const sheet = preview.querySelector('.wv-sheet');
    sheet.innerHTML = `
      <h3 id="wv-preview-title">${clip.title}</h3>
      <p>Preview · Sample workout for this equipment</p>
      <div class="wv-player">
        <button type="button" aria-label="Play sample video" title="Play sample video"></button>
        <video playsinline controls poster="${cover}" hidden></video>
      </div>
      <div class="wv-credit">@${clip.author}${example ? '' : likeButton(clip)}</div>`;
    const video = sheet.querySelector('video');
    const poster = sheet.querySelector('.wv-player button');
    poster.style.setProperty('--wv-preview', `url("${cover}")`);
    function startVideo() {
      video.src = `https://merachfit.com/cdn/shop/videos/c/vp/${clip.film.split('.')[0]}/${clip.film}.mp4?v=0`;
      video.hidden = false;
      poster.hidden = true;
      video.focus();
      video.play().catch(() => {
        if (!video.isConnected) return;
        video.hidden = true;
        poster.hidden = false;
        poster.textContent = 'Video unavailable. Tap to retry.';
        poster.focus();
      });
    }
    poster.addEventListener('click', startVideo);
    preview.showModal();
    if (autoplay) startVideo();
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.like) toggleLike(button.dataset.like);
    if (button.dataset.clip) showPreview(entries.get(button.dataset.clip));
    if (button.matches('.wv-close')) button.closest('dialog').close();
  });

  preview.addEventListener('click', event => {
    if (event.target === preview) preview.close();
  });
  preview.addEventListener('close', () => {
    if (preview.open) return;
    const video = preview.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    preview.querySelector('.wv-sheet').replaceChildren();
  });
})();
