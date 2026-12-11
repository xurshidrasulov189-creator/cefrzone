/* CEFR ZONE — Articles: 150 graded articles (B1, B2, C1 × 50) with a word list (Uzbek definitions), tap-to-translate words,
   read-aloud, exercises (comprehension, True/False/Not Given, gap fill, word matching), discussion questions and PDF.
   Loaded after reading/reading.js (uses RD, rdState, CSS pills); uses the main script's helpers (exported to window):
   app, T, esc, go, store, skel, ME, LANG. Progress is kept in the browser (store 'arDone'). */
const AR = { cache: {}, lvl: '', tp: '', q: '', E: null };
const AR_L = {
  b1: { n: 'B1', c: 'var(--b1)', d: ['Intermediate · 250–330 words', 'Oʻrta daraja · 250–330 soʻz'] },
  b2: { n: 'B2', c: 'var(--b2)', d: ['Upper-intermediate · 380–470 words', 'Oʻrtadan yuqori · 380–470 soʻz'] },
  c1: { n: 'C1', c: 'var(--c1)', d: ['Advanced · 500–620 words', 'Yuqori daraja · 500–620 soʻz'] },
};
const AR_FREE = 5;
const arPrem = () => !!RD.me?.premium;
const arNum = id => +id.split('-')[1];
const arLocked = id => arNum(id) > AR_FREE && !arPrem();
const arDone = () => store.get('arDone', {});
const arMin = n => Math.max(1, Math.round(n / 180));
const arTF = { T: 'True', F: 'False', NG: 'Not Given' };
function arStopTTS() { try { speechSynthesis.cancel() } catch (e) { } document.querySelectorAll('.arsay.on').forEach(b => b.classList.remove('on')) }

