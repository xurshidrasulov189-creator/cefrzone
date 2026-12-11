/* CEFR ZONE — Listening section: practice by part, full mocks with the real exam audio flow, explanations with the
   transcript and "listen to this moment", word lists, downloads, Premium tests, teacher results.
   Loaded after reading/reading.js (uses its CSS, RD and rdState for the Premium flag) and before the main script;
   uses the main script's helpers (exported to window) at call time: app, $, T, esc, rpc, ME, setMe, store, go, alertBox,
   skel, anim, cloudOn, isT, tpw, cefr, LANG. */
const LS = { n: 70, cache: {}, me: null, E: null, timer: 0, au: null };
const LS_P = {
  1: { en: 'Short replies', uz: 'Qisqa javoblar', d: ['Choose the best reply', 'Eng mos javobni tanlang'], lv: 'A2–B1', ic: '💬' },
  2: { en: 'Note completion', uz: 'Eslatmani toʻldirish', d: ['A talk: write a word or number', 'Nutq: soʻz yoki son yozing'], lv: 'B1', ic: '📝' },
  3: { en: 'Matching speakers', uz: 'Soʻzlovchilarni moslash', d: ['Four people, six options', 'Toʻrt kishi, olti variant'], lv: 'B1–B2', ic: '👥' },
  4: { en: 'Map labelling', uz: 'Xaritani belgilash', d: ['Find the places on the map', 'Joylarni xaritada toping'], lv: 'B2', ic: '🗺️' },
  5: { en: 'Three conversations', uz: 'Uchta suhbat', d: ['Multiple choice A, B or C', 'A, B yoki C ni tanlang'], lv: 'B2–C1', ic: '🎙️' },
  6: { en: 'Lecture: sentence completion', uz: 'Maʼruza: gapni toʻldirish', d: ['One word for each gap', 'Har bir boʻshliqqa bitta soʻz'], lv: 'C1', ic: '🎓' },
};
const LS_C = { 1: 'var(--a2)', 2: 'var(--b1)', 3: 'var(--b2)', 4: '#d97706', 5: 'var(--c1)', 6: 'var(--plum)' };
const lsPN = p => (LANG() !== 'uz' ? LS_P[p].en : LS_P[p].uz);
const lsFree = () => (RD.cfg?.free ?? 3);
const lsLocked = n => n > lsFree() && !RD.me?.premium;
const lsFmt = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const lsAfter = 180; /* seconds to check answers after the last recording in a mock */
function lsStop() { clearInterval(LS.timer); LS.timer = 0; LS.stopAt = 0; if (LS.au) { LS.au.pause(); LS.au.onended = LS.au.ontimeupdate = null } document.body.classList.remove('rdx-on') }

/* ---------- data ---------- */
async function lsState(force) {
  await rdState(force).catch(() => { });
  const me = ME();
  if (!me || !cloudOn()) { LS.me = null; return }
  if (force || !LS.me || LS.me._sid !== me.sid) {
    try { LS.me = Object.assign(await rpc('listening_me', { p_sid: me.sid, p_pin: me.pin }) || {}, { _sid: me.sid }) } catch (e) { LS.me = null }
  }
}
async function lsLoad(n) {
  if (LS.cache[n]) return LS.cache[n];
  let t;
  if (n <= 3) { const r = await fetch('listening/t' + n + '.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); t = await r.json() }
  else {
    let key;
    if (isT() && tpw()) key = await rpc('t_listening_key', { pw: tpw(), p_test: n });
    else { const me = ME(); if (!me) { const e = new Error('login'); e.code = 'login'; throw e } key = await rpc('listening_key', { p_sid: me.sid, p_pin: me.pin, p_test: n }) }
    if (!key) throw new Error('no key');
    const r = await fetch('listening/t' + n + '.enc', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const [iv, ct] = (await r.text()).trim().split('.');
    const k = await crypto.subtle.importKey('raw', b64u8(key), 'AES-GCM', false, ['decrypt']);
    t = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u8(iv) }, k, b64u8(ct))));
  }
  LS.cache[n] = t; return t;
}
const lsKey = (n, m, p) => n + ':' + m + ':' + (m === 'part' ? p : 0);
function lsBest(n, m, p) {
  const L = store.get('lsbest', {}), k = lsKey(n, m, p); let b = L[k] || null;
  for (const d of LS.me?.done || []) if (d.t === n && d.m === m && (m !== 'part' || d.p === p) && (!b || d.c > b.c)) b = { c: d.c, n: d.n };
  return b;
}
function lsSaveLocal(n, m, p, c, tot) { const L = store.get('lsbest', {}), k = lsKey(n, m, p); if (!L[k] || L[k].c < c) L[k] = { c, n: tot, at: Date.now() }; store.set('lsbest', L) }
const lsQs = P => { const r = []; for (let i = P.q[0]; i <= P.q[1]; i++) r.push(i); return r };
const lsPartOf = (t, q) => t.parts.find(P => q >= P.q[0] && q <= P.q[1]);

