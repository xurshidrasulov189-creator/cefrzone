/* CEFR ZONE — Reading section (practice by part, full mocks, explanations, word lists, downloads, Premium).
   Loaded before the main script; uses its globals at call time: app, $, T, esc, rpc, ME, setMe, store, go, alertBox, skel, anim,
   cloudOn, isT, isAdm, tpw, navUpdate, cefr, LANG, tgOpen. */
var RV = {};
const RD = { n: 70, cache: {}, me: null, cfg: null, timer: 0, E: null };
const RD_P = {
  1: { q: [1, 6], en: 'Gap filling', uz: 'Boʻshliqni toʻldirish', d: ['One word from the text', 'Matndan bitta soʻz'], lv: 'A2–B1', ic: '✏️' },
  2: { q: [7, 14], en: 'Matching', uz: 'Moslashtirish', d: ['People and adverts', 'Odamlar va eʼlonlar'], lv: 'B1', ic: '🔗' },
  3: { q: [15, 20], en: 'Matching headings', uz: 'Sarlavha tanlash', d: ['A heading for each paragraph', 'Har bir paragrafga sarlavha'], lv: 'B2', ic: '🏷️' },
  4: { q: [21, 29], en: 'Multiple choice + T/F/NI', uz: 'Test + True/False/No info', d: ['Read and choose', 'Oʻqing va tanlang'], lv: 'B2–C1', ic: '☑️' },
  5: { q: [30, 35], en: 'Summary + multiple choice', uz: 'Xulosa + test', d: ['Complete the summary', 'Xulosani toʻldiring'], lv: 'C1', ic: '🧠' },
};
const rdPN = p => (LANG() !== 'uz' ? RD_P[p].en : RD_P[p].uz);
const rdFree = () => (RD.cfg?.free ?? 3);
const rdLocked = n => n > rdFree() && !RD.me?.premium;
const rdQs = p => { const [a, b] = RD_P[p].q, r = []; for (let i = a; i <= b; i++) r.push(i); return r };
const rdPartOf = q => +Object.keys(RD_P).find(p => q >= RD_P[p].q[0] && q <= RD_P[p].q[1]);
/* 35 questions → 0–75: approximate bands (10 ≈ 38, 18 ≈ 51, 28 ≈ 65), shared with brand/extra.js on CEFRprep */
const rd75 = c => window.cz75 ? cz75(c, 35) : Math.round(c / 35 * 75);
const rdFmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const rdSom = n => String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' soʻm';
function rdStop() { clearInterval(RD.timer); RD.timer = 0; document.body.classList.remove('rdx-on') }

/* ---------- data ---------- */
async function rdState(force) {
  const tasks = [];
  if (!RD.cfg || force) tasks.push(cloudOn() ? rpc('pay_cfg', {}).then(c => { RD.cfg = c }).catch(() => { RD.cfg = RD.cfg || { free: 3 } }) : Promise.resolve(RD.cfg = { free: 3 }));
  const me = ME();
  if (me && cloudOn() && (force || !RD.me || RD.me._sid !== me.sid)) tasks.push(rpc('reading_me', { p_sid: me.sid, p_pin: me.pin }).then(r => { RD.me = Object.assign(r || {}, { _sid: me.sid }) }).catch(e => { if (/wrong pin/i.test(e.message)) setMe(null); RD.me = null }));
  if (!me) RD.me = null;
  await Promise.all(tasks);
  rdPayNotice();
}
/* tell the student when the admin confirms or rejects their payment (checks every 20 s while it is pending) */
let rdPollT = 0;
function rdPayNotice() {
  const P = RD.me?.pay; clearTimeout(rdPollT);
  if (!P || !ME()) return;
  if (P.status === 'new') { rdPollT = setTimeout(() => { if (document.visibilityState === 'visible') rdState(true); else rdPayNotice() }, 20000); return }
  const k = P.id + ':' + P.status; if (store.get('rdpayseen', '') === k || RD.shownK === k) return; RD.shownK = k;
  document.querySelector('.rpbn')?.remove();
  const ok = P.status === 'ok', d = document.createElement('div'); d.className = 'card rpbn'; d.setAttribute('role', 'status');
  d.style.cssText = `position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:30;width:min(560px,94vw);display:flex;gap:12px;align-items:center;flex-wrap:wrap;border:2px solid ${ok ? 'var(--ok)' : 'var(--red)'};background:${ok ? '#effcf5' : '#fff3f3'}`;
  d.innerHTML = `<span style="font-size:30px">${ok ? '🎉' : '❌'}</span><span style="flex:1;min-width:200px"><b>${ok ? T('Your payment was accepted!', 'Toʻlovingiz qabul qilindi!') : T('Your payment was not accepted.', 'Toʻlovingiz qabul qilinmadi.')}</b><br><span class="note">${ok ? (RD.me.until ? T('Premium is active until ', 'Premium amal qiladi: ') + new Date(RD.me.until).toLocaleDateString('ru-RU') : 'Premium') : T('Check the receipt and send it again, or contact the centre.', 'Chekni tekshirib qayta yuboring yoki markazga murojaat qiling.')}</span></span><button class="pri" id="rpbGo">${ok ? '📖 ' + T('Open tests', 'Testlarni ochish') : T('Send again', 'Qayta yuborish')}</button><button id="rpbX" aria-label="Close">✕</button>`;
  document.body.appendChild(d);
  const seen = () => { store.set('rdpayseen', k); d.remove() };
  d.querySelector('#rpbX').onclick = seen; d.querySelector('#rpbGo').onclick = () => { seen(); go(ok ? 'reading' : 'rprem') };
  if (document.querySelector('.rhero') && RV.reading) RV.reading(); else if (document.querySelector('.rpay') && RV.rprem) RV.rprem();
}
window.addEventListener('load', () => setTimeout(() => { if (ME() && cloudOn()) rdState(true) }, 1500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && RD.me?.pay?.status === 'new') rdState(true) });
/* Premium files (Writing tests, Speaking bank): the key comes from the server only for Premium students and teachers.
   Returns the decrypted object, null (no key) or 'legacy' (server SQL not run yet). */
async function cpKey(what) {
  if (!cloudOn()) return null;
  try {
    if (isT() && tpw()) return await rpc('t_prem_key', { pw: tpw(), p_what: what });
    const me = ME(); if (!me) return null;
    return await rpc('prem_key', { p_sid: me.sid, p_pin: me.pin, p_what: what });
  } catch (e) { return /could not find|schema cache|does not exist/i.test(e.message) ? 'legacy' : null }
}
async function cpUnlock(what, url) {
  const key = await cpKey(what); if (!key || key === 'legacy') return key;
  const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const [iv, ct] = (await r.text()).trim().split('.');
  const k = await crypto.subtle.importKey('raw', b64u8(key), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u8(iv) }, k, b64u8(ct))));
}
/* Login with the PIN lockout (5 wrong PINs = 15 minutes); falls back to the old function until admin_dashboard.sql is run. */
async function stLogin(fn, fn0, args) {
  let r;
  try { r = await rpc(fn, args) } catch (e) { if (/could not find|schema cache|does not exist/i.test(e.message)) r = await rpc(fn0, args); else throw e }
  if (r && r.error) throw new Error(r.error === 'locked' ? 'locked ' + (r.mins || 15) : r.error);
  return r;
}
const stLockMsg = m => { const x = /locked (\d+)/.exec(m); return x ? T(`Too many wrong PINs. Try again in ${x[1]} min.`, `Juda koʻp notoʻgʻri PIN. ${x[1]} daqiqadan keyin qayta urinib koʻring.`) : '' };
function b64u8(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++)u[i] = b.charCodeAt(i); return u }
async function rdLoad(n) {
  if (RD.cache[n]) return RD.cache[n];
  let t;
  if (n <= 3) { const r = await fetch('reading/t' + n + '.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); t = await r.json() }
  else {
    let key;
    if (isT() && tpw()) key = await rpc('t_reading_key', { pw: tpw(), p_test: n });
    else { const me = ME(); if (!me) { const e = new Error('login'); e.code = 'login'; throw e } key = await rpc('reading_key', { p_sid: me.sid, p_pin: me.pin, p_test: n }) }
    if (!key) throw new Error('no key');
    const r = await fetch('reading/t' + n + '.enc', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const [iv, ct] = (await r.text()).trim().split('.');
    const k = await crypto.subtle.importKey('raw', b64u8(key), 'AES-GCM', false, ['decrypt']);
    t = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64u8(iv) }, k, b64u8(ct))));
  }
  RD.cache[n] = t; return t;
}
/* local progress (works without an account too) */
const rdKey = (n, m, p) => n + ':' + m + ':' + (m === 'part' ? p : 0);
function rdBest(n, m, p) {
  const L = store.get('rdbest', {}), k = rdKey(n, m, p); let b = L[k] || null;
  for (const d of RD.me?.done || []) if (d.t === n && d.m === m && (m !== 'part' || d.p === p) && (!b || d.c > b.c)) b = { c: d.c, n: d.n };
  return b;
}
function rdSaveLocal(n, m, p, c, tot) { const L = store.get('rdbest', {}), k = rdKey(n, m, p); if (!L[k] || L[k].c < c) L[k] = { c, n: tot, at: Date.now() }; store.set('rdbest', L) }

