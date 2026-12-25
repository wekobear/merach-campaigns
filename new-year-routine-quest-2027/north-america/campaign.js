(() => {
  const menus = document.querySelectorAll('.store details');
  function closeMenus(event) {
    for (const menu of menus) {
      if (!menu.contains(event.target)) menu.open = false;
    }
  }
  document.addEventListener('click', closeMenus);
  document.addEventListener('focusin', closeMenus);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const menu of menus) {
      if (menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    }
  });

  // Both artboards repeat the W60 Plus four times. On mobile the pager
  // shows three positions at once, with the starting position on the right.
  const track = document.querySelector('.gear');
  const pager = document.querySelector('.pager');
  const mobile = matchMedia('(max-width: 767px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const template = track.firstElementChild;
  for (let i = 1; i < 4; i++) track.append(template.cloneNode(true));

  const cards = Array.from(track.children);
  function offset(index) {
    return Math.min(cards[index].offsetLeft - cards[0].offsetLeft, track.scrollWidth - track.clientWidth);
  }
  const dots = cards.map((card, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.ariaLabel = 'Show product ' + (index + 1);
    button.onclick = () => track.scrollTo({ left: offset(index), behavior: reduced.matches ? 'instant' : 'smooth' });
    pager.append(button);
    return button;
  });
  function syncPager() {
    if (!mobile.matches) return;
    const stops = [...new Set(cards.map((_, i) => offset(i)))];
    const closest = stops.reduce((a, b) => Math.abs(a - track.scrollLeft) < Math.abs(b - track.scrollLeft) ? a : b);
    const first = Math.max(0, Math.min(stops.length - 3, stops.indexOf(closest) - 1));
    dots.forEach((dot, i) => {
      dot.hidden = i < first || i >= Math.min(stops.length, first + 3);
      dot.setAttribute('aria-current', stops[i] === closest ? 'true' : 'false');
    });
  }
  track.addEventListener('scroll', syncPager, { passive: true });
  new ResizeObserver(syncPager).observe(track);
  syncPager();

  const form = document.querySelector('#entry-form');
  const { clip, email, order, country, collaboration } = form.elements;
  const preview = document.querySelector('#preview');
  const feedback = document.querySelector('#feedback');
  const filename = document.querySelector('#filename');
  const mime = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
  const isLocal = ['127.0.0.1', 'localhost'].includes(location.hostname);
  let previewUrl;
  let sending = false;

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    preview.hidden = true;
    preview.removeAttribute('src');
    preview.load();
    filename.textContent = '';
  }
  form.oninput = () => { feedback.textContent = ''; };
  clip.onchange = () => {
    clearPreview();
    clip.setCustomValidity('');
    const file = clip.files[0];
    if (!file) return;
    filename.textContent = file.name;
    if (!file.size || file.size > 200 * 1024 * 1024 || !/\.(mp4|mov|m4v|webm)$/i.test(file.name)) {
      clip.setCustomValidity('Choose a non-empty MP4, MOV, M4V or WebM video up to 200 MB.');
      clip.reportValidity();
      return;
    }
    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
    preview.hidden = false;
  };

  // Use the same single-entry protocol as plan2.js. Keep files on the local preview server.
  form.onsubmit = async event => {
    event.preventDefault();
    if (sending) return;
    feedback.className = '';
    if (!isLocal) {
      feedback.textContent = 'Preview only. Start the local MERACH preview server to test submission. No file was uploaded.';
      return;
    }
    const file = clip.files[0];
    const entry = {
      email: email.value.trim(), order: order.value.trim(),
      country: country.value, collaboration: collaboration.checked,
    };
    sending = true;
    for (const control of form.elements) control.disabled = true;
    feedback.textContent = 'Saving to the local preview server…';
    preview.pause();
    try {
      const client = localStorage.getItem('merach-na-entry-id') || crypto.randomUUID();
      localStorage.setItem('merach-na-entry-id', client);
      const response = await fetch('../__routine/single-entry', {
        method: 'POST',
        headers: {
          'X-Entry-ID': client,
          'X-Entry-Details': encodeURIComponent(JSON.stringify(entry)),
          'Content-Type': mime[file.name.split('.').pop().toLowerCase()],
        },
        body: file,
      });
      const result = await response.json();
      if (!response.ok || !result.receipt) throw new Error(result.error);
      clearPreview();
      form.reset();
      feedback.textContent = response.status === 201
        ? 'Video saved locally. This preview does not enter the campaign.'
        : 'This order already has a local submission. The original file was kept.';
    } catch (error) {
      feedback.className = 'error';
      const messages = {
        invalid_entry: 'Check the order email, number and country.',
        invalid_video: 'The file could not be read as a video. Choose a different file.',
        order_already_entered: 'This order already has a submission.',
        upload_in_progress: 'A submission for this order is still in progress.',
      };
      feedback.textContent = messages[error.message] || 'Could not confirm the upload. Check the local preview server and try again.';
    } finally {
      sending = false;
      for (const control of form.elements) control.disabled = false;
      feedback.scrollIntoView({ block: 'nearest' });
    }
  };
})();