/* ---------- answers ---------- */
const lsNorm = s => String(s || '').toLowerCase().replace(/[‘’`]/g, "'").replace(/^(a|an|the) /, '').replace(/[".,;:!?()£$]/g, '').replace(/\s+/g, ' ').trim();
function lsOk(t, q, v) { const A = t.ans[q]; if (!A || v == null || v === '') return false; const nv = lsNorm(v); return A.a.some(a => lsNorm(a) === nv) }
const lsAns = (t, q) => (t.ans[q]?.a || []).slice(0, 3).join(' / ');
function lsOptText(t, q, k) { const P = lsPartOf(t, q); if (!P || !k) return ''; const qq = (P.qs || []).concat(...(P.groups || []).map(g => g.qs)).find(x => x.n === +q); const o = (qq?.opts || P.opts || []).find(o => o.k === k); return o ? k + ' — ' + o.text : k }
const lsShow = (t, q, v) => /^[A-J]$/.test(v || '') ? lsOptText(t, q, v) : v;

/* ---------- map (drawn from data, or a picture from the real paper) ---------- */
function lsMapSVG(M) {
  const fill = { road: '#e9e3ee', path: '#efe9f3', green: '#d6ecc9', water: '#bfdcf2', room: '#fff', bldg: '#f6f0fa', dark: '#d9cfe2', sand: '#f4ead2' };
  const sh = (M.s || []).map(s => {
    const [x, y, w, h] = s.r, c = s.c || (s.k ? 'room' : 'bldg');
    const shape = s.o ? `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill[c] || c}" stroke="${c === 'road' || c === 'path' || c === 'water' ? 'none' : '#4a2a57'}" stroke-width=".5"/>`
      : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${s.rx ?? (c === 'road' || c === 'path' ? 0 : 1)}" fill="${fill[c] || c}" stroke="${c === 'road' || c === 'path' || c === 'water' ? 'none' : '#4a2a57'}" stroke-width=".5"/>`;
    const cx = x + w / 2, cy = y + h / 2;
    const lab = s.k ? `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#340040"/><text x="${cx}" y="${cy + 1.55}" text-anchor="middle" font-size="4.3" font-weight="800" fill="#eaf205">${s.k}</text>`
      : s.t ? `<text x="${cx}" y="${cy + 1}" text-anchor="middle" font-size="${s.fs || 2.7}" font-weight="600" fill="#3b2245"${s.v ? ` transform="rotate(-90 ${cx} ${cy})"` : ''}>${esc(s.t)}</text>` : '';
    return shape + lab;
  }).join('');
  const tx = (M.t || []).map(([x, y, s, f]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${f || 2.6}" font-weight="700" fill="#3b2245">${esc(s)}</text>`).join('');
  const ar = (M.a || []).map(([x, y, d, s]) => `<g transform="translate(${x} ${y}) rotate(${d || 0})"><path d="M0 -3 L2.4 1 L0.8 1 L0.8 3 L-0.8 3 L-0.8 1 L-2.4 1 Z" fill="#340040"/></g>${s ? `<text x="${x}" y="${y + 6.5}" text-anchor="middle" font-size="2.6" font-weight="800" fill="#340040">${esc(s)}</text>` : ''}`).join('');
  const W2 = M.w + (M.n ? 11 : 0), H2 = M.h + ((M.a || []).some(a => a[1] + 7 > M.h) ? 6 : 0);
  const N = M.n ? `<g transform="translate(${M.w + 5.5} 8)"><circle r="4.2" fill="#fff" stroke="#4a2a57" stroke-width=".4"/><path d="M0 -3.4 L1.3 0.6 L0 0 L-1.3 0.6Z" fill="#340040"/><text y="-4.8" text-anchor="middle" font-size="2.6" font-weight="800">N</text></g>` : '';
  return `<svg viewBox="0 0 ${W2} ${H2}" class="lmap" role="img" aria-label="${T('Map', 'Xarita')}" font-family="Onest,Arial,sans-serif"><rect width="${M.w}" height="${M.h}" rx="2" fill="${M.bg || '#fbf8fd'}" stroke="#4a2a57" stroke-width=".6"/>${sh}${tx}${ar}${N}</svg>`;
}
const lsMap = P => P.img ? `<img class="lmap" src="${P.img}" alt="${T('Map', 'Xarita')}">` : lsMapSVG(P.map);

/* ---------- styles ---------- */
(function () {
  const css = `
.lhero{background:linear-gradient(160deg,color-mix(in srgb,#0e7490 70%,var(--plum)) 0%,var(--plum) 62%,#1c0022 100%)}
.lbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:rgba(255,255,255,.1);border-radius:12px;padding:4px 8px;min-width:min(100%,300px);flex:1;max-width:520px}
.lbar button{min-height:34px;padding:2px 10px;background:var(--acc);color:var(--acc-ink);border-color:var(--acc);font-size:15px}
.lbar button.g{background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.3)}
.lbar .pg{flex:1;min-width:90px;height:8px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden;cursor:pointer;position:relative}
.lbar .pg i{display:block;height:100%;width:0;background:var(--acc)}
.lbar .tt{font:700 14px Onest,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
.lbar .lv{font-size:13px;white-space:nowrap}
.lx .rx-pane{max-width:1000px;margin:0 auto;width:100%}
.lnotes{border:2px solid var(--line);border-radius:16px;padding:14px 18px;background:var(--card)}.lnotes h3{margin:8px 0 6px;color:var(--blue)}.lnotes p{margin:0 0 10px}
.lnotes .ttl{text-align:center;font-weight:800;font-size:20px;margin:0 0 6px}
.lmapw{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px;align-items:start}
@media(max-width:820px){.lmapw{grid-template-columns:1fr}}
.lmap{width:100%;height:auto;border-radius:12px;display:block;background:#fff}
.lqrow{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px dashed var(--line);flex-wrap:wrap}.lqrow .tx{flex:1;min-width:140px;font-weight:600}
.lgrp h3{margin:16px 0 4px}.lgrp .ctx{font-style:italic;color:var(--mut);margin:0 0 10px}
.ltr{margin-top:16px}.ltr p{margin:0 0 8px;padding:6px 10px;border-radius:10px;cursor:default}.ltr p[data-t]{cursor:pointer}.ltr p[data-t]:hover{background:var(--soft)}
.ltr .sp{font-weight:800;color:var(--blue);margin-right:6px}.ltr .uz{display:block;color:var(--mut);font-size:15px}
.ltr p.on{background:color-mix(in srgb,var(--acc) 45%,transparent)}
.lstart{position:fixed;inset:0;z-index:25;background:rgba(20,0,30,.55);display:grid;place-items:center;padding:16px}
.lstart .card{max-width:560px;text-align:center}
.lpl{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0 14px}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

/* ---------- hub ---------- */
RV.listening = async function () {
  lsStop();
  app.innerHTML = skel(2) + skel(3);
  await lsState();
  const me = ME(), M = RD.me, prem = !!M?.premium, free = lsFree();
  const partDone = p => { let k = 0; for (let n = 1; n <= LS.n; n++)if (lsBest(n, 'part', p)) k++; return k };
  const mocksDone = (() => { let k = 0; for (let n = 1; n <= LS.n; n++)if (lsBest(n, 'mock')) k++; return k })();
  const status = !me ? `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span style="flex:1;min-width:220px">👋 ${T(`Tests 1–${free} are free. Sign up with your phone number to save your results.`, `${free} ta test bepul. Natijalaringiz saqlanishi uchun telefon raqamingiz bilan roʻyxatdan oʻting.`)}</span><button class="pri" data-go="account">${T('Sign up / Log in', 'Roʻyxatdan oʻtish / Kirish')}</button></div>`
    : prem ? `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span class="pill rprem">⭐ Premium</span><span style="flex:1;min-width:220px">${M.until ? T('Active until ', 'Amal qiladi: ') + '<b>' + new Date(M.until).toLocaleDateString('ru-RU') + '</b>' : T('All tests are open for you.', 'Barcha testlar siz uchun ochiq.')}</span><span class="note">👤 ${esc(me.name)}</span></div>`
      : `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span class="pill">${T('Free plan', 'Bepul tarif')}</span><span style="flex:1;min-width:220px">${T(`Tests 1–${free} are free. Premium opens all ${LS.n} tests, explanations and downloads.`, `1–${free}-testlar bepul. Premium barcha ${LS.n} ta testni, izohlar va yuklab olishni ochadi.`)}</span><button class="pri" data-go="premium">⭐ ${T('Get Premium', 'Premium olish')}</button></div>`;
  const testCard = n => {
    const lk = lsLocked(n), bm = lsBest(n, 'mock');
    return `<div class="card rtc ${lk ? 'lk' : ''}"><div class="hd"><b>Listening Test ${n}</b>${n <= free ? `<span class="pill rfree">${T('Free', 'Bepul')}</span>` : `<span class="pill rprem">Premium</span>`}</div>
    <button class="${lk ? '' : 'pri'}" data-go="${lk ? 'premium' : 'ltest'}" data-id="${n}|mock">🎧 ${T('Full mock · ~35 min', 'Toʻliq mock · ~35 daq')}${bm ? ` · ${bm.c}/35` : ''}</button>
    <div class="pp">${[1, 2, 3, 4, 5, 6].map(p => { const b = lsBest(n, 'part', p); return `<button class="${b ? 'ok' : ''}" data-go="${lk ? 'premium' : 'ltest'}" data-id="${n}|part|${p}" title="${esc(lsPN(p))}">P${p}${b ? ' ✓' : ''}</button>` }).join('')}</div></div>`;
  };
  app.innerHTML = `<section class="rhero lhero"><div class="in"><h1>Multilevel <span>Listening</span></h1>
   <p>${T('Real exam format: 6 parts, 35 questions, every recording played twice. After each test you see your mistakes with the transcript, an explanation in Uzbek and the exact moment in the audio.', 'Haqiqiy imtihon formati: 6 ta part, 35 ta savol, har bir yozuv ikki marta eshittiriladi. Testdan keyin xatolaringiz transkript, oʻzbekcha izoh va audiodagi aynan oʻsha joy bilan chiqadi.')}</p>
   <div class="facts"><div><b>${LS.n}</b>${T('full tests', 'toʻliq test')}</div><div><b>${LS.n * 35}</b>${T('questions', 'savol')}</div><div><b>${free}</b>${T('free tests', 'bepul test')}</div><div><b>${mocksDone}</b>${T('mocks done', 'ishlangan mock')}</div></div></div></section>
  <div class="rstat">${status}</div>
  <p class="note" style="margin:14px 0 0">🎧 ${T('Use headphones. Tests 1 and 2 are recordings of real mock exams; the other tests are new, written for CEFRprep in the same format.', 'Quloqchin taqing. 1 va 2-testlar haqiqiy mock imtihon yozuvlari; qolganlari xuddi shu formatda CEFR ZONE uchun yozilgan yangi testlar.')}</p>
  <h2>🧩 ${T('Practise by part', 'Partlar boʻyicha mashq')}</h2>
  <div class="rparts" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))">${[1, 2, 3, 4, 5, 6].map(p => `<button class="card rpc" style="--c:${LS_C[p]}" data-go="lpart" data-id="${p}"><span class="n">Part ${p}</span><b>${LS_P[p].ic} ${esc(lsPN(p))}</b><span class="note">${esc(T(...LS_P[p].d))} · ${LS_P[p].lv}</span><span class="note">${partDone(p)}/${LS.n} ${T('done', 'ishlandi')}</span><span class="tp"><i style="width:${partDone(p) / LS.n * 100}%"></i></span></button>`).join('')}</div>
  <h2>🎧 ${T('Full mock tests', 'Toʻliq mock testlar')}</h2><p class="note" style="margin-top:-6px">${T('Like the real exam: the audio plays by itself, part after part, and you can pause it with ⏸. P1–P6 open one part with a full player.', 'Haqiqiy imtihondek: audio oʻzi partma-part ijro etiladi, ⏸ bilan toʻxtatib turish mumkin. P1–P6 tugmalari bitta partni toʻliq pleer bilan ochadi.')}</p>
  <div class="rtests">${Array.from({ length: LS.n }, (_, i) => testCard(i + 1)).join('')}</div>
  <h2>📥 ${T('Materials to download', 'Yuklab olish uchun materiallar')}</h2><p class="note" style="margin-top:-6px">${T('Each file has the question paper, the answer key with explanations, the full transcript and the word list. Open it and choose "Save as PDF".', 'Har bir faylda savollar, izohli javoblar, toʻliq transkript va soʻzlar roʻyxati bor. Faylni oching va «PDF sifatida saqlash» ni tanlang.')}</p>
  <div class="rdl">${Array.from({ length: LS.n }, (_, i) => { const n = i + 1, lk = lsLocked(n); return `<div class="card"><span style="font-size:24px">🎧</span><b>Listening Test ${n}</b>${lk ? `<button data-go="premium">🔒 Premium</button>` : `<button class="pri" data-lspdf="${n}">⬇ PDF</button>`}</div>` }).join('')}</div>`;
  app.querySelectorAll('[data-lspdf]').forEach(b => b.onclick = () => lsPrint(+b.dataset.lspdf, b));
};

const LS_TIPS = {
  1: [['Read the three replies before you hear the sentence and guess what kind of sentence comes before them.', 'Gapni eshitishdan oldin uchta javobni oʻqing va ulardan oldin qanday gap kelishini taxmin qiling.'], ['Listen for the question word (who, where, how often…) and the tense.', 'Soʻroq soʻzi (who, where, how often…) va zamonni eshiting.'], ['A reply that repeats a word from the sentence is often a trap.', 'Gapdagi soʻzni takrorlaydigan javob koʻpincha tuzoq.']],
  2: [['Before the audio, decide what each gap needs: a number, a name, a noun.', 'Audiodan oldin har bir boʻshliqqa nima kerakligini aniqlang: son, nom, ot.'], ['The notes follow the order of the talk.', 'Eslatmalar nutq tartibida boradi.'], ['The speaker often corrects himself: write the second, final information.', 'Soʻzlovchi koʻpincha oʻzini tuzatadi: ikkinchi, oxirgi maʼlumotni yozing.'], ['Spelling counts. Check plurals.', 'Imlo muhim. Koʻplik qoʻshimchasini tekshiring.']],
  3: [['Underline the key idea in each option A–F.', 'Har bir A–F variantdagi asosiy fikrni belgilang.'], ['Every speaker mentions two or three options; only one is what they really mean.', 'Har bir soʻzlovchi ikki-uchta variantni tilga oladi; faqat bittasi asl fikri.'], ['Use the second listening to check the other speakers.', 'Ikkinchi tinglashda qolgan soʻzlovchilarni tekshiring.']],
  4: [['Find the starting point (you are here, the entrance) before the audio starts.', 'Audio boshlanishidan oldin boshlangʻich nuqtani (entrance, you are here) toping.'], ['Follow the directions with your finger: left, right, opposite, next to, at the end of.', 'Yoʻnalishlarni barmogʻingiz bilan kuzating: left, right, opposite, next to, at the end of.'], ['The places come in the order of the questions.', 'Joylar savollar tartibida aytiladi.']],
  5: [['Check whose opinion the question asks for: the man or the woman.', 'Savol kimning fikrini soʻrayotganini tekshiring: erkakmi, ayolmi.'], ['All three options are usually mentioned; the wrong ones are rejected or belong to the other speaker.', 'Uchala variant ham odatda tilga olinadi; notoʻgʻrilari rad etiladi yoki boshqa soʻzlovchiniki.'], ['The right answer is a paraphrase, not the same words.', 'Toʻgʻri javob — parafraza, ayni soʻzlar emas.']],
  6: [['Read the sentences first and predict the word type for each gap.', 'Avval gaplarni oʻqing va har bir boʻshliq uchun soʻz turkumini taxmin qiling.'], ['Write the exact word you hear, usually one word.', 'Eshitgan soʻzingizni aynan yozing, odatda bitta soʻz.'], ['Distractors are near the answer: listen to the end of the idea.', 'Chalgʻituvchilar javob yonida boʻladi: fikrni oxirigacha tinglang.']],
};
RV.lpart = async function (p) {
  lsStop(); p = +p || 1; if (!LS_P[p]) return go('listening');
  app.innerHTML = skel(3); await lsState();
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><button data-go="listening">← Listening</button>
  <h1 style="margin:14px 0 4px">${LS_P[p].ic} Part ${p}: ${esc(lsPN(p))}</h1><p class="note" style="margin:0;font-size:16px">${LS_P[p].lv} · ${esc(T(...LS_P[p].d))}</p>
  <div class="card" style="margin-top:16px"><h3>💡 ${T('How to do this part', 'Qanday ishlash kerak?')}</h3><ol style="margin:6px 0 0;padding-left:20px;line-height:1.6">${LS_TIPS[p].map(x => `<li>${esc(T(...x))}</li>`).join('')}</ol></div>
  <h2>${T('Choose a test', 'Testni tanlang')}</h2><div class="rtests">${Array.from({ length: LS.n }, (_, i) => { const n = i + 1, lk = lsLocked(n), b = lsBest(n, 'part', p); return `<button class="card rtc ${lk ? 'lk' : ''}" style="text-align:left" data-go="${lk ? 'premium' : 'ltest'}" data-id="${n}|part|${p}"><span class="hd"><b>Test ${n}</b>${n <= lsFree() ? `<span class="pill rfree">${T('Free', 'Bepul')}</span>` : `<span class="pill rprem">Premium</span>`}</span><span class="note">${b ? `✅ ${T('Best', 'Eng yaxshi')}: <b>${b.c}/${b.n}</b>` : T('Not done yet', 'Hali ishlanmagan')}</span></button>` }).join('')}</div></div>`;
};