/* ---------- answer checking ---------- */
const rdNorm = s => String(s || '').toLowerCase().replace(/[‘’'`".,;:!?()]/g, '').replace(/\s+/g, ' ').trim();
function rdOk(t, q, v) { const A = t.ans[q]; if (!A || v == null || v === '') return false; const nv = rdNorm(v); return A.a.some(a => rdNorm(a) === nv) }
const rdTF = (t, q) => t.parts.some(P => (P.groups || []).some(g => g.kind === 'tf' && g.qs.some(x => x.n === +q)));
const rdTFL = { A: 'TRUE', B: 'FALSE', C: 'NO INFORMATION' };
const rdShow = (t, q, v) => v && rdTF(t, q) && rdTFL[v] ? v + ' (' + rdTFL[v] + ')' : v;
const rdAns = (t, q) => (t.ans[q]?.a || []).map(a => rdShow(t, q, a)).join(' / ');

/* ---------- styles ---------- */
(function () {
  const css = `
.rhub-h{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap}
.rhero{margin:calc(-1*clamp(18px,3vw,36px)) calc(50% - 50vw) 0;padding:clamp(26px,4vw,48px) max(5vw,16px) clamp(54px,6vw,72px);background:linear-gradient(160deg,color-mix(in srgb,var(--blue) 90%,#fff) 0%,var(--plum) 60%,#1c0022 100%);color:#fff}
.rhero .in{max-width:1360px;margin:0 auto}.rhero h1{color:#fff;margin:0}.rhero h1 span{color:var(--acc)}.rhero p{color:#e9dcef;margin:8px 0 0;font-size:17px;max-width:40em}
.rhero .facts{display:flex;gap:22px;flex-wrap:wrap;margin-top:18px}.rhero .facts div{font-size:14px;color:#d8c4e2}.rhero .facts b{display:block;font-size:28px;color:var(--acc);line-height:1.05}
.rstat{margin-top:-38px;position:relative;display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:space-between}
.rparts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
@media(max-width:1000px){.rparts{grid-template-columns:repeat(2,minmax(0,1fr))}}
.rpc{text-align:left;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:16px;border-top:5px solid var(--c);border-radius:18px;min-height:150px;justify-content:flex-start}
.rpc .n{font-size:13px;font-weight:800;color:var(--c);text-transform:uppercase;letter-spacing:.04em}.rpc b{font-size:18px;line-height:1.2}.rpc .note{font-size:14px}
.rpc .tp{height:6px;border-radius:9px;background:var(--line);width:100%;margin-top:auto;overflow:hidden}.rpc .tp i{display:block;height:100%;background:var(--c)}
.rtests{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:12px}
.rtc{display:flex;flex-direction:column;gap:8px;padding:16px;border-radius:18px}
.rtc .hd{display:flex;justify-content:space-between;align-items:center;gap:8px}.rtc .hd b{font-size:18px}
.rtc .pp{display:flex;gap:6px;flex-wrap:wrap}.rtc .pp button{min-height:36px;padding:4px 10px;font-size:14px;border-radius:10px}
.rtc .pp button.ok{background:color-mix(in srgb,var(--ok) 14%,var(--card));border-color:color-mix(in srgb,var(--ok) 40%,var(--line))}
.rtc.lk{opacity:.92}.rtc.lk .hd b::after{content:' 🔒'}
.rfree{background:var(--acc);color:var(--acc-ink)}.rprem{background:var(--plum);color:#fff}
.rdl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:10px}
.rdl .card{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:16px}.rdl .card b{flex:1}
/* exam */
body.rdx-on header{display:none}
.rx{position:fixed;inset:0;z-index:20;background:var(--bg);display:flex;flex-direction:column}
.rx-top{display:flex;align-items:center;gap:10px;padding:8px max(2vw,12px);background:var(--plum);color:#fff;flex-wrap:wrap}
.rx-top b{font-size:16px}.rx-top .sp{flex:1}.rx-top button{min-height:38px;padding:6px 14px}
.rx-top .tm{font:800 20px Onest,system-ui,sans-serif;font-variant-numeric:tabular-nums;background:rgba(255,255,255,.12);padding:4px 12px;border-radius:10px}
.rx-top .tm.low{background:var(--red)}
.rx-tabs{display:flex;gap:6px;flex-wrap:wrap}.rx-tabs button{background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.25);min-height:36px;padding:4px 12px;font-size:14px}.rx-tabs button.on{background:var(--acc);color:var(--acc-ink);border-color:var(--acc)}
.rx-body{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:0}
.rx-body.one{grid-template-columns:minmax(0,1fr)}
.rx-pane{overflow:auto;padding:clamp(14px,2.4vw,30px);font-size:calc(17px*var(--rfs,1));line-height:1.7}
.rx-pane+.rx-pane{border-left:1px solid var(--line);background:var(--card)}
.rx-pane h2{margin:0 0 10px;font-size:calc(22px*var(--rfs,1))}.rx-pane h3{margin:18px 0 8px}
.rx-pane .ins{font-size:calc(15px*var(--rfs,1));color:var(--mut);background:var(--soft);border-radius:12px;padding:10px 14px;margin:0 0 14px;line-height:1.5}
.rx-pane p{margin:0 0 14px}
.rx-one{max-width:900px;margin:0 auto}
.rg{display:inline-block;width:150px;padding:2px 8px;margin:0 3px;border-radius:8px;border:2px solid var(--blue);font:600 16px Onest,system-ui,sans-serif;min-height:0;vertical-align:baseline;background:var(--card)}
.rg.ok{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 12%,var(--card))}.rg.bad{border-color:var(--red);background:color-mix(in srgb,var(--red) 10%,var(--card))}
.qn{display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:8px;background:var(--plum);color:#fff;font:800 13px Onest,system-ui,sans-serif;padding:0 5px;margin-right:4px;vertical-align:middle}
.rq{margin:0 0 18px;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--bg)}
.rq .qt{font-weight:600;margin-bottom:8px}
.ropt{display:flex;gap:10px;align-items:flex-start;padding:7px 10px;border-radius:10px;cursor:pointer;line-height:1.45;margin:2px 0}
.ropt:hover{background:var(--soft)}.ropt input{width:auto;margin-top:5px;accent-color:var(--blue)}
.ropt.ok{background:color-mix(in srgb,var(--ok) 16%,transparent);font-weight:600}.ropt.bad{background:color-mix(in srgb,var(--red) 13%,transparent);text-decoration:line-through}
.rtf{display:flex;gap:8px;flex-wrap:wrap}.rtf .ropt{border:1px solid var(--line);padding:6px 12px}
.rsel{width:auto;min-width:92px;padding:6px 10px;font-weight:700;border:2px solid var(--blue);border-radius:10px}
.rsel.ok{border-color:var(--ok)}.rsel.bad{border-color:var(--red)}
.rlist{margin:0;padding:0;list-style:none}.rlist li{display:flex;gap:10px;padding:8px 0;border-bottom:1px dashed var(--line);line-height:1.5}.rlist li b{flex:none;width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:var(--soft)}
.rpara{margin:0 0 16px}.rpara .ph{display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}
.rx-nav{display:flex;gap:5px;flex-wrap:wrap;padding:8px max(2vw,12px);border-top:1px solid var(--line);background:var(--card);align-items:center}
.rx-nav button{min-width:34px;min-height:34px;padding:0 6px;font-size:13px;border-radius:9px}
.rx-nav button.a{background:var(--soft);border-color:var(--blue)}.rx-nav button.ok{background:var(--ok);color:#fff;border-color:var(--ok)}.rx-nav button.bad{background:var(--red);color:#fff;border-color:var(--red)}
.rx-nav .lbl{font-size:13px;color:var(--mut);margin-right:4px}
.rx-mt{display:none}
@media(max-width:820px){.rx-body{grid-template-columns:minmax(0,1fr)}.rx-pane+.rx-pane{border-left:0}.rx-body:not(.one)>.rx-pane{display:none}.rx-body:not(.one)[data-v="p"]>.rx-pane:first-child,.rx-body:not(.one)[data-v="q"]>.rx-pane:last-child{display:block}.rx-mt{display:flex;gap:6px;padding:6px 12px;background:var(--card);border-bottom:1px solid var(--line)}.rx-mt button{flex:1;min-height:38px}.rx-mt button.on{background:var(--soft);border-color:var(--blue)}.rg{width:120px}}
.rx-nav button[data-pp]{}
.rx-fs{display:inline-flex;gap:2px;background:rgba(255,255,255,.12);border-radius:10px;padding:2px}.rx-top .rx-fs button{min-height:32px;min-width:38px;padding:2px 8px;background:transparent;color:#fff;border:0;font-weight:800}.rx-top .rx-fs button:disabled{opacity:.35}
mark.rhl{background:#ffe866;color:inherit;border-radius:3px;padding:0 1px;cursor:pointer;box-shadow:0 0 0 1px #f3d23a}
#rxHl{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--rxnav,60px) + 14px);z-index:30;display:none;min-height:42px;padding:6px 18px;border-radius:999px;background:#ffe866;border:2px solid #e6c21f;color:#3b2a00;font-weight:800;box-shadow:0 6px 20px rgba(0,0,0,.18)}#rxHl.on{display:block}
.rx-nav .rx-fin{margin-left:auto}.rx-nav .rx-fin+.rx-fin,.rx-nav .pri+.rx-fin{margin-left:14px}.rx-nav button.rx-fin{background:var(--ok);color:#fff;border-color:var(--ok)}.rx-nav button.rx-fin,.rx-nav button[data-rp]{min-height:40px;padding:0 16px;font-size:14px}
@media(max-width:820px){.rx-top{gap:6px;padding:6px 10px}.rx-top>b{display:none}.rx-tabs{order:5;width:100%;flex-wrap:nowrap;overflow-x:auto}.rx-tabs .pl{display:none}.rx-tabs button{padding:2px 9px;font-size:13px;min-height:32px;flex:none}.rx-top .tm{font-size:17px}.rx-top button{min-height:34px;padding:4px 10px}
 .rx-nav[data-cur="1"] button[data-pp]:not([data-pp="1"]),.rx-nav[data-cur="2"] button[data-pp]:not([data-pp="2"]),.rx-nav[data-cur="3"] button[data-pp]:not([data-pp="3"]),.rx-nav[data-cur="4"] button[data-pp]:not([data-pp="4"]),.rx-nav[data-cur="5"] button[data-pp]:not([data-pp="5"]){display:none}.rx-nav{padding:6px 10px}.rx-nav .lbl{width:100%}}
.rx-tabs .ps{display:none}@media(max-width:820px){.rx-tabs .ps{display:inline}}
mark.ev{background:var(--acc);color:var(--acc-ink);border-radius:6px;padding:0 2px;scroll-margin:120px}
.rexb{margin-left:6px;min-height:30px;padding:2px 10px;font-size:13px;border-radius:9px;background:var(--acc);border-color:var(--acc);color:var(--acc-ink)}
.rres{background:linear-gradient(135deg,var(--plum),var(--blue));color:#fff;border:0}
.rres .big3{font-size:46px;font-weight:800;line-height:1}.rres .note{color:#e3d2ec}
.rbars{display:grid;gap:8px;margin-top:12px}.rbars div{display:grid;grid-template-columns:130px 1fr 60px;gap:10px;align-items:center;font-size:14px}.rbars i{height:10px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}.rbars i b{display:block;height:100%;background:var(--acc)}
.rwl{width:100%;border-collapse:collapse}.rwl td{padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}.rwl td:first-child{font-weight:700}.rwl .ps{color:var(--mut);font-size:13px}
.rmod{position:fixed;inset:0;z-index:40;background:rgba(20,0,30,.45);display:flex;align-items:flex-end;justify-content:center;padding:12px}
.rmod .card{max-width:680px;width:100%;max-height:82vh;overflow:auto;border-radius:22px 22px 18px 18px;animation:rup .18s ease-out}
@keyframes rup{from{transform:translateY(30px);opacity:0}}
@media(min-width:821px){.rmod{align-items:center}}
.rexp h3{display:flex;gap:8px;align-items:center}.rexp .yr{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:10px 0;font-size:16px}
.rexp .box{background:var(--soft);border-radius:12px;padding:10px 14px;margin:10px 0;line-height:1.55}.rexp .box small{display:block;font-weight:700;color:var(--mut);margin-bottom:2px;font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.rpay{max-width:640px;margin:0 auto}.rcard{font:800 clamp(20px,4vw,28px) Onest,system-ui,sans-serif;letter-spacing:.08em;background:var(--plum);color:var(--acc);border-radius:16px;padding:16px 18px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.rcard small{display:block;color:#e3d2ec;font-size:13px;letter-spacing:0;font-weight:600}
.rprev{max-width:100%;max-height:260px;border-radius:12px;display:block;margin:10px 0}
.rreq{display:grid;grid-template-columns:120px 1fr;gap:14px;align-items:start}.rreq img{width:120px;height:160px;object-fit:cover;border-radius:10px;cursor:zoom-in;background:var(--soft)}
@media(max-width:600px){.rreq{grid-template-columns:1fr}.rreq img{width:100%;height:auto;max-height:300px}}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

/* ---------- hub ---------- */
RV.reading = async function () {
  rdStop();
  app.innerHTML = skel(2) + skel(3);
  await rdState();
  const me = ME(), M = RD.me, prem = !!M?.premium, free = rdFree();
  const partDone = p => { let k = 0; for (let n = 1; n <= RD.n; n++)if (rdBest(n, 'part', p)) k++; return k };
  const mocksDone = (() => { let k = 0; for (let n = 1; n <= RD.n; n++)if (rdBest(n, 'mock')) k++; return k })();
  const C = { 1: 'var(--a2)', 2: 'var(--b1)', 3: 'var(--b2)', 4: '#d97706', 5: 'var(--c1)' };
  const status = !me ? `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span style="flex:1;min-width:220px">👋 ${T(`Tests 1–${free} are free. Sign up with your phone number to save your results.`, `${free} ta test bepul. Natijalaringiz saqlanishi uchun telefon raqamingiz bilan roʻyxatdan oʻting.`)}</span><button class="pri" data-go="account">${T('Sign up / Log in', 'Roʻyxatdan oʻtish / Kirish')}</button></div>`
    : prem ? `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span class="pill rprem">⭐ Premium</span><span style="flex:1;min-width:220px">${M.until ? T('Active until ', 'Amal qiladi: ') + '<b>' + new Date(M.until).toLocaleDateString('ru-RU') + '</b>' : T('All tests are open for you.', 'Barcha testlar siz uchun ochiq.')}</span><span class="note">👤 ${esc(me.name)}</span></div>`
      : `<div class="card" style="flex:1;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px 18px"><span class="pill">${T('Free plan', 'Bepul tarif')}</span><span style="flex:1;min-width:220px">${M?.pay?.status === 'new' ? '⏳ ' + T('Your payment is being checked.', 'Toʻlovingiz tekshirilmoqda.') : T(`Tests 1–${free} are free. Premium opens all ${RD.n} tests, explanations and downloads.`, `1–${free}-testlar bepul. Premium barcha ${RD.n} ta testni, izohlar va yuklab olishni ochadi.`)}</span><button class="pri" data-go="rprem">⭐ ${T('Get Premium', 'Premium olish')}</button></div>`;
  const testCard = n => {
    const lk = rdLocked(n), bm = rdBest(n, 'mock');
    return `<div class="card rtc ${lk ? 'lk' : ''}"><div class="hd"><b>Reading Test ${n}</b>${n <= free ? `<span class="pill rfree">${T('Free', 'Bepul')}</span>` : `<span class="pill rprem">Premium</span>`}</div>
    <button class="${lk ? '' : 'pri'}" data-go="${lk ? 'rprem' : 'rtest'}" data-id="${n}|mock">📝 ${T('Full mock · 60 min', 'Toʻliq mock · 60 daq')}${bm ? ` · ${bm.c}/35` : ''}</button>
    <div class="pp">${[1, 2, 3, 4, 5].map(p => { const b = rdBest(n, 'part', p); return `<button class="${b ? 'ok' : ''}" data-go="${lk ? 'rprem' : 'rtest'}" data-id="${n}|part|${p}" title="${esc(rdPN(p))}">P${p}${b ? ' ✓' : ''}</button>` }).join('')}</div></div>`;
  };
  app.innerHTML = `<section class="rhero"><div class="in"><h1>Multilevel <span>Reading</span></h1>
   <p>${T('Real exam format: 5 parts, 35 questions, 60 minutes. After each test you see your mistakes with short explanations and a word list.', 'Haqiqiy imtihon formati: 5 ta part, 35 ta savol, 60 daqiqa. Har bir testdan keyin xatolaringiz qisqa izoh bilan va soʻzlar roʻyxati chiqadi.')}</p>
   <div class="facts"><div><b>${RD.n}</b>${T('full tests', 'toʻliq test')}</div><div><b>${RD.n * 35}</b>${T('questions', 'savol')}</div><div><b>${free}</b>${T('free tests', 'bepul test')}</div><div><b>${mocksDone}</b>${T('mocks done', 'ishlangan mock')}</div></div></div></section>
  <div class="rstat">${status}</div>
  <h2>🧩 ${T('Practise by part', 'Partlar boʻyicha mashq')}</h2>
  <div class="rparts">${[1, 2, 3, 4, 5].map(p => `<button class="card rpc" style="--c:${C[p]}" data-go="rpart" data-id="${p}"><span class="n">Part ${p} · ${T('Q', 'Savol')} ${RD_P[p].q.join('–')}</span><b>${RD_P[p].ic} ${esc(rdPN(p))}</b><span class="note">${esc(T(...RD_P[p].d))} · ${RD_P[p].lv}</span><span class="note">${partDone(p)}/${RD.n} ${T('done', 'ishlandi')}</span><span class="tp"><i style="width:${partDone(p) / RD.n * 100}%"></i></span></button>`).join('')}</div>
  <h2>📝 ${T('Full mock tests', 'Toʻliq mock testlar')}</h2><p class="note" style="margin-top:-6px">${T('Like the real exam: 60 minutes for all 5 parts. P1–P5 open one part.', 'Haqiqiy imtihondek: 5 ta part uchun 60 daqiqa. P1–P5 tugmalari bitta partni ochadi.')}</p>
  <div class="rtests">${Array.from({ length: RD.n }, (_, i) => testCard(i + 1)).join('')}</div>
  <h2>📥 ${T('Materials to download', 'Yuklab olish uchun materiallar')}</h2><p class="note" style="margin-top:-6px">${T('Each file has the test, the answer key with explanations and the word list. Open it and choose "Save as PDF".', 'Har bir faylda test, izohli javoblar va soʻzlar roʻyxati bor. Faylni oching va «PDF sifatida saqlash» ni tanlang.')}</p>
  <div class="rdl">${Array.from({ length: RD.n }, (_, i) => { const n = i + 1, lk = rdLocked(n); return `<div class="card"><span style="font-size:24px">📄</span><b>Reading Test ${n}</b>${lk ? `<button data-go="rprem">🔒 Premium</button>` : `<button class="pri" data-rdpdf="${n}">⬇ PDF</button>`}</div>` }).join('')}</div>`;
  app.querySelectorAll('[data-rdpdf]').forEach(b => b.onclick = () => rdPrint(+b.dataset.rdpdf, b));
};

RV.rpart = async function (p) {
  rdStop(); p = +p || 1; if (!RD_P[p]) return go('reading');
  app.innerHTML = skel(3); await rdState();
  let tips = [];
  try { tips = (await rdLoad(1)).parts[p - 1].tips || [] } catch (e) { }
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><button data-go="reading">← Reading</button>
  <h1 style="margin:14px 0 4px">${RD_P[p].ic} Part ${p}: ${esc(rdPN(p))}</h1><p class="note" style="margin:0;font-size:16px">${T('Questions', 'Savollar')} ${RD_P[p].q.join('–')} · ${RD_P[p].lv} · ${esc(T(...RD_P[p].d))}</p>
  ${tips.length ? `<div class="card" style="margin-top:16px"><h3>💡 ${T('How to do this part', 'Qanday ishlash kerak?')}</h3><ol style="margin:6px 0 0;padding-left:20px;line-height:1.6">${tips.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}
  <h2>${T('Choose a test', 'Testni tanlang')}</h2><div class="rtests">${Array.from({ length: RD.n }, (_, i) => { const n = i + 1, lk = rdLocked(n), b = rdBest(n, 'part', p); return `<button class="card rtc ${lk ? 'lk' : ''}" style="text-align:left" data-go="${lk ? 'rprem' : 'rtest'}" data-id="${n}|part|${p}"><span class="hd"><b>Test ${n}</b>${n <= rdFree() ? `<span class="pill rfree">${T('Free', 'Bepul')}</span>` : `<span class="pill rprem">Premium</span>`}</span><span class="note">${b ? `✅ ${T('Best', 'Eng yaxshi')}: <b>${b.c}/${b.n}</b>` : T('Not done yet', 'Hali ishlanmagan')}</span></button>` }).join('')}</div></div>`;
};

/* ---------- exam / review ---------- */
function rdGapHTML(text, E) {
  return esc(text).replace(/\{\{(\d+)\}\}/g, (_, q) => { const v = E.ans[q] || ''; const cl = E.rev ? (rdOk(E.t, q, v) ? 'ok' : 'bad') : ''; return `<span class="qn">${q}</span><input class="rg ${cl}" data-q="${q}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" ${E.rev ? 'readonly' : ''} aria-label="${T('Gap', 'Boʻshliq')} ${q}">${E.rev && !rdOk(E.t, q, v) ? `<b style="color:var(--ok)">${esc(rdAns(E.t, q))}</b>` : ''}${E.rev ? `<button class="rexb" data-rx="${q}">💡</button>` : ''}` });
}
function rdOptHTML(E, q, opts, tf) {
  const v = E.ans[q] || '', A = E.t.ans[q]?.a[0];
  return `<div class="${tf ? 'rtf' : ''}" role="radiogroup">${opts.map(o => { const cl = E.rev ? (o.k === A ? 'ok' : o.k === v ? 'bad' : '') : ''; return `<label class="ropt ${cl}"><input type="radio" name="q${q}" value="${o.k}" ${v === o.k ? 'checked' : ''} ${E.rev ? 'disabled' : ''} data-q="${q}"><span><b>${o.k}</b>${tf ? '' : '&nbsp; '}${tf ? ' ' + esc(o.text) : esc(o.text)}</span></label>` }).join('')}</div>`;
}
function rdSelHTML(E, q, keys) {
  const v = E.ans[q] || '', ok = rdOk(E.t, q, v);
  return `<select class="rsel ${E.rev ? (ok ? 'ok' : 'bad') : ''}" data-q="${q}" ${E.rev ? 'disabled' : ''} aria-label="${T('Question', 'Savol')} ${q}"><option value="">–</option>${keys.map(k => `<option ${v === k ? 'selected' : ''}>${k}</option>`).join('')}</select>${E.rev && !ok ? ` <b style="color:var(--ok)">→ ${esc(rdAns(E.t, q))}</b>` : ''}${E.rev ? `<button class="rexb" data-rx="${q}">💡 ${T('Why', 'Izoh')}</button>` : ''}`;
}
const rdExB = (E, q) => E.rev ? `<button class="rexb" data-rx="${q}">💡 ${T('Why', 'Izoh')}</button>` : '';
function rdPartHTML(E, P) {
  const one = P.type === 'gap';
  const head = `<p class="ins"><b>Part ${P.n}.</b> ${esc(P.instr)}</p>`;
  if (P.type === 'gap') return { one, a: `<div class="rx-one">${head}<h2>${esc(P.title)}</h2>${P.paras.map(x => `<p>${rdGapHTML(x, E)}</p>`).join('')}</div>` };
  if (P.type === 'match') {
    const keys = P.opts.map(o => o.k);
    return { a: `<h2>${esc(P.optTitle)}</h2><ul class="rlist">${P.opts.map(o => `<li><b>${o.k}</b><span>${esc(o.text)}</span></li>`).join('')}</ul>`, b: `${head}${P.qs.map(q => `<div class="rq" id="rq${q.n}"><div class="qt"><span class="qn">${q.n}</span> ${esc(q.text)}</div>${rdSelHTML(E, q.n, keys)}</div>`).join('')}` };
  }
  if (P.type === 'head') {
    const keys = P.heads.map(h => h.k);
    return { a: `<h2>${esc(P.title)}</h2>${P.paras.map(x => `<div class="rpara" id="rq${x.n}"><div class="ph"><span class="qn">${x.n}</span>${rdSelHTML(E, x.n, keys)}</div><p style="margin:0">${esc(x.text)}</p></div>`).join('')}`, b: `${head}<h3>${T('List of headings', 'Sarlavhalar roʻyxati')}</h3><ul class="rlist">${P.heads.map(h => `<li><b>${h.k}</b><span>${esc(h.text)}</span></li>`).join('')}</ul>` };
  }
  const TF = [{ k: 'A', text: 'TRUE' }, { k: 'B', text: 'FALSE' }, { k: 'C', text: 'NO INFORMATION' }];
  const grp = g => `<p class="ins">${esc(g.instr)}</p>` + (g.kind === 'sum' ? `<div class="rq" style="line-height:2.1">${rdGapHTML(g.text, E)}</div>` : g.qs.map(q => `<div class="rq" id="rq${q.n}"><div class="qt"><span class="qn">${q.n}</span> ${esc(q.text)}${rdExB(E, q.n)}</div>${rdOptHTML(E, q.n, g.kind === 'tf' ? TF : q.opts, g.kind === 'tf')}</div>`).join(''));
  return { a: `<h2>${esc(P.title)}</h2>${P.paras.map(x => `<p>${esc(x)}</p>`).join('')}`, b: head + P.groups.map(grp).join('') };
}
function rdQsOf(E) { return E.mode === 'mock' ? Array.from({ length: 35 }, (_, i) => i + 1) : rdQsList(E.part) }
const rdQsList = p => rdQs(p);
function rdRender() {
  const E = RD.E, t = E.t, P = t.parts[E.cur - 1], h = rdPartHTML(E, P), qs = rdQsOf(E);
  const tabs = E.mode === 'mock' ? `<div class="rx-tabs">${t.parts.map(p => { const q = rdQs(p.n), d = q.filter(x => E.ans[x]).length; return `<button data-rp="${p.n}" class="${p.n === E.cur ? 'on' : ''}"><span class="pl">Part </span><span class="ps">P</span>${p.n} <small>${d}/${q.length}</small></button>` }).join('')}</div>` : `<span class="pill" style="background:rgba(255,255,255,.14);color:#fff">Part ${E.part}: ${esc(rdPN(E.part))}</span>`;
  const fs = rdFs(); 
  const navBtn = q => { const cl = E.rev ? (rdOk(t, q, E.ans[q]) ? 'ok' : 'bad') : E.ans[q] ? 'a' : ''; return `<button class="${cl}" data-rq="${q}">${q}</button>` };
  const x = document.querySelector('.rx') || (() => { const d = document.createElement('div'); d.className = 'rx'; document.body.appendChild(d); return d })();
  document.body.classList.add('rdx-on'); x.style.setProperty('--rfs', fs);
  if (!E.rev) rdHlSave(E);
  x.innerHTML = `<div class="rx-top"><b>Reading Test ${t.id}</b>${tabs}<span class="sp"></span><span class="rx-fs" title="${T('Text size', 'Matn oʻlchami')}"><button data-fs="-1" aria-label="${T('Smaller text', 'Matnni kichraytirish')}" ${fs <= RD_FS[0] ? 'disabled' : ''}>A−</button><button data-fs="1" aria-label="${T('Bigger text', 'Matnni kattalashtirish')}" ${fs >= RD_FS[RD_FS.length - 1] ? 'disabled' : ''}>A+</button></span>${E.rev ? `<span class="pill" style="background:var(--acc);color:var(--acc-ink)">${E.score}/${E.tot}</span><button id="rxRes">📊 ${T('Result', 'Natija')}</button><button id="rxClose">✕</button>` : `<span class="tm" id="rxTm">--:--</span><button id="rxClose" title="${T('Leave', 'Chiqish')}">✕</button>`}</div>
   ${h.one ? '' : `<div class="rx-mt"><button data-mt="p" class="${E.mv !== 'q' ? 'on' : ''}">📄 ${T('Text', 'Matn')}</button><button data-mt="q" class="${E.mv === 'q' ? 'on' : ''}">❓ ${T('Questions', 'Savollar')}</button></div>`}
   <div class="rx-body ${h.one ? 'one' : ''}" data-v="${E.mv || 'p'}"><div class="rx-pane" id="rxA">${h.a}</div>${h.one ? '' : `<div class="rx-pane" id="rxB">${h.b}</div>`}</div>
   <div class="rx-nav" data-cur="${E.cur}"><span class="lbl">${E.rev ? T('Tap a number to see why', 'Izoh uchun raqamni bosing') : T('Answered', 'Javob berilgan') + ': ' + qs.filter(q => E.ans[q]).length + '/' + qs.length}</span>${qs.map(q => navBtn(q).replace('<button ', `<button data-pp="${rdPartOf(q)}" `)).join('')}${!E.rev && E.mode === 'mock' && E.cur < 5 ? `<span class="sp" style="flex:1"></span><button class="pri" data-rp="${E.cur + 1}">Part ${E.cur + 1} →</button>` : ''}${E.rev ? '' : `<button class="rx-fin" id="rxSub">✅ ${T('Finish test', 'Testni yakunlash')}</button>`}</div><button id="rxHl" type="button">🖍 ${T('Highlight', 'Belgilash')}</button>`;
  if (!E.rev) rdHlRestore(x, E);
  const save = () => { if (!E.rev) store.set('rdcur', { k: E.key, ans: E.ans, start: E.start }) };
  x.querySelectorAll('input.rg').forEach(i => i.oninput = () => { E.ans[i.dataset.q] = i.value.trim(); save(); rdNavMark() });
  x.querySelectorAll('input[type=radio]').forEach(i => i.onchange = () => { E.ans[i.dataset.q] = i.value; save(); rdNavMark() });
  x.querySelectorAll('select.rsel').forEach(i => i.onchange = () => { E.ans[i.dataset.q] = i.value; save(); rdNavMark() });
  x.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { E.cur = +b.dataset.rp; E.mv = 'p'; rdRender(); x.querySelector('#rxA')?.scrollTo(0, 0) });
  x.querySelectorAll('[data-mt]').forEach(b => b.onclick = () => { E.mv = b.dataset.mt; x.querySelector('.rx-body').dataset.v = E.mv; x.querySelectorAll('[data-mt]').forEach(y => y.classList.toggle('on', y === b)) });
  x.querySelectorAll('[data-rq]').forEach(b => b.onclick = () => { const q = +b.dataset.rq, p = rdPartOf(q); if (E.rev) { if (p !== E.cur) { E.cur = p; rdRender() } rdExplain(q); return } if (p !== E.cur) { E.cur = p; rdRender() } rdFocus(q) });
  x.querySelectorAll('[data-rx]').forEach(b => b.onclick = e => { e.preventDefault(); rdExplain(+b.dataset.rx) });
  const c = x.querySelector('#rxClose'); if (c) c.onclick = () => { if (!E.rev && Object.keys(E.ans).length && !confirm(T('Leave the test? Your answers are kept on this device and you can continue later.', 'Testdan chiqasizmi? Javoblaringiz shu qurilmada saqlanadi, keyin davom ettirishingiz mumkin.'))) return; rdClose(); go(E.back || 'reading', E.backId) };
  const s = x.querySelector('#rxSub'); if (s) s.onclick = () => { const left = qs.filter(q => !E.ans[q]).length; if (confirm(left ? T(`${left} questions have no answer. Finish anyway?`, `${left} ta savolga javob berilmagan. Baribir yakunlaysizmi?`) : T('Finish the test and see your result?', 'Testni yakunlab, natijani koʻrasizmi?'))) rdSubmit() };
  const r = x.querySelector('#rxRes'); if (r) r.onclick = () => { rdClose(); rdResult() };
  x.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { const i = RD_FS.indexOf(rdFs()), n = RD_FS[Math.max(0, Math.min(RD_FS.length - 1, i + +b.dataset.fs))]; store.set('rdfs', n); x.style.setProperty('--rfs', n); x.querySelectorAll('[data-fs]').forEach(y => y.disabled = y.dataset.fs < 0 ? n <= RD_FS[0] : n >= RD_FS[RD_FS.length - 1]) });
  rdHlBind(x, E);
  rdTick();
}
const RD_FS = [0.85, 1, 1.15, 1.3, 1.5, 1.75];
function rdFs() { const v = +store.get('rdfs'); return RD_FS.includes(v) ? v : 1 }
// Highlights: kept per part as a snapshot of the pane HTML while the test is open.
function rdHlSave(E) { const x = document.querySelector('.rx'); if (!x || E.hlCur == null || E.rev) return; E.hl = E.hl || {}; ['rxA', 'rxB'].forEach(id => { const p = x.querySelector('#' + id); if (p) E.hl[E.hlCur + id] = p.querySelector('mark.rhl') ? p.innerHTML : null }) }
function rdHlRestore(x, E) {
  E.hlCur = E.cur; const H = E.hl || {};
  ['rxA', 'rxB'].forEach(id => { const p = x.querySelector('#' + id), h = H[E.cur + id]; if (p && h) p.innerHTML = h });
  x.querySelectorAll('input.rg').forEach(i => i.value = E.ans[i.dataset.q] || '');
  x.querySelectorAll('select.rsel').forEach(i => i.value = E.ans[i.dataset.q] || '');
  x.querySelectorAll('input[type=radio][data-q]').forEach(i => i.checked = E.ans[i.dataset.q] === i.value);
}
function rdHlWrap(range) {
  const root = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentNode;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (!n.nodeValue.trim() || n.parentNode.closest('.qn,button,select,option,mark.rhl,script,style') || !range.intersectsNode(n)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
  let n = 0;
  nodes.forEach(t => {
    let a = 0, b = t.nodeValue.length;
    if (t === range.startContainer) a = range.startOffset;
    if (t === range.endContainer) b = range.endOffset;
    if (b <= a || !t.nodeValue.slice(a, b).trim()) return;
    if (b < t.nodeValue.length) t.splitText(b);
    const mid = a > 0 ? t.splitText(a) : t;
    const m = document.createElement('mark'); m.className = 'rhl'; mid.parentNode.insertBefore(m, mid); m.appendChild(mid); n++;
  });
  return n;
}
function rdHlBind(x, E) {
  const btn = x.querySelector('#rxHl'); if (!btn) return;
  if (E.rev) { btn.remove(); return }
  const nav = x.querySelector('.rx-nav'); if (nav) x.style.setProperty('--rxnav', nav.offsetHeight + 'px');
  let saved = null;
  const check = () => {
    if (!document.body.contains(btn)) { document.removeEventListener('selectionchange', check); return }
    const sel = getSelection(); let ok = false;
    if (sel.rangeCount && !sel.isCollapsed) { const r = sel.getRangeAt(0), c = r.commonAncestorContainer, el = c.nodeType === 1 ? c : c.parentNode; if (el.closest && el.closest('.rx-pane') && sel.toString().trim()) { saved = r.cloneRange(); ok = true } }
    if (ok) btn.classList.add('on'); else setTimeout(() => { const s2 = getSelection(); if (!s2.rangeCount || s2.isCollapsed) { btn.classList.remove('on') } }, 250);
  };
  if (RD.hlFn) document.removeEventListener('selectionchange', RD.hlFn);
  RD.hlFn = check; document.addEventListener('selectionchange', check);
  btn.onpointerdown = e => e.preventDefault();
  btn.onclick = () => { if (saved) { rdHlWrap(saved); saved = null; getSelection().removeAllRanges(); rdHlSave(E) } btn.classList.remove('on') };
  x.querySelectorAll('.rx-pane').forEach(p => p.addEventListener('click', e => {
    const m = e.target.closest('mark.rhl'); if (!m) return; const s = getSelection(); if (s && !s.isCollapsed) return;
    const par = m.parentNode; while (m.firstChild) par.insertBefore(m.firstChild, m); par.removeChild(m); par.normalize(); rdHlSave(E);
  }));
}
function rdNavMark() { const E = RD.E, x = document.querySelector('.rx'); if (!x || E.rev) return; const qs = rdQsOf(E); x.querySelectorAll('[data-rq]').forEach(b => b.classList.toggle('a', !!E.ans[b.dataset.rq])); const l = x.querySelector('.rx-nav .lbl'); if (l) l.textContent = T('Answered', 'Javob berilgan') + ': ' + qs.filter(q => E.ans[q]).length + '/' + qs.length; x.querySelectorAll('.rx-tabs [data-rp]').forEach(b => { const p = +b.dataset.rp, q = rdQs(p); b.querySelector('small').textContent = q.filter(z => E.ans[z]).length + '/' + q.length }) }
function rdFocus(q) {
  const x = document.querySelector('.rx'), el = x.querySelector(`[data-q="${q}"]`), box = x.querySelector('#rq' + q) || el;
  const pane = el?.closest('.rx-pane'); if (pane && x.querySelector('.rx-body').dataset.v) { const v = pane.id === 'rxA' ? 'p' : 'q'; RD.E.mv = v; x.querySelector('.rx-body').dataset.v = v; x.querySelectorAll('[data-mt]').forEach(y => y.classList.toggle('on', y.dataset.mt === v)) }
  box?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => el?.focus({ preventScroll: true }), 250);
}
function rdTick() {
  const E = RD.E; clearInterval(RD.timer); if (E.rev) return;
  const f = () => { const el = document.getElementById('rxTm'); if (!el) return; const el2 = (Date.now() - E.start) / 1000; if (E.mode === 'mock') { const left = 3600 - el2; el.textContent = rdFmt(left); el.classList.toggle('low', left < 300); if (left <= 0) { clearInterval(RD.timer); alertBox(T('Time is up.', 'Vaqt tugadi.')); rdSubmit() } } else el.textContent = rdFmt(el2) };
  f(); RD.timer = setInterval(f, 1000);
}
function rdClose() { rdStop(); document.querySelector('.rx')?.remove(); document.querySelector('.rmod')?.remove() }

RV.rtest = async function (id) {
  rdStop(); const [n0, mode, p0] = String(id || '').split('|'), n = +n0, part = +p0 || 0;
  if (!n || !['mock', 'part'].includes(mode)) return go('reading');
  app.innerHTML = skel(3); await rdState();
  if (rdLocked(n)) return go('rprem');
  let t; try { t = await rdLoad(n) } catch (e) { if (e.code === 'login' || /wrong pin/i.test(e.message)) return go('account'); if (/premium/i.test(e.message)) return go('rprem'); app.innerHTML = `<div class="card"><p>${T('Could not open the test', 'Testni ochib boʻlmadi')}: ${esc(e.message)}</p><button data-go="reading">← Reading</button></div>`; return }
  const key = rdKey(n, mode, part), cur = store.get('rdcur', null), resume = cur && cur.k === key && (mode !== 'mock' || Date.now() - cur.start < 3600e3);
  RD.E = { t, mode, part, key, cur: mode === 'part' ? part : 1, ans: resume ? cur.ans : {}, start: resume ? cur.start : Date.now(), rev: false, back: mode === 'part' ? 'rpart' : 'reading', backId: mode === 'part' ? part : undefined };
  app.innerHTML = `<div class="card" style="max-width:560px;margin:4vh auto;text-align:center"><p class="note">${T('The test is open.', 'Test ochiq.')}</p><button class="pri" id="rdBack">${T('Back to the test', 'Testga qaytish')}</button></div>`;
  $('#rdBack').onclick = () => rdRender();
  rdRender();
  if (resume) alertBox(T('Your earlier answers were restored.', 'Avvalgi javoblaringiz tiklandi.'));
};

async function rdSubmit() {
  const E = RD.E; clearInterval(RD.timer);
  const qs = rdQsOf(E), secs = Math.round((Date.now() - E.start) / 1000);
  E.score = qs.filter(q => rdOk(E.t, q, E.ans[q])).length; E.tot = qs.length; E.secs = secs; E.rev = true; E.when = Date.now();
  try { localStorage.removeItem('czm_rdcur') } catch (e) { }
  rdSaveLocal(E.t.id, E.mode, E.part, E.score, E.tot);
  const me = ME(); E.saved = null;
  if (me && cloudOn()) {
    const A = {}; qs.forEach(q => A[q] = E.ans[q] || '');
    try { E.pts = await rpc('reading_save', { p_sid: me.sid, p_pin: me.pin, p_test: E.t.id, p_mode: E.mode, p_part: E.mode === 'part' ? E.part : null, p_correct: E.score, p_total: E.tot, p_secs: secs, p_answers: A }); E.saved = true; RD.me = null }
    catch (e) { E.saved = false }
  }
  rdClose(); rdResult();
}

function rdResult() {
  const E = RD.E; if (!E || !E.rev) return go('reading');
  const t = E.t, parts = E.mode === 'mock' ? [1, 2, 3, 4, 5] : [E.part];
  const wrong = rdQsOf(E).filter(q => !rdOk(t, q, E.ans[q]));
  const pct = Math.round(E.score / E.tot * 100), s75 = rd75(E.score);
  const bars = parts.map(p => { const q = rdQs(p), c = q.filter(x => rdOk(t, x, E.ans[x])).length; return `<div><span>Part ${p}</span><i><b style="width:${c / q.length * 100}%"></b></i><span><b>${c}</b>/${q.length}</span></div>` }).join('');
  const words = parts.flatMap(p => (t.parts[p - 1].words || []).map((w, i) => Object.assign({ id: 'r:' + t.id + ':' + p + ':' + i }, w)));
  const me = ME();
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><div class="row" style="justify-content:space-between"><button data-go="${E.back}" ${E.backId ? `data-id="${E.backId}"` : ''}>← ${T('Back', 'Orqaga')}</button><span class="note">Reading Test ${t.id} · ${E.mode === 'mock' ? T('Full mock', 'Toʻliq mock') : 'Part ' + E.part}</span></div>
  <div class="card rres" style="margin-top:14px"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="note">${T('Your result', 'Natijangiz')}</div><div class="big3">${E.score} / ${E.tot}</div><div class="note" style="margin-top:6px">${pct}% · ⏱ ${rdFmt(E.secs)}</div></div>
   ${E.mode === 'mock' ? `<div style="text-align:right"><div class="note">${T('Multilevel score (estimate)', 'Multilevel ball (taxminiy)')}</div><div class="big3" style="color:var(--acc)">${s75}<small style="font-size:20px;color:#fff">/75</small></div><span class="chip" style="--c:var(--acc);color:var(--acc-ink)">${cefr(s75)}</span></div>` : ''}</div>
   ${parts.length > 1 ? `<div class="rbars">${bars}</div>` : ''}
   ${me ? (E.saved === false ? `<p class="note" style="margin:12px 0 0">⚠️ ${T('Could not save online. Check the internet.', 'Onlayn saqlab boʻlmadi. Internetni tekshiring.')}</p>` : E.saved ? `<p class="note" style="margin:12px 0 0">✅ ${T('Saved to your account', 'Hisobingizga saqlandi')}${E.pts ? ` · +${E.pts} ${T('points', 'ball')}` : ''}</p>` : '') : `<p style="margin:12px 0 0"><button class="pri" data-go="account">${T('Sign up to save results', 'Natijani saqlash uchun roʻyxatdan oʻting')}</button></p>`}</div>
  <h2>${wrong.length ? `❌ ${T('Your mistakes', 'Xatolaringiz')} (${wrong.length})` : '🎉 ' + T('No mistakes!', 'Birorta xato yoʻq!')}</h2>
  ${wrong.length ? `<p class="note" style="margin-top:-6px">${T('Tap a question to see a short explanation.', 'Qisqa izohni koʻrish uchun savolni bosing.')}</p><div class="card" style="padding:8px 8px"><table class="tbl">${wrong.map(q => `<tr style="cursor:pointer" data-rw="${q}"><td style="width:46px"><span class="qn">${q}</span></td><td><span style="color:var(--red);text-decoration:line-through">${esc(rdShow(t, q, E.ans[q]) || '—')}</span> → <b style="color:var(--ok)">${esc(rdAns(t, q))}</b></td><td style="text-align:right"><button class="rexb">💡 ${T('Why', 'Izoh')}</button></td></tr>`).join('')}</table></div>` : ''}
  <div class="row" style="margin-top:16px"><button class="pri big" id="rdRev">📄 ${T('Review all answers with the text', 'Barcha javoblarni matn bilan koʻrish')}</button><button class="big" data-go="rtest" data-id="${t.id}|${E.mode}${E.mode === 'part' ? '|' + E.part : ''}">🔁 ${T('Try again', 'Qayta ishlash')}</button></div>
  ${words.length ? `<h2>📚 ${T('Word list from this text', 'Matndagi soʻzlar roʻyxati')} (${words.length})</h2><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="note">${T('Learn these words: they come up again in other tests.', 'Bu soʻzlarni yodlang: ular boshqa testlarda ham uchraydi.')}</span><button class="pri" id="rdCards">🃏 ${T('Add to my word cards', 'Soʻz kartalarimga qoʻshish')}</button></div><table class="rwl">${words.map(w => `<tr><td>${esc(w.en)}</td><td class="ps">${esc(w.pos)}</td><td>${esc(w.uz)}</td></tr>`).join('')}</table></div>` : ''}</div>`;
  app.querySelectorAll('[data-rw]').forEach(r => r.onclick = () => { const q = +r.dataset.rw; E.cur = rdPartOf(q); rdRender(); rdExplain(q) });
  $('#rdRev').onclick = () => { E.cur = E.mode === 'part' ? E.part : 1; rdRender() };
  const c = $('#rdCards'); if (c) c.onclick = () => { const L = store.get('rdwords', []), have = new Set(L.map(x => x.id)); let k = 0; for (const w of words) if (!have.has(w.id)) { L.push({ id: w.id, w: w.en, uz: w.uz, ex: '' }); k++ } store.set('rdwords', L); c.disabled = true; c.textContent = '✅ ' + T(`${k} words added. Find them in My plan → Today's words.`, `${k} ta soʻz qoʻshildi. Ularni «Mening rejam → Bugungi soʻzlar» da topasiz.`) };
  anim();
}

function rdEvFrags(ev) {
  const F = []; const re = /["“]([^"”]{6,})["”]/g; let m;
  while ((m = re.exec(ev))) for (const f of m[1].split(/…|\.\.\./)) { const s = f.trim().replace(/[.,;:]+$/, ''); if (s.length >= 12) F.push(s) }
  return F;
}
function rdMark(root, frag) {
  const norm = s => s.replace(/[’‘]/g, "'");
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const i = norm(n.data).indexOf(norm(frag)); if (i < 0) continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + frag.length); const mk = document.createElement('mark'); mk.className = 'ev'; try { r.surroundContents(mk) } catch (e) { return null } return mk }
  return null;
}
function rdExplain(q) {
  const E = RD.E, t = E.t, A = t.ans[q]; if (!A) return;
  const x = document.querySelector('.rx'); if (!x) return;
  x.querySelectorAll('mark.ev').forEach(m => m.replaceWith(...m.childNodes));
  let hit = null; for (const f of rdEvFrags(A.ev)) { hit = rdMark(x.querySelector('#rxA'), f) || rdMark(x.querySelector('#rxB') || x, f); if (hit) break }
  const v = E.ans[q] || '', ok = rdOk(t, q, v), P = rdPartOf(q);
  const kwL = P <= 3 ? [T('Words in the question', 'Savoldagi kalit soʻzlar'), T('Paraphrase in the text', 'Matndagi sinonimi')] : [T('Question', 'Savol'), T('Evidence', 'Dalil')];
  document.querySelector('.rmod')?.remove();
  const m = document.createElement('div'); m.className = 'rmod';
  m.innerHTML = `<div class="card rexp" role="dialog" aria-modal="true"><div class="row" style="justify-content:space-between"><h3 style="margin:0"><span class="qn">${q}</span> ${ok ? '✅ ' + T('Correct', 'Toʻgʻri') : '❌ ' + T('Mistake', 'Xato')}</h3><button id="rmX" aria-label="Close">✕</button></div>
   <div class="yr"><span class="note">${T('Your answer', 'Sizning javobingiz')}</span><b style="color:${ok ? 'var(--ok)' : 'var(--red)'}">${esc(rdShow(t, q, v) || '—')}</b><span class="note">${T('Correct answer', 'Toʻgʻri javob')}</span><b style="color:var(--ok)">${esc(rdAns(t, q))}</b></div>
   ${A.uz ? `<div class="box"><small>${T('Explanation', 'Izoh')}</small>${esc(A.uz)}</div>` : ''}
   ${A.ev && !A.uz.includes(A.ev.slice(0, 30)) ? `<div class="box"><small>${T('Evidence in the text', 'Matndagi dalil')}</small>${esc(A.ev)}</div>` : ''}
   ${A.why && !A.uz.includes(A.why.slice(0, 30)) ? `<div class="box"><small>${T('Why not the other option', 'Nega boshqa variant emas')}</small>${esc(A.why)}</div>` : ''}
   ${A.kw && P <= 3 ? `<div class="box"><small>${kwL[0]} → ${kwL[1]}</small>${esc(A.kw[0])}<br>→ <b>${esc(A.kw[1])}</b></div>` : ''}
   ${t.id === 2 ? `<div class="box"><small>🎧 ${T('Audio explanation (Uzbek)', 'Audio izoh (oʻzbekcha)')}</small><audio controls preload="none" src="reading/audio/t2/Q${String(q).padStart(2, '0')}.mp3" style="width:100%;margin-top:4px"></audio></div>` : ''}
   <div class="row" style="margin-top:10px">${hit ? `<button class="pri" id="rmShow">📍 ${T('Show it in the text', 'Matnda koʻrsatish')}</button>` : ''}<button id="rmX2">${T('Close', 'Yopish')}</button></div></div>`;
  document.body.appendChild(m);
  const close = () => m.remove();
  m.onclick = e => { if (e.target === m) close() }; m.querySelector('#rmX').onclick = close; m.querySelector('#rmX2').onclick = close;
  const sh = m.querySelector('#rmShow'); if (sh) sh.onclick = () => { close(); const pane = hit.closest('.rx-pane'); const b = x.querySelector('.rx-body'); if (b && pane) { const vv = pane.id === 'rxA' ? 'p' : 'q'; b.dataset.v = vv; E.mv = vv; x.querySelectorAll('[data-mt]').forEach(y => y.classList.toggle('on', y.dataset.mt === vv)) } hit.scrollIntoView({ behavior: 'smooth', block: 'center' }) };
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k) } });
}

