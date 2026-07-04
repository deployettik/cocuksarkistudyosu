const $ = (s) => document.querySelector(s);
const form = $('#form');
const go = $('#go');
const logEl = $('#log');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  start();
});

function start() {
  resetUI();
  go.disabled = true;
  const q = new URLSearchParams({
    theme: $('#theme').value || 'hayvanlar',
    age: $('#age').value,
    lang: $('#lang').value,
    style: $('#style').value,
  });
  const es = new EventSource('/api/generate?' + q.toString());
  es.onmessage = (ev) => handle(JSON.parse(ev.data), es);
  es.onerror = () => { es.close(); go.disabled = false; };
}

function handle(m, es) {
  if (m.type === 'stage') {
    setStage(m.id, m.status);
    if (m.status === 'done' && m.id === 'concept') renderConcept(m.data);
    if (m.status === 'done' && m.id === 'visuals') renderThumbs(m.data.thumbs);
  } else if (m.type === 'log') {
    addLog(m.msg);
  } else if (m.type === 'done') {
    showVideo(m.videoUrl);
    es.close();
    go.disabled = false;
  } else if (m.type === 'error') {
    addLog('❌ HATA: ' + m.msg);
    es.close();
    go.disabled = false;
  }
}

function resetUI() {
  document.querySelectorAll('.stage').forEach((s) => s.classList.remove('running', 'done'));
  $('#lyrics').innerHTML = '';
  $('#thumbs').innerHTML = '';
  $('#song-title').textContent = 'Şarkı';
  $('#video-box').innerHTML = '<span class="placeholder">Üretiliyor...</span>';
  $('#download').classList.add('hidden');
  logEl.textContent = '';
}

function setStage(id, status) {
  const el = document.querySelector(`.stage[data-id="${id}"]`);
  if (!el) return;
  el.classList.remove('running', 'done');
  el.classList.add(status === 'done' ? 'done' : 'running');
}

function renderConcept(c) {
  $('#song-title').textContent = '🎶 ' + (c.title || 'Şarkı');
  $('#lyrics').innerHTML = (c.lyrics || []).map((l) => `<li>${escapeHtml(l)}</li>`).join('');
}

function renderThumbs(thumbs) {
  $('#thumbs').innerHTML = (thumbs || []).map((src) => `<img src="${src}" alt="sahne" />`).join('');
}

function showVideo(url) {
  $('#video-box').innerHTML = `<video src="${url}" controls autoplay muted playsinline></video>`;
  const dl = $('#download');
  dl.href = url;
  dl.classList.remove('hidden');
  addLog('✅ Video hazır: ' + url);
}

function addLog(msg) {
  logEl.textContent += msg + '\n';
  logEl.scrollTop = logEl.scrollHeight;
}

function escapeHtml(s = '') {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