/* ---------- exam ---------- */
function lsGap(text, E) {
  return esc(text).replace(/\{\{(\d+)\}\}/g, (_, q) => { const v = E.ans[q] || ''; const ok = lsOk(E.t, q, v), cl = E.rev ? (ok ? 'ok' : 'bad') : ''; return `<span class="qn">${q}</span><input class="rg ${cl}" data-q="${q}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${E.rev ? 'readonly' : ''} aria-label="${T('Gap', 'Boʻshliq')} ${q}">${E.rev && !ok ? `<b style="color:var(--ok)">${esc(lsAns(E.t, q))}</b>` : ''}${E.rev ? `<button class="rexb" data-rx="${q}">💡</button>` : ''}` });
}
function lsOpts(E, q, opts) {
  const v = E.ans[q] || '', A = E.t.ans[q]?.a[0];
  return `<div role="radiogroup">${opts.map(o => { const cl = E.rev ? (o.k === A ? 'ok' : o.k === v ? 'bad' : '') : ''; return `<label class="ropt ${cl}"><input type="radio" name="lq${q}" value="${o.k}" ${v === o.k ? 'checked' : ''} ${E.rev ? 'disabled' : ''} data-q="${q}"><span><b>${o.k}</b>&nbsp; ${esc(o.text)}</span></label>` }).join('')}</div>`;
}
function lsSel(E, q, keys) {
  const v = E.ans[q] || '', ok = lsOk(E.t, q, v);
  return `<select class="rsel ${E.rev ? (ok ? 'ok' : 'bad') : ''}" data-q="${q}" ${E.rev ? 'disabled' : ''} aria-label="${T('Question', 'Savol')} ${q}"><option value="">–</option>${keys.map(k => `<option ${v === k ? 'selected' : ''}>${k}</option>`).join('')}</select>${E.rev && !ok ? ` <b style="color:var(--ok)">→ ${esc(lsAns(E.t, q))}</b>` : ''}${E.rev ? `<button class="rexb" data-rx="${q}">💡 ${T('Why', 'Izoh')}</button>` : ''}`;
}
const lsExB = (E, q) => E.rev ? `<button class="rexb" data-rx="${q}">💡 ${T('Why', 'Izoh')}</button>` : '';
function lsPartHTML(E, P) {
  let h = `<p class="ins"><b>Part ${P.n}.</b> ${esc(P.instr)}</p>`;
  if (P.type === 'reply') h += P.qs.map(q => `<div class="rq" id="rq${q.n}"><div class="qt"><span class="qn">${q.n}</span> ${E.rev ? `<i class="note">«${esc(P.script[q.n - P.q[0]]?.text || '')}»</i>` : ''}${lsExB(E, q.n)}</div>${lsOpts(E, q.n, q.opts)}</div>`).join('');
  else if (P.type === 'gap') h += `<div class="lnotes">${P.title ? `<p class="ttl">${esc(P.title)}</p>` : ''}${P.lines.map(l => l.h ? `<h3>${esc(l.h)}</h3>` : `<p>${lsGap(l.t, E)}</p>`).join('')}</div>`;
  else if (P.type === 'match') { const keys = P.opts.map(o => o.k); h += `<div class="lmapw"><div>${P.qs.map(q => `<div class="lqrow" id="rq${q.n}"><span class="qn">${q.n}</span><span class="tx">${esc(q.text)}</span>${lsSel(E, q.n, keys)}</div>`).join('')}</div><ul class="rlist card" style="padding:8px 14px">${P.opts.map(o => `<li><b>${o.k}</b><span>${esc(o.text)}</span></li>`).join('')}</ul></div>` }
  else if (P.type === 'map') h += `<div class="lmapw"><div>${lsMap(P)}</div><div>${P.qs.map(q => `<div class="lqrow" id="rq${q.n}"><span class="qn">${q.n}</span><span class="tx">${esc(q.text)}</span>${lsSel(E, q.n, P.keys)}</div>`).join('')}</div></div>`;
  else if (P.type === 'mcq') h += P.groups.map(g => `<div class="lgrp"><h3>${esc(g.title)}</h3><p class="ctx">${esc(g.ctx)}</p>${g.qs.map(q => `<div class="rq" id="rq${q.n}"><div class="qt"><span class="qn">${q.n}</span> ${esc(q.text)}${lsExB(E, q.n)}</div>${lsOpts(E, q.n, q.opts)}</div>`).join('')}</div>`).join('');
  if (E.rev || (E.mode === 'part' && E.done)) h += lsTrHTML(P, E.trOpen?.[P.n]);
  return h;
}
function lsTrHTML(P, open) {
  return `<details class="ltr card" ${open ? 'open' : ''} data-trp="${P.n}"><summary style="cursor:pointer;font-weight:800">📜 ${T('Transcript', 'Transkript')}${P.script.some(s => s.uz) ? ' + ' + T('Uzbek translation', 'oʻzbekcha tarjima') : ''}</summary>${P.script.map(s => `<p ${s.t != null ? `data-t="${s.t}"` : ''}>${s.sp ? `<span class="sp">${esc(s.sp)}</span>` : ''}${esc(s.text)}${s.uz ? `<span class="uz">${esc(s.uz)}</span>` : ''}</p>`).join('')}</details>`;
}
function lsQsOf(E) { return E.mode === 'mock' ? Array.from({ length: 35 }, (_, i) => i + 1) : lsQs(E.t.parts[E.part - 1]) }