(function () {
  const css = `
.arhero{background:linear-gradient(160deg,color-mix(in srgb,#b45309 55%,var(--plum)) 0%,var(--plum) 62%,#1c0022 100%)}
.arlv{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0 4px}
.arlv button{flex:1;min-width:150px;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:12px 16px;border-radius:16px;text-align:left;border:2px solid var(--line)}
.arlv button b{font-size:22px}.arlv button.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.artp{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.artp button{padding:5px 12px;border-radius:99px;font-size:14px}.artp button.on{background:var(--plum);color:#fff;border-color:var(--plum)}
.arsr{width:100%;max-width:420px}
.argrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px;margin-top:8px}
.arc{display:flex;flex-direction:column;gap:6px;text-align:left;padding:14px 16px;position:relative}
.arc .ic{font-size:30px;line-height:1}.arc b{font-size:16.5px;line-height:1.3}.arc .meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:auto}
.arc.dn{border-color:color-mix(in srgb,var(--a2) 60%,transparent)}.arc.lk{opacity:.78}
.arc .no{position:absolute;top:12px;right:14px;font-weight:800;color:var(--mut);font-size:13px}
.arw{max-width:820px;margin:0 auto}
.artb{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:12px 0}
.artx{font-size:var(--afs,18px);line-height:1.75;font-family:Georgia,'Times New Roman',serif}
.artx p{margin:0 0 1em}
.artx mark.aw{background:color-mix(in srgb,var(--acc) 55%,transparent);color:inherit;border-radius:4px;padding:0 2px;cursor:pointer;border-bottom:2px dotted var(--plum)}
.arpop{position:absolute;z-index:30;max-width:300px;background:var(--plum);color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.3);font-size:15px;line-height:1.4}
.arpop b{color:var(--acc)}.arpop i{color:#e9dcef;font-size:13px}
.arwl{width:100%;border-collapse:collapse}.arwl td{padding:8px 6px;border-bottom:1px dashed var(--line);vertical-align:top}
.arwl td:first-child{font-weight:800;white-space:nowrap}.arwl .ps{color:var(--mut);font-size:13px;font-style:italic}.arwl .ex{display:block;color:var(--mut);font-size:14px;margin-top:3px}
.arex h3{margin:22px 0 6px}.arex .q{padding:10px 0;border-bottom:1px dashed var(--line)}
.arex .q>p{margin:0 0 6px;font-weight:600}
.arex label.op{display:flex;gap:8px;align-items:flex-start;padding:5px 8px;border-radius:10px;cursor:pointer;font-weight:400}
.arex label.op{margin:0;text-transform:none;letter-spacing:0;font-size:16px;color:var(--ink)}.arex label.op:hover{background:var(--soft)}.arex label.op input{margin-top:5px;width:auto;flex:none;min-height:0}.arex label.op span{flex:1}
.arex .q.ok,.arex .q.bad{border-left:4px solid var(--a2);padding-left:10px}.arex .q.bad{border-left-color:#e11d48}.arex label.ok{background:color-mix(in srgb,var(--a2) 28%,transparent)!important;font-weight:700}.arex label.bad{background:color-mix(in srgb,#e11d48 20%,transparent)!important}
.artfb{display:flex;gap:6px;flex-wrap:wrap}.artfb button{padding:5px 12px;font-size:14px}.artfb button.on{background:var(--plum);color:#fff;border-color:var(--plum)}
.arex select{width:auto;display:inline-block;max-width:100%;font:inherit;padding:4px 8px;border-radius:8px;margin:2px 4px;min-height:0}
.arex .ans{display:block;font-size:14px;color:var(--a2);font-weight:700;margin-top:4px}
.arbank{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px}.arbank span{background:var(--soft);border-radius:8px;padding:3px 10px;font-weight:700;font-size:14px}
.arsc{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:18px;padding:12px 16px}
.arsay.on{background:var(--acc);color:var(--acc-ink);border-color:var(--acc)}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

async function arLoad(lvl) {
  if (!AR.cache[lvl]) {
    const r = await fetch(`articles/${lvl}.json?v=1`, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    AR.cache[lvl] = (await r.json()).a;
  }
  return AR.cache[lvl];
}

/* regex for a word-list entry: every part matches its stem plus any ending */
function arStem(w) { w = w.toLowerCase(); for (const s of ['ies', 'ied', 'ing', 'ed', 'es', 's', 'ly', 'e', 'y']) if (w.length > 4 && w.endsWith(s)) return w.slice(0, -s.length); return w }
function arRx(word) {
  const skip = new Set(['sb', 'sth', 'something', 'someone']);
  const parts = word.toLowerCase().split(/[\s/()…]+/).filter(p => p && !skip.has(p));
  return parts.map(p => { if (p.length <= 4) return p.replace(/[^a-z'-]/g, '') + "[a-z]*"; const st = arStem(p); return st.replace(/[^a-z'-]/g, '') + "[a-z]*" }).join("[\\s-]+(?:[a-z']+\\s+)?");
}
function arMark(a) {
  const rx = a.w.map((w, i) => [i, arRx(w[0])]).sort((x, y) => y[1].length - x[1].length);
  const big = new RegExp(rx.map(([, r]) => `\\b(${r})`).join('|'), 'gi');
  const used = new Set();
  return a.p.map(p => esc(p).replace(big, (m, ...g) => { const k = g.slice(0, rx.length).findIndex(x => x !== undefined); const i = rx[k][0]; if (used.has(i)) return m; used.add(i); return `<mark class="aw" data-w="${i}">${m}</mark>` }));
}
function arExample(a, w) {
  const r = new RegExp('\\b' + arRx(w), 'i');
  for (const p of a.p) for (const s of p.match(/[^.!?]+[.!?]+["”']?/g) || [p]) if (r.test(s)) return s.trim();
  return '';
}
function arShuffle(arr, seed) { const a = arr.slice(); let x = seed || 7; for (let i = a.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor(x / 233280 * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
const arSeed = id => [...id].reduce((s, c) => s + c.charCodeAt(0) * 7, 3);

/* ---------- hub ---------- */
RV.articles = async function (lvl) {
  arStopTTS();
  if (AR_L[lvl]) { AR.lvl = lvl; store.set('arLvl', lvl) }
  lvl = AR.lvl || (AR.lvl = store.get('arLvl', 'b1'));
  app.innerHTML = skel(2) + skel(3);
  rdState().catch(() => { });
  let list; try { list = await arLoad(lvl) } catch (e) { app.innerHTML = `<div class="card"><p>${T('Could not load the articles', 'Maqolalarni yuklab boʻlmadi')}: ${esc(e.message)}</p><button data-go="home">←</button></div>`; return }
  await rdState().catch(() => { });
  const done = arDone(), me = ME(), prem = arPrem();
  const tps = [...new Set(list.map(a => a.tp))].sort();
  if (AR.tp && !tps.includes(AR.tp)) AR.tp = '';
  const readN = Object.keys(done).filter(k => k.startsWith(lvl)).length;
  const allRead = Object.keys(done).length;
  const status = prem ? `<span class="pill rprem">⭐ Premium</span><span style="flex:1;min-width:220px">${T('All 150 articles are open for you.', 'Barcha 150 ta maqola siz uchun ochiq.')}</span>`
    : `<span class="pill">${T('Free plan', 'Bepul tarif')}</span><span style="flex:1;min-width:220px">${T(`The first ${AR_FREE} articles of each level are free. Premium opens all 150 articles, exercises and PDFs.`, `Har bir darajaning dastlabki ${AR_FREE} ta maqolasi bepul. Premium barcha 150 ta maqola, mashqlar va PDF ni ochadi.`)}</span><button class="pri" data-go="${me ? 'premium' : 'account'}">⭐ ${me ? T('Get Premium', 'Premium olish') : T('Log in', 'Kirish')}</button>`;
  app.innerHTML = `<section class="rhero arhero"><div class="in"><h1>📰 <span>${T('Articles', 'Maqolalar')}</span></h1>
   <p>${T('Interesting articles written for B1, B2 and C1 learners. Tap a yellow word to see its meaning in Uzbek, listen to the text, learn the word list and check yourself with exercises.', 'B1, B2 va C1 oʻquvchilari uchun yozilgan qiziqarli maqolalar. Sariq soʻzni bossangiz, oʻzbekcha maʼnosi chiqadi. Matnni tinglang, soʻzlar roʻyxatini oʻrganing va mashqlar bilan oʻzingizni tekshiring.')}</p>
   <div class="facts"><div><b>150</b>${T('articles', 'maqola')}</div><div><b>3</b>${T('levels', 'daraja')}</div><div><b>${allRead}</b>${T('done by you', 'siz ishlagan')}</div></div></div></section>
  <div class="rstat"><div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px">${status}</div></div>
  <div class="arlv">${Object.entries(AR_L).map(([k, L]) => `<button class="${k === lvl ? 'on' : ''}" style="--c:${L.c}" data-arl="${k}"><b>${L.n}</b><span class="note">${esc(T(...L.d))}</span></button>`).join('')}</div>
  <p class="note">${readN}/${list.length} ${T('articles done at this level', 'ta maqola shu darajada ishlangan')}</p>
  <input class="arsr" id="arQ" placeholder="🔎 ${T('Search a title or topic', 'Sarlavha yoki mavzu boʻyicha qidirish')}" value="${esc(AR.q)}">
  <div class="artp"><button data-tp="" class="${AR.tp ? '' : 'on'}">${T('All topics', 'Barcha mavzular')}</button>${tps.map(t => `<button data-tp="${esc(t)}" class="${AR.tp === t ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>
  <div class="argrid" id="arG"></div>`;
  const draw = () => {
    const q = AR.q.trim().toLowerCase();
    const L = list.filter(a => (!AR.tp || a.tp === AR.tp) && (!q || (a.t + ' ' + a.tp + ' ' + a.uz).toLowerCase().includes(q)));
    $('#arG').innerHTML = L.map(a => { const lk = arLocked(a.id), d = done[a.id]; return `<button class="card arc ${lk ? 'lk' : ''} ${d ? 'dn' : ''}" data-go="${lk ? 'premium' : 'article'}" data-id="${a.id}"><span class="no">#${arNum(a.id)}</span><span class="ic">${a.ic}</span><b>${esc(a.t)}</b><span class="note">${esc(a.tp)}</span><span class="meta"><span class="pill">${AR_L[lvl].n}</span><span class="pill">⏱ ${arMin(a.n)} ${T('min', 'daq')}</span>${lk ? '<span class="pill rprem">🔒 Premium</span>' : arNum(a.id) <= AR_FREE && !prem ? `<span class="pill rfree">${T('Free', 'Bepul')}</span>` : ''}${d ? `<span class="pill" style="background:color-mix(in srgb,var(--a2) 25%,transparent)">✅ ${d.s}/${d.n}</span>` : ''}</span></button>` }).join('') || `<p class="note">${T('Nothing found.', 'Hech narsa topilmadi.')}</p>`;
  };
  draw();
  app.querySelectorAll('[data-arl]').forEach(b => b.onclick = () => { AR.tp = ''; go('articles', b.dataset.arl) });
  app.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { AR.tp = b.dataset.tp; app.querySelectorAll('[data-tp]').forEach(x => x.classList.toggle('on', x === b)); draw() });
  $('#arQ').oninput = e => { AR.q = e.target.value; draw() };
};

/* ---------- one article ---------- */
RV.article = async function (id) {
  arStopTTS();
  const lvl = String(id || '').split('-')[0];
  if (!AR_L[lvl]) return go('articles');
  app.innerHTML = skel(4);
  let list; try { list = await arLoad(lvl) } catch (e) { app.innerHTML = `<div class="card"><p>${esc(e.message)}</p><button data-go="articles">← Articles</button></div>`; return }
  await rdState().catch(() => { });
  const i = list.findIndex(a => a.id === id), a = list[i];
  if (!a) return go('articles', lvl);
  if (arLocked(id)) return go('premium');
  const seed = arSeed(id), done = arDone()[id];
  const paras = arMark(a);
  const gapOpts = arShuffle(a.gap.map(g => g[1]), seed);
  const mw = arShuffle(a.w.map((w, k) => k), seed + 3).slice(0, 6);
  const mOpts = arShuffle(mw, seed + 5);
  const prev = list[i - 1], next = list[i + 1];
  const nav = (x, lab) => x ? `<button data-go="${arLocked(x.id) ? 'premium' : 'article'}" data-id="${x.id}">${lab}</button>` : '';
  app.innerHTML = `<div class="arw"><button data-go="articles" data-id="${lvl}">← Articles ${AR_L[lvl].n}</button>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 4px"><span class="pill" style="background:${AR_L[lvl].c};color:#fff">${AR_L[lvl].n}</span><span class="pill">${esc(a.tp)}</span><span class="pill">⏱ ${arMin(a.n)} ${T('min read', 'daqiqa')}</span><span class="pill">${a.n} ${T('words', 'soʻz')}</span>${done ? `<span class="pill">✅ ${done.s}/${done.n}</span>` : ''}</div>
  <h1 style="margin:6px 0 6px;line-height:1.2">${a.ic} ${esc(a.t)}</h1>
  <p class="note" style="font-size:16px;margin:0">🇺🇿 ${esc(a.uz)}</p>
  <div class="artb"><button class="arsay" id="arSay">🔊 ${T('Listen', 'Tinglash')}</button><button id="arFm">A−</button><button id="arFp">A+</button><button id="arHl">🖍 ${T('Words: on', 'Soʻzlar: yoniq')}</button><button id="arPdf">⬇ PDF</button></div>
  <div class="card artx" id="arTx">${paras.map(p => `<p>${p}</p>`).join('')}</div>
  <p class="note">💡 ${T('Tap a highlighted word to see its meaning.', 'Belgilangan soʻzni bossangiz, maʼnosi chiqadi.')}</p>
  <div class="card" style="margin-top:14px"><h2 style="margin:0 0 8px">📒 ${T('Word list', 'Soʻzlar roʻyxati')} <span class="note">(${a.w.length})</span></h2>
   <table class="arwl">${a.w.map(w => `<tr><td>${esc(w[0])}<br><span class="ps">${esc(w[1])}</span></td><td>${esc(w[2])}<span class="ex">“${esc(arExample(a, w[0]))}”</span></td><td><button class="arsay" data-say="${esc(w[0])}" aria-label="Listen" style="padding:4px 9px">🔊</button></td></tr>`).join('')}</table></div>
  <div class="card arex" id="arEx" style="margin-top:14px"><h2 style="margin:0">✏️ ${T('Exercises', 'Mashqlar')}</h2>
   <h3>1. ${T('Choose the correct answer', 'Toʻgʻri javobni tanlang')}</h3>
   ${a.mc.map((q, k) => `<div class="q" data-q="mc${k}"><p>${k + 1}. ${esc(q[0])}</p>${q[1].map((o, j) => `<label class="op" data-j="${j}"><input type="radio" name="mc${k}" value="${j}"><span><b>${'ABCD'[j]}</b> ${esc(o)}</span></label>`).join('')}</div>`).join('')}
   <h3>2. True / False / Not Given</h3><p class="note" style="margin:0">${T('Not Given = the article does not say.', 'Not Given = maqolada bu haqda aytilmagan.')}</p>
   ${a.tf.map((q, k) => `<div class="q" data-q="tf${k}"><p>${k + 1}. ${esc(q[0])}</p><div class="artfb">${['T', 'F', 'NG'].map(v => `<button data-tf="${k}" data-v="${v}">${arTF[v]}</button>`).join('')}</div></div>`).join('')}
   <h3>3. ${T('Complete the sentences with words from the list', 'Gaplarni roʻyxatdagi soʻzlar bilan toʻldiring')}</h3>
   <div class="arbank">${gapOpts.map(o => `<span>${esc(o)}</span>`).join('')}</div>
   ${a.gap.map((g, k) => `<div class="q" data-q="gp${k}"><p style="font-weight:400">${k + 1}. ${esc(g[0]).replace('___', `<select data-gp="${k}"><option value="">…</option>${gapOpts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`)}</p></div>`).join('')}
   <h3>4. ${T('Match the words with their Uzbek meanings', 'Soʻzlarni oʻzbekcha maʼnolari bilan moslang')}</h3>
   ${mw.map((wi, k) => `<div class="q" data-q="mt${k}"><p style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="min-width:130px">${esc(a.w[wi][0])}</span><select data-mt="${k}" style="flex:1;min-width:200px"><option value="">…</option>${mOpts.map(o => `<option value="${o}">${esc(a.w[o][2])}</option>`).join('')}</select></p></div>`).join('')}
   <h3>5. ${T('Discuss or write', 'Muhokama qiling yoki yozing')}</h3><p class="note" style="margin:0 0 6px">${T('Answer in 4–6 sentences. Use at least three words from the list. Good Speaking Part 3 and Writing practice.', '4–6 gap bilan javob bering. Roʻyxatdan kamida uchta soʻz ishlating. Speaking Part 3 va Writing uchun yaxshi mashq.')}</p>
   <ol style="margin:0;padding-left:20px;line-height:1.6">${a.d.map(d => `<li>${esc(d)}</li>`).join('')}</ol>
  </div>
  <div class="card arsc"><button class="pri" id="arChk">✅ ${T('Check answers', 'Javoblarni tekshirish')}</button><span id="arRes" style="flex:1;font-weight:700"></span><button id="arRst" class="hide">↺ ${T('Try again', 'Qayta ishlash')}</button></div>
  <div style="display:flex;justify-content:space-between;gap:8px;margin:18px 0 30px">${nav(prev, '← ' + T('Previous', 'Oldingi'))}<span></span>${nav(next, T('Next', 'Keyingi') + ' →')}</div></div>`;

  /* text size, highlight toggle, popover */
  const tx = $('#arTx'); let fs = store.get('arfs', 18); tx.style.setProperty('--afs', fs + 'px');
  $('#arFm').onclick = () => { fs = Math.max(14, fs - 2); store.set('arfs', fs); tx.style.setProperty('--afs', fs + 'px') };
  $('#arFp').onclick = () => { fs = Math.min(28, fs + 2); store.set('arfs', fs); tx.style.setProperty('--afs', fs + 'px') };
  let hl = true; $('#arHl').onclick = e => { hl = !hl; tx.querySelectorAll('mark.aw').forEach(m => { m.style.background = hl ? '' : 'transparent'; m.style.borderBottomColor = hl ? '' : 'transparent' }); e.target.textContent = '🖍 ' + (hl ? T('Words: on', 'Soʻzlar: yoniq') : T('Words: off', 'Soʻzlar: oʻchiq')) };
  const pop = () => document.querySelector('.arpop')?.remove();
  tx.onclick = e => {
    const m = e.target.closest('mark.aw'); pop(); if (!m) return;
    const w = a.w[+m.dataset.w], d = document.createElement('div'); d.className = 'arpop';
    d.innerHTML = `<b>${esc(w[0])}</b> <i>${esc(w[1])}</i><br>${esc(w[2])}`;
    document.body.appendChild(d); const r = m.getBoundingClientRect();
    d.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - d.offsetWidth - 8)) + 'px';
    d.style.top = (window.scrollY + r.bottom + 6) + 'px';
    e.stopPropagation();
  };
  document.addEventListener('click', pop, { once: true });
  window.addEventListener('scroll', pop, { once: true, passive: true });

  /* read aloud with the browser's English voice */
  const say = (txt, btn) => {
    if (!('speechSynthesis' in window)) return alertBox(T('Your browser cannot read text aloud.', 'Brauzeringiz matnni ovoz chiqarib oʻqiy olmaydi.'));
    const on = btn.classList.contains('on'); arStopTTS(); if (on) return;
    const vs = speechSynthesis.getVoices(), v = vs.find(v => /en-GB/i.test(v.lang) && /natural|online|google/i.test(v.name)) || vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang));
    const chunks = Array.isArray(txt) ? txt : [txt]; btn.classList.add('on');
    chunks.forEach((c, k) => { const u = new SpeechSynthesisUtterance(c); if (v) u.voice = v; u.lang = v?.lang || 'en-GB'; u.rate = lvl === 'b1' ? .9 : 1; if (k === chunks.length - 1) u.onend = () => btn.classList.remove('on'); speechSynthesis.speak(u) });
  };
  $('#arSay').onclick = e => say([a.t, ...a.p], e.currentTarget);
  app.querySelectorAll('[data-say]').forEach(b => b.onclick = () => say(b.dataset.say, b));
  $('#arPdf').onclick = () => arPrint(a);

  /* exercises */
  const tf = {};
  app.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { if (AR.E?.checked) return; tf[b.dataset.tf] = b.dataset.v; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)) });
  AR.E = { checked: false };
  $('#arChk').onclick = () => {
    let s = 0, n = 0; const mark = (el, ok, ans) => { el.classList.add(ok ? 'ok' : 'bad'); if (!ok && ans) el.insertAdjacentHTML('beforeend', `<span class="ans">✔ ${esc(ans)}</span>`); n++; if (ok) s++ };
    a.mc.forEach((q, k) => { const el = app.querySelector(`[data-q="mc${k}"]`), v = el.querySelector('input:checked'); el.querySelectorAll('label.op').forEach(l => { if (+l.dataset.j === q[2]) l.classList.add('ok') }); mark(el, v && +v.value === q[2], null); if (v && +v.value !== q[2]) v.closest('label').classList.add('bad'); el.querySelectorAll('input').forEach(x => x.disabled = true) });
    a.tf.forEach((q, k) => { const el = app.querySelector(`[data-q="tf${k}"]`); mark(el, tf[k] === q[1], arTF[q[1]]) });
    a.gap.forEach((g, k) => { const el = app.querySelector(`[data-q="gp${k}"]`), v = el.querySelector('select').value; mark(el, v.toLowerCase() === g[1].toLowerCase(), g[1]); el.querySelector('select').disabled = true });
    mw.forEach((wi, k) => { const el = app.querySelector(`[data-q="mt${k}"]`), v = el.querySelector('select').value; mark(el, v !== '' && +v === wi, a.w[wi][2]); el.querySelector('select').disabled = true });
    AR.E.checked = true;
    const D = arDone(); if (!D[a.id] || D[a.id].s <= s) D[a.id] = { s, n, at: Date.now() }; store.set('arDone', D); if (window.exPts) exPts('article', a.id, Math.min(20, s));
    $('#arRes').textContent = `${s}/${n} ${s === n ? '🎉' : s >= n * .7 ? '👍' : '📚'} ${s === n ? T('Excellent!', 'Aʼlo!') : s >= n * .7 ? T('Good work!', 'Yaxshi!') : T('Read the article again and try once more.', 'Maqolani yana bir oʻqing va qayta urinib koʻring.')}`;
    $('#arChk').classList.add('hide'); $('#arRst').classList.remove('hide');
    app.querySelector('[data-q="mc0"]').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  $('#arRst').onclick = () => go('article', id);
};

