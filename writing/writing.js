/* CEFR ZONE — Writing section: practice by task (1.1, 1.2, Part 2), full 60-minute Writing mocks, feedback on every text,
   templates and useful phrases, template exercises, my history, teacher results.
   Loaded after reading/reading.js (uses its CSS, RD and rdState) and before the main script; uses the main script's
   helpers (exported to window) at call time: app, $, T, esc, rpc, ME, store, go, alertBox, skel, anim, cloudOn, isT, tpw, CLOUD. */
const WR = { tests: null, tpl: null, me: null, E: null, timer: 0, sending: false };
const WR_K = {
  t11: { n: 'Task 1.1', en: 'Informal email', uz: 'Norasmiy email', min: 45, max: 65, goal: '~50', mins: 10, ic: '💬', c: 'var(--a2)', d: ['To a friend · about 50 words', 'Doʻstga · ~50 soʻz'] },
  t12: { n: 'Task 1.2', en: 'Formal email', uz: 'Rasmiy email', min: 120, max: 150, goal: '120–150', mins: 20, ic: '✉️', c: 'var(--b2)', d: ['To an official · 120–150 words', 'Rasmiy shaxsga · 120–150 soʻz'] },
  t2: { n: 'Part 2', en: 'Essay / online discussion', uz: 'Esse / onlayn muhokama', min: 180, max: 200, goal: '180–200', mins: 30, ic: '🧠', c: 'var(--c1)', d: ['Your opinion with reasons · 180–200 words', 'Sabablar bilan fikringiz · 180–200 soʻz'] },
};
const WR_KS = ['t11', 't12', 't2'];
const WR_W = { t11: 15, t12: 25, t2: 35 };
const WR_TYPE = { A: ['Discussion', 'Ikki fikrni muhokama'], B: ['Agree / Disagree', 'Qoʻshilish / qoʻshilmaslik'], C: ['"Should" question', '«Should» savoli'], D: ['Opinion', 'Fikr'] };
const wrKN = k => WR_K[k].n + ' · ' + (LANG() !== 'uz' ? WR_K[k].en : WR_K[k].uz);
const wrWC = s => (String(s || '').match(/[A-Za-z0-9'’-]+/g) || []).length;
const wrFmt = s => { const neg = s < 0; s = Math.abs(Math.round(s)); return (neg ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const wrPrem = () => !!RD.me?.premium;
const wrFreeN = () => +(RD.cfg?.wfree ?? 3);
const WR_FREE_T = 3, wrOpen = n => wrPrem() || +n <= WR_FREE_T;
const wrLockBtn = () => `<button class="prembtn" data-go="rprem">🔒 Premium</button>`;
const wrLeft = () => wrPrem() ? Infinity : (WR.me ? WR.me.left : wrFreeN());
function wrStop() { clearInterval(WR.timer); WR.timer = 0; document.body.classList.remove('rdx-on') }
function wrClose() { wrStop(); document.querySelector('.wx')?.remove(); document.querySelector('.wmod')?.remove() }

/* ---------- data ---------- */
async function wrState(force) {
  await rdState(force).catch(() => { });
  const me = ME();
  if (!me || !cloudOn()) { WR.me = null; return }
  if (force || !WR.me || WR.me._sid !== me.sid) {
    try { WR.me = Object.assign(await rpc('writing_me', { p_sid: me.sid, p_pin: me.pin }) || {}, { _sid: me.sid }) }
    catch (e) { WR.me = null }
  }
}
/* tests 1-3 are open; 4+ come encrypted and open for Premium students and teachers (tools/protect.py) */
async function wrLoad() {
  if (ME() && typeof rdState === 'function') await rdState().catch(() => { });
  const want = wrPrem() || (isT() && tpw());
  if (WR.tests && (WR.full || !want)) return WR.tests;
  if (WR.loading) return WR.loading;
  WR.loading = (async () => {
    if (!WR.tests) { const r = await fetch('writing/tests_pub.json?v=5', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); WR.tests = (await r.json()).tests }
    if (want) {
      try {
        const x = await cpUnlock('writing', 'writing/tests.enc?v=1');
        if (x && x !== 'legacy' && x.tests) { const m = new Map(x.tests.map(t => [t.id, t])); WR.tests = WR.tests.map(t => m.get(t.id) || t); WR.full = true }
      } catch (e) { }
    }
    return WR.tests;
  })().finally(() => { WR.loading = null });
  return WR.loading;
}
async function wrLoadTpl() {
  if (!WR.tpl) { const r = await fetch('writing/templates.json?v=1', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); WR.tpl = await r.json() }
  return WR.tpl;
}
const wrTest = n => WR.tests.find(t => t.id === +n);
/* local progress: best per test and task, also without an account */
function wrDone(n, m, k) {
  const L = store.get('wrdone', {}); let b = L[n + ':' + m + ':' + (k || '')] || null;
  for (const d of WR.me?.done || []) if (d.t === n && d.m === m && (m === 'mock' || d.k === k)) { b = b || { at: d.at }; if (d.s != null && (b.s == null || d.s > b.s)) b.s = d.s; if (d.lv) b.lv = d.lv }
  return b;
}
function wrMarkDone(n, m, k, s, lv) { const L = store.get('wrdone', {}), key = n + ':' + m + ':' + (k || ''); const o = L[key] || {}; L[key] = { at: Date.now(), s: s != null ? Math.max(s, o.s ?? 0) : (o.s ?? null), lv: lv || o.lv }; store.set('wrdone', L) }

/* ---------- styles ---------- */
(function () {
  const css = `
.wparts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}@media(max-width:820px){.wparts{grid-template-columns:1fr}}
.wtc .pp{display:flex;gap:6px;flex-wrap:wrap}.wtc .pp button{min-height:36px;padding:4px 10px;font-size:14px;border-radius:10px}
.wtc .pp button.ok{background:color-mix(in srgb,var(--ok) 14%,var(--card));border-color:color-mix(in srgb,var(--ok) 40%,var(--line))}
.wtools{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:12px}
.wtool{display:flex!important;flex-direction:row!important;gap:14px;align-items:center!important;justify-content:flex-start!important;text-align:left;padding:18px;border-radius:18px}.wtool .i{font-size:34px;flex:none;position:static}.wtool>span:last-child{display:block;flex:1;min-width:0}.wtool b{font-size:18px;display:block;margin-bottom:2px}
.wfb{margin-top:14px}
.wmsg{background:var(--card);border:1px solid var(--line);border-left:5px solid var(--acc);border-radius:14px;padding:14px 18px;margin:0 0 16px;font-size:16px;line-height:1.6}
.wmsg p{margin:0 0 8px}.wmsg .fr{font-weight:700}
.wtask{background:var(--soft);border-radius:14px;padding:12px 16px;margin:0 0 14px}.wtask .h{display:flex;justify-content:space-between;gap:8px;font-weight:800;color:var(--plum);margin-bottom:4px;flex-wrap:wrap}
.wtask.on{outline:3px solid var(--acc)}
.wed{display:flex;flex-direction:column;gap:8px;height:100%}
.wed textarea{flex:1;min-height:46vh;resize:vertical;font:17px/1.65 Onest,system-ui,sans-serif;padding:14px 16px;border-radius:14px;border:2px solid var(--line);background:var(--bg)}
.wed textarea:focus{border-color:var(--blue);outline:none}
.wwc{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:14px}
.wwc b{font-size:16px}.wwc .lo{color:#b86e00}.wwc .ok{color:var(--ok)}.wwc .hi{color:var(--red)}
.wchips{display:flex;flex-wrap:wrap;gap:6px}.wchips button{min-height:30px;padding:3px 10px;font-size:13px;border-radius:99px;font-weight:600}
.wchips .g{width:100%;font-size:12px;font-weight:800;color:var(--mut);text-transform:uppercase;letter-spacing:.04em;margin-top:6px}
.whelp{border:1px dashed var(--line);border-radius:14px;padding:10px 12px;max-height:38vh;overflow:auto;background:var(--card);flex:none}
@media(max-width:820px){.whelp{max-height:52vh}}
.wht{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}.wht button{min-height:32px;padding:2px 12px;font-size:13px;border-radius:99px}.wht button.on{background:var(--plum);color:#fff;border-color:var(--plum)}
.wid{margin:0 0 8px}.wid b{display:block;color:var(--plum);font-size:14px}.wid b small{color:var(--mut);font-weight:600}.wid ul{margin:2px 0 0;padding-left:18px;font-size:14px;line-height:1.5}.wid li small{display:block;color:var(--mut)}.wid li button{min-height:0;padding:0 6px;font-size:12px;border-radius:99px;margin-left:4px}
.wpos{background:color-mix(in srgb,var(--acc) 35%,var(--card));border-radius:10px;padding:6px 10px;font-size:14px;margin-bottom:8px}
.wslot{font-size:14px;margin:0 0 6px}.wslot i{color:var(--mut)}
.wuzb{min-height:32px;padding:2px 12px;font-size:13px;margin:0 0 10px}.wuz{background:#f1e6f7;color:#2a0033;border-left:4px solid var(--plum);border-radius:10px;padding:8px 12px;margin:-6px 0 14px;font-size:15px;line-height:1.5}.wuz .l{font-size:12px;font-weight:800;color:var(--plum);text-transform:uppercase;letter-spacing:.04em}
.wsend{position:fixed;inset:0;z-index:45;background:rgba(20,0,30,.55);display:grid;place-items:center;padding:16px}
.wsend .card{max-width:460px;text-align:center}
.wres{background:linear-gradient(135deg,var(--plum),var(--blue));color:#fff;border:0}.wres .note{color:#e3d2ec}.wres .big3{font-size:46px;font-weight:800;line-height:1}
.wmk{display:grid;grid-template-columns:150px 1fr 44px;gap:10px;align-items:center;font-size:14px;margin:4px 0}.wmk i{height:9px;border-radius:9px;background:var(--line);overflow:hidden}.wmk i b{display:block;height:100%;background:var(--c,var(--blue))}
.wfb h3{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.wfb .box{background:var(--soft);border-radius:12px;padding:10px 14px;margin:10px 0;line-height:1.55}
.wfb .box small{display:block;font-weight:800;color:var(--mut);margin-bottom:4px;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.wfb .txt{white-space:pre-wrap;font-size:16px;line-height:1.65}
.wfb table{width:100%;border-collapse:collapse}.wfb td{padding:7px 6px;border-bottom:1px solid var(--line);vertical-align:top;font-size:15px}
.wtabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.wtabs button{min-height:36px;padding:4px 12px;font-size:14px;border-radius:99px}.wtabs button.on{background:var(--plum);color:#fff;border-color:var(--plum)}
.wtpl{white-space:pre-wrap;background:#fbf8e1;border:1px solid #efe7a8;border-radius:14px;padding:14px 16px;font:15px/1.65 Onest,system-ui,sans-serif;color:#2e0836}
.wtpl .s{background:var(--acc);border-radius:6px;padding:0 4px;font-weight:700}
.wtbl{width:100%;border-collapse:collapse;margin:8px 0}.wtbl td,.wtbl th{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left;vertical-align:top;font-size:15px}.wtbl th{font-size:13px;color:var(--mut)}
.wgold{border:2px solid var(--acc);background:#fdffe0;border-radius:14px;padding:12px 14px;margin:12px 0}
.wq{margin:0 0 14px;padding:14px;border-radius:14px;border:1px solid var(--line);background:var(--card)}
.wq .qt{font-weight:600;margin-bottom:8px;line-height:1.5}.wq .ops{display:flex;flex-wrap:wrap;gap:8px}.wq .ops button{min-height:38px;border-radius:12px}
.wq .ops button.ok{background:var(--ok);color:#fff;border-color:var(--ok)}.wq .ops button.bad{background:var(--red);color:#fff;border-color:var(--red)}
.wq .why{margin-top:8px;font-size:14px;color:var(--mut)}
.wcl select{width:auto;min-width:160px;max-width:100%;padding:4px 8px;border:2px solid var(--blue);border-radius:9px;font-weight:600;margin:2px}
.wcl select.ok{border-color:var(--ok)}.wcl select.bad{border-color:var(--red)}
.wbl{display:grid;gap:10px}.wbl label{font-weight:700;font-size:14px;margin:0}.wbl .hint{font-size:13px;color:var(--mut);font-weight:500}
.wbl textarea{min-height:64px;font:16px/1.5 Onest,system-ui,sans-serif}
.wx .rx-body{grid-template-columns:minmax(0,5fr) minmax(0,6fr)}
@media(max-width:820px){.wx .rx-body{grid-template-columns:minmax(0,1fr)}.wed textarea{min-height:52vh}}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

/* ---------- small helpers ---------- */
const wrPill = () => `<span class="pill rprem">⭐ Premium</span>`;
function wrStatusHTML() {
  const me = ME(), F = wrFreeN();
  if (!me) return `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span style="flex:1;min-width:220px">👋 ${T(`You can check ${F} texts for free. Sign up with your phone number to get feedback and save your work.`, `${F} ta yozuvingiz bepul tekshiriladi. Feedback olish va natijalarni saqlash uchun telefon raqamingiz bilan roʻyxatdan oʻting.`)}</span><button class="pri" data-go="account">${T('Sign up / Log in', 'Roʻyxatdan oʻtish / Kirish')}</button></div>`;
  if (wrPrem()) return `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px">${wrPill()}<span style="flex:1;min-width:220px">${T('All tests, feedback on every text, templates and exercises are open.', 'Barcha testlar, har bir yozuvga feedback, shablonlar va mashqlar ochiq.')}${RD.me?.until ? ' ' + T('Until', 'Gacha') + ': <b>' + new Date(RD.me.until).toLocaleDateString('ru-RU') + '</b>' : ''}</span><span class="note">👤 ${esc(me.name)}</span></div>`;
  const L = WR.me ? WR.me.left : F;
  return `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span class="pill">${T('Free plan', 'Bepul tarif')}</span><span style="flex:1;min-width:220px">${L > 0 ? T(`<b>${L} of ${F}</b> free checks left. Premium gives feedback on every text.`, `<b>${F} tadan ${L} ta</b> bepul tekshiruv qoldi. Premium bilan har bir yozuvga feedback olasiz.`) : T('Your free checks are used up. Premium opens unlimited Writing practice with feedback.', 'Bepul tekshiruvlar tugadi. Premium bilan Writing mashqlari va feedback cheklovsiz.')}</span><button class="pri prembtn" data-go="rprem">⭐ ${T('Get Premium', 'Premium olish')}</button></div>`;
}
function wrLockHTML(title, text, back) {
  return `<div class="card" style="max-width:620px;margin:4vh auto 0;text-align:center"><div style="font-size:46px">⭐</div><h1 style="font-size:28px">${title}</h1><p class="note" style="font-size:16px">${text}</p>
  <div class="row" style="justify-content:center"><button class="pri big prembtn" data-go="rprem">⭐ ${T('Get Premium', 'Premium olish')}</button><button class="big" data-go="premium">${T('Free vs Premium', 'Bepul va Premium')}</button><button class="big" data-go="${back || 'writing'}">← Writing</button></div></div>`;
}
function wrMsgHTML(t) {
  const m = t.msg;
  return `${t.intro ? `<p style="margin:0 0 8px"><b>${esc(t.intro)}</b></p>` : ''}<div class="wmsg"><p>${esc(m.to)}</p>${m.body.map(x => `<p>${esc(x)}</p>`).join('')}<p style="margin:0">${esc(m.end)}<br><span class="fr">${esc(m.from)}</span></p></div>`;
}
const wrTaskText = (t, k) => k === 't2' ? t.t2 : t[k];

/* ---------- hub ---------- */
RV.writing = async function () {
  wrClose(); app.innerHTML = skel(2) + skel(3);
  try { await Promise.all([wrState(), wrLoad()]) } catch (e) { app.innerHTML = `<div class="card"><p>${T('Could not load the tests', 'Testlarni yuklab boʻlmadi')}: ${esc(e.message)}</p></div>`; return }
  const N = WR.tests.length, me = ME();
  const tdone = k => WR.tests.filter(t => wrDone(t.id, 'task', k)).length;
  const mocks = WR.tests.filter(t => wrDone(t.id, 'mock')).length;
  const card = t => { const b = wrDone(t.id, 'mock'); if (!wrOpen(t.id)) return `<div class="card rtc wtc" style="opacity:.8"><div class="hd"><b>🔒 Writing Test ${t.id}</b><span class="note" style="font-size:13px">${esc(t.title)}</span></div>${wrLockBtn()}</div>`; return `<div class="card rtc wtc"><div class="hd"><b>Writing Test ${t.id}</b><span class="note" style="font-size:13px">${esc(t.title)}</span></div>
    <button class="pri" data-go="wtest" data-id="${t.id}|mock">📝 ${T('Full mock · 60 min', 'Toʻliq mock · 60 daq')}${b ? ` · ${b.s != null ? b.s + '/75' : '✓'}` : ''}</button>
    <div class="pp">${WR_KS.map(k => { const d = wrDone(t.id, 'task', k); return `<button class="${d ? 'ok' : ''}" data-go="wtest" data-id="${t.id}|task|${k}">${WR_K[k].n.replace('Task ', '')}${d ? ' ✓' : ''}</button>` }).join('')}</div></div>` };
  app.innerHTML = `<section class="rhero"><div class="in"><h1>Multilevel <span>Writing</span></h1>
   <p>${T('New exam format: Task 1.1 (informal email), Task 1.2 (formal email) and Part 2 (essay), 60 minutes. After each text you get feedback with your mistakes, marks and a better version.', 'Yangi imtihon formati: Task 1.1 (norasmiy email), Task 1.2 (rasmiy email) va Part 2 (esse), 60 daqiqa. Har bir yozuvingizdan keyin xatolar, ballar va yaxshilangan variant bilan feedback olasiz.')}</p>
   <div class="facts"><div><b>${N}</b>${T('full tests', 'toʻliq test')}</div><div><b>${N * 3}</b>${T('tasks', 'topshiriq')}</div><div><b>${wrPrem() ? '∞' : (WR.me ? WR.me.left : wrFreeN())}</b>${T('free checks left', 'bepul tekshiruv')}</div><div><b>${mocks}</b>${T('mocks done', 'ishlangan mock')}</div></div></div></section>
  <div class="rstat">${wrStatusHTML()}</div>
  <h2>🧩 ${T('Practise one task', 'Topshiriqlar boʻyicha mashq')}</h2>
  <div class="wparts">${WR_KS.map(k => `<button class="card rpc" style="--c:${WR_K[k].c}" data-go="wtask" data-id="${k}"><span class="n">${WR_K[k].n} · ${WR_K[k].goal} ${T('words', 'soʻz')}</span><b>${WR_K[k].ic} ${esc(LANG() !== 'uz' ? WR_K[k].en : WR_K[k].uz)}</b><span class="note">${esc(T(...WR_K[k].d))} · ~${WR_K[k].mins} ${T('min', 'daq')}</span><span class="note">${tdone(k)}/${N} ${T('done', 'ishlandi')}</span><span class="tp"><i style="width:${tdone(k) / N * 100}%"></i></span></button>`).join('')}</div>
  <h2>📚 ${T('Templates and practice', 'Shablonlar va mashqlar')}</h2>
  <div class="wtools"><button class="card wtool" data-go="wtpl"><span class="i">📋</span><span><b>${T('Templates and useful phrases', 'Shablonlar va foydali iboralar')}</b><span class="note">${T('Ready structures, phrase banks and model answers for each task', 'Har bir topshiriq uchun tayyor tuzilma, iboralar banki va namuna javoblar')}</span></span></button>
   <button class="card wtool" data-go="wdrill"><span class="i">🎯</span><span><b>${T('Template exercises', 'Shablon mashqlari')}</b><span class="note">${T('Formal or informal, essay types, fill the template, build your own answer', 'Rasmiy yoki norasmiy, esse turlari, shablonni toʻldirish, oʻz javobingizni qurish')}</span></span></button>
   ${me ? `<button class="card wtool" data-go="whist"><span class="i">🗂</span><span><b>${T('My writing', 'Mening yozganlarim')}</b><span class="note">${(WR.me?.done || []).length} ${T('texts with feedback', 'ta tekshirilgan yozuv')}</span></span></button>` : ''}</div>
  <h2>📝 ${T('Full Writing mocks', 'Toʻliq Writing mocklar')}</h2><p class="note" style="margin-top:-6px">${T('Like the real exam: all 3 tasks in 60 minutes. The small buttons open one task.', 'Haqiqiy imtihondek: 3 ta topshiriq 60 daqiqada. Kichik tugmalar bitta topshiriqni ochadi.')}</p>
  <div class="rtests">${WR.tests.map(card).join('')}</div>`;
  anim();
};

RV.wtask = async function (k) {
  wrClose(); if (!WR_K[k]) return go('writing');
  app.innerHTML = skel(3); try { await Promise.all([wrState(), wrLoad(), wrLoadTpl()]) } catch (e) { return go('writing') }
  const K = WR_K[k], tp = WR.tpl.tasks[k];
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><button data-go="writing">← Writing</button>
  <h1 style="margin:14px 0 4px">${K.ic} ${wrKN(k)}</h1><p class="note" style="margin:0;font-size:16px">${esc(T(...K.d))} · ${T('suggested time', 'tavsiya etilgan vaqt')} ~${K.mins} ${T('min', 'daq')}</p>
  <div class="card" style="margin-top:16px"><h3>💡 ${T('How to do this task', 'Qanday yozish kerak?')}</h3><p style="margin:0 0 8px">${esc(tp.intro)}</p><ol style="margin:6px 0 0;padding-left:20px;line-height:1.6">${tp.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
   <div class="row" style="margin-top:10px"><button data-go="wtpl" data-id="${k}">📋 ${T('Template and phrases', 'Shablon va iboralar')}</button><button data-go="wdrill">🎯 ${T('Template exercises', 'Shablon mashqlari')}</button></div></div>
  <div class="rstat" style="margin-top:14px">${wrStatusHTML()}</div>
  <h2>${T('Choose a test', 'Testni tanlang')}</h2><div class="rtests">${WR.tests.map(t => { const d = wrDone(t.id, 'task', k), op = wrOpen(t.id); return `<button class="card rtc" style="text-align:left${op ? '' : ';opacity:.75'}" ${op ? `data-go="wtest" data-id="${t.id}|task|${k}"` : 'data-go="rprem"'}><span class="hd"><b>${op ? '' : '🔒 '}Test ${t.id}</b>${op ? '' : '<span class="pill">Premium</span>'}${d ? `<span class="pill" style="background:color-mix(in srgb,var(--ok) 18%,var(--card))">✓ ${d.lv ? esc(d.lv) : T('done', 'ishlandi')}</span>` : ''}</span><span class="note">${esc(t.title)}</span>${k === 't2' ? `<span class="note" style="font-size:13px">${esc(t.q)}</span>` : ''}</button>` }).join('')}</div></div>`;
  anim();
};

/* ---------- writing screen ---------- */
RV.wtest = async function (id) {
  wrClose(); const [n0, mode, k0] = String(id || '').split('|'), n = +n0, k = mode === 'task' ? k0 : null;
  if (!n || !['mock', 'task'].includes(mode) || (mode === 'task' && !WR_K[k])) return go('writing');
  app.innerHTML = skel(3);
  try { await Promise.all([wrState(), wrLoad(), wrLoadTpl()]) } catch (e) { return go('writing') }
  const t = wrTest(n); if (!t) return go('writing');
  if (!wrOpen(n)) { app.innerHTML = wrLockHTML(T('This test is for Premium students', 'Bu test Premium oʻquvchilar uchun'), T(`Writing Tests 1–${WR_FREE_T} are free. Premium opens all ${WR.tests.length} tests, feedback on every text, all templates and exercises.`, `Writing 1–${WR_FREE_T}-testlar bepul. Premium bilan barcha ${WR.tests.length} ta test, har bir yozuvga feedback, barcha shablon va mashqlar ochiladi.`)); return }
  if (t.locked) { app.innerHTML = `<div class="card" style="max-width:640px;margin:0 auto"><p>${T('Could not open this test. Check your internet and try again.', 'Testni ochib boʻlmadi. Internetni tekshirib, qayta urinib koʻring.')}</p><button data-go="writing">← Writing</button></div>`; return }
  if (ME() && !wrPrem() && WR.me && WR.me.left <= 0) { app.innerHTML = wrLockHTML(T('Your free checks are used up', 'Bepul tekshiruvlar tugadi'), T(`Free students can check ${wrFreeN()} Writing texts. Premium gives feedback on every text, all templates and exercises.`, `Bepul tarifda ${wrFreeN()} ta Writing yozuvi tekshiriladi. Premium bilan har bir yozuvga feedback, barcha shablon va mashqlar ochiladi.`)); return }
  const key = n + ':' + mode + ':' + (k || ''), cur = store.get('wrcur', null), resume = cur && cur.key === key && (mode !== 'mock' || Date.now() - cur.start < 3600e3 + 600e3);
  const pre = store.get('wrpre', null); let ans = resume ? cur.ans : {};
  if (pre && pre.key === key) { ans = Object.assign({}, ans, pre.ans); try { localStorage.removeItem('czm_wrpre') } catch (e) { } }
  WR.E = { t, mode, k, key, cur: k || 't11', mv: 'p', ans, start: resume ? cur.start : Date.now(), help: false, back: mode === 'task' ? 'wtask' : 'writing', backId: k || undefined };
  app.innerHTML = `<div class="card" style="max-width:560px;margin:4vh auto;text-align:center"><p class="note">${T('The test is open.', 'Test ochiq.')}</p><button class="pri" id="wrBack">${T('Back to the test', 'Testga qaytish')}</button></div>`;
  $('#wrBack').onclick = () => wrRender();
  wrRender();
  if (resume && Object.values(cur.ans || {}).some(Boolean)) alertBox(T('Your text was restored.', 'Yozganlaringiz tiklandi.'));
};
function wrPromptHTML(E) {
  const t = E.t, k = E.cur, one = E.mode === 'task', U = E.uz && t.uz;
  const uz = s => U && s ? `<div class="wuz"><span class="l">🇺🇿 Oʻzbekcha</span><br>${esc(s)}</div>` : '';
  const task = kk => `<div class="wtask ${!one && kk === k ? 'on' : ''}"><div class="h"><span>${WR_K[kk].n}</span><span>${WR_K[kk].goal} ${T('words', 'soʻz')}</span></div>${esc(wrTaskText(t, kk))}</div>${uz(kk === 't2' ? `Siz onlayn muhokamada qatnashyapsiz. Savol: ${t.uz.q} Javobingizni sabab va misollar bilan yozing.` : t.uz[kk])}`;
  const ub = t.uz ? `<button class="wuzb" id="wxUz">${E.uz ? '✕ ' + T('Hide the translation', 'Tarjimani yopish') : '🇺🇿 Oʻzbekcha tarjima'}</button>` : '';
  const tp = `<p class="note">💡 ${k === 't2' && t.t2type ? `${T('Question type', 'Savol turi')}: <b>${esc(T(...WR_TYPE[t.t2type]))}</b> · ` : ''}<a href="#" data-wtp="${k}">${T('See the template', 'Shablonni koʻrish')}</a> · <a href="#" data-whelp="1">${T('Ideas and phrases', 'Gʻoyalar va iboralar')}</a></p>`;
  if (k === 't2') return `<p class="ins"><b>Part 2.</b> ${T('Write 180–200 words. Give your opinion with reasons and examples.', '180–200 soʻz yozing. Fikringizni sabab va misollar bilan bildiring.')}</p>${ub}${task('t2')}${tp}`;
  return `<p class="ins"><b>Part 1.</b> ${one ? T('Read the message and write the email.', 'Xabarni oʻqing va emailni yozing.') : T('Read the message and write two emails.', 'Xabarni oʻqing va ikkita email yozing.')}</p>${ub}${wrMsgHTML(t)}${U ? uz(t.uz.intro + '\n' + t.uz.msg).replace(/\n/, '<br>') : ''}${one ? task(k) : task('t11') + task('t12')}${tp}`;
}
function wrTplOf(t, k) {
  const b = k === 't2' && WR.tpl.builders && WR.tpl.builders['t2' + (t.t2type || 'C')];
  return b ? { how: b.how, slots: b.slots, text: b.slots.map(x => (x.start || '[' + x.h + '] ') + '…').join('\n\n') } : { how: WR.tpl.tasks[k].intro, text: WR.tpl.tasks[k].skeleton };
}
function wrHelpHTML(E) {
  const t = E.t, k = E.cur, tab = E.htab || 'i', I = t.ideas, P = WR.tpl.tasks[k].phrases, tp = wrTplOf(t, k);
  const add = en => `<button data-ph="${esc(en)}" title="${T('Add to my text', 'Matnga qoʻshish')}">+</button>`;
  const li = ([en, u]) => `<li>${esc(en)}${add(en)}<small>${esc(u)}</small></li>`;
  let body;
  if (tab === 'i') body = !I ? `<p class="note">${T('No ideas for this test yet.', 'Bu test uchun gʻoyalar hali yoʻq.')}</p>` : k === 't2'
    ? `<div class="wpos">🎯 <b>${T('Possible position', 'Mumkin boʻlgan pozitsiya')}:</b> ${esc(I.t2.pos[0])}<br><small>${esc(I.t2.pos[1])}</small></div><div class="wid"><b>👍 ${T('Arguments for', 'Tarafdor dalillar')}</b><ul>${I.t2.yes.map(li).join('')}</ul></div><div class="wid"><b>👎 ${T('Arguments against', 'Qarshi dalillar')}</b><ul>${I.t2.no.map(li).join('')}</ul></div>`
    : `<p class="note" style="margin:0 0 6px">${k === 't11' ? T('Short, friendly email: mention each point briefly.', 'Qisqa, doʻstona email: har bir savolga bittadan fikr yetarli.') : T('Formal email: answer every question with a detail or reason.', 'Rasmiy email: har bir savolga tafsilot yoki sabab bilan javob bering.')}</p>` + I.t1.map(([h, hu, L]) => `<div class="wid"><b>${esc(h)} <small>· ${esc(hu)}</small></b><ul>${L.map(li).join('')}</ul></div>`).join('');
  else if (tab === 't') body = `<p class="note" style="margin:0 0 6px">${esc(tp.how)}</p>${tp.slots ? tp.slots.map(x => `<p class="wslot"><b>${esc(x.l)}</b> <i>(${esc(x.h)})</i><br>${esc(x.start || '…')}${x.start ? '…' : ''}</p>`).join('') : `<div class="wtpl">${wrSlots(tp.text)}</div>`}<button id="wTplIns" style="min-height:32px;padding:2px 12px;font-size:13px;margin-top:6px">📋 ${T('Insert the template', 'Shablonni matnga qoʻyish')}</button>`;
  else body = `<p class="note" style="margin:0 0 4px">${T('Tap a phrase to add it', 'Iborani qoʻshish uchun bosing')}</p><div class="wchips">${P.map(g => `<span class="g">${esc(g.f)}</span>` + g.p.map(x => `<button data-ph="${esc(x)}">${esc(x)}</button>`).join('')).join('')}</div>`;
  return `<div class="whelp"><div class="wht">${[['i', '💡 ' + T('Ideas', 'Gʻoyalar')], ['t', '📋 ' + T('Template', 'Shablon')], ['p', '🔤 ' + T('Phrases', 'Iboralar')]].map(([v, l]) => `<button data-ht="${v}" class="${tab === v ? 'on' : ''}">${l}</button>`).join('')}</div>${body}</div>`;
}
function wrRender() {
  const E = WR.E, t = E.t, k = E.cur;
  const x = document.querySelector('.wx') || (() => { const d = document.createElement('div'); d.className = 'rx wx'; document.body.appendChild(d); return d })();
  document.body.classList.add('rdx-on');
  const tabs = E.mode === 'mock' ? `<div class="rx-tabs">${WR_KS.map(kk => `<button data-wk="${kk}" class="${kk === k ? 'on' : ''}">${WR_K[kk].n.replace('Task ', '')} <small>${wrWC(E.ans[kk])}</small></button>`).join('')}</div>` : `<span class="pill" style="background:rgba(255,255,255,.14);color:#fff">${esc(wrKN(k))}</span>`;
  x.innerHTML = `<div class="rx-top"><b>Writing Test ${t.id}</b>${tabs}<span class="sp"></span><span class="tm" id="wxTm">--:--</span><button class="pri" id="wxSub">${E.mode === 'mock' ? T('Finish', 'Yakunlash') : T('Check', 'Tekshirish')}</button><button id="wxClose" title="${T('Leave', 'Chiqish')}">✕</button></div>
   <div class="rx-mt"><button data-mt="p" class="${E.mv === 'p' ? 'on' : ''}">📄 ${T('Task', 'Topshiriq')}</button><button data-mt="q" class="${E.mv !== 'p' ? 'on' : ''}">✍️ ${T('My text', 'Matnim')}</button></div>
   <div class="rx-body" data-v="${E.mv === 'p' ? 'p' : 'q'}"><div class="rx-pane" id="wxA">${wrPromptHTML(E)}</div><div class="rx-pane"><div class="wed">
    <div class="row" style="justify-content:space-between"><b>${esc(wrKN(k))}</b><button id="wxHelp" style="min-height:34px;padding:2px 12px;font-size:14px">${E.help ? '✕ ' + T('Hide help', 'Yordamni yopish') : '💡 ' + T('Ideas · template · phrases', 'Gʻoyalar · shablon · iboralar')}</button></div>
    ${E.help ? wrHelpHTML(E) : ''}
    <textarea id="wxT" spellcheck="false" autocapitalize="sentences" placeholder="${T('Write here…', 'Shu yerga yozing…')}" aria-label="${esc(wrKN(k))}">${esc(E.ans[k] || '')}</textarea>
    <div class="wwc" id="wxWC"></div></div></div></div>
   ${E.mode === 'mock' ? `<div class="rx-nav"><span class="lbl">${WR_KS.map(kk => `${WR_K[kk].n}: <b>${wrWC(E.ans[kk])}</b>`).join(' · ')}</span><span class="sp" style="flex:1"></span>${k !== 't2' ? `<button class="pri" data-wk="${WR_KS[WR_KS.indexOf(k) + 1]}">${WR_K[WR_KS[WR_KS.indexOf(k) + 1]].n} →</button>` : ''}</div>` : ''}`;
  const ta = x.querySelector('#wxT');
  const save = () => store.set('wrcur', { key: E.key, ans: E.ans, start: E.start });
  const wc = () => { const n = wrWC(ta.value), K = WR_K[k], cl = n < K.min ? 'lo' : n > K.max + 15 ? 'hi' : 'ok'; x.querySelector('#wxWC').innerHTML = `<span>${T('Words', 'Soʻzlar')}: <b class="${cl}">${n}</b> / ${K.goal}</span><span class="note">${cl === 'lo' ? T('Too short yet', 'Hali qisqa') : cl === 'hi' ? T('Too long: you lose time', 'Juda uzun: vaqt yoʻqotasiz') : '✅ ' + T('Good length', 'Hajm yaxshi')}</span>`; const tb = x.querySelector(`.rx-tabs [data-wk="${k}"] small`); if (tb) tb.textContent = n };
  ta.oninput = () => { E.ans[k] = ta.value; save(); wc() };
  wc();
  const ins = s => { const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? a, v = ta.value, pre = v.slice(0, a), sp = pre && !/[\s(]$/.test(pre) ? ' ' : ''; ta.value = pre + sp + s + v.slice(b); const p = (pre + sp + s).length; ta.focus(); ta.setSelectionRange(p, p); ta.oninput() };
  x.querySelectorAll('[data-ph]').forEach(b => b.onclick = () => ins(b.dataset.ph.replace(/\s*…\s*$/, ' ').replace(/…/g, '…')));
  const ti = x.querySelector('#wTplIns'); if (ti) ti.onclick = () => { if (ta.value.trim() && !confirm(T('Replace your text with the template?', 'Matningiz shablon bilan almashtirilsinmi?'))) return; ta.value = wrTplOf(t, k).text; ta.oninput(); ta.focus() };
  const hb = x.querySelector('#wxHelp'); if (hb) hb.onclick = () => { E.help = !E.help; wrRender() };
  x.querySelectorAll('[data-ht]').forEach(b => b.onclick = () => { E.htab = b.dataset.ht; wrRender(); });
  x.querySelectorAll('[data-whelp]').forEach(a => a.onclick = e => { e.preventDefault(); E.help = true; E.mv = 'q'; wrRender() });
  const ub = x.querySelector('#wxUz'); if (ub) ub.onclick = () => { E.uz = !E.uz; const sc = x.querySelector('#wxA').scrollTop; wrRender(); x.querySelector('#wxA').scrollTop = sc };
  x.querySelectorAll('[data-wk]').forEach(b => b.onclick = () => { E.cur = b.dataset.wk; E.mv = 'p'; wrRender(); x.querySelector('#wxA')?.scrollTo(0, 0) });
  x.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { E.mv = b.dataset.mt; x.querySelector('.rx-body').dataset.v = E.mv; x.querySelectorAll('[data-mt]').forEach(y => y.classList.toggle('on', y === b)) });
  x.querySelectorAll('[data-wtp]').forEach(a => a.onclick = e => { e.preventDefault(); wrTplModal(a.dataset.wtp) });
  x.querySelector('#wxClose').onclick = () => { if (Object.values(E.ans).some(v => String(v || '').trim()) && !confirm(T('Leave? Your text is kept on this device and you can continue later.', 'Chiqasizmi? Matningiz shu qurilmada saqlanadi, keyin davom ettirishingiz mumkin.'))) return; wrClose(); go(E.back, E.backId) };
  x.querySelector('#wxSub').onclick = () => wrSubmitAsk();
  wrTick();
}
function wrTick() {
  const E = WR.E; clearInterval(WR.timer);
  const lim = E.mode === 'mock' ? 3600 : WR_K[E.k].mins * 60;
  const f = () => { const el = document.getElementById('wxTm'); if (!el) return; const left = lim - (Date.now() - E.start) / 1000; el.textContent = wrFmt(left); el.classList.toggle('low', left < 300); if (E.mode === 'mock' && left <= 0 && !E.auto) { E.auto = true; clearInterval(WR.timer); alertBox(T('Time is up.', 'Vaqt tugadi.')); wrSubmit() } };
  f(); WR.timer = setInterval(f, 1000);
}
function wrTplModal(k) {
  const tp = WR.tpl.tasks[k]; document.querySelector('.wmod')?.remove();
  const m = document.createElement('div'); m.className = 'rmod wmod';
  m.innerHTML = `<div class="card" role="dialog" aria-modal="true"><div class="row" style="justify-content:space-between"><h3 style="margin:0">📋 ${esc(wrKN(k))}</h3><button id="wmX" aria-label="Close">✕</button></div><div class="wtpl" style="margin-top:10px">${wrSlots(tp.skeleton)}</div><p class="note">${esc(tp.intro)}</p></div>`;
  document.body.appendChild(m); const c = () => m.remove(); m.onclick = e => { if (e.target === m) c() }; m.querySelector('#wmX').onclick = c;
}
const wrSlots = s => esc(s).replace(/\[([^\]]+)\]/g, '<span class="s">[$1]</span>');

function wrSubmitAsk() {
  const E = WR.E, ks = E.mode === 'mock' ? WR_KS : [E.k];
  const filled = ks.filter(k => wrWC(E.ans[k]) >= 10);
  if (!filled.length) return alertBox(T('Write at least a few sentences first.', 'Avval bir nechta gap yozing.'));
  const short = ks.filter(k => wrWC(E.ans[k]) < WR_K[k].min).map(k => WR_K[k].n);
  const left = wrLeft();
  const msg = [short.length ? T(`Too short: ${short.join(', ')}.`, `Qisqa: ${short.join(', ')}.`) : '', ME() && !wrPrem() ? T(`This uses 1 of your free checks (${left} left).`, `Bu bepul tekshiruvlaringizdan 1 tasini ishlatadi (${left} ta qoldi).`) : '', E.mode === 'mock' ? T('Finish the mock and get feedback?', 'Mockni yakunlab, feedback olasizmi?') : T('Send your text for feedback?', 'Matningizni feedback uchun yuborasizmi?')].filter(Boolean).join('\n');
  if (confirm(msg)) wrSubmit();
}
async function wrSubmit() {
  const E = WR.E; if (WR.sending) return;
  const me = ME();
  if (!me) { store.set('wrcur', { key: E.key, ans: E.ans, start: E.start }); store.set('afterLogin', 'writing'); wrClose(); alertBox(T('Log in to get feedback. Your text is kept.', 'Feedback olish uchun kiring. Matningiz saqlangan.')); return go('account') }
  if (!cloudOn()) return alertBox(T('Online store is not connected.', 'Onlayn baza ulanmagan.'));
  const ks = E.mode === 'mock' ? WR_KS : [E.k], A = {};
  ks.forEach(k => { if (String(E.ans[k] || '').trim()) A[k] = String(E.ans[k]).trim() });
  if (E.mode === 'task' && !A[E.k]) return;
  clearInterval(WR.timer); WR.sending = true;
  const ov = document.createElement('div'); ov.className = 'wsend'; ov.innerHTML = `<div class="card"><div class="spin" style="margin:6px auto 12px"></div><h3 style="margin:0 0 6px">${T('Checking your writing…', 'Yozuvingiz tekshirilmoqda…')}</h3><p class="note" style="margin:0">${T('This takes 20–60 seconds. Do not close the page.', 'Bu 20–60 soniya oladi. Sahifani yopmang.')}</p></div>`; document.body.appendChild(ov);
  const t = E.t, tasks = {}; Object.keys(A).forEach(k => tasks[k] = wrTaskText(t, k));
  const ctx = Object.keys(A).some(k => k !== 't2') ? [t.intro, t.msg.to, ...t.msg.body, t.msg.end, t.msg.from].filter(Boolean).join('\n') : '';
  let r, d;
  try { const c = CLOUD(); r = await fetch(c.url.replace(/\/+$/, '') + '/functions/v1/student-bot', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.key }, body: JSON.stringify({ writing: { sid: me.sid, pin: me.pin, test: t.id, mode: E.mode, task: E.k, answers: A, tasks, ctx, secs: Math.round((Date.now() - E.start) / 1000) } }) }); d = await r.json().catch(() => ({})) } catch (e) { d = { error: 'net' } }
  ov.remove(); WR.sending = false;
  if (!r || !r.ok || !d.fb) {
    if (d.error === 'premium') { WR.me = null; wrClose(); app.innerHTML = wrLockHTML(T('Your free checks are used up', 'Bepul tekshiruvlar tugadi'), T('Your text is kept on this device. Get Premium to send it for feedback.', 'Matningiz shu qurilmada saqlandi. Feedback olish uchun Premium oling.')); return }
    const m = { login: T('Please log in again.', 'Iltimos, qaytadan kiring.'), limit: T(`Today's limit (${d.limit || ''}) is used up. Your text is kept: send it tomorrow.`, `Bugungi limit (${d.limit || ''} ta) tugadi. Matningiz saqlandi: ertaga yuboring.`), net: T('No internet connection. Your text is kept.', 'Internet aloqasi yoʻq. Matningiz saqlandi.'), short: T('The text is too short.', 'Matn juda qisqa.') }[d.error] || T('Feedback is busy right now. Your text is kept: try again in a minute.', 'Hozir band. Matningiz saqlandi: bir daqiqadan keyin qayta urinib koʻring.');
    alertBox(m); wrTick(); return;
  }
  try { localStorage.removeItem('czm_wrcur') } catch (e) { }
  wrMarkDone(t.id, E.mode, E.k, d.score, d.fb.level || d.fb.tasks?.[E.k]?.level);
  WR.me = null; RD.me = RD.me; wrClose();
  WR.R = { t: t.id, m: E.mode, k: E.k, answers: A, fb: d.fb, s: d.score, secs: Math.round((Date.now() - E.start) / 1000), at: new Date().toISOString(), left: d.left, premium: d.premium, back: E.back, backId: E.backId };
  go('wres');
}

/* ---------- result ---------- */
function wrMarksHTML(tk) {
  const M = tk.marks || {}, L = [['task', T('Task achievement', 'Topshiriq bajarilishi'), 'var(--blue)'], ['organisation', T('Organisation', 'Tuzilish va bogʻlanish'), 'var(--a2)'], ['vocabulary', T('Vocabulary', 'Soʻz boyligi'), 'var(--b2)'], ['grammar', T('Grammar', 'Grammatika'), 'var(--c1)']];
  return L.map(([c, l, col]) => { const v = Math.max(0, Math.min(5, +M[c] || 0)); return `<div class="wmk" style="--c:${col}"><span>${l}</span><i><b style="width:${v * 20}%"></b></i><b>${v}/5</b></div>` }).join('');
}
function wrTaskFbHTML(R, k, t) {
  const tk = R.fb?.tasks?.[k]; const txt = R.answers?.[k] || '';
  const model = t?.m?.[k];
  if (!tk) return `<div class="card wfb"><h3>${esc(wrKN(k))}</h3><div class="box"><small>${T('Your text', 'Matningiz')}</small><div class="txt">${esc(txt) || '—'}</div></div></div>`;
  const raw = ['task', 'organisation', 'vocabulary', 'grammar'].reduce((a, c) => a + Math.max(0, Math.min(5, +tk.marks?.[c] || 0)), 0);
  return `<div class="card wfb" id="wf_${k}"><h3>${WR_K[k].ic} ${esc(wrKN(k))} ${tk.level ? `<span class="chip" style="--c:${({ C1: 'var(--c1)', B2: 'var(--b2)', B1: 'var(--b1)' })[tk.level] || 'var(--a2)'}">${esc(tk.level)}</span>` : ''}<span class="pill">${raw}/20</span><span class="note" style="font-size:14px">${wrWC(txt)} ${T('words', 'soʻz')} · ${WR_K[k].goal}</span></h3>
   ${wrMarksHTML(tk)}
   ${tk.summary_uz ? `<p style="font-size:17px;margin:12px 0 6px">${esc(tk.summary_uz)}</p>` : ''}
   ${tk.missing_uz ? `<div class="box"><small>⚠️ ${T('Missed in the task', 'Topshiriqda tushib qolgan')}</small>${esc(tk.missing_uz)}</div>` : ''}
   ${tk.register_uz ? `<div class="box"><small>🎩 ${T('Style and length', 'Uslub va hajm')}</small>${esc(tk.register_uz)}</div>` : ''}
   ${(tk.mistakes || []).length ? `<h4>❌ ${T('Mistakes', 'Xatolar')} (${tk.mistakes.length})</h4><table>${tk.mistakes.map(m => `<tr><td><s style="color:var(--red)">${esc(m.wrong)}</s> → <b style="color:var(--ok)">${esc(m.correct)}</b>${m.why_uz ? `<br><span class="note" style="font-size:14px">${esc(m.why_uz)}</span>` : ''}</td></tr>`).join('')}</table>` : ''}
   ${(tk.better || []).length ? `<h4>💡 ${T('Stronger phrases', 'Kuchliroq iboralar')}</h4><table>${tk.better.map(m => `<tr><td>${esc(m.instead)} → <b>${esc(m.use)}</b></td></tr>`).join('')}</table>` : ''}
   <div class="wtabs" data-wv="${k}"><button class="on" data-v="mine">✍️ ${T('My text', 'Matnim')}</button>${tk.improved ? `<button data-v="imp">⭐ ${T('Better version of my text', 'Matnimning yaxshilangan varianti')}</button>` : ''}${model ? `<button data-v="model">📘 ${T('Model answer', 'Namuna javob')}</button>` : ''}</div>
   <div class="box"><div class="txt" data-wvt="${k}">${esc(txt)}</div></div></div>`;
}
function wrResultHTML(R, who) {
  const t = WR.tests && wrTest(R.t), ks = R.m === 'mock' ? WR_KS : [R.k];
  const s = R.s, lv = R.fb?.level || R.fb?.tasks?.[R.k]?.level;
  const one = R.m === 'task' ? R.fb?.tasks?.[R.k] : null, raw1 = one ? ['task', 'organisation', 'vocabulary', 'grammar'].reduce((a, c) => a + Math.max(0, Math.min(5, +one.marks?.[c] || 0)), 0) : null;
  return `<div class="card wres" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="note">${who ? esc(who) + ' · ' : ''}Writing Test ${R.t}${t ? ' · ' + esc(t.title) : ''} · ${R.m === 'mock' ? T('Full mock', 'Toʻliq mock') : esc(wrKN(R.k))}</div>
    <div class="big3" style="margin-top:6px">${R.m === 'mock' && s != null ? `${s}<small style="font-size:20px">/75</small>` : raw1 != null ? `${raw1}<small style="font-size:20px">/20</small>` : '—'}</div>
    <div class="note" style="margin-top:6px">${R.m === 'mock' ? T('Multilevel Writing score (estimate)', 'Multilevel Writing ball (taxminiy)') : T('Marks for this task', 'Ushbu topshiriq bali')}${R.secs ? ' · ⏱ ' + wrFmt(R.secs) : ''}</div></div>
    ${lv ? `<div style="text-align:right"><div class="note">${T('Estimated level', 'Taxminiy daraja')}</div><span class="chip" style="--c:var(--acc);color:var(--acc-ink);font-size:22px;padding:6px 16px;margin-top:6px">${esc(lv)}</span></div>` : ''}</div>
    ${R.m === 'mock' ? `<div class="rbars">${ks.map(k => { const tk = R.fb?.tasks?.[k]; const r = tk ? ['task', 'organisation', 'vocabulary', 'grammar'].reduce((a, c) => a + Math.max(0, Math.min(5, +tk.marks?.[c] || 0)), 0) : 0; return `<div><span>${WR_K[k].n}</span><i><b style="width:${r * 5}%"></b></i><span><b>${tk ? r : '–'}</b>/20</span></div>` }).join('')}</div>` : ''}
    ${R.left != null && !R.premium ? `<p class="note" style="margin:12px 0 0">🆓 ${T(`Free checks left: ${Math.max(0, R.left)}`, `Qolgan bepul tekshiruvlar: ${Math.max(0, R.left)}`)}</p>` : ''}</div>
   ${(R.fb?.tips_uz || []).length ? `<div class="card" style="margin-top:14px"><h3 style="margin-top:0">🎯 ${T('Tips for next time', 'Keyingi safar uchun maslahatlar')}</h3><ul style="margin:0;padding-left:20px;line-height:1.6">${R.fb.tips_uz.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
   ${ks.map(k => wrTaskFbHTML(R, k, t)).join('')}
   ${t && t.words ? `<h2>📚 ${T('Useful words for this topic', 'Mavzu boʻyicha foydali soʻzlar')}</h2><div class="card"><table class="rwl">${t.words.map(w => `<tr><td>${esc(w[0])}</td><td>${esc(w[1])}</td></tr>`).join('')}</table></div>` : ''}`;
}
function wrBindResult(R) {
  const t = WR.tests && wrTest(R.t);
  app.querySelectorAll('[data-wv]').forEach(tb => tb.querySelectorAll('button').forEach(b => b.onclick = () => {
    const k = tb.dataset.wv, el = app.querySelector(`[data-wvt="${k}"]`); tb.querySelectorAll('button').forEach(y => y.classList.toggle('on', y === b));
    el.textContent = b.dataset.v === 'imp' ? R.fb.tasks[k].improved : b.dataset.v === 'model' ? t.m[k] : (R.answers?.[k] || '');
  }));
}
RV.wres = async function () {
  wrClose(); const R = WR.R; if (!R) return go('writing');
  try { await wrLoad() } catch (e) { }
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><div class="row" style="justify-content:space-between"><button data-go="${R.back || 'writing'}" ${R.backId ? `data-id="${R.backId}"` : ''}>← ${T('Back', 'Orqaga')}</button><span class="note">${new Date(R.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
   ${wrResultHTML(R)}
   <div class="row" style="margin-top:16px"><button class="pri big" data-go="wtest" data-id="${R.t}|${R.m}${R.m === 'task' ? '|' + R.k : ''}">🔁 ${T('Write it again', 'Qayta yozish')}</button><button class="big" data-go="writing">📝 ${T('Other tests', 'Boshqa testlar')}</button>${ME() ? `<button class="big" data-go="whist">🗂 ${T('My writing', 'Mening yozganlarim')}</button>` : ''}</div></div>`;
  wrBindResult(R); anim();
};
RV.whist = async function () {
  wrClose(); app.innerHTML = skel(3);
  const me = ME(); if (!me) { store.set('afterLogin', 'whist'); return go('account') }
  await Promise.all([wrState(true), wrLoad().catch(() => { })]);
  const L = WR.me?.done || [];
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><button data-go="writing">← Writing</button><h1 style="margin:14px 0 4px">🗂 ${T('My writing', 'Mening yozganlarim')}</h1><p class="note" style="margin:0 0 14px">${T('Every text you sent, with its feedback.', 'Yuborgan har bir matningiz va uning feedbacki.')}</p>
   <div class="card">${L.length ? `<table class="tbl stack">${L.map(r => { const t = wrTest(r.t); return `<tr><td><b>Test ${r.t}</b>${t ? ` · ${esc(t.title)}` : ''}<div class="note" style="font-size:13px">${r.m === 'mock' ? T('Full mock', 'Toʻliq mock') : esc(wrKN(r.k))}</div></td><td>${r.m === 'mock' && r.s != null ? `<b>${r.s}</b>/75` : ''} ${r.lv ? `<span class="chip" style="--c:var(--blue)">${esc(r.lv)}</span>` : ''}</td><td style="white-space:nowrap">${new Date(r.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td><td><button class="pri" data-wo="${r.id}">${T('Open', 'Ochish')}</button></td></tr>` }).join('')}</table>` : `<p class="note" style="margin:0">${T('Nothing yet. Write your first text!', 'Hozircha hech narsa yoʻq. Birinchi matningizni yozing!')}</p><button class="pri" data-go="writing" style="margin-top:10px">📝 ${T('Start', 'Boshlash')}</button>`}</div></div>`;
  app.querySelectorAll('[data-wo]').forEach(b => b.onclick = async () => { b.disabled = true; try { const r = await rpc('writing_one', { p_sid: me.sid, p_pin: me.pin, p_id: +b.dataset.wo }); if (!r) throw new Error('not found'); WR.R = Object.assign(r, { back: 'whist' }); go('wres') } catch (e) { alertBox(e.message); b.disabled = false } });
  anim();
};

/* ---------- templates and useful phrases ---------- */
RV.wtpl = async function (sec) {
  wrClose(); app.innerHTML = skel(3);
  try { await Promise.all([wrState(), wrLoadTpl()]) } catch (e) { return go('writing') }
  const P = WR.tpl, prem = wrPrem(), S = P.sections, cur = S.find(s => s.id === sec) || S[0];
  const locked = !prem && !cur.free;
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><button data-go="writing">← Writing</button>
   <h1 style="margin:14px 0 4px">📋 ${T('Templates and useful phrases', 'Shablonlar va foydali iboralar')}</h1><p class="note" style="margin:0;font-size:16px">${T('Learn the structure once and use it in every test.', 'Tuzilmani bir marta oʻrganing va har bir testda ishlating.')}</p>
   <div class="wtabs">${S.map(s => `<button class="${s.id === cur.id ? 'on' : ''}" data-go="wtpl" data-id="${s.id}">${esc(s.t)}${!prem && !s.free ? ' 🔒' : ''}</button>`).join('')}</div>
   ${locked ? wrLockHTML(esc(cur.t), T('This part of the templates is for Premium students. The exam structure and Task 1.1 are free.', 'Shablonlarning bu qismi Premium oʻquvchilar uchun. Imtihon tuzilishi va Task 1.1 bepul.')) : cur.blocks.map(wrBlockHTML).join('')}
   ${locked ? '' : `<div class="row" style="margin-top:16px">${cur.task ? `<button class="pri big" data-go="wtask" data-id="${cur.task}">✍️ ${T('Practise this task', 'Shu topshiriqni mashq qilish')}</button>` : ''}<button class="big" data-go="wdrill">🎯 ${T('Template exercises', 'Shablon mashqlari')}</button></div>`}</div>`;
  anim();
};
function wrBlockHTML(b) {
  if (b.k === 'p') return `<p style="font-size:16px;line-height:1.6">${esc(b.v)}</p>`;
  if (b.k === 'h') return `<h2>${esc(b.v)}</h2>`;
  if (b.k === 'gold') return `<div class="wgold">⭐ ${esc(b.v)}</div>`;
  if (b.k === 'tpl') return `<h3>${esc(b.t || '')}</h3><div class="wtpl">${wrSlots(b.v)}</div>`;
  if (b.k === 'model') return `<details class="card" style="margin:10px 0"><summary style="cursor:pointer;font-weight:700">📘 ${esc(b.t)}</summary><div class="txt" style="white-space:pre-wrap;line-height:1.65;margin-top:10px">${esc(b.v)}</div></details>`;
  if (b.k === 'table') return `<div class="card" style="padding:8px 12px;overflow:auto"><table class="wtbl">${b.head ? `<tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>` : ''}${b.rows.map(r => `<tr>${r.map((c, i) => `<td>${i === 0 ? `<b>${esc(c)}</b>` : esc(c).replace(/ \/ /g, '<br>')}</td>`).join('')}</tr>`).join('')}</table></div>`;
  if (b.k === 'list') return `<ol style="line-height:1.7;font-size:16px">${b.v.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
  return '';
}

/* ---------- template exercises ---------- */
RV.wdrill = async function (id) {
  wrClose(); app.innerHTML = skel(3);
  try { await Promise.all([wrState(), wrLoadTpl(), wrLoad()]) } catch (e) { return go('writing') }
  const D = WR.tpl.drills, prem = wrPrem(), best = store.get('wrdrill', {});
  const d = D.find(x => x.id === id);
  if (!d) {
    app.innerHTML = `<div style="max-width:980px;margin:0 auto"><button data-go="writing">← Writing</button><h1 style="margin:14px 0 4px">🎯 ${T('Template exercises', 'Shablon mashqlari')}</h1><p class="note" style="margin:0;font-size:16px">${T('Short exercises that teach you to use the templates fast and correctly.', 'Shablonlardan tez va toʻgʻri foydalanishni oʻrgatadigan qisqa mashqlar.')}</p>
     <div class="wtools" style="margin-top:16px">${D.map(x => `<button class="card wtool" data-go="wdrill" data-id="${x.id}"><span class="i">${x.ic}</span><span><b>${esc(x.t)}${!prem && !x.free ? ' 🔒' : ''}</b><span class="note">${esc(x.d)}${best[x.id] != null ? ` · ✅ ${best[x.id]}%` : ''}</span></span></button>`).join('')}
     <button class="card wtool" data-go="wbuild"><span class="i">🏗</span><span><b>${T('Build your answer with a template', 'Shablon bilan javob qurish')}${!prem ? ' 🔒' : ''}</b><span class="note">${T('Fill each part of the template with your own ideas, then send it for feedback.', 'Shablonning har bir qismini oʻz fikringiz bilan toʻldiring va feedbackga yuboring.')}</span></span></button></div></div>`;
    anim(); return;
  }
  if (!prem && !d.free) { app.innerHTML = wrLockHTML(esc(d.t), T('This exercise is for Premium students. The first exercises are free.', 'Bu mashq Premium oʻquvchilar uchun. Dastlabki mashqlar bepul.'), 'wdrill'); return }
  const mix = (o, a) => { if (o.length < 3) return { o, a }; const ix = o.map((_, i) => i).sort(() => Math.random() - .5); return { o: ix.map(i => o[i]), a: ix.indexOf(a) } };
  const Q = d.type === 'cloze' ? d.items.map(q => Object.assign({}, q, { gaps: q.gaps.map(g => mix(g.o, g.a)) })) : d.items.map(q => Object.assign({}, q, mix(q.o, q.a))); let right = 0, done = 0;
  app.innerHTML = `<div style="max-width:860px;margin:0 auto"><button data-go="wdrill">← ${T('Exercises', 'Mashqlar')}</button><h1 style="margin:14px 0 4px">${d.ic} ${esc(d.t)}</h1><p class="note" style="margin:0 0 14px;font-size:16px">${esc(d.how)}</p>
   <div id="wdq">${d.type === 'cloze' ? Q.map((q, i) => `<div class="wq wcl"><div class="qt">${esc(q.t)}</div><div style="line-height:2.2;white-space:pre-wrap">${esc(q.text).replace(/\{(\d+)\}/g, (_, j) => { const g = q.gaps[+j]; return `<select data-i="${i}" data-j="${j}"><option value="">…</option>${g.o.map(o => `<option>${esc(o)}</option>`).join('')}</select>` })}</div><button class="pri" data-chk="${i}" style="margin-top:10px">${T('Check', 'Tekshirish')}</button><div class="why"></div></div>`).join('')
      : Q.map((q, i) => `<div class="wq" data-i="${i}"><div class="qt"><span class="qn">${i + 1}</span> ${esc(q.q)}</div><div class="ops">${q.o.map((o, j) => `<button data-j="${j}">${esc(o)}</button>`).join('')}</div><div class="why"></div></div>`).join('')}</div>
   <div class="card" id="wdsc" style="position:sticky;bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px"><b id="wdsct">0 / ${d.type === 'cloze' ? Q.reduce((a, q) => a + q.gaps.length, 0) : Q.length}</b><button data-go="wdrill" data-id="${d.id}">🔁 ${T('Again', 'Qayta')}</button></div></div>`;
  const total = d.type === 'cloze' ? Q.reduce((a, q) => a + q.gaps.length, 0) : Q.length;
  const upd = () => { $('#wdsct').textContent = `✅ ${right} / ${total}`; if (done === total) { const p = Math.round(right / total * 100); const B = store.get('wrdrill', {}); if (B[d.id] == null || B[d.id] < p) { B[d.id] = p; store.set('wrdrill', B) } $('#wdsct').textContent += ` · ${p}%` } };
  if (d.type === 'cloze') app.querySelectorAll('[data-chk]').forEach(b => b.onclick = () => {
    const i = +b.dataset.chk, q = Q[i], box = b.closest('.wq'); let ok = 0;
    box.querySelectorAll('select').forEach(s => { const g = q.gaps[+s.dataset.j], good = s.value === g.o[g.a]; s.classList.toggle('ok', good); s.classList.toggle('bad', !good); if (good) ok++; s.disabled = true; if (!good) { const o = document.createElement('b'); o.style.color = 'var(--ok)'; o.textContent = ' → ' + g.o[g.a]; s.after(o) } });
    right += ok; done += q.gaps.length; b.remove(); box.querySelector('.why').textContent = q.why || ''; upd();
  });
  else app.querySelectorAll('.wq').forEach(box => box.querySelectorAll('.ops button').forEach(b => b.onclick = () => {
    const q = Q[+box.dataset.i], j = +b.dataset.j; if (box.dataset.done) return; box.dataset.done = 1;
    box.querySelectorAll('.ops button').forEach((y, yi) => { y.disabled = true; if (yi === q.a) y.classList.add('ok'); else if (yi === j) y.classList.add('bad') });
    if (j === q.a) right++; done++; box.querySelector('.why').textContent = (j === q.a ? '✅ ' : '❌ ') + (q.why || ''); upd();
  }));
  anim();
};
/* build an answer from the template, slot by slot, then send it to the writing screen */
RV.wbuild = async function (id) {
  wrClose(); app.innerHTML = skel(3);
  try { await Promise.all([wrState(), wrLoadTpl(), wrLoad()]) } catch (e) { return go('writing') }
  if (!wrPrem()) { app.innerHTML = wrLockHTML(T('Build your answer with a template', 'Shablon bilan javob qurish'), T('This exercise is for Premium students.', 'Bu mashq Premium oʻquvchilar uchun.'), 'wdrill'); return }
  const [n0, k0] = String(id || '').split('|'); const k = WR_K[k0] ? k0 : 't12';
  const pool = WR.tests.filter(x => !x.locked), t = (wrTest(+n0)?.locked ? null : wrTest(+n0)) || pool[Math.floor(Math.random() * pool.length)];
  const B = WR.tpl.builders[k === 't2' ? 't2' + (t.t2type || 'C') : k];
  const saved = store.get('wrbuild', {}), key = t.id + ':' + k, V = saved[key] || {};
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><button data-go="wdrill">← ${T('Exercises', 'Mashqlar')}</button><h1 style="margin:14px 0 4px">🏗 ${T('Build your answer', 'Javobingizni quring')}</h1>
   <div class="row" style="margin:10px 0"><label for="wbT" style="margin:0">Test</label><select id="wbT" style="width:auto">${WR.tests.map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>Test ${x.id} · ${esc(x.title)}</option>`).join('')}</select>
    <span class="wtabs" style="margin:0">${WR_KS.map(kk => `<button class="${kk === k ? 'on' : ''}" data-go="wbuild" data-id="${t.id}|${kk}">${WR_K[kk].n}</button>`).join('')}</span></div>
   <div class="card">${k === 't2' ? `<div class="wtask"><div class="h"><span>Part 2</span><span>${esc(T(...WR_TYPE[t.t2type || 'C']))}</span></div>${esc(t.t2)}</div>` : wrMsgHTML(t) + `<div class="wtask"><div class="h"><span>${WR_K[k].n}</span><span>${WR_K[k].goal} ${T('words', 'soʻz')}</span></div>${esc(t[k])}</div>`}</div>
   <h2>${T('Fill each part', 'Har bir qismni toʻldiring')}</h2><p class="note" style="margin-top:-6px">${esc(B.how)}</p>
   <div class="card wbl">${B.slots.map((s, i) => `<div><label for="wb${i}">${esc(s.l)} <span class="hint">${esc(s.h)}</span></label>${s.fixed != null ? `<div class="wtpl" style="padding:8px 12px">${esc(s.fixed)}</div>` : `<textarea id="wb${i}" data-i="${i}" placeholder="${esc(s.ph || '')}">${esc(V[i] ?? s.start ?? '')}</textarea>`}</div>`).join('')}</div>
   <h2>${T('Your text', 'Matningiz')}</h2><div class="card"><div class="txt" id="wbOut" style="white-space:pre-wrap;line-height:1.65"></div><div class="wwc" id="wbWC" style="margin-top:8px"></div>
   <div class="row" style="margin-top:12px"><button class="pri big" id="wbGo">✍️ ${T('Open in the writing screen and send for feedback', 'Yozish oynasida ochish va feedbackga yuborish')}</button></div></div></div>`;
  const build = () => B.slots.map((s, i) => s.fixed != null ? s.fixed : (app.querySelector('#wb' + i)?.value || '').trim()).filter(Boolean).join(B.join || '\n\n');
  const upd = () => { const v = build(), n = wrWC(v), K = WR_K[k]; $('#wbOut').textContent = v; $('#wbWC').innerHTML = `<span>${T('Words', 'Soʻzlar')}: <b class="${n < K.min ? 'lo' : n > K.max + 15 ? 'hi' : 'ok'}">${n}</b> / ${K.goal}</span>`; const S = store.get('wrbuild', {}); S[key] = {}; app.querySelectorAll('.wbl textarea').forEach(x => S[key][x.dataset.i] = x.value); store.set('wrbuild', S) };
  app.querySelectorAll('.wbl textarea').forEach(x => x.oninput = upd); upd();
  $('#wbT').onchange = () => go('wbuild', $('#wbT').value + '|' + k);
  $('#wbGo').onclick = () => { const v = build(); if (wrWC(v) < 10) return alertBox(T('Fill in the parts first.', 'Avval qismlarni toʻldiring.')); store.set('wrpre', { key: t.id + ':task:' + k, ans: { [k]: v } }); go('wtest', t.id + '|task|' + k) };
  anim();
};

/* ---------- teacher: Writing results ---------- */
RV.wteach = async function () {
  wrClose(); app.innerHTML = skel(4);
  let L; try { [L] = await Promise.all([rpc('t_writing', { pw: tpw() }), wrLoad().catch(() => { })]) } catch (e) { app.innerHTML = `<div class="card"><p class="note">${/function|schema/i.test(e.message) ? T('Run writing_setup.sql in Supabase first.', 'Avval Supabase da writing_setup.sql ni ishga tushiring.') : esc(e.message)}</p></div>`; return }
  const mocks = L.filter(r => r.m === 'mock' && r.s != null), avg = mocks.length ? Math.round(mocks.reduce((a, r) => a + r.s, 0) / mocks.length) : '–';
  app.innerHTML = `<h1>✍️ Writing ${T('results', 'natijalari')}</h1>
  <div class="stats"><div class="card stat" style="--c:var(--blue)"><div class="big2">${L.length}</div><div class="note">${T('texts (120 days)', 'matn (120 kun)')}</div></div><div class="card stat" style="--c:var(--a2)"><div class="big2">${new Set(L.map(r => r.sid)).size}</div><div class="note">${T('students', 'oʻquvchi')}</div></div><div class="card stat" style="--c:var(--c1)"><div class="big2">${avg}</div><div class="note">${T('average mock /75', 'oʻrtacha mock /75')}</div></div></div>
  <div class="card" style="margin-top:16px"><div class="row" style="margin-bottom:10px"><input id="wq" placeholder="${T('Search by name or phone', 'Ism yoki telefon boʻyicha qidirish')}" style="flex:1;min-width:200px"><select id="wm" style="width:auto"><option value="">${T('All', 'Hammasi')}</option><option value="mock">Mock</option><option value="t11">Task 1.1</option><option value="t12">Task 1.2</option><option value="t2">Part 2</option></select></div>
  ${L.length ? `<table class="tbl stack" id="wt"><tr><th>${T('Student', 'Oʻquvchi')}</th><th>Test</th><th>${T('Result', 'Natija')}</th><th>${T('Date', 'Sana')}</th><th></th></tr>${L.map(r => `<tr data-n="${esc((r.name + ' ' + (r.phone || '')).toLowerCase())}" data-m="${r.m === 'mock' ? 'mock' : r.k}"><td><b>${esc(r.name)}</b>${r.prem ? ' <span class="pill rprem" style="font-size:11px">⭐</span>' : ''}<div class="note" style="font-size:13px">${esc([r.group, r.phone ? '+' + r.phone : ''].filter(Boolean).join(' · '))}</div></td><td>Test ${r.t} · ${r.m === 'mock' ? 'Mock' : WR_K[r.k]?.n || r.k}</td><td>${r.s != null ? `<b>${r.s}</b>/75 ` : ''}${r.lv ? `<span class="chip" style="--c:var(--blue)">${esc(r.lv)}</span>` : ''}</td><td style="white-space:nowrap">${esc(new Date(r.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}</td><td><button class="pri" data-wr="${r.id}">${T('Open', 'Ochish')}</button></td></tr>`).join('')}</table>` : `<p class="note">${T('No Writing results yet.', 'Hali Writing natijalari yoʻq.')}</p>`}</div><div id="wone"></div>`;
  const filt = () => { const q = $('#wq').value.toLowerCase().trim(), m = $('#wm').value; app.querySelectorAll('#wt tr[data-n]').forEach(tr => tr.classList.toggle('hide', !!(q && !tr.dataset.n.includes(q)) || !!(m && tr.dataset.m !== m))) };
  $('#wq').oninput = filt; $('#wm').onchange = filt;
  app.querySelectorAll('[data-wr]').forEach(b => b.onclick = async () => {
    b.disabled = true; try { const r = await rpc('t_writing_one', { pw: tpw(), p_id: +b.dataset.wr }); const box = $('#wone'); box.innerHTML = `<div style="max-width:980px;margin:20px auto 0">${wrResultHTML(r, r.name)}</div>`; wrBindResult(r); box.scrollIntoView({ behavior: 'smooth' }) } catch (e) { alertBox(e.message) } b.disabled = false;
  });
};