/* audio: one <audio>, one part at a time */
function lsAudio() { if (!LS.au) { LS.au = new Audio(); LS.au.preload = 'auto' } return LS.au }
function lsPlayPart(P, at, autoplay) {
  const a = lsAudio(), src = new URL(P.audio, location.href).href;
  if (a.src !== src) { a.src = src; a.load() }
  LS.stopAt = 0;
  const go2 = () => { try { a.currentTime = at || 0 } catch (e) { } if (autoplay) a.play().catch(() => lsNeedTap()) };
  if (a.readyState >= 1) go2(); else a.addEventListener('loadedmetadata', go2, { once: true });
}
function lsNeedTap() {
  if (document.querySelector('.lstart')) return;
  const d = document.createElement('div'); d.className = 'lstart';
  d.innerHTML = `<div class="card"><div style="font-size:46px">🔊</div><p style="font-size:18px">${T('Tap to continue the audio.', 'Audioni davom ettirish uchun bosing.')}</p><button class="pri big" id="lsTap">▶ ${T('Continue', 'Davom etish')}</button></div>`;
  document.body.appendChild(d); d.querySelector('#lsTap').onclick = () => { d.remove(); LS.au.play().catch(() => { }) };
}
function lsBarHTML(E) {
  if (E.mode === 'mock' && !E.rev) return `<div class="lbar" id="lsBar"><button id="lsPP" aria-label="${T('Pause / play', 'Toʻxtatish / davom ettirish')}" title="${T('Pause / play', 'Toʻxtatish / davom ettirish')}">${LS.au && !LS.au.paused ? '⏸' : '▶'}</button><span class="lv">🔊 <span id="lsNow">${E.ap ? 'Part ' + E.ap : ''}</span></span><span class="pg"><i id="lsPg"></i></span><span class="tt" id="lsTt">0:00</span></div>`;
  return `<div class="lbar" id="lsBar"><button id="lsPP" aria-label="Play">▶</button><button class="g" id="lsBk" title="−5 s">↺ 5</button><span class="pg" id="lsPgW" title="${T('Jump', 'Oʻtish')}"><i id="lsPg"></i></span><span class="tt" id="lsTt">0:00</span><select id="lsSp" style="width:auto;min-height:34px;padding:2px 6px;font-size:13px" aria-label="Speed"><option value="1">1×</option><option value="0.9">0.9×</option><option value="0.8">0.8×</option></select></div>`;
}
function lsWireBar(E) {
  const a = lsAudio(), pg = $('#lsPg'), tt = $('#lsTt');
  const upd = () => { if (LS.stopAt && a.currentTime > LS.stopAt) { LS.stopAt = 0; a.pause() } const p0 = $('#lsPP'); if (p0) { p0.textContent = a.paused ? '▶' : '⏸'; p0.disabled = E.mode === 'mock' && !E.rev && !E.ap } if (!pg || !a.duration) return; pg.style.width = (a.currentTime / a.duration * 100) + '%'; tt.textContent = lsFmt(a.currentTime) + ' / ' + lsFmt(a.duration); const pp = $('#lsPP'); if (pp) pp.textContent = a.paused ? '▶' : '⏸'; lsHiTr(E, a.currentTime) };
  a.ontimeupdate = upd; a.onplay = a.onpause = upd;
  const pp = $('#lsPP'); if (pp) pp.onclick = e => { e.preventDefault(); e.stopPropagation(); if (E.mode === 'mock' && !E.rev && !E.ap) return; if (a.paused) a.play().catch(() => lsNeedTap()); else { a.pause(); if (E.mode === 'mock' && !E.rev && E.ap) { E.apos = a.currentTime; store.set('lscur', { k: E.key, ans: E.ans, start: E.start, ap: E.ap, apos: E.apos, endAt: E.endAt }) } } upd() };
  const bk = $('#lsBk'); if (bk) bk.onclick = () => { a.currentTime = Math.max(0, a.currentTime - 5) };
  const w = $('#lsPgW'); if (w) w.onclick = e => { const r = w.getBoundingClientRect(); if (a.duration) a.currentTime = (e.clientX - r.left) / r.width * a.duration };
  const sp = $('#lsSp'); if (sp) { sp.value = String(a.playbackRate || 1); sp.onchange = () => { a.playbackRate = +sp.value } }
  upd();
}
function lsHiTr(E, t) {
  const box = document.querySelector('.rx .ltr[open]'); if (!box || E.mode === 'mock' && !E.rev) return;
  let cur = null; box.querySelectorAll('p[data-t]').forEach(p => { if (+p.dataset.t <= t + .3) cur = p });
  box.querySelectorAll('p.on').forEach(p => p !== cur && p.classList.remove('on')); if (cur) cur.classList.add('on');
}