/* ---------- PDF (print) ---------- */
function arPrint(a) {
  const lvl = a.id.split('-')[0], gapOpts = arShuffle(a.gap.map(g => g[1]), arSeed(a.id));
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>CEFRprep - ${esc(a.t)}</title><style>@page{size:A4;margin:15mm}body{font:12.5px/1.55 Onest,Arial,sans-serif;color:#0f2a4a}h1{font-size:22px;margin:4px 0 4px;color:#0f2a4a}h2{font-size:16px;margin:18px 0 6px;color:#1b5fa8;border-bottom:2px solid #3ddc97;padding-bottom:3px;break-after:avoid}.tx p{font:13.5px/1.7 Georgia,serif;margin:0 0 9px}table{width:100%;border-collapse:collapse}td{border:1px solid #e3d6ea;padding:5px 7px;vertical-align:top}.hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #340040;padding-bottom:6px}.o{margin-left:18px}.pb{break-before:page}.mut{color:#6f5f78}.bank span{display:inline-block;border:1px solid #c9b6d4;border-radius:6px;padding:1px 8px;margin:0 4px 4px 0;font-weight:700}</style></head><body>
  <div class="hd"><div><div class="mut">Articles · ${AR_L[lvl].n} · ${esc(a.tp)} · ${a.n} words</div><h1>${esc(a.t)}</h1></div><div style="text-align:right"><b>CEFRprep</b><br><span style="font-size:9.5px;color:#5b6b80">by Xurshidbek Rasulov</span><br>Articles</div></div>
  <div class="tx">${a.p.map(p => `<p>${esc(p)}</p>`).join('')}</div>
  <h2>Word list · Soʻzlar roʻyxati</h2><table>${a.w.map(w => `<tr><td><b>${esc(w[0])}</b><br><i class="mut">${esc(w[1])}</i></td><td>${esc(w[2])}</td></tr>`).join('')}</table>
  <h2>1. Choose the correct answer</h2>${a.mc.map((q, k) => `<p><b>${k + 1}.</b> ${esc(q[0])}</p>${q[1].map((o, j) => `<p class="o"><b>${'ABCD'[j]}</b> ${esc(o)}</p>`).join('')}`).join('')}
  <h2>2. True / False / Not Given</h2>${a.tf.map((q, k) => `<p><b>${k + 1}.</b> ${esc(q[0])} &nbsp; ________</p>`).join('')}
  <h2>3. Complete the sentences</h2><div class="bank">${gapOpts.map(o => `<span>${esc(o)}</span>`).join('')}</div>${a.gap.map((g, k) => `<p><b>${k + 1}.</b> ${esc(g[0]).replace('___', '______________')}</p>`).join('')}
  <h2>4. Discuss or write</h2>${a.d.map((d, k) => `<p><b>${k + 1}.</b> ${esc(d)}</p>`).join('')}
  <h2>Answer key · Javoblar</h2><p><b>1.</b> ${a.mc.map((q, k) => `${k + 1} ${'ABCD'[q[2]]}`).join(' · ')} &nbsp; <b>2.</b> ${a.tf.map((q, k) => `${k + 1} ${arTF[q[1]]}`).join(' · ')} &nbsp; <b>3.</b> ${a.gap.map((g, k) => `${k + 1} ${esc(g[1])}`).join(' · ')}</p>
  </body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(window.wmHTML ? wmHTML(html) : html); f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print() } catch (e) { const w = window.open('', '_blank'); if (w) { w.document.write(window.wmHTML ? wmHTML(html) : html); w.document.close() } } setTimeout(() => f.remove(), 60000) }, 400);
}
