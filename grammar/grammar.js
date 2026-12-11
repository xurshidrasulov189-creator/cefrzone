/* CEFR ZONE — Grammar: 30 lessons (A2–B1, B1–B2, B2–C1 × 10), one per grammar topic of the personal study plan.
   Each lesson: explanation in Uzbek with formulas and examples, typical mistakes, exercises (multiple choice, gap fill,
   correct the mistake) with instant checking, then "use it in Speaking" (record yourself, sample answer) and
   "use it in Writing" (the structure is counted live, sample answer).
   Loaded after reading/reading.js (RD, rdState) and premium/premium.js; uses the main script's helpers (exported to window).
   Progress is kept in the browser (store 'grDone', drafts in 'grWr'). */
const GR = { L: null, band: '', step: {} };
const GR_B = {
  low: { n: 'A2–B1', c: 'var(--a2)', d: ['Foundation · 10 lessons', 'Asos · 10 ta dars'] },
  mid: { n: 'B1–B2', c: 'var(--b1)', d: ['Intermediate · 10 lessons', 'Oʻrta · 10 ta dars'] },
  high: { n: 'B2–C1', c: 'var(--b2)', d: ['Advanced · 10 lessons', 'Yuqori · 10 ta dars'] },
};
/* plan task text → lesson id (same strings as PM_GR in premium.js), so old and new plans get an Open button */
const GR_PLAN = {
  'Present Simple va Present Continuous': 'g01', 'Past Simple (toʻgʻri va notoʻgʻri feʼllar)': 'g02', 'Present Perfect va Past Simple farqi': 'g03',
  'Future: will / going to / Present Continuous': 'g04', 'Comparatives va superlatives': 'g05', 'Modal verbs: can, must, have to, should': 'g06',
  'Countable / uncountable: much, many, a lot of': 'g07', 'Articles: a / an / the': 'g08', 'Prepositions of time and place': 'g09', 'Zero va First Conditional': 'g10',
  'Second Conditional': 'g11', 'Third Conditional': 'g12', 'Passive Voice (barcha zamonlarda)': 'g13', 'Relative clauses: who, which, that, whose': 'g14',
  'Reported speech': 'g15', 'Gerund va infinitive (enjoy doing / want to do)': 'g16', 'Past Perfect va Past Continuous': 'g17',
  "Modals of deduction: must / might / can't have": 'g18', 'Used to / be used to / get used to': 'g19', 'Linking words: although, however, despite, whereas': 'g20',
  'Mixed conditionals': 'g21', 'Inversion: Not only…, Rarely…, Had I known…': 'g22', 'Cleft sentences: What I like is…, It was… that…': 'g23',
  'Participle clauses': 'g24', 'Advanced passive: It is said that…, He is believed to…': 'g25', "Wish / If only / I'd rather": 'g26',
  'Hedging: tend to, it could be argued that…': 'g27', 'Future Perfect va Future Continuous': 'g28', 'Noun phrases va nominalisation': 'g29', 'Emphasis: do / does / did, such / so': 'g30',
};
/* longest match first, so "Third Conditional" is not taken for "Mixed conditionals" etc. */
function grFind(text) { const t = String(text || ''); let best = null; for (const k in GR_PLAN) if (t.includes(k) && (!best || k.length > best.length)) best = k; return best ? GR_PLAN[best] : null }
window.grFind = grFind;
const GR_FREE = ['g01', 'g02', 'g03', 'g11', 'g12', 'g13', 'g21', 'g22', 'g23'];
const grPrem = () => !!(typeof RD !== 'undefined' && RD.me && RD.me.premium);
const grLocked = id => !GR_FREE.includes(id) && !grPrem();
const grDone = () => store.get('grDone', {});
function grSave(id, k, v) { const d = grDone(); d[id] = Object.assign({}, d[id], { [k]: v }); store.set('grDone', d) }
const grFull = x => !!x && x.ex >= 70 && x.sp && x.wr;
const grNorm = s => String(s || '').toLowerCase().replace(/[’‘`ʼ]/g, "'").replace(/[—–]/g, '-').replace(/[.,!?;:"]/g, ' ').replace(/\s+/g, ' ').trim();
const grOk = (val, ans) => { const v = grNorm(val); return !!v && String(ans).split('|').some(a => grNorm(a) === v) };
const grHi = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b class="grh">$1</b>');
function grSay(txt, b) {
  try { speechSynthesis.cancel(); if (b && b.classList.contains('on')) { b.classList.remove('on'); return }
    document.querySelectorAll('.grsay.on').forEach(x => x.classList.remove('on'));
    const u = new SpeechSynthesisUtterance(String(txt).replace(/\*\*/g, '')); u.lang = 'en-GB'; u.rate = .95;
    if (b) { b.classList.add('on'); u.onend = u.onerror = () => b.classList.remove('on') } speechSynthesis.speak(u) } catch (e) { }
}
function grStop() { try { speechSynthesis.cancel() } catch (e) { } if (GR.rec) { try { GR.rec.stop() } catch (e) { } GR.rec = null } clearInterval(GR.tm) }

(function () {
  const css = `
.grhero{background:linear-gradient(160deg,color-mix(in srgb,#2f6fd6 50%,var(--plum)) 0%,var(--plum) 62%,#1c0022 100%)}
.grlv{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0 6px}
.grlv button{flex:1;min-width:150px;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:12px 16px;border-radius:16px;text-align:left;border:2px solid var(--line)}
.grlv button b{font-size:22px}.grlv button.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.grgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:12px;margin-top:8px}
.grc{display:flex;flex-direction:column;gap:6px;text-align:left;padding:14px 16px;position:relative}
.grc .ic{font-size:30px;line-height:1}.grc b{font-size:16.5px;line-height:1.3;padding-right:34px}.grc .meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:auto}
.grc .no{position:absolute;top:12px;right:14px;font-weight:800;color:var(--mut);font-size:13px}
.grc.dn{border-color:color-mix(in srgb,var(--a2) 60%,transparent)}.grc.lk{opacity:.78}
.grw{max-width:860px;margin:0 auto}
.grsteps{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 6px;padding:8px 0}
.grsteps button{padding:7px 13px;border-radius:99px;font-size:14px}.grsteps button.on{background:var(--plum);color:#fff;border-color:var(--plum)}
.grsteps button.ok:not(.on){border-color:var(--a2);color:var(--a2)}
.grsec{margin:14px 0}.grsec h3{margin:0 0 6px}.grsec p{margin:0 0 10px;line-height:1.6}
.grf{font-family:ui-monospace,Menlo,Consolas,monospace;background:color-mix(in srgb,var(--acc) 30%,var(--card));border-left:4px solid var(--plum);padding:8px 12px;border-radius:10px;margin:8px 0;font-size:15px;white-space:pre-wrap}
.grex{list-style:none;padding:0;margin:6px 0}.grex li{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-bottom:1px dashed var(--line)}
.grex li .en{font-weight:600}.grex li .uz{display:block;color:var(--mut);font-size:14px;font-weight:400}
.grsay{padding:2px 9px;font-size:14px;min-height:0;flex:none}.grsay.on{background:var(--acc);color:var(--acc-ink);border-color:var(--acc)}
.grmis{width:100%;border-collapse:collapse}.grmis td{padding:9px 6px;border-bottom:1px dashed var(--line);vertical-align:top}
.grmis .w{color:#c0264b;text-decoration:line-through;text-decoration-thickness:1px}.grmis .r{color:#0b7a4f;font-weight:700}.grmis .n{color:var(--mut);font-size:14px}
.grq{padding:10px 0;border-bottom:1px dashed var(--line)}.grq>p{margin:0 0 6px;font-weight:600}
.grq label.op{display:flex;gap:8px;align-items:flex-start;padding:5px 8px;border-radius:10px;cursor:pointer;margin:0;text-transform:none;letter-spacing:0;font-size:16px;color:var(--ink);font-weight:400}
.grq label.op:hover{background:var(--soft)}.grq label.op input{margin-top:5px;width:auto;flex:none;min-height:0}
.grq input.gi{max-width:420px}.grq.ok,.grq.bad{border-left:4px solid var(--a2);padding-left:10px}.grq.bad{border-left-color:#e11d48}
.grq label.ok{background:color-mix(in srgb,var(--a2) 28%,transparent)!important;font-weight:700}.grq label.bad{background:color-mix(in srgb,#e11d48 20%,transparent)!important}
.grq .ans{display:block;font-size:14px;color:#0b7a4f;font-weight:700;margin-top:4px}.grq .why{display:block;font-size:14px;color:var(--mut);margin-top:2px}
.grsc{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:18px;padding:12px 16px}
.grh{background:color-mix(in srgb,var(--acc) 60%,transparent);border-radius:4px;padding:0 2px}
.grmodel{margin-top:8px;padding:12px 14px;border-radius:14px;background:var(--soft);line-height:1.7}
.grrec{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.grrec audio{height:36px;max-width:100%}
.grrec .on{background:#e11d48;color:#fff;border-color:#e11d48}
.grwr textarea{width:100%;min-height:170px;font:inherit;line-height:1.6}
.grmeter{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}.grmeter span{padding:4px 11px;border-radius:99px;background:var(--soft);font-weight:700;font-size:14px}
.grmeter span.ok{background:#e6f7ef;color:#0b7a4f}
.grnext{display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap;margin-top:18px}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

async function grLoad() {
  if (!GR.L) { const r = await fetch('grammar/lessons.json?v=1', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); GR.L = await r.json() }
  return GR.L;
}

/* ---------- list ---------- */
RV.grammar = async function (band) {
  grStop();
  if (GR_B[band]) { GR.band = band; store.set('grBand', band) }
  band = GR.band || (GR.band = store.get('grBand', 'low'));
  app.innerHTML = skel(2) + skel(3);
  let L; try { L = await grLoad() } catch (e) { app.innerHTML = `<div class="card"><p>${T('Could not load the lessons', 'Darslarni yuklab boʻlmadi')}: ${esc(e.message)}</p><button data-go="home">←</button></div>`; return }
  if (typeof rdState === 'function') await rdState().catch(() => { });
  const D = grDone(), prem = grPrem(), full = L.filter(x => grFull(D[x.id])).length;
  const status = prem ? `<span class="pill rprem">⭐ Premium</span><span style="flex:1;min-width:220px">${T('All 30 lessons are open for you.', 'Barcha 30 ta dars siz uchun ochiq.')}</span>`
    : `<span class="pill">${T('Free plan', 'Bepul tarif')}</span><span style="flex:1;min-width:220px">${T('The first 3 lessons of each level are free. Premium opens all 30 lessons.', 'Har bir darajaning dastlabki 3 ta darsi bepul. Premium barcha 30 ta darsni ochadi.')}</span><button class="pri" data-go="premium">⭐ Premium</button>`;
  const list = L.filter(x => x.band === band);
  app.innerHTML = `<section class="rhero grhero"><div class="in"><h1>📐 <span>${T('Grammar', 'Grammatika')}</span></h1>
   <p>${T('Every grammar topic from your study plan: a clear explanation in Uzbek, typical mistakes, exercises with instant checking, and practice using the structure in Speaking and Writing.', 'Rejangizdagi har bir grammatika mavzusi: oʻzbekcha tushuntirish, koʻp uchraydigan xatolar, darhol tekshiriladigan mashqlar va shu qoidani Speaking hamda Writingda qoʻllash.')}</p>
   <div class="facts"><div><b>30</b>${T('lessons', 'dars')}</div><div><b>450</b>${T('exercises', 'mashq')}</div><div><b>${full}</b>${T('completed', 'tugatilgan')}</div></div></div></section>
  <div class="rstat"><div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px">${status}</div></div>
  <div class="grlv">${Object.entries(GR_B).map(([k, B]) => `<button class="${k === band ? 'on' : ''}" style="--c:${B.c}" data-grb="${k}"><b>${B.n}</b><span class="note">${esc(T(...B.d))}</span></button>`).join('')}</div>
  <p class="note">${T('Each lesson: 1 Rule · 2 Mistakes · 3 Exercises · 4 Speaking · 5 Writing. A lesson is complete at 70% in the exercises plus Speaking and Writing.', 'Har dars: 1 Qoida · 2 Xatolar · 3 Mashqlar · 4 Speaking · 5 Writing. Mashqlarda 70% va Speaking hamda Writing bajarilsa, dars tugagan hisoblanadi.')}</p>
  <div class="grgrid">${list.map(x => { const lk = grLocked(x.id), d = D[x.id], f = grFull(d); return `<button class="card grc ${lk ? 'lk' : ''} ${f ? 'dn' : ''}" data-go="${lk ? 'premium' : 'gram'}" data-id="${x.id}"><span class="no">#${+x.id.slice(1)}</span><span class="ic">${x.ic}</span><b>${esc(x.t)}</b><span class="note">${esc(x.plan)}</span><span class="meta">${lk ? '<span class="pill">🔒 Premium</span>' : f ? `<span class="pill" style="background:#e6f7ef;color:#0b7a4f">✅ ${T('done', 'tugatildi')}</span>` : d ? `<span class="pill">${d.ex != null ? T('exercises', 'mashq') + ' ' + d.ex + '%' : T('started', 'boshlangan')}</span>` : ''}${d?.sp ? '<span class="pill">🎙 ✓</span>' : ''}${d?.wr ? '<span class="pill">✍️ ✓</span>' : ''}</span></button>` }).join('')}</div>`;
  app.querySelectorAll('[data-grb]').forEach(b => b.onclick = () => go('grammar', b.dataset.grb));
};

/* ---------- one lesson ---------- */
const GR_ST = () => [['rule', T('1 Rule', '1 Qoida')], ['mis', T('2 Mistakes', '2 Xatolar')], ['ex', T('3 Exercises', '3 Mashqlar')], ['sp', '4 Speaking'], ['wr', '5 Writing']];
RV.gram = async function (arg) {
  grStop();
  const [id, st0] = String(arg || '').split('|');
  app.innerHTML = skel(4);
  let L; try { L = await grLoad() } catch (e) { app.innerHTML = `<div class="card"><p>${esc(e.message)}</p><button data-go="grammar">←</button></div>`; return }
  const x = L.find(l => l.id === id); if (!x) return go('grammar');
  if (typeof rdState === 'function') await rdState().catch(() => { });
  if (grLocked(id)) return go('premium');
  GR.band = x.band; grSave(id, 'seen', 1);
  const fromPlan = sessionStorage.getItem('grFrom') === 'plan';
  let step = st0 || GR.step[id] || 'rule';
  const i = L.indexOf(x), nx = L[i + 1] && L[i + 1].band === x.band ? L[i + 1] : null;
  const steps = () => { const d = grDone()[id] || {}; return `<div class="grsteps">${GR_ST().map(([k, l]) => `<button data-grs="${k}" class="${k === step ? 'on' : ''} ${(k === 'ex' && d.ex >= 70) || (k === 'sp' && d.sp) || (k === 'wr' && d.wr) ? 'ok' : ''}">${l}${(k === 'ex' && d.ex != null) ? ' · ' + d.ex + '%' : ''}${(k === 'sp' && d.sp) || (k === 'wr' && d.wr) ? ' ✓' : ''}</button>`).join('')}</div>` };
  const head = () => `<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><span class="row" style="gap:8px"><button data-go="grammar" data-id="${x.band}">← ${T('Grammar', 'Grammatika')}</button>${fromPlan ? `<button data-go="plan">📅 ${T('Back to my plan', 'Rejaga qaytish')}</button>` : ''}</span><span class="pill" style="background:${GR_B[x.band].c};color:#fff">${GR_B[x.band].n}</span></div>
   <h1 style="margin:14px 0 2px">${x.ic} ${esc(x.t)}</h1><p class="note" style="margin:0 0 6px">${esc(x.plan)}</p><p style="margin:6px 0 0;line-height:1.6">${esc(x.intro)}</p>
   ${steps()}` ;
  const nextBtn = () => { const S = GR_ST().map(s => s[0]), k = S.indexOf(step); return `<div class="grnext">${k > 0 ? `<button data-grs="${S[k - 1]}">← ${GR_ST()[k - 1][1]}</button>` : '<span></span>'}${k < S.length - 1 ? `<button class="pri" data-grs="${S[k + 1]}">${GR_ST()[k + 1][1]} →</button>` : nx ? `<button class="pri" data-go="gram" data-id="${nx.id}">${T('Next lesson', 'Keyingi dars')}: ${esc(nx.t)} →</button>` : `<button class="pri" data-go="grammar" data-id="${x.band}">${T('All lessons', 'Barcha darslar')} →</button>`}</div>` };

  const body = {
    rule: () => `<div class="card">${x.sec.map(s => `<div class="grsec"><h3>${esc(s.h)}</h3><p>${esc(s.p)}</p>${s.f ? `<div class="grf">${esc(s.f)}</div>` : ''}<ul class="grex">${(s.e || []).map(e => `<li><button class="grsay" data-say="${esc(e[0])}" title="${T('Listen', 'Tinglash')}">🔊</button><span><span class="en">${esc(e[0])}</span><span class="uz">${esc(e[1])}</span></span></li>`).join('')}</ul></div>`).join('')}</div>`,
    mis: () => `<div class="card"><h3 style="margin-top:0">⚠️ ${T('Typical mistakes of Uzbek learners', 'Oʻzbek oʻquvchilari koʻp qiladigan xatolar')}</h3><table class="grmis">${x.mis.map(m => `<tr><td><span class="w">✗ ${esc(m[0])}</span><br><span class="r">✓ ${esc(m[1])}</span><br><span class="n">${esc(m[2])}</span></td></tr>`).join('')}</table></div>`,
    ex: () => `<div class="card" id="grEx">
      <h3 style="margin-top:0">A. ${T('Choose the correct answer', 'Toʻgʻri javobni tanlang')}</h3>${x.mc.map((q, j) => `<div class="grq" data-q="mc${j}"><p>${j + 1}. ${esc(q[0])}</p>${q[1].split('|').map((o, k) => `<label class="op"><input type="radio" name="mc${j}" value="${k}"><span>${esc(o)}</span></label>`).join('')}</div>`).join('')}
      <h3>B. ${T('Fill in the gap', 'Boʻsh joyni toʻldiring')}</h3><p class="note">${T('Write only the missing word(s). If there are two gaps, write both words in order.', 'Faqat tushib qolgan soʻz(lar)ni yozing. Ikkita boʻsh joy boʻlsa, ikkala soʻzni tartib bilan yozing.')}</p>${x.gap.map((q, j) => `<div class="grq" data-q="gap${j}"><p>${j + 1}. ${esc(q[0])}</p><input class="gi" autocomplete="off" autocapitalize="off" spellcheck="false" name="gap${j}"></div>`).join('')}
      <h3>C. ${T('Correct the mistake', 'Xatoni tuzating')}</h3><p class="note">${T('Rewrite the whole sentence correctly.', 'Butun gapni toʻgʻri qilib qayta yozing.')}</p>${x.err.map((q, j) => `<div class="grq" data-q="err${j}"><p>${j + 1}. <span class="w" style="color:#c0264b">${esc(q[0])}</span></p><input class="gi" style="max-width:none" autocomplete="off" spellcheck="false" name="err${j}" placeholder="${T('Correct sentence', 'Toʻgʻri gap')}"></div>`).join('')}
      <div class="card grsc" style="box-shadow:none"><button class="pri big" id="grChk">✔ ${T('Check answers', 'Tekshirish')}</button><button id="grRst">↺ ${T('Try again', 'Qayta ishlash')}</button><b id="grScore"></b></div></div>`,
    sp: () => `<div class="card"><h3 style="margin-top:0">🎙 ${T('Use it in Speaking', 'Speakingda qoʻllang')}</h3><p class="note">${T('Answer out loud and record yourself. Use the grammar of this lesson at least 3 times. Then listen, compare with the sample answer and repeat.', 'Javobni ovoz chiqarib ayting va yozib oling. Shu darsdagi grammatikani kamida 3 marta ishlating. Keyin tinglang, namuna bilan solishtiring va yana bir marta ayting.')}</p>
      ${x.sp.map((s, j) => `<div class="grsec" style="border-top:1px dashed var(--line);padding-top:12px"><span class="pill">${esc(s.p)}</span><p style="font-size:18px;font-weight:700;margin:8px 0">${esc(s.q)} <button class="grsay" data-say="${esc(s.q)}">🔊</button></p>
        <div class="grrec"><button class="pri" data-rec="${j}">🎙 ${T('Record', 'Yozib olish')}</button><span class="pill" id="grT${j}">${s.p === 'Part 1.1' ? '0:30' : s.p === 'Part 1.2' ? '0:45' : '2:00'}</span><span id="grA${j}"></span></div>
        <details style="margin-top:8px"><summary style="cursor:pointer;font-weight:700">💡 ${T('Sample answer', 'Namuna javob')}</summary><div class="grmodel">${grHi(s.m)} <button class="grsay" data-say="${esc(s.m)}">🔊</button></div></details></div>`).join('')}
      <label class="op" style="display:flex;gap:8px;align-items:center;margin-top:14px;text-transform:none;letter-spacing:0;font-size:16px;color:var(--ink)"><input type="checkbox" id="grSpOk" style="width:auto;min-height:0" ${grDone()[id]?.sp ? 'checked' : ''}> ${T('I answered both questions out loud using this grammar', 'Ikkala savolga shu grammatikani ishlatib ovoz chiqarib javob berdim')}</label></div>`,
    wr: () => { const w = x.wr, dr = (store.get('grWr', {})[id]) || ''; return `<div class="card grwr"><h3 style="margin-top:0">✍️ ${T('Use it in Writing', 'Writingda qoʻllang')}</h3><span class="pill">${esc(w.p)}</span><p style="font-size:17px;font-weight:700;margin:8px 0">${esc(w.q)}</p>
      <p class="note">${T(`Goal: at least ${w.min} words and this lesson's grammar at least ${w.need} times. The counter checks it as you type.`, `Maqsad: kamida ${w.min} soʻz va shu darsdagi grammatika kamida ${w.need} marta. Hisoblagich yozayotganingizda tekshiradi.`)}</p>
      <textarea id="grTx" placeholder="${T('Write here…', 'Shu yerga yozing…')}">${esc(dr)}</textarea><div class="grmeter" id="grM"></div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="pri" id="grWChk">✔ ${T('Check my text', 'Matnimni tekshirish')}</button></div><div id="grWOut"></div>
      <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">💡 ${T('Sample answer', 'Namuna javob')}</summary><div class="grmodel">${grHi(w.m)}</div></details>
      <p class="note" style="margin-top:12px">${T('Want a teacher-level check? Write a full task in the Writing section and get feedback there.', 'Toʻliq baho kerakmi? Writing boʻlimida toʻliq topshiriq yozing va u yerda feedback oling.')} <a href="#" data-go="writing">Writing →</a></p></div>` },
  };

  const draw = () => {
    grStop(); GR.step[id] = step;
    app.innerHTML = `<div class="grw">${head()}${body[step]()}${nextBtn()}</div>`;
    app.querySelectorAll('[data-grs]').forEach(b => b.onclick = () => { step = b.dataset.grs; draw(); const s = app.querySelector('.grsteps'); if (s && b.closest('.grnext')) s.scrollIntoView({ behavior: 'smooth' }) });
    app.querySelectorAll('[data-say]').forEach(b => b.onclick = () => grSay(b.dataset.say, b));
    if (step === 'ex') bindEx(); if (step === 'sp') bindSp(); if (step === 'wr') bindWr();
  };
  function bindEx() {
    const box = $('#grEx');
    $('#grChk').onclick = () => {
      let ok = 0, n = 0;
      x.mc.forEach((q, j) => { n++; const el = box.querySelector(`[data-q="mc${j}"]`), v = box.querySelector(`input[name="mc${j}"]:checked`), good = v && +v.value === q[2]; if (good) ok++;
        el.className = 'grq ' + (good ? 'ok' : 'bad'); el.querySelectorAll('label').forEach((l, k) => l.classList.toggle('ok', k === q[2])); if (v && !good) v.closest('label').classList.add('bad');
        el.querySelector('.why')?.remove(); el.insertAdjacentHTML('beforeend', `<span class="why">${esc(q[3] || '')}</span>`) });
      ['gap', 'err'].forEach(t => x[t].forEach((q, j) => { n++; const el = box.querySelector(`[data-q="${t}${j}"]`), inp = el.querySelector('input'), ans = t === 'gap' ? q[1] : q[1], why = t === 'gap' ? q[2] : q[2], good = grOk(inp.value, ans); if (good) ok++;
        el.className = 'grq ' + (good ? 'ok' : 'bad'); el.querySelectorAll('.ans,.why').forEach(e => e.remove());
        el.insertAdjacentHTML('beforeend', `${good ? '' : `<span class="ans">✓ ${esc(ans.split('|')[0])}</span>`}<span class="why">${esc(why || '')}</span>`) }));
      const pc = Math.round(ok / n * 100), prev = grDone()[id]?.ex; if (prev == null || pc > prev) grSave(id, 'ex', pc); if (window.exPts) exPts('grammar', id, Math.min(20, ok));
      $('#grScore').innerHTML = `${ok}/${n} · ${pc}% ${pc >= 70 ? '— ' + T('great, go on to Speaking!', 'aʼlo, Speakingga oʻting!') : '— ' + T('read the rule again and retry (70% needed).', 'qoidani qayta oʻqing va yana urinib koʻring (70% kerak).')}`;
      const s = app.querySelector('.grsteps'); if (s) s.outerHTML = steps();
      app.querySelectorAll('.grsteps [data-grs]').forEach(b => b.onclick = () => { step = b.dataset.grs; draw() });
    };
    $('#grRst').onclick = () => draw();
  }
  function bindSp() {
    app.querySelectorAll('[data-rec]').forEach(b => b.onclick = async () => {
      const j = +b.dataset.rec, s = x.sp[j], lim = s.p === 'Part 1.1' ? 30 : s.p === 'Part 1.2' ? 45 : 120, tEl = $('#grT' + j), aEl = $('#grA' + j);
      if (GR.rec && GR.recJ === j) { try { GR.rec.stop() } catch (e) { } return }
      grStop();
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch (e) { alertBox(T('Microphone is not available. Answer out loud anyway, then tick the box below.', 'Mikrofon ishlamayapti. Baribir ovoz chiqarib javob bering va pastdagi belgini qoʻying.')); return }
      const ch = []; let rec; try { rec = new MediaRecorder(stream) } catch (e) { stream.getTracks().forEach(t => t.stop()); alertBox(T('Recording is not supported in this browser.', 'Bu brauzerda yozib olish ishlamaydi.')); return }
      GR.rec = rec; GR.recJ = j; let left = lim; b.classList.add('on'); b.textContent = '⏹ ' + T('Stop', 'Toʻxtatish');
      const fmt = v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); tEl.textContent = fmt(left);
      GR.tm = setInterval(() => { left--; tEl.textContent = fmt(Math.max(0, left)); if (left <= 0) { try { rec.stop() } catch (e) { } } }, 1000);
      rec.ondataavailable = e => e.data.size && ch.push(e.data);
      rec.onstop = () => { clearInterval(GR.tm); stream.getTracks().forEach(t => t.stop()); GR.rec = null; b.classList.remove('on'); b.textContent = '🎙 ' + T('Record again', 'Qayta yozish');
        const url = URL.createObjectURL(new Blob(ch, { type: rec.mimeType || 'audio/webm' })); aEl.innerHTML = `<audio controls src="${url}"></audio>`; tEl.textContent = fmt(lim - Math.max(0, left)) };
      rec.start();
    });
    $('#grSpOk').onchange = e => { grSave(id, 'sp', e.target.checked ? 1 : 0); if (e.target.checked) alertBox('👍 ' + T('Speaking done. Now Writing!', 'Speaking bajarildi. Endi Writing!')) };
  }
  function bindWr() {
    const w = x.wr, tx = $('#grTx'), rx = new RegExp(w.rx, 'gim');
    const count = s => { const m = s.match(rx) || []; return { words: (s.trim().match(/[A-Za-z’']+/g) || []).length, hits: m.length, m } };
    const meter = () => { const c = count(tx.value); $('#grM').innerHTML = `<span class="${c.words >= w.min ? 'ok' : ''}">📝 ${c.words}/${w.min} ${T('words', 'soʻz')}</span><span class="${c.hits >= w.need ? 'ok' : ''}">📐 ${c.hits}/${w.need} ${T('times this grammar', 'marta shu grammatika')}</span>`; return c };
    let t0; tx.oninput = () => { meter(); clearTimeout(t0); t0 = setTimeout(() => { const d = store.get('grWr', {}); d[id] = tx.value.slice(0, 4000); store.set('grWr', d) }, 400) };
    meter();
    $('#grWChk').onclick = () => {
      const c = meter(), good = c.words >= w.min && c.hits >= w.need;
      const marked = esc(tx.value).replace(new RegExp(w.rx, 'gim'), m => `<b class="grh">${m}</b>`);
      $('#grWOut').innerHTML = `<div class="grmodel" style="margin-top:10px"><b>${good ? '✅ ' + T('Well done! The task is complete.', 'Barakalla! Topshiriq bajarildi.') : '✍️ ' + (c.words < w.min ? T(`Write ${w.min - c.words} more words.`, `Yana ${w.min - c.words} ta soʻz yozing.`) + ' ' : '') + (c.hits < w.need ? T(`Use this lesson's grammar ${w.need - c.hits} more time(s) — look at the sample answer.`, `Shu darsdagi grammatikani yana ${w.need - c.hits} marta ishlating — namuna javobga qarang.`) : '')}</b>
        <p class="note" style="margin:6px 0">${T('Highlighted: the structures the counter found. The counter checks that you used the structure, not every detail of grammar.', 'Belgilanganlari — hisoblagich topgan tuzilmalar. Hisoblagich tuzilmani ishlatganingizni tekshiradi, har bir grammatik detalni emas.')}</p><div style="white-space:pre-wrap">${marked}</div></div>`;
      if (good) { grSave(id, 'wr', 1); const d = grDone()[id]; if (grFull(d)) alertBox('🎉 ' + T('Lesson complete!', 'Dars toʻliq tugatildi!')) }
    };
  }
  draw();
};