function lsRender() {
  const E = LS.E, t = E.t, P = t.parts[E.cur - 1], qs = lsQsOf(E);
  const tabs = E.mode === 'mock' ? `<div class="rx-tabs">${t.parts.map(p => { const q = lsQs(p), d = q.filter(x => E.ans[x]).length; return `<button data-rp="${p.n}" class="${p.n === E.cur ? 'on' : ''}">${E.ap === p.n && !E.rev ? '🔊 ' : ''}<span class="pl">Part </span><span class="ps">P</span>${p.n} <small>${d}/${q.length}</small></button>` }).join('')}</div>` : `<span class="pill" style="background:rgba(255,255,255,.14);color:#fff">Part ${E.part}: ${esc(lsPN(E.part))}</span>`;
  const navBtn = q => { const cl = E.rev ? (lsOk(t, q, E.ans[q]) ? 'ok' : 'bad') : E.ans[q] ? 'a' : ''; return `<button class="${cl}" data-rq="${q}" data-pp="${lsPartOf(t, q).n}">${q}</button>` };
  const x = document.querySelector('.rx') || (() => { const d = document.createElement('div'); d.className = 'rx lx'; document.body.appendChild(d); return d })();
  document.body.classList.add('rdx-on');
  const sc = x.querySelector('#rxA')?.scrollTop || 0, same = x.dataset.cur === String(E.cur);
  if (!E.rev) rdHlSave(E);
  x.dataset.cur = E.cur;
  x.innerHTML = `<div class="rx-top"><b>Listening Test ${t.id}</b>${tabs}${lsBarHTML(E)}<span class="sp"></span>${E.rev ? `<span class="pill" style="background:var(--acc);color:var(--acc-ink)">${E.score}/${E.tot}</span><button id="rxRes">📊 ${T('Result', 'Natija')}</button><button id="rxClose">✕</button>` : `${E.mode === 'mock' ? `<span class="tm" id="rxTm" title="${T('Time to check after the audio', 'Audiodan keyin tekshirish vaqti')}">${E.endAt ? '--:--' : '🎧'}</span>` : `<span class="tm" id="rxTm">--:--</span>`}<button id="rxClose" title="${T('Leave', 'Chiqish')}">✕</button>`}</div>
   <div class="rx-body one"><div class="rx-pane" id="rxA">${lsPartHTML(E, P)}</div></div>
   <div class="rx-nav" data-cur="${E.cur}"><span class="lbl">${E.rev ? T('Tap a number to see why', 'Izoh uchun raqamni bosing') : T('Answered', 'Javob berilgan') + ': ' + qs.filter(q => E.ans[q]).length + '/' + qs.length}</span>${qs.map(navBtn).join('')}${E.rev ? '' : `<button class="rx-fin" id="rxSub">✅ ${T('Finish test', 'Testni yakunlash')}</button>`}</div><button id="rxHl" type="button">🖍 ${T('Highlight', 'Belgilash')}</button>`;
  if (!E.rev) rdHlRestore(x, E);
  if (same) x.querySelector('#rxA').scrollTop = sc;
  x.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { E.cur = +b.dataset.rp; lsRender() });
  x.querySelectorAll('[data-rq]').forEach(b => b.onclick = () => { const q = +b.dataset.rq, p = lsPartOf(t, q).n; if (E.mode === 'part' && p !== E.part) return; if (p !== E.cur) { E.cur = p; lsRender() } if (E.rev) lsExplain(q); else lsFocus(q) });
  x.querySelectorAll('[data-rx]').forEach(b => b.onclick = e => { e.preventDefault(); lsExplain(+b.dataset.rx) });
  x.querySelectorAll('details.ltr').forEach(d => d.ontoggle = () => { E.trOpen = E.trOpen || {}; E.trOpen[d.dataset.trp] = d.open });
  x.querySelectorAll('.ltr p[data-t]').forEach(p => p.onclick = () => { if (E.mode === 'mock' && !E.rev) return; lsPlayPart(P, +p.dataset.t, true) });
  if (!E.rev) {
    const save = () => { store.set('lscur', { k: E.key, ans: E.ans, start: E.start, ap: E.ap, apos: E.apos, endAt: E.endAt }); lsNavMark() };
    x.querySelectorAll('input.rg').forEach(i => i.oninput = () => { const v = i.value.trim(); if (v) E.ans[i.dataset.q] = v; else delete E.ans[i.dataset.q]; save() });
    x.querySelectorAll('input[type=radio]').forEach(i => i.onchange = () => { E.ans[i.dataset.q] = i.value; save() });
    x.querySelectorAll('select.rsel').forEach(s => s.onchange = () => { if (s.value) E.ans[s.dataset.q] = s.value; else delete E.ans[s.dataset.q]; save() });
    $('#rxSub').onclick = async () => { const left = qs.filter(q => !E.ans[q]).length; if (left && !await lsAsk(T(`${left} questions have no answer. Finish anyway?`, `${left} ta savolga javob berilmagan. Baribir yakunlaysizmi?`), T('Finish', 'Yakunlash'), T('Back to the test', 'Testga qaytish'))) return; lsSubmit() };
    $('#rxClose').onclick = async () => { if (await lsAsk(T('Leave the test? The audio stops. Your answers are kept on this device.', 'Testdan chiqasizmi? Audio toʻxtaydi. Javoblaringiz shu qurilmada saqlanadi.'), T('Leave', 'Chiqish'), T('Stay', 'Qolish'))) { lsClose(); go(E.back, E.backId) } };
  } else {
    $('#rxClose').onclick = () => { lsClose(); go(E.back, E.backId) };
    const r = $('#rxRes'); if (r) r.onclick = () => { lsClose(); lsResult() };
  }
  if (E.mode === 'part' || E.rev) { if (!E.rev || E.mode === 'part' || E.cur) { const a = lsAudio(), want = new URL(P.audio, location.href).href; if (a.src !== want) { a.pause(); lsPlayPart(P, 0, false) } } }
  rdHlBind(x, E);
  lsWireBar(E);
  lsTick();
}
function lsNavMark() { const E = LS.E, x = document.querySelector('.rx'); if (!x || E.rev) return; const qs = lsQsOf(E); x.querySelectorAll('[data-rq]').forEach(b => b.classList.toggle('a', !!E.ans[b.dataset.rq])); const l = x.querySelector('.rx-nav .lbl'); if (l) l.textContent = T('Answered', 'Javob berilgan') + ': ' + qs.filter(q => E.ans[q]).length + '/' + qs.length; x.querySelectorAll('.rx-tabs [data-rp]').forEach(b => { const q = lsQs(E.t.parts[+b.dataset.rp - 1]); b.querySelector('small').textContent = q.filter(z => E.ans[z]).length + '/' + q.length }) }
function lsFocus(q) { const x = document.querySelector('.rx'), el = x.querySelector(`[data-q="${q}"]`), box = x.querySelector('#rq' + q) || el; box?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => el?.focus({ preventScroll: true }), 250) }
function lsTick() {
  const E = LS.E; clearInterval(LS.timer); if (E.rev) return;
  const f = () => {
    const el = document.getElementById('rxTm'); if (!el) return;
    if (E.mode === 'mock') { if (!E.endAt) return; const left = lsAfter - (Date.now() - E.endAt) / 1000; el.textContent = lsFmt(left); el.classList.toggle('low', left < 60); if (left <= 0) { clearInterval(LS.timer); alertBox(T('Time is up.', 'Vaqt tugadi.')); lsSubmit() } }
    else el.textContent = lsFmt((Date.now() - E.start) / 1000);
  };
  f(); LS.timer = setInterval(f, 1000);
}
/* the mock: parts play one after another, once, like the real exam */
function lsMockPlay(from, at) {
  const E = LS.E, t = E.t, a = lsAudio();
  E.ap = from; E.cur = from; lsRender();
  a.onended = () => { if (LS.E !== E || E.rev) return; if (E.ap < t.parts.length) lsMockPlay(E.ap + 1, 0); else { E.ap = 0; E.endAt = Date.now(); store.set('lscur', { k: E.key, ans: E.ans, start: E.start, ap: 0, apos: 0, endAt: E.endAt }); lsRender(); alertBox(T(`The recording has finished. You have ${lsAfter / 60} minutes to check your answers.`, `Yozuv tugadi. Javoblarni tekshirish uchun ${lsAfter / 60} daqiqa bor.`)) } };
  lsPlayPart(t.parts[from - 1], at || 0, true);
  lsWireBar(E);
  const keep = () => { if (LS.E !== E || E.rev || !E.ap) return; E.apos = a.currentTime; if (Math.round(a.currentTime) % 3 === 0) store.set('lscur', { k: E.key, ans: E.ans, start: E.start, ap: E.ap, apos: E.apos, endAt: E.endAt }) };
  a.addEventListener('timeupdate', keep);
}
function lsAsk(msg, yes, no) {
  return new Promise(res => {
    document.querySelector('.lask')?.remove();
    const d = document.createElement('div'); d.className = 'lstart lask';
    d.innerHTML = `<div class="card"><p style="font-size:17px;line-height:1.5;margin:4px 0 14px">${esc(msg)}</p><div class="row" style="justify-content:center"><button class="pri big" data-a="1">${esc(yes)}</button><button class="big" data-a="0">${esc(no)}</button></div></div>`;
    d.onclick = e => { const b = e.target.closest('[data-a]'); if (!b && e.target !== d) return; d.remove(); res(!!b && b.dataset.a === '1') };
    document.body.appendChild(d);
  });
}
function lsClose() { lsStop(); document.querySelector('.rx')?.remove(); document.querySelector('.rmod')?.remove(); document.querySelector('.lstart')?.remove() }