/* ---------- download (print to PDF) ---------- */
async function rdPrint(n, btn) {
  const old = btn?.textContent; if (btn) { btn.disabled = true; btn.textContent = '…' }
  let t; try { await rdState(); if (rdLocked(n)) return go('rprem'); t = await rdLoad(n) } catch (e) { if (btn) { btn.disabled = false; btn.textContent = old } if (e.code === 'login') return go('account'); return alertBox(e.message) }
  if (btn) { btn.disabled = false; btn.textContent = old }
  const E = { t, ans: {}, rev: false };
  const gap = s => esc(s).replace(/\{\{(\d+)\}\}/g, (_, q) => ` <b>(${q})</b> __________ `);
  const TF = 'A TRUE &nbsp; B FALSE &nbsp; C NO INFORMATION';
  const part = P => {
    let h = `<h2>Part ${P.n}</h2><p class="ins">${esc(P.instr)}</p>`;
    if (P.type === 'gap') h += `<h3>${esc(P.title)}</h3>` + P.paras.map(p => `<p>${gap(p)}</p>`).join('');
    else if (P.type === 'match') h += P.qs.map(q => `<p><b>${q.n}.</b> ${esc(q.text)}</p>`).join('') + `<h3>${esc(P.optTitle)}</h3>` + P.opts.map(o => `<p><b>${o.k}</b> ${esc(o.text)}</p>`).join('');
    else if (P.type === 'head') h += `<h3>List of headings</h3>` + P.heads.map(o => `<p><b>${o.k}</b> ${esc(o.text)}</p>`).join('') + `<h3>${esc(P.title)}</h3>` + P.paras.map(p => `<p><b>${p.n}. __________</b></p><p>${esc(p.text)}</p>`).join('');
    else { h += `<h3>${esc(P.title)}</h3>` + P.paras.map(p => `<p>${esc(p)}</p>`).join(''); for (const g of P.groups) { h += `<p class="ins">${esc(g.instr)}</p>`; h += g.kind === 'sum' ? `<p>${gap(g.text)}</p>` : g.qs.map(q => `<p><b>${q.n}.</b> ${esc(q.text)}</p>` + (g.kind === 'tf' ? `<p class="o">${TF}</p>` : q.opts.map(o => `<p class="o"><b>${o.k}</b> ${esc(o.text)}</p>`).join(''))).join('') } }
    return h;
  };
  const key = t.parts.map(P => `<h3>Part ${P.n}</h3><table><tr><th>Q</th><th>${T('Answer', 'Javob')}</th><th>${T('Explanation', 'Izoh')}</th></tr>${rdQs(P.n).map(q => { const A = t.ans[q]; return `<tr><td><b>${q}</b></td><td><b>${esc(A.a.join(' / '))}</b></td><td>${esc(A.uz || A.ev)}${A.why && !A.uz.includes(A.why.slice(0, 30)) ? `<br><i>${esc(A.why)}</i>` : ''}</td></tr>` }).join('')}</table><h4>${T('Words', 'Yangi soʻzlar')}</h4><table>${(P.words || []).map(w => `<tr><td><b>${esc(w.en)}</b></td><td>${esc(w.pos)}</td><td>${esc(w.uz)}</td></tr>`).join('')}</table>`).join('');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>CEFRprep - Reading Test ${n}</title><style>@page{size:A4;margin:14mm}body{font:12.5px/1.5 Onest,Arial,sans-serif;color:#0f2a4a}h1{font-size:22px;margin:0 0 4px;color:#0f2a4a}h2{font-size:17px;margin:18px 0 6px;color:#1b5fa8;border-bottom:2px solid #3ddc97;padding-bottom:3px;break-after:avoid}h3{font-size:14px;margin:12px 0 4px}h4{margin:10px 0 4px}p{margin:0 0 7px}.o{margin-left:18px}.ins{background:#f1e6f7;padding:6px 10px;border-radius:6px}table{width:100%;border-collapse:collapse;margin:4px 0 10px}td,th{border:1px solid #e2d6ea;padding:4px 6px;vertical-align:top;text-align:left}th{background:#f1e6f7}.pb{break-before:page}.hd{display:flex;justify-content:space-between;border-bottom:3px solid #340040;padding-bottom:6px;margin-bottom:10px}</style></head><body>
   <div class="hd"><div><h1>Multilevel Reading Test ${n}</h1><div>5 parts · 35 questions · 60 minutes</div></div><div style="text-align:right"><b>CEFRprep</b><br><span style="font-size:9.5px;color:#5b6b80">by Xurshidbek Rasulov</span><br>Reading</div></div>${t.parts.map(part).join('')}
   <div class="pb"></div><h1>${T('Answer key and explanations', 'Javoblar va izohlar')}</h1>${key}</body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(window.wmHTML ? wmHTML(html) : html); f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print() } catch (e) { const w = window.open('', '_blank'); if (w) { w.document.write(window.wmHTML ? wmHTML(html) : html); w.document.close() } } setTimeout(() => f.remove(), 60000) }, 400);
}

