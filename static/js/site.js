const $ = sel => document.querySelector(sel);
const all = sel => [...document.querySelectorAll(sel)];
const base = document.body.dataset.base;
const current = document.documentElement;
$('#theme').onclick = () => {
  const next = current.dataset.theme === 'dark' ? 'light' : 'dark';
  current.dataset.theme = next;
  try { localStorage.setItem('theme',next); } catch {}
};
$('#menu').onclick = e => {
  const open = $('#nav').classList.toggle('visible');
  e.currentTarget.setAttribute('aria-expanded',open);
};
all('[data-about]').forEach(el => el.onclick = e => {
  e.preventDefault();
  $('#about').showModal();
});
all('[data-close]').forEach(btn => btn.onclick = () => btn.closest('dialog').close());
all('dialog').forEach(d => d.onclick = e => {
  if (e.target === d && !d.matches(':hover')) d.close();
});
const press = (sel,btn) => all(sel).forEach(x=>x.setAttribute('aria-pressed',x===btn));
const cards = all('#cards .card');
const featured = $('.feature h1 a')?.href;
function filter(btn) {
  const category = btn.dataset.filter;
  press('[data-filter]',btn);
  for (const el of cards) {
    el.hidden = category ? el.dataset.category !== category :
      cards.length > 1 && el.querySelector('a').href === featured;
  }
  $('.empty').hidden = cards.some(el=>!el.hidden);
}
if ($('#cards')) {
  filter($('[data-filter]'));
  all('[data-filter]').forEach(btn=>btn.onclick=()=>filter(btn));
  all('[data-view]').forEach(btn=>btn.onclick=()=>{
    press('[data-view]',btn);
    $('#cards').classList.toggle('list',btn.dataset.view==='list');
  });
}
let index;
const results = $('#results'), query = $('#query');
function normal(str) { return str.normalize('NFKC').toLowerCase(); }
function show() {
  if (!index) return;
  const keys = normal(query.value.trim()).split(/\s+/);
  const matches = index.filter(p=>keys.every(k=>p.text.includes(k)));
  results.replaceChildren();
  if (!matches.length) results.textContent = '沒有符合的文章，請試試其他關鍵字。';
  for (const p of matches) {
    const a = document.createElement('a'), note = document.createElement('small');
    a.href = p.url;
    a.textContent = p.title;
    const pos = normal(p.body).indexOf(keys[0]);
    note.textContent = pos >= 0 && keys[0] ? p.body.slice(Math.max(pos-15,0),pos+60) : p.summary;
    a.append(note);
    results.append(a);
  }
}
async function search() {
  $('#finder').showModal();
  query.focus();
  if (!index) {
    results.textContent = '載入中…';
    try {
      const res = await fetch(base+'index.json');
      if (!res.ok) throw Error();
      index = (await res.json()).map(p=>({...p,text:normal([p.title,p.body,p.summary,...p.tags,p.category].join(' '))}));
    } catch { results.textContent = '搜尋索引無法載入，請檢查網路後重試。'; return; }
  }
  show();
}
$('#search').onclick = search;
query.oninput = show;
query.onkeydown = e => { if (e.key==='Enter') results.querySelector('a')?.click(); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#nav').classList.contains('visible')) $('#menu').click();
  if (e.key==='/' && !e.ctrlKey && !e.metaKey && !$('dialog[open]')) { e.preventDefault(); search(); }
});
if ($('.mermaid')) {
  const lib = document.createElement('script');
  lib.src = base+'js/mermaid.min.js';
  lib.onload = async () => {
    mermaid.initialize({ startOnLoad:false,securityLevel:'strict',theme:'neutral',flowchart:{htmlLabels:false} });
    await mermaid.run({querySelector:'.mermaid'});
  };
  document.head.append(lib);
}