RV.ltest = async function (id) {
  lsStop(); const [n0, mode, p0] = String(id || '').split('|'), n = +n0, part = +p0 || 0;
  if (!n || n > LS.n || !['mock', 'part'].includes(mode)) return go('listening');
  app.innerHTML = skel(3); await lsState();
  if (lsLocked(n)) return go('premium');
  let t; try { t = await lsLoad(n) } catch (e) { if (e.code === 'login' || /wrong pin/i.test(e.message)) { store.set('afterLogin', 'listening'); return go('account') } if (/premium/i.test(e.message)) return go('premium'); app.innerHTML = `<div class="card"><p>${T('Could not open the test', 'Testni ochib boʻlmadi')}: ${esc(e.message)}</p><button data-go="listening">← Listening</button></div>`; return }
  if (mode === 'part' && !t.parts[part - 1]) return go('listening');
  const key = lsKey(n, mode, part), cur = store.get('lscur', null), resume = cur && cur.k === key && Date.now() - cur.start < 3 * 3600e3;
  LS.E = { t, mode, part, key, cur: mode === 'part' ? part : 1, ans: resume ? cur.ans : {}, start: resume ? cur.start : Date.now(), rev: false, back: mode === 'part' ? 'lpart' : 'listening', backId: mode === 'part' ? part : undefined, ap: 0, apos: 0, endAt: resume ? cur.endAt || 0 : 0 };
  const E = LS.E;
  app.innerHTML = `<div class="card" style="max-width:560px;margin:4vh auto;text-align:center"><p class="note">${T('The test is open.', 'Test ochiq.')}</p><button class="pri" id="lsBack">${T('Back to the test', 'Testga qaytish')}</button></div>`;
  $('#lsBack').onclick = () => lsRender();
  if (mode === 'part') { lsRender(); if (resume) alertBox(T('Your earlier answers were restored.', 'Avvalgi javoblaringiz tiklandi.')); return }
  if (resume && E.endAt) { lsRender(); return }
  /* mock: a start screen (browsers need a tap before audio plays) */
  lsRender();
  const d = document.createElement('div'); d.className = 'lstart';
  const rs = resume && cur.ap;
  d.innerHTML = `<div class="card"><div style="font-size:46px">🎧</div><h2 style="margin:6px 0">Listening Test ${n}</h2><p style="font-size:17px;line-height:1.55">${T('6 parts, 35 questions. Each recording is played twice, like the real exam. You can pause the audio with the ⏸ button at the top. Before each part you have time to read the questions. After the last part you get 3 minutes to check.', '6 ta part, 35 ta savol. Har bir yozuv ikki marta eshittiriladi, xuddi haqiqiy imtihondagidek. Audioni yuqoridagi ⏸ tugmasi bilan toʻxtatib turish mumkin. Har bir partdan oldin savollarni oʻqish uchun vaqt beriladi. Oxirgi partdan keyin tekshirish uchun 3 daqiqa bor.')}</p>
   <p class="note">🔊 ${T('Put on headphones and check the volume.', 'Quloqchin taqing va ovoz balandligini tekshiring.')}</p><button class="pri big" id="lsGo">▶ ${rs ? T('Continue from Part ', 'Davom etish: Part ') + cur.ap : T('Start the test', 'Testni boshlash')}</button></div>`;
  document.body.appendChild(d);
  d.querySelector('#lsGo').onclick = () => { d.remove(); if (!rs) E.start = Date.now(); lsMockPlay(rs ? cur.ap : 1, rs ? Math.max(0, (cur.apos || 0) - 3) : 0) };
};

async function lsSubmit() {
  const E = LS.E; clearInterval(LS.timer); if (LS.au) LS.au.pause();
  const qs = lsQsOf(E), secs = Math.round((Date.now() - E.start) / 1000);
  E.score = qs.filter(q => lsOk(E.t, q, E.ans[q])).length; E.tot = qs.length; E.secs = secs; E.rev = true; E.when = Date.now();
  try { localStorage.removeItem('czm_lscur') } catch (e) { }
  lsSaveLocal(E.t.id, E.mode, E.part, E.score, E.tot);
  const me = ME(); E.saved = null;
  if (me && cloudOn()) {
    const A = {}; qs.forEach(q => A[q] = E.ans[q] || '');
    try { E.pts = await rpc('listening_save', { p_sid: me.sid, p_pin: me.pin, p_test: E.t.id, p_mode: E.mode, p_part: E.mode === 'part' ? E.part : null, p_correct: E.score, p_total: E.tot, p_secs: secs, p_answers: A }); E.saved = true; LS.me = null }
    catch (e) { E.saved = false }
  }
  lsClose(); lsResult();
}