/* ---------- Premium ---------- */
RV.rprem = async function () {
  rdStop(); app.innerHTML = skel(3);
  const me = ME();
  if (!me) { store.set('afterLogin', 'rprem'); return go('account') }
  await rdState(true);
  const c = RD.cfg || {}, M = RD.me || {};
  if (M.premium) { app.innerHTML = `<div class="card rpay" style="text-align:center"><div style="font-size:50px">⭐</div><h1 style="font-size:30px">${T('You have Premium', 'Sizda Premium bor')}</h1><p style="font-size:17px">${M.until ? T('Active until ', 'Amal qiladi: ') + '<b>' + new Date(M.until).toLocaleDateString('ru-RU') + '</b>' : T('Your teacher opened all tests for you.', 'Oʻqituvchingiz barcha testlarni siz uchun ochgan.')}</p><button class="pri big" data-go="reading">📖 ${T('Go to Reading', 'Readingga oʻtish')}</button></div>`; return }
  const pend = M.pay?.status === 'new', rej = M.pay?.status === 'no';
  app.innerHTML = `<div class="rpay"><button data-go="reading">← Reading</button><h1 style="margin:14px 0 4px">⭐ Premium</h1><p class="note" style="font-size:16px;margin:0">${T(`All ${RD.n} Reading tests, every explanation, word lists and PDF downloads for ${c.days || 30} days.`, `${c.days || 30} kun davomida barcha ${RD.n} ta Reading testi, hamma izohlar, soʻzlar roʻyxati va PDF yuklab olish.`)}</p>
  ${pend ? `<div class="card" style="margin-top:16px;border:2px solid var(--acc);background:#fdffe0"><b>⏳ ${T('Your payment is being checked.', 'Toʻlovingiz tekshirilmoqda.')}</b> ${T('Premium opens as soon as the admin confirms it. If your Telegram is connected, you get a message.', 'Admin tasdiqlashi bilan Premium ochiladi. Telegramingiz ulangan boʻlsa, xabar keladi.')}</div>` : rej ? `<div class="card" style="margin-top:16px;border-color:var(--red)"><b>❌ ${T('Your last payment was not confirmed.', 'Oxirgi toʻlovingiz tasdiqlanmadi.')}</b> ${T('Check the receipt and send it again.', 'Chekni tekshirib, qayta yuboring.')}</div>` : ''}
  <div class="card" style="margin-top:16px"><h3>1. ${T('Pay', 'Toʻlang')} <span class="pill rfree" style="font-size:16px">${rdSom(c.price)}</span></h3>
   <p class="note" style="margin-top:0">${T('Transfer the amount to this card with Click, Payme or any bank app.', 'Summani Click, Payme yoki istalgan bank ilovasi orqali shu kartaga oʻtkazing.')}</p>
   ${c.card ? `<div class="rcard"><div>${esc(c.card)}<small>${esc(c.holder || '')}</small></div><button id="cpC" style="background:var(--acc);color:var(--acc-ink);border-color:var(--acc)">📋 ${T('Copy', 'Nusxa')}</button></div>` : `<p class="note" style="color:var(--red)">${T('The card number is not set yet. Ask the centre.', 'Karta raqami hali kiritilmagan. Markazdan soʻrang.')}</p>`}
   ${c.note ? `<p class="note" style="margin:10px 0 0">${esc(c.note)}</p>` : ''}</div>
  <form class="card" id="payF" style="margin-top:14px"><h3>2. ${T('Send the receipt', 'Chekni yuboring')}</h3><p class="note" style="margin-top:0">${T('Take a screenshot of the payment and upload it here.', 'Toʻlov chekining skrinshotini oling va shu yerga yuklang.')}</p>
   <label class="btn" style="margin:0;width:100%">📎 ${T('Choose a screenshot', 'Skrinshotni tanlash')}<input type="file" id="payI" accept="image/*" class="hide"></label><img id="payP" class="rprev hide" alt="">
   <label for="payA">${T('Amount paid', 'Toʻlangan summa')}</label><input id="payA" inputmode="numeric" value="${c.price || ''}">
   <p class="note" id="payE" role="alert" style="color:var(--red);min-height:22px"></p><button class="pri big" style="width:100%" type="submit">${T('Send to the admin', 'Adminga yuborish')}</button></form>
  <p class="note" style="text-align:center">3. ${T('The admin checks the payment and Premium opens automatically.', 'Admin toʻlovni tekshiradi va Premium avtomatik ochiladi.')}</p></div>`;
  const cp = $('#cpC'); if (cp) cp.onclick = () => { navigator.clipboard?.writeText(String(c.card).replace(/\s/g, '')).then(() => { cp.textContent = '✅' }, () => { }) };
  let img = null;
  $('#payI').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { img = await rdShrink(f); const p = $('#payP'); p.src = img; p.classList.remove('hide') } catch (er) { $('#payE').textContent = T('Could not read the image.', 'Rasmni oʻqib boʻlmadi.') } };
  $('#payF').onsubmit = async e => {
    e.preventDefault(); const er = $('#payE'), b = e.submitter || $('#payF button[type=submit]');
    if (!img) return er.textContent = T('Choose the screenshot first.', 'Avval skrinshotni tanlang.');
    b.disabled = true; b.textContent = T('Sending…', 'Yuborilmoqda…');
    try { await rpc('pay_request', { p_sid: me.sid, p_pin: me.pin, p_amount: +String($('#payA').value).replace(/\D/g, '') || null, p_img: img }); RD.me = null; RV.rprem() }
    catch (x) { b.disabled = false; b.textContent = T('Send to the admin', 'Adminga yuborish'); er.textContent = /too many/i.test(x.message) ? T('Too many receipts today. Wait for the admin.', 'Bugun juda koʻp chek yuborildi. Admin javobini kuting.') : x.message }
  };
};
function rdShrink(file) {
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const m = 1400, s = Math.min(1, m / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); let q = .8, d = c.toDataURL('image/jpeg', q); while (d.length > 900000 && q > .3) { q -= .15; d = c.toDataURL('image/jpeg', q) } res(d) }; i.onerror = rej; i.src = u });
}