function lsResult() {
  const E = LS.E; if (!E || !E.rev) return go('listening');
  const t = E.t, parts = E.mode === 'mock' ? t.parts : [t.parts[E.part - 1]];
  const wrong = lsQsOf(E).filter(q => !lsOk(t, q, E.ans[q]));
  const pct = Math.round(E.score / E.tot * 100), s75 = (window.cz75 ? cz75(E.score, 35) : (window.cz75 ? cz75(E.score, 35) : Math.round(E.score / 35 * 75)));
  const bars = parts.map(P => { const q = lsQs(P), c = q.filter(x => lsOk(t, x, E.ans[x])).length; return `<div><span>Part ${P.n}</span><i><b style="width:${c / q.length * 100}%"></b></i><span><b>${c}</b>/${q.length}</span></div>` }).join('');
  const words = parts.flatMap(P => (P.words || []).map((w, i) => Object.assign({ id: 'l:' + t.id + ':' + P.n + ':' + i }, w)));
  const me = ME();
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><div class="row" style="justify-content:space-between"><button data-go="${E.back}" ${E.backId ? `data-id="${E.backId}"` : ''}>← ${T('Back', 'Orqaga')}</button><span class="note">Listening Test ${t.id} · ${E.mode === 'mock' ? T('Full mock', 'Toʻliq mock') : 'Part ' + E.part}</span></div>
  <div class="card rres" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="note">${T('Your result', 'Natijangiz')}</div><div class="big3">${E.score} / ${E.tot}</div><div class="note" style="margin-top:6px">${pct}% · ⏱ ${lsFmt(E.secs)}</div></div>
   ${E.mode === 'mock' ? `<div style="text-align:right"><div class="note">${T('Multilevel score (estimate)', 'Multilevel ball (taxminiy)')}</div><div class="big3" style="color:var(--acc)">${s75}<small style="font-size:20px;color:#fff">/75</small></div><span class="chip" style="--c:var(--acc);color:var(--acc-ink)">${cefr(s75)}</span></div>` : ''}</div>
   ${parts.length > 1 ? `<div class="rbars">${bars}</div>` : ''}
   ${me ? (E.saved === false ? `<p class="note" style="margin:12px 0 0">⚠️ ${T('Could not save online. Check the internet.', 'Onlayn saqlab boʻlmadi. Internetni tekshiring.')}</p>` : E.saved ? `<p class="note" style="margin:12px 0 0">✅ ${T('Saved to your account', 'Hisobingizga saqlandi')}${E.pts ? ` · +${E.pts} ${T('points', 'ball')}` : ''}</p>` : '') : `<p style="margin:12px 0 0"><button class="pri" data-go="account">${T('Sign up to save results', 'Natijani saqlash uchun roʻyxatdan oʻting')}</button></p>`}</div>
  <h2>${wrong.length ? `❌ ${T('Your mistakes', 'Xatolaringiz')} (${wrong.length})` : '🎉 ' + T('No mistakes!', 'Birorta xato yoʻq!')}</h2>
  ${wrong.length ? `<p class="note" style="margin-top:-6px">${T('Tap a question: you get the explanation, the transcript and the moment in the audio.', 'Savolni bosing: izoh, transkript va audiodagi oʻsha joy chiqadi.')}</p><div class="card" style="padding:8px 8px"><table class="tbl">${wrong.map(q => `<tr style="cursor:pointer" data-rw="${q}"><td style="width:46px"><span class="qn">${q}</span></td><td><span style="color:var(--red);text-decoration:line-through">${esc(E.ans[q] || '—')}</span> → <b style="color:var(--ok)">${esc(lsAns(t, q))}</b></td><td style="text-align:right"><button class="rexb">💡 ${T('Why', 'Izoh')}</button></td></tr>`).join('')}</table></div>` : ''}
  <div class="row" style="margin-top:16px"><button class="pri big" id="lsRev">🎧 ${T('Review with the audio and transcript', 'Audio va transkript bilan koʻrib chiqish')}</button><button class="big" data-go="ltest" data-id="${t.id}|${E.mode}${E.mode === 'part' ? '|' + E.part : ''}">🔁 ${T('Try again', 'Qayta ishlash')}</button></div>
  ${words.length ? `<h2>📚 ${T('Words from this test', 'Testdagi soʻzlar')} (${words.length})</h2><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="note">${T('Learn these words: they come up again in other tests.', 'Bu soʻzlarni yodlang: ular boshqa testlarda ham uchraydi.')}</span><button class="pri" id="lsCards">🃏 ${T('Add to my word cards', 'Soʻz kartalarimga qoʻshish')}</button></div><table class="rwl">${words.map(w => `<tr><td>${esc(w.en)}</td><td class="ps">${esc(w.pos)}</td><td>${esc(w.uz)}</td></tr>`).join('')}</table></div>` : ''}</div>`;
  app.querySelectorAll('[data-rw]').forEach(r => r.onclick = () => { const q = +r.dataset.rw; E.cur = lsPartOf(t, q).n; lsRender(); lsExplain(q) });
  $('#lsRev').onclick = () => { E.cur = E.mode === 'part' ? E.part : 1; lsRender() };
  const c = $('#lsCards'); if (c) c.onclick = () => { const L = store.get('rdwords', []), have = new Set(L.map(x => x.id)); let k = 0; for (const w of words) if (!have.has(w.id)) { L.push({ id: w.id, w: w.en, uz: w.uz, ex: '' }); k++ } store.set('rdwords', L); c.disabled = true; c.textContent = '✅ ' + T(`${k} words added. Find them in My plan → Today's words.`, `${k} ta soʻz qoʻshildi. Ularni «Mening rejam → Bugungi soʻzlar» da topasiz.`) };
  anim();
}

function lsExplain(q) {
  const E = LS.E, t = E.t, A = t.ans[q]; if (!A) return;
  const P = lsPartOf(t, q), v = E.ans[q] || '', ok = lsOk(t, q, v);
  document.querySelector('.rmod')?.remove();
  const m = document.createElement('div'); m.className = 'rmod';
  m.innerHTML = `<div class="card rexp" role="dialog" aria-modal="true"><div class="row" style="justify-content:space-between"><h3 style="margin:0"><span class="qn">${q}</span> ${ok ? '✅ ' + T('Correct', 'Toʻgʻri') : '❌ ' + T('Mistake', 'Xato')}</h3><button id="rmX" aria-label="Close">✕</button></div>
   <div class="yr"><span class="note">${T('Your answer', 'Sizning javobingiz')}</span><b style="color:${ok ? 'var(--ok)' : 'var(--red)'}">${esc(lsShow(t, q, v) || '—')}</b><span class="note">${T('Correct answer', 'Toʻgʻri javob')}</span><b style="color:var(--ok)">${esc(lsShow(t, q, t.ans[q].a[0]) === t.ans[q].a[0] ? lsAns(t, q) : lsShow(t, q, t.ans[q].a[0]))}</b></div>
   ${A.t != null ? `<button class="pri" id="rmPlay" style="width:100%">🎧 ${T('Listen to this moment', 'Shu joyni tinglash')} (${lsFmt(A.t)})</button>` : ''}
   ${A.ev ? `<div class="box"><small>${T('In the audio', 'Audioda')}</small>${esc(A.ev)}${A.evuz ? `<span style="display:block;color:var(--mut);margin-top:4px">${esc(A.evuz)}</span>` : ''}</div>` : ''}
   ${A.uz ? `<div class="box"><small>${T('Explanation', 'Izoh')}</small>${esc(A.uz)}</div>` : ''}
   ${A.why ? `<div class="box"><small>${T('Why not the others', 'Nega boshqasi emas')}</small>${esc(A.why)}</div>` : ''}
   ${A.note ? `<div class="box"><small>✍️ ${T('What to write while listening', 'Tinglayotganda nima yozish kerak')}</small>${esc(A.note)}</div>` : ''}
   <div class="row" style="margin-top:10px"><button id="rmX2">${T('Close', 'Yopish')}</button></div></div>`;
  document.body.appendChild(m);
  const pl = m.querySelector('#rmPlay'), a = lsAudio();
  let mine = false; /* this window started the audio: its button now pauses / resumes it */
  const sync = () => { if (!pl || !document.body.contains(pl)) { a.removeEventListener('play', sync); a.removeEventListener('pause', sync); return } if (!mine) return; pl.textContent = a.paused ? '▶ ' + T('Continue', 'Davom ettirish') : '⏸ ' + T('Pause', 'Toʻxtatish') };
  const close = () => { if (mine && !a.paused) { a.pause(); LS.stopAt = 0 } m.remove() };
  m.onclick = e => { if (e.target === m) close() }; m.querySelector('#rmX').onclick = close; m.querySelector('#rmX2').onclick = close;
  if (pl) {
    a.addEventListener('play', sync); a.addEventListener('pause', sync);
    pl.onclick = () => {
      if (mine && !a.paused) { a.pause(); return }
      if (mine && LS.stopAt && a.currentTime < LS.stopAt) { a.play().catch(() => { }); return }
      if (E.cur !== P.n) { E.cur = P.n; lsRender() }
      mine = true; lsPlayPart(P, Math.max(0, A.t - 1), true); LS.stopAt = A.t + 25; pl.textContent = '⏸ ' + T('Pause', 'Toʻxtatish');
    };
  }
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k) } });
}