/* ---------- sign up / log in (2026-12-11): phone + full name + strong password ----------
   New accounts: phone, first name and surname, a strong password (8+ characters, letters and digits) typed twice.
   Log in: phone + password (old accounts: their PIN, then the site asks them once to set a strong password).
   After login the browser keeps a random session key (me.pin = "k:..."), not the password; st_check accepts both.
   Needs account_security.sql; until it is run, the old PIN form (rdLoginOld) is shown. */
const stNoFn = m => /could not find|schema cache|does not exist/i.test(m || '');
function pwWeak(p, ph) {
  p = p || '';
  if (p.length < 8) return T('At least 8 characters.', 'Kamida 8 ta belgi.');
  if (p.length > 64) return T('At most 64 characters.', 'Koʻpi bilan 64 ta belgi.');
  if (!/[A-Za-zА-Яа-яЁёʻʼ]/.test(p) || !/\d/.test(p)) return T('Use letters and digits together.', 'Harf va raqamlarni birga ishlating.');
  if (/^(.)\1+$/.test(p) || /^(password|parol|qwerty|asdfgh|abc|cefrprep|1234|0000)/i.test(p)) return T('This password is too easy to guess.', 'Bu parolni topish juda oson.');
  if (ph && ph.length >= 7 && p.includes(ph.slice(-7))) return T('Do not use your phone number in the password.', 'Parolda telefon raqamingizni ishlatmang.');
  return '';
}
function stErr(m) {
  m = m || '';
  if (/^locked/.test(m)) return stLockMsg(m);
  if (/^weak/.test(m)) return T('The password is too weak: at least 8 characters, letters and digits, not your phone number.', 'Parol juda oddiy: kamida 8 ta belgi, harf va raqam, telefon raqamingiz emas.');
  if (/wrong pin/i.test(m)) return T('Wrong password for this number.', 'Bu raqam uchun parol notoʻgʻri.');
  if (/phone exists/i.test(m)) return T('This number already has an account with another name. Log in, or use “Forgot your password?” with the name on that account.', 'Bu raqamda boshqa ism bilan akkaunt bor. “Kirish” orqali kiring yoki oʻsha akkauntdagi ism bilan “Parolni unutdingizmi?” ni bosing.');
  if (/name mismatch/i.test(m)) return T('The first name and surname do not match this number’s account. Write them as on the account.', 'Ism-familiya bu raqamdagi akkauntga mos kelmadi. Akkauntdagidek yozing.');
  if (/no account/i.test(m)) return T('No account with this number yet. Sign up first.', 'Bu raqamda hali akkaunt yoʻq. Avval roʻyxatdan oʻting.');
  if (/bad name/i.test(m)) return T('Write your first name and surname.', 'Ism va familiyangizni yozing.');
  if (/bad phone/i.test(m)) return T('Check the phone number.', 'Telefon raqamni tekshiring.');
  if (/group code/i.test(m)) return T('Wrong group code.', 'Guruh kodi notoʻgʻri.');
  if (/busy/i.test(m)) return T('Too many sign-ups right now. Try again in a minute.', 'Hozir juda koʻp roʻyxatdan oʻtish. Bir daqiqadan keyin urinib koʻring.');
  if (/reload/i.test(m)) return T('Please reload the page.', 'Iltimos, sahifani yangilang.');
  return m;
}
const pwEye = id => `<button type="button" class="sm pweye" data-eye="${id}" aria-label="${T('Show password', 'Parolni koʻrsatish')}" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);min-height:34px;padding:0 10px">👁</button>`;
const pwBox = (id, lbl, ac) => `<label for="${id}">${lbl}</label><div style="position:relative"><input id="${id}" type="password" maxlength="64" autocomplete="${ac}" style="padding-right:56px">${pwEye(id)}</div>`;
function pwWire(root) {
  root.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const i = root.querySelector('#' + b.dataset.eye); i.type = i.type === 'password' ? 'text' : 'password' });
}
/* live rule list under a new-password field */
function pwRules(inp, phF, out) {
  const draw = () => {
    const p = inp.value, ph = phF ? phF().slice(-7) : '';
    const R = [[p.length >= 8, T('8+ characters', '8+ belgi')], [/[A-Za-zА-Яа-яЁёʻʼ]/.test(p) && /\d/.test(p), T('letters and digits', 'harf va raqam')], [!!p && !pwWeak(p, ph), T('not easy to guess', 'topish qiyin')]];
    out.innerHTML = R.map(([ok, t]) => `<span style="display:inline-flex;gap:4px;align-items:center;margin-right:12px;color:${ok ? 'var(--ok,#0b7a4f)' : 'var(--mut,#667)'}">${ok ? '✓' : '○'} ${t}</span>`).join('');
  };
  inp.addEventListener('input', draw); draw();
}
function stDone(r, pw, isNew) {
  setMe({ sid: r.sid, pin: r.tok || pw, name: r.name, group: r.group, phone: r.phone }); store.set('lastName', r.name); store.set('authMode', 'in'); RD.me = null; navUpdate();
  const prep = window.SITE === 'prep';
  const next = store.get('afterLogin', null); try { localStorage.removeItem('czm_afterLogin') } catch (x) { }
  if (isNew && window.prepCelebrate) prepCelebrate(1, T('Account created. Keep your password safe.', 'Akkaunt yaratildi. Parolingizni yaxshi saqlang.'));
  else if (isNew) alertBox('🎉 ' + T('Account created. Keep your password safe.', 'Akkaunt yaratildi. Parolingizni yaxshi saqlang.'));
  if (r.pw === false || (r.tok && !r.phone)) setTimeout(() => stSecure(true), 400);
  if (next) return go(next);
  if (prep) return go('home');
  accountView();
}
function rdLogin(mode) {
  if (RD.legacyAuth) return rdLoginOld();
  mode = mode || store.get('authMode', store.get('lastName', '') ? 'in' : 'up');
  const up = mode === 'up', rs = mode === 'reset', nw = up || rs;
  const tab = (m, t, h) => `<div style="flex:1;min-width:0"><button type="button" data-am="${m}" class="${mode === m ? 'pri' : ''}" style="width:100%">${t}</button><small class="note" style="display:block;text-align:center;font-size:12.5px;line-height:1.3;margin-top:5px">${h}</small></div>`;
  app.innerHTML = `<form class="card" id="phF" style="max-width:480px;margin:4vh auto 0" autocomplete="on">
  <div class="row" style="gap:8px;margin-bottom:14px;align-items:flex-start;flex-wrap:nowrap">${tab('up', T('Sign up', 'Roʻyxatdan oʻtish'), T('for those coming for the first time', 'birinchi marta kirayotganlar uchun'))}${tab('in', T('Log in', 'Kirish'), T('already signed up, coming back', 'roʻyxatdan oʻtgan, qayta kirayotganlar uchun'))}</div>
  <h1 style="font-size:28px;margin:0 0 6px">${up ? T('Create your account', 'Akkaunt yaratish') : rs ? T('New password', 'Parolni yangilash') : T('Welcome back', 'Xush kelibsiz')}</h1>
  <p class="note" style="margin-top:0">${up ? T('Phone number, your full name and a strong password. You will log in with the phone number and this password.', 'Telefon raqam, ism-familiya va kuchli parol. Keyin telefon raqam va shu parol bilan kirasiz.') : rs ? T('Write the phone number and the first name and surname of your account, then choose a new password. Your results stay.', 'Akkauntingizdagi telefon raqam va ism-familiyani yozing, keyin yangi parol tanlang. Natijalaringiz saqlanib qoladi.') : T('Your phone number and password. Old account? Use your PIN once and set a password.', 'Telefon raqamingiz va parolingiz. Eski akkauntmi? Bir marta PIN bilan kiring va parol oʻrnating.')}</p>
  <label for="ph_n">${T('Phone number', 'Telefon raqam')}</label><div style="display:flex;gap:8px;align-items:center"><span class="pill" style="font-size:16px;padding:10px 12px">+998</span><input id="ph_n" inputmode="tel" maxlength="14" placeholder="90 123 45 67" autocomplete="tel-national" value="${esc(store.get('lastPhone', ''))}"></div>
  ${nw ? `<label for="ph_name">${T('First name and surname', 'Ism va familiya')}</label><input id="ph_name" maxlength="80" autocomplete="name" placeholder="${T('e.g. Aziza Karimova', 'masalan: Aziza Karimova')}">
  ${pwBox('ph_pw', rs ? T('New password', 'Yangi parol') : T('Password', 'Parol'), 'new-password')}<div class="note" id="ph_rl" style="margin:6px 0 0;font-size:14px"></div>
  ${pwBox('ph_pw2', T('Repeat the password', 'Parolni takrorlang'), 'new-password')}
  <label style="display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:12px"><input type="checkbox" id="ph_ok" style="width:auto;margin-top:4px"><span>${T('I wrote my password down in a safe place. I will not forget it.', 'Parolimni xavfsiz joyga yozib qoʻydim. Uni unutmayman.')}</span></label>`
    : `${pwBox('ph_pw', T('Password (or old PIN)', 'Parol (yoki eski PIN)'), 'current-password')}`}
  <p class="note" id="ph_err" role="alert" style="color:var(--red);min-height:22px"></p><button class="pri big" style="width:100%" type="submit" id="ph_go">${up ? T('Create my account', 'Akkaunt yaratish') : rs ? T('Save the new password', 'Yangi parolni saqlash') : T('Log in', 'Kirish')}</button>
  ${mode === 'in' ? `<button type="button" id="ph_fg" style="width:100%;margin-top:10px">🔑 ${T('Forgot your password? Make a new one', 'Parolni unutdingizmi? Yangilash')}</button>` : rs ? `<button type="button" data-am="in" style="width:100%;margin-top:10px">← ${T('Back to log in', 'Kirishga qaytish')}</button>` : ''}
  <p class="note" style="text-align:center;margin:14px 0 0">${T('Studying at a learning centre with a group code?', 'Oʻquv markazida guruh kodi bilan oʻqiysizmi?')} <a href="#" id="toGrp">${T('Log in with the group code', 'Guruh kodi bilan kirish')}</a></p></form>`;
  const F = $('#phF'); pwWire(F);
  F.addEventListener('input', () => { $('#ph_err').textContent = '' });
  F.querySelectorAll('[data-am]').forEach(b => b.onclick = () => { store.set('authMode', b.dataset.am); rdLogin(b.dataset.am) });
  const fg = $('#ph_fg'); if (fg) fg.onclick = () => { const v = $('#ph_n').value.replace(/\D/g, '').replace(/^998(?=\d{9}$)/, ''); if (v) store.set('lastPhone', v); rdLogin('reset') };
  $('#toGrp').onclick = e => { e.preventDefault(); store.set('loginMode', 'group'); accountView() };
  const phv = () => $('#ph_n').value.replace(/\D/g, '').replace(/^998(?=\d{9}$)/, '');
  if (nw) pwRules($('#ph_pw'), phv, $('#ph_rl'));
  F.onsubmit = async e => {
    e.preventDefault(); const er = $('#ph_err'), ph = phv(), pw = $('#ph_pw').value;
    if (!/^\d{9}$/.test(ph)) return er.textContent = T('Write 9 digits, e.g. 90 123 45 67.', '9 ta raqam yozing, masalan: 90 123 45 67.');
    let name = '';
    if (nw) {
      name = $('#ph_name').value.trim().replace(/\s+/g, ' ');
      if (name.length < 5 || name.split(' ').length < 2) return er.textContent = T('Write your first name and surname.', 'Ism va familiyangizni yozing.');
      const w = pwWeak(pw, ph); if (w) return er.textContent = w;
      if (pw !== $('#ph_pw2').value) return er.textContent = T('The two passwords are different.', 'Ikki parol bir xil emas.');
      if (!$('#ph_ok').checked) return er.textContent = T('Write your password down, then tick the box.', 'Parolni yozib qoʻying va belgini qoʻying.');
    } else if (!pw) return er.textContent = T('Write your password.', 'Parolingizni yozing.');
    if (!cloudOn()) return er.textContent = T('Online store is not connected.', 'Onlayn baza ulanmagan.');
    const btn = $('#ph_go'); btn.disabled = true; er.textContent = ''; store.set('lastPhone', ph);
    try {
      let r;
      if (up) {
        try { r = await rpc('student_signup2', { p_phone: ph, p_name: name, p_pw: pw }) }
        catch (x) { if (stNoFn(x.message)) { RD.legacyAuth = true; return rdLoginOld() } throw x }
      } else if (rs) {
        try { r = await rpc('student_reset', { p_phone: ph, p_name: name, p_pw: pw }) }
        catch (x) { if (stNoFn(x.message)) throw new Error('no reset'); throw x }
      } else {
        try { r = await rpc('student_login2', { p_phone: ph, p_pw: pw }) }
        catch (x) { if (stNoFn(x.message)) r = await stLogin('student_login', 'student_signup', { p_phone: ph, p_name: '', p_pin: pw }); else throw x }
      }
      if (r && r.error) throw new Error(r.error === 'locked' ? 'locked ' + (r.mins || 15) : r.error);
      if (rs || (r && r.merged)) setTimeout(() => alertBox('✅ ' + (r.merged ? T('This number already had your account: it now has the new password, and your results are kept.', 'Bu raqamda akkauntingiz bor ekan: unga yangi parol oʻrnatildi, natijalaringiz saqlandi.') : T('New password saved. Your results are kept.', 'Yangi parol saqlandi. Natijalaringiz saqlanib qoldi.'))), 300);
      stDone(r, pw, up && !r.merged);
    } catch (x) {
      btn.disabled = false;
      if (/no account/i.test(x.message) && !up) { store.set('authMode', 'up'); rdLogin('up'); const e2 = $('#ph_err'); if (e2) e2.textContent = stErr(x.message); return }
      er.textContent = /no reset/.test(x.message) ? T('Password reset is being set up. Write to the CEFRprep admin.', 'Parolni yangilash sozlanmoqda. CEFRprep adminiga yozing.') : /function|schema/i.test(x.message) ? T('Sign-up is not set up yet.', 'Roʻyxatdan oʻtish hali sozlanmagan.') : stErr(x.message);
    }
  };
}
/* Old accounts (4-digit PIN, or no phone): ask once for a strong password (and the phone number).
   Also swaps a stored PIN for a session key. "Later" hides it for one day. */
async function stSecure(force) {
  const me = ME(); if (!me || !cloudOn() || document.getElementById('secO')) return;
  if (!force && store.get('secLater', 0) > Date.now()) { if (/^k:/.test(me.pin || '')) return }
  let a; try { a = await rpc('student_acc', { p_sid: me.sid, p_pin: me.pin }) } catch (e) { return }
  if (!a || !ME() || ME().sid !== me.sid) return;
  if (a.pw && a.phone) {
    if (!/^k:/.test(me.pin || '')) { try { const r = await rpc('student_secure', { p_sid: me.sid, p_pin: me.pin, p_phone: '', p_pw: '' }); if (r && r.tok) setMe(Object.assign({}, me, { pin: r.tok })) } catch (e) { } }
    return;
  }
  if (!force && store.get('secLater', 0) > Date.now()) return;
  const o = document.createElement('div'); o.id = 'secO';
  o.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(10,20,35,.55);display:grid;place-items:center;padding:16px;overflow:auto';
  o.innerHTML = `<form class="card" id="secF" style="max-width:460px;width:100%;margin:auto"><h2 style="margin:0 0 6px">🔒 ${T('Protect your account', 'Akkauntingizni himoyalang')}</h2>
   <p class="note" style="margin-top:0">${a.pw ? T('Add your phone number: you will log in with it.', 'Telefon raqamingizni qoʻshing: u bilan kirasiz.') : T('CEFRprep now uses strong passwords instead of 4-digit PINs. Set yours once; next time log in with your phone number and this password.', 'CEFRprep endi 4 xonali PIN oʻrniga kuchli paroldan foydalanadi. Bir marta oʻrnating; keyingi safar telefon raqam va shu parol bilan kirasiz.')}</p>
   <p style="margin:0 0 6px"><b>${esc(a.name || me.name || '')}</b></p>
   ${a.phone ? '' : `<label for="sc_ph">${T('Phone number', 'Telefon raqam')}</label><div style="display:flex;gap:8px;align-items:center"><span class="pill" style="font-size:16px;padding:10px 12px">+998</span><input id="sc_ph" inputmode="tel" maxlength="14" placeholder="90 123 45 67" autocomplete="tel-national"></div>`}
   ${a.pw ? '' : `${pwBox('sc_pw', T('New password', 'Yangi parol'), 'new-password')}<div class="note" id="sc_rl" style="margin:6px 0 0;font-size:14px"></div>${pwBox('sc_pw2', T('Repeat the password', 'Parolni takrorlang'), 'new-password')}
   <label style="display:flex;gap:10px;align-items:flex-start;font-weight:400;margin-top:12px"><input type="checkbox" id="sc_ok" style="width:auto;margin-top:4px"><span>${T('I wrote my password down in a safe place.', 'Parolimni xavfsiz joyga yozib qoʻydim.')}</span></label>`}
   <p class="note" id="sc_err" role="alert" style="color:var(--red);min-height:22px"></p>
   <button class="pri big" style="width:100%" type="submit" id="sc_go">${T('Save', 'Saqlash')}</button>
   <button type="button" id="sc_later" style="width:100%;margin-top:8px;background:transparent;border:0;box-shadow:none" class="note">${T('Later', 'Keyinroq')}</button></form>`;
  document.body.appendChild(o); pwWire(o);
  const phv = () => { const i = o.querySelector('#sc_ph'); return i ? i.value.replace(/\D/g, '').replace(/^998(?=\d{9}$)/, '') : String(a.phone || '').replace(/^998/, '') };
  if (!a.pw) pwRules(o.querySelector('#sc_pw'), phv, o.querySelector('#sc_rl'));
  o.querySelector('#sc_later').onclick = () => { store.set('secLater', Date.now() + 864e5); o.remove() };
  o.querySelector('#secF').onsubmit = async e => {
    e.preventDefault(); const er = o.querySelector('#sc_err'), ph = phv(); let pw = '';
    if (!a.phone && !/^\d{9}$/.test(ph)) return er.textContent = T('Write 9 digits, e.g. 90 123 45 67.', '9 ta raqam yozing, masalan: 90 123 45 67.');
    if (!a.pw) {
      pw = o.querySelector('#sc_pw').value; const w = pwWeak(pw, ph); if (w) return er.textContent = w;
      if (pw !== o.querySelector('#sc_pw2').value) return er.textContent = T('The two passwords are different.', 'Ikki parol bir xil emas.');
      if (!o.querySelector('#sc_ok').checked) return er.textContent = T('Write your password down, then tick the box.', 'Parolni yozib qoʻying va belgini qoʻying.');
    }
    const b = o.querySelector('#sc_go'); b.disabled = true; er.textContent = '';
    try {
      const r = await rpc('student_secure', { p_sid: me.sid, p_pin: me.pin, p_phone: a.phone ? '' : ph, p_pw: pw });
      setMe(Object.assign({}, ME() || me, { pin: r.tok || pw || me.pin, phone: r.phone, name: r.name })); if (r.phone) store.set('lastPhone', String(r.phone).replace(/^998/, ''));
      o.remove(); alertBox('✅ ' + T('Saved. Log in with your phone number and password from now on.', 'Saqlandi. Endi telefon raqam va parol bilan kirasiz.'));
    } catch (x) { b.disabled = false; er.textContent = stErr(x.message) }
  };
}
window.stSecure = stSecure;
/* on every visit: old PIN sessions get the prompt / a session key */
setTimeout(() => { try { if (ME()) stSecure(false) } catch (e) { } }, 2500);