/* ---------- download (print to PDF) ---------- */
async function lsPrint(n, btn) {
  const old = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = '…' }
  let t; try { await lsState(); if (lsLocked(n)) return go('premium'); t = await lsLoad(n) } catch (e) { if (btn) { btn.disabled = false; btn.textContent = old } if (e.code === 'login') return go('account'); return alertBox(e.message) }
  if (btn) { btn.disabled = false; btn.textContent = old }
  const gap = s => esc(s).replace(/\{\{(\d+)\}\}/g, (_, q) => ` <b>(${q})</b> __________ `);
  const opt = o => `<p class="o"><b>${o.k}</b> ${esc(o.text)}</p>`;
  const part = P => {
    let h = `<h2>Part ${P.n}</h2><p class="ins">${esc(P.instr)}</p>`;
    if (P.type === 'reply') h += P.qs.map(q => `<p><b>${q.n}.</b></p>` + q.opts.map(opt).join('')).join('');
    else if (P.type === 'gap') h += (P.title ? `<h3 style="text-align:center">${esc(P.title)}</h3>` : '') + P.lines.map(l => l.h ? `<h4>${esc(l.h)}</h4>` : `<p>${gap(l.t)}</p>`).join('');
    else if (P.type === 'match') h += P.qs.map(q => `<p><b>${q.n}.</b> ${esc(q.text)} ________</p>`).join('') + P.opts.map(opt).join('');
    else if (P.type === 'map') h += `<div style="max-width:560px">${P.img ? `<img src="${new URL(P.img, location.href).href}" style="width:100%">` : lsMapSVG(P.map)}</div>` + P.qs.map(q => `<p><b>${q.n}.</b> ${esc(q.text)} ________</p>`).join('');
    else if (P.type === 'mcq') h += P.groups.map(g => `<h3>${esc(g.title)}</h3><p><i>${esc(g.ctx)}</i></p>` + g.qs.map(q => `<p><b>${q.n}.</b> ${esc(q.text)}</p>` + q.opts.map(opt).join('')).join('')).join('');
    return h;
  };
  const key = t.parts.map(P => `<h3>Part ${P.n}</h3><table><tr><th>Q</th><th>${T('Answer', 'Javob')}</th><th>${T('Explanation', 'Izoh')}</th></tr>${lsQs(P).map(q => { const A = t.ans[q]; return `<tr><td><b>${q}</b></td><td><b>${esc(A.a.slice(0, 3).join(' / '))}</b></td><td>${esc(A.uz || '')}${A.ev ? `<br><i>${esc(A.ev)}</i>` : ''}</td></tr>` }).join('')}</table><h4>${T('Words', 'Yangi soʻzlar')}</h4><table>${(P.words || []).map(w => `<tr><td><b>${esc(w.en)}</b></td><td>${esc(w.pos)}</td><td>${esc(w.uz)}</td></tr>`).join('')}</table>`).join('');
  const tr = t.parts.map(P => `<h3>Part ${P.n}</h3>` + P.script.map(s => `<p>${s.sp ? `<b>${esc(s.sp)}:</b> ` : ''}${esc(s.text)}</p>`).join('')).join('');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>CEFRprep - Listening Test ${n}</title><style>@page{size:A4;margin:14mm}body{font:12.5px/1.5 Onest,Arial,sans-serif;color:#0f2a4a}h1{font-size:22px;margin:0 0 4px;color:#0f2a4a}h2{font-size:17px;margin:18px 0 6px;color:#1b5fa8;border-bottom:2px solid #3ddc97;padding-bottom:3px;break-after:avoid}h3{font-size:14px;margin:12px 0 4px}h4{margin:10px 0 4px}p{margin:0 0 7px}.o{margin-left:18px}.ins{background:#f1e6f7;padding:6px 10px;border-radius:6px}table{width:100%;border-collapse:collapse;margin:4px 0 10px}td,th{border:1px solid #d9c9e3;padding:4px 6px;text-align:left;vertical-align:top}.pb{break-before:page}.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #340040;padding-bottom:6px;margin-bottom:10px}svg{width:100%;height:auto}</style></head><body>
   <div class="hd"><div><h1>Multilevel Listening Test ${n}</h1><div>6 parts · 35 questions · ~35 minutes</div></div><div style="text-align:right"><b>CEFRprep</b><br><span style="font-size:9.5px;color:#5b6b80">by Xurshidbek Rasulov</span><br>Listening</div></div>${t.parts.map(part).join('')}
   <div class="pb"></div><h1>${T('Answer key and explanations', 'Javoblar va izohlar')}</h1>${key}<div class="pb"></div><h1>${T('Transcript', 'Transkript')}</h1>${tr}</body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(window.wmHTML ? wmHTML(html) : html); f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print() } catch (e) { const w = window.open('', '_blank'); if (w) { w.document.write(window.wmHTML ? wmHTML(html) : html); w.document.close() } } setTimeout(() => f.remove(), 60000) }, 600);
}

/* ---------- teacher: Listening results ---------- */
RV.lres = async function () {
  lsStop(); app.innerHTML = skel(4);
  let L; try { L = await rpc('t_listening', { pw: tpw() }) } catch (e) { app.innerHTML = `<div class="card"><p class="note">${/function|schema/i.test(e.message) ? T('Run listening_setup.sql in Supabase first.', 'Avval Supabase da listening_setup.sql ni ishga tushiring.') : esc(e.message)}</p></div>`; return }
  const mocks = L.filter(r => r.m === 'mock'), avg = mocks.length ? Math.round(mocks.reduce((a, r) => a + r.c, 0) / mocks.length * 10) / 10 : '–';
  const people = new Set(L.map(r => r.sid)).size;
  app.innerHTML = `<h1>🎧 Listening ${T('results', 'natijalari')}</h1>
  <div class="stats"><div class="card stat" style="--c:var(--blue)"><div class="big2">${L.length}</div><div class="note">${T('attempts (120 days)', 'urinish (120 kun)')}</div></div><div class="card stat" style="--c:var(--a2)"><div class="big2">${people}</div><div class="note">${T('students', 'oʻquvchi')}</div></div><div class="card stat" style="--c:var(--c1)"><div class="big2">${avg}</div><div class="note">${T('average mock score /35', 'oʻrtacha mock /35')}</div></div></div>
  <div class="card" style="margin-top:16px"><div class="row" style="margin-bottom:10px"><input id="lq" placeholder="${T('Search by name or phone', 'Ism yoki telefon boʻyicha qidirish')}" style="flex:1;min-width:200px"><select id="lm" style="width:auto"><option value="">${T('All', 'Hammasi')}</option><option value="mock">Mock</option><option value="part">Part</option></select></div>
  ${L.length ? `<table class="tbl stack" id="lt"><tr><th>${T('Student', 'Oʻquvchi')}</th><th>Test</th><th>${T('Result', 'Natija')}</th><th>${T('Time', 'Vaqt')}</th><th>${T('Date', 'Sana')}</th><th></th></tr>${L.map(r => `<tr data-n="${esc((r.name + ' ' + (r.phone || '')).toLowerCase())}" data-m="${r.m}"><td><b>${esc(r.name)}</b>${r.prem ? ' <span class="pill rprem" style="font-size:11px">⭐</span>' : ''}<div class="note" style="font-size:13px">${esc([r.group, r.phone ? '+' + r.phone : ''].filter(Boolean).join(' · '))}</div></td><td>Test ${r.t} · ${r.m === 'mock' ? 'Mock' : 'Part ' + r.p}</td><td><b>${r.c}/${r.n}</b>${r.m === 'mock' ? ` <span class="note">≈${(window.cz75 ? cz75(r.c, 35) : Math.round(r.c / 35 * 75))}/75</span>` : ''}</td><td>${lsFmt(r.secs)}</td><td>${new Date(r.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td><td><button data-lr="${r.id}">${T('Answers', 'Javoblar')}</button></td></tr>`).join('')}</table>` : `<p class="note">${T('No Listening attempts yet.', 'Hali Listening urinishlari yoʻq.')}</p>`}</div>`;
  const filt = () => { const q = $('#lq').value.toLowerCase().trim(), m = $('#lm').value; app.querySelectorAll('#lt tr[data-n]').forEach(tr => tr.classList.toggle('hide', !!(q && !tr.dataset.n.includes(q)) || !!(m && tr.dataset.m !== m))) };
  $('#lq').oninput = filt; $('#lm').onchange = filt;
  app.querySelectorAll('[data-lr]').forEach(b => b.onclick = async () => {
    b.disabled = true; try {
      const r = await rpc('t_listening_one', { pw: tpw(), p_id: +b.dataset.lr }); const t = await lsLoad(r.t);
      LS.E = { t, mode: r.m, part: r.p || 0, ans: r.answers || {}, rev: true, score: r.c, tot: r.n, secs: r.secs || 0, cur: r.m === 'part' ? r.p : 1, back: 'lres', key: '', saved: undefined };
      lsRender(); const top = document.querySelector('.rx-top b'); if (top) top.textContent = r.name + ' · Test ' + r.t;
      const rr = document.getElementById('rxRes'); if (rr) rr.remove();
    } catch (e) { alertBox(e.message) } b.disabled = false;
  });
};