/* the previous PIN form, used only until account_security.sql is run */
/* ---------- sign up with a phone number (shown on the account page) ---------- */
function rdLoginOld() {
  /* step 1: phone + PIN. A new number gets one more field (the name) only when the server says the number is new. */
  const prep = window.SITE === 'prep';
  app.innerHTML = `<form class="card" id="phF" style="max-width:460px;margin:4vh auto 0"><h1 style="font-size:30px">${T('Sign up / Log in', 'Roʻyxatdan oʻtish / Kirish')}</h1>
  <p class="note" style="margin-top:0" id="ph_lead">${T('Your phone number and a 4-digit PIN. New here? Just choose a PIN and remember it.', 'Telefon raqamingiz va 4 xonali PIN. Yangimisiz? PIN oʻylab toping va eslab qoling.')}</p>
  <label for="ph_n">${T('Phone number', 'Telefon raqam')}</label><div style="display:flex;gap:8px;align-items:center"><span class="pill" style="font-size:16px;padding:10px 12px">+998</span><input id="ph_n" inputmode="tel" maxlength="14" placeholder="90 123 45 67" autocomplete="tel-national"></div>
  <label for="ph_pin">PIN (${T('4 digits', '4 ta raqam')})</label><input id="ph_pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off">
  <div id="ph_nw" ${prep ? 'hidden' : ''}><label for="ph_name">${prep ? T('Your first name and surname', 'Ism-familiyangiz') : T('Full name (first time only)', 'Ism-familiya (faqat birinchi marta)')}</label><input id="ph_name" maxlength="80" value="${esc(store.get('lastName', ''))}" autocomplete="name"></div>
  <p class="note" id="ph_err" role="alert" style="color:var(--red);min-height:22px"></p><button class="pri big" style="width:100%" type="submit" id="ph_go">${T('Continue', 'Davom etish')}</button>
  <p class="note" style="text-align:center;margin:14px 0 0">${T('Studying at a learning centre with a group code?', 'Oʻquv markazida guruh kodi bilan oʻqiysizmi?')} <a href="#" id="toGrp">${T('Log in with the group code', 'Guruh kodi bilan kirish')}</a></p></form>`;
  $('#toGrp').onclick = e => { e.preventDefault(); store.set('loginMode', 'group'); accountView() };
  let isNew = false;
  $('#phF').onsubmit = async e => {
    e.preventDefault(); const er = $('#ph_err'), ph = $('#ph_n').value.replace(/\D/g, '').replace(/^998(?=\d{9}$)/, ''), name = $('#ph_name').value.trim().replace(/\s+/g, ' '), pin = $('#ph_pin').value.trim();
    if (!/^\d{9}$/.test(ph)) return er.textContent = T('Write 9 digits, e.g. 90 123 45 67.', '9 ta raqam yozing, masalan: 90 123 45 67.');
    if (!/^\d{4,8}$/.test(pin)) return er.textContent = T('The PIN must be 4 digits.', 'PIN 4 ta raqam boʻlishi kerak.');
    if (prep && isNew && name.split(' ').length < 2) return er.textContent = T('Write your first name and surname.', 'Ism va familiyangizni yozing.');
    if (!cloudOn()) return er.textContent = T('Online store is not connected.', 'Onlayn baza ulanmagan.');
    const btn = $('#ph_go'); btn.disabled = true; er.textContent = '';
    try {
      const r = await stLogin('student_login', 'student_signup', { p_phone: ph, p_name: prep && !isNew ? '' : name, p_pin: pin });
      setMe({ sid: r.sid, pin, name: r.name, group: r.group, phone: r.phone }); store.set('lastName', r.name); RD.me = null; navUpdate();
      const next = store.get('afterLogin', null); try { localStorage.removeItem('czm_afterLogin') } catch (x) { }
      if (r.new && window.prepCelebrate) prepCelebrate(1, T('Account created. Remember your PIN.', 'Akkaunt yaratildi. PIN ni eslab qoling.'));
      if (next) return go(next);
      if (prep) return go('home');
      await accountView();
      if (r.new) { const c = document.createElement('div'); c.className = 'card'; c.style.cssText = 'margin:0 auto 16px;max-width:820px;border:2px solid var(--acc);background:#fdffe0'; c.innerHTML = '<b>🎉 ' + T('Account created.', 'Akkaunt yaratildi.') + '</b> ' + T('Remember your PIN: you log in with your phone number and PIN.', 'PIN ni eslab qoling: telefon raqam va PIN bilan kirasiz.'); app.prepend(c) }
    } catch (x) {
      btn.disabled = false;
      if (prep && /bad name/i.test(x.message) && !isNew) {
        isNew = true; const w = $('#ph_nw'); w.hidden = false;
        $('#ph_lead').innerHTML = '<b>' + T('This number is new.', 'Bu raqam yangi.') + '</b> ' + T('Write your name once and we will create your account with this PIN.', 'Ismingizni bir marta yozing, shu PIN bilan akkaunt yaratamiz.');
        btn.textContent = T('Create my account', 'Akkaunt yaratish'); $('#ph_name').focus(); return;
      }
      er.textContent = /^locked/.test(x.message) ? stLockMsg(x.message) : /wrong pin/i.test(x.message) ? T('Wrong PIN for this number.', 'Bu raqam uchun PIN notoʻgʻri.') : /bad name/i.test(x.message) ? T('Write your first name and surname.', 'Ism va familiyangizni yozing.') : /bad phone/i.test(x.message) ? T('Check the phone number.', 'Telefon raqamni tekshiring.') : /function|schema/i.test(x.message) ? T('Sign-up is not set up yet.', 'Roʻyxatdan oʻtish hali sozlanmagan.') : x.message;
    }
  };
}

/* ---------- teacher: Reading results ---------- */
RV.rres = async function () {
  rdStop(); app.innerHTML = skel(4);
  let L; try { L = await rpc('t_reading', { pw: tpw() }) } catch (e) { app.innerHTML = `<div class="card"><p class="note">${/function|schema/i.test(e.message) ? T('Run reading_setup.sql in Supabase first.', 'Avval Supabase da reading_setup.sql ni ishga tushiring.') : esc(e.message)}</p></div>`; return }
  const mocks = L.filter(r => r.m === 'mock'), avg = mocks.length ? Math.round(mocks.reduce((a, r) => a + r.c, 0) / mocks.length * 10) / 10 : '–';
  const people = new Set(L.map(r => r.sid)).size;
  app.innerHTML = `<h1>📖 Reading ${T('results', 'natijalari')}</h1>
  <div class="stats"><div class="card stat" style="--c:var(--blue)"><div class="big2">${L.length}</div><div class="note">${T('attempts (120 days)', 'urinish (120 kun)')}</div></div><div class="card stat" style="--c:var(--a2)"><div class="big2">${people}</div><div class="note">${T('students', 'oʻquvchi')}</div></div><div class="card stat" style="--c:var(--c1)"><div class="big2">${avg}</div><div class="note">${T('average mock score /35', 'oʻrtacha mock /35')}</div></div></div>
  <div class="card" style="margin-top:16px"><div class="row" style="margin-bottom:10px"><input id="rq" placeholder="${T('Search by name or phone', 'Ism yoki telefon boʻyicha qidirish')}" style="flex:1;min-width:200px"><select id="rm" style="width:auto"><option value="">${T('All', 'Hammasi')}</option><option value="mock">Mock</option><option value="part">Part</option></select></div>
  ${L.length ? `<table class="tbl stack" id="rt"><tr><th>${T('Student', 'Oʻquvchi')}</th><th>Test</th><th>${T('Result', 'Natija')}</th><th>${T('Time', 'Vaqt')}</th><th>${T('Date', 'Sana')}</th><th></th></tr>${L.map(r => `<tr data-n="${esc((r.name + ' ' + (r.phone || '')).toLowerCase())}" data-m="${r.m}"><td><b>${esc(r.name)}</b>${r.prem ? ' <span class="pill rprem" style="font-size:11px">⭐</span>' : ''}<div class="note" style="font-size:13px">${esc([r.group, r.phone ? '+' + r.phone : ''].filter(Boolean).join(' · '))}</div></td><td>Test ${r.t} · ${r.m === 'mock' ? 'Mock' : 'Part ' + r.p}</td><td><b>${r.c}</b>/${r.n}${r.m === 'mock' ? ` <span class="chip" style="--c:var(--blue)">${rd75(r.c)}/75 · ${cefr(rd75(r.c))}</span>` : ''}</td><td>${r.secs ? rdFmt(r.secs) : '–'}</td><td style="white-space:nowrap">${esc(new Date(r.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}</td><td><button class="pri" data-rr="${r.id}">${T('Open', 'Ochish')}</button></td></tr>`).join('')}</table>` : `<p class="note">${T('No Reading results yet.', 'Hali Reading natijalari yoʻq.')}</p>`}</div>`;
  const filt = () => { const q = $('#rq').value.toLowerCase().trim(), m = $('#rm').value; app.querySelectorAll('#rt tr[data-n]').forEach(tr => tr.classList.toggle('hide', !!(q && !tr.dataset.n.includes(q)) || !!(m && tr.dataset.m !== m))) };
  $('#rq').oninput = filt; $('#rm').onchange = filt;
  app.querySelectorAll('[data-rr]').forEach(b => b.onclick = async () => {
    b.disabled = true; try {
      const r = await rpc('t_reading_one', { pw: tpw(), p_id: +b.dataset.rr }); const t = await rdLoad(r.t);
      RD.E = { t, mode: r.m, part: r.p || 0, ans: r.answers || {}, rev: true, score: r.c, tot: r.n, secs: r.secs || 0, cur: r.m === 'part' ? r.p : 1, back: 'rres', key: '', saved: undefined };
      rdRender(); const top = document.querySelector('.rx-top b'); if (top) top.textContent = r.name + ' · Test ' + r.t;
      const rr = document.getElementById('rxRes'); if (rr) rr.remove();
    } catch (e) { alertBox(e.message) } b.disabled = false;
  });
};

/* ---------- admin: payments and Premium ---------- */
RV.rpay = async function () {
  rdStop(); app.innerHTML = skel(4);
  let D; try { D = await rpc('a_pay_list', { pw: tpw() }) } catch (e) { app.innerHTML = `<div class="card"><p class="note">${/function|schema/i.test(e.message) ? T('Run reading_setup.sql in Supabase first.', 'Avval Supabase da reading_setup.sql ni ishga tushiring.') : esc(e.message)}</p></div>`; return }
  const c = D.cfg || {}, R = D.requests || [], newR = R.filter(r => r.status === 'new'), old = R.filter(r => r.status !== 'new');
  const dt = d => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }), dd = d => d ? new Date(d).toLocaleDateString('ru-RU') : '–';
  app.innerHTML = `<h1>💳 ${T('Payments and Premium', 'Toʻlovlar va Premium')}</h1>
  <div class="stats"><div class="card stat" style="--c:var(--red)"><div class="big2">${newR.length}</div><div class="note">${T('waiting for you', 'tasdiqlash kutilmoqda')}</div></div><div class="card stat" style="--c:var(--acc)"><div class="big2">${(D.premium || []).length}</div><div class="note">${T('Premium now', 'hozir Premium')}</div></div><div class="card stat" style="--c:var(--blue)"><div class="big2">${D.web || 0}</div><div class="note">${T('signed up on the website', 'saytda roʻyxatdan oʻtgan')}</div></div></div>
  <h2>⏳ ${T('New receipts', 'Yangi cheklar')}</h2>${newR.length ? newR.map(r => `<div class="card rreq" style="margin-bottom:12px"><img src="${esc(r.img || '')}" alt="${T('receipt', 'chek')}" data-zoom><div><h3>${esc(r.name)}</h3><p class="note" style="margin:0">📱 +${esc(r.phone || '—')} · 💰 ${rdSom(r.amount)} · 🕒 ${dt(r.at)}</p><div class="row" style="margin-top:12px"><button class="pri" data-pd="${r.id}|1">✅ ${T('Confirm', 'Tasdiqlash')} (+${c.days} ${T('days', 'kun')})</button><button data-pd="${r.id}|0">❌ ${T('Reject', 'Rad etish')}</button></div></div></div>`).join('') : `<div class="card"><p class="note" style="margin:0">${T('No new receipts. They also come to your Telegram with ✅ / ❌ buttons.', 'Yangi chek yoʻq. Cheklar Telegramingizga ham ✅ / ❌ tugmalari bilan keladi.')}</p></div>`}
  <h2>⭐ ${T('Give Premium by hand', 'Premiumni qoʻlda berish')}</h2><div class="card"><div class="row"><input id="fq" placeholder="${T('Name or phone', 'Ism yoki telefon')}" style="flex:1;min-width:200px"><button id="fgo">🔍 ${T('Find', 'Topish')}</button></div><div id="fres"></div></div>
  <h2>${T('Premium students', 'Premium oʻquvchilar')}</h2><div class="card">${(D.premium || []).length ? `<table class="tbl stack"><tr><th>${T('Student', 'Oʻquvchi')}</th><th>${T('Phone', 'Telefon')}</th><th>${T('Until', 'Gacha')}</th><th></th></tr>${D.premium.map(s => `<tr><td><b>${esc(s.name)}</b></td><td>${s.phone ? '+' + esc(s.phone) : '–'}</td><td>${dd(s.until)}</td><td style="white-space:nowrap"><button data-pm="${s.sid}|${c.days}">+${c.days} ${T('days', 'kun')}</button> <button data-pm="${s.sid}|0">${T('Remove', 'Olib tashlash')}</button></td></tr>`).join('')}</table>` : `<p class="note" style="margin:0">${T('Nobody yet.', 'Hozircha hech kim.')}</p>`}</div>
  <h2>⚙️ ${T('Price and card', 'Narx va karta')}</h2><form class="card" id="pcF"><div class="grid"><div><label for="pc_p">${T('Price (soʻm)', 'Narx (soʻm)')}</label><input id="pc_p" inputmode="numeric" value="${c.price ?? ''}"></div><div><label for="pc_d">${T('Days of Premium', 'Premium necha kun')}</label><input id="pc_d" inputmode="numeric" value="${c.days ?? 30}"></div><div><label for="pc_f">${T('Free tests', 'Bepul testlar soni')}</label><input id="pc_f" inputmode="numeric" value="${c.free_tests ?? 3}"></div><div><label for="pc_w">${T('Free Writing checks', 'Bepul Writing tekshiruvlari')}</label><input id="pc_w" inputmode="numeric" value="${c.writing_free ?? 3}"></div></div>
   <div class="grid"><div><label for="pc_c">${T('Card number', 'Karta raqami')}</label><input id="pc_c" value="${esc(c.card || '')}" placeholder="8600 1234 5678 9012"></div><div><label for="pc_h">${T('Card holder', 'Karta egasi')}</label><input id="pc_h" value="${esc(c.holder || '')}"></div></div>
   <label for="pc_n">${T('Note for students (optional)', 'Oʻquvchilar uchun izoh (ixtiyoriy)')}</label><input id="pc_n" value="${esc(c.note || '')}">
   <label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="pc_g" style="width:auto" ${c.group_free ? 'checked' : ''}> ${T('Students who joined with a group code get Premium free', 'Guruh kodi bilan kirgan oʻquvchilarga Premium bepul')}</label>
   <p class="note" id="pc_m" style="min-height:22px"></p><button class="pri" type="submit">${T('Save', 'Saqlash')}</button></form>
  ${old.length ? `<h2>${T('History', 'Tarix')}</h2><div class="card"><table class="tbl stack"><tr><th>${T('Student', 'Oʻquvchi')}</th><th>${T('Amount', 'Summa')}</th><th>${T('Date', 'Sana')}</th><th>${T('Status', 'Holat')}</th></tr>${old.map(r => `<tr><td><b>${esc(r.name)}</b><div class="note" style="font-size:13px">${r.phone ? '+' + esc(r.phone) : ''}</div></td><td>${rdSom(r.amount)}</td><td>${dt(r.at)}</td><td>${r.status === 'ok' ? `<span class="st st-m">✅ ${T('confirmed', 'tasdiqlangan')}</span>` : `<span class="st st-u">❌ ${T('rejected', 'rad etilgan')}</span>`}</td></tr>`).join('')}</table></div>` : ''}`;
  app.querySelectorAll('[data-zoom]').forEach(i => i.onclick = () => { const m = document.createElement('div'); m.className = 'rmod'; m.innerHTML = `<img src="${i.src}" style="max-width:95vw;max-height:90vh;border-radius:12px">`; m.onclick = () => m.remove(); document.body.appendChild(m) });
  app.querySelectorAll('[data-pd]').forEach(b => b.onclick = async () => { const [id, ok] = b.dataset.pd.split('|'); b.disabled = true; try { await rpc('a_pay_decide', { pw: tpw(), p_id: +id, p_ok: ok === '1' }); RV.rpay() } catch (e) { alertBox(e.message); b.disabled = false } });
  const pm = async (sid, days) => { try { await rpc('a_premium', { pw: tpw(), p_sid: sid, p_days: +days }); RV.rpay() } catch (e) { alertBox(e.message) } };
  app.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { const [s, d] = b.dataset.pm.split('|'); if (+d === 0 && !confirm(T('Remove Premium from this student?', 'Bu oʻquvchidan Premiumni olib tashlaysizmi?'))) return; pm(s, d) });
  const find = async () => { const q = $('#fq').value.trim(), box = $('#fres'); if (q.length < 3) return box.innerHTML = `<p class="note">${T('Type at least 3 letters or digits.', 'Kamida 3 ta harf yoki raqam yozing.')}</p>`; try { const L = await rpc('a_find_student', { pw: tpw(), p_q: q }); box.innerHTML = L.length ? `<table class="tbl stack" style="margin-top:10px">${L.map(s => `<tr><td><b>${esc(s.name)}</b><div class="note" style="font-size:13px">${esc([s.group, s.phone ? '+' + s.phone : ''].filter(Boolean).join(' · '))}</div></td><td>${s.prem ? `⭐ ${s.until ? dd(s.until) : T('group', 'guruh')}` : '–'}</td><td><button class="pri" data-pm2="${s.sid}">+${c.days} ${T('days', 'kun')}</button></td></tr>`).join('')}</table>` : `<p class="note">${T('Nobody found.', 'Hech kim topilmadi.')}</p>`; box.querySelectorAll('[data-pm2]').forEach(b => b.onclick = () => pm(b.dataset.pm2, c.days)) } catch (e) { box.innerHTML = `<p class="note">${esc(e.message)}</p>` } };
  $('#fgo').onclick = find; $('#fq').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); find() } };
  $('#pcF').onsubmit = async e => { e.preventDefault(); const m = $('#pc_m'); try { await rpc('a_pay_cfg', { pw: tpw(), p_cfg: { price: +$('#pc_p').value.replace(/\D/g, '') || 0, days: +$('#pc_d').value || 30, free_tests: +$('#pc_f').value || 0, writing_free: $('#pc_w') ? +$('#pc_w').value || 0 : undefined, card: $('#pc_c').value.trim(), holder: $('#pc_h').value.trim(), note: $('#pc_n').value.trim(), group_free: $('#pc_g').checked } }); RD.cfg = null; m.style.color = 'var(--ok)'; m.textContent = '✅ ' + T('Saved.', 'Saqlandi.') } catch (x) { m.style.color = 'var(--red)'; m.textContent = x.message } };
};
