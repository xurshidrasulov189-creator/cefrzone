/* CEFRprep extra tools (2026-12-09), prep site only:
   - free Speaking demo without sign-up (#demo), 0–75 score calculator (#calc)
   - shadowing and dictation with the question-bank audio (#shadow)
   - score prediction (#predict); the parent report was removed 2026-12-11
   - AI tutor chat, Premium (#tutor)
   Uses the main script's helpers (T, esc, app, go, store, ME, rpc, CLOUD, bank, LANG …) at call time only.
   The demo and the tutor go through the student-bot Edge Function; their limits are in new_features.sql. */
(function () {
  if (window.SITE !== 'prep') return;
  const I = (n, c) => window.LI ? LI(n, c) : '';
  Object.assign(window.LIP || {}, {
    calculator: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M8 6h8M16 14v4M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01"/>',
    printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    'audio-lines': '<path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3"/>',
    bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'square-stop': '<rect width="14" height="14" x="5" y="5" rx="2"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  });
  const q$ = s => app.querySelector(s);
  const lvOf = s => s == null ? '—' : s >= 65 ? 'C1' : s >= 51 ? 'B2' : s >= 38 ? 'B1' : T('below B1', 'B1 dan past');
  const LVC = { C1: '#7c3aed', B2: '#2f6fd6', B1: '#14a39a' };
  const chip = l => `<span class="xlv" style="--c:${LVC[l] || '#9a6b00'}">${esc(l)}</span>`;
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  const page = (icon, title, sub, body, wide) => `<div class="xw${wide ? ' xwide' : ''}"><div class="xhd"><span class="xhi">${I(icon)}</span><div><h1>${title}</h1>${sub ? `<p class="note">${sub}</p>` : ''}</div></div>${body}</div>`;
  const fmtD = at => { const d = new Date(at); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear() };

  /* ---------- the 0–75 scale ----------
     Listening / Reading have 35 questions. UZBMB does not publish its table (it uses a Rasch model), so this follows the
     commonly used approximate bands: 10 correct ≈ 38 (B1), 18 ≈ 51 (B2), 28 ≈ 65 (C1), 35 = 75, straight lines between. */
  const PTS = [[0, 0], [10, 38], [18, 51], [28, 65], [35, 75]];
  function conv75(c, tot) {
    if (!tot) return null; const r = Math.max(0, Math.min(35, c / tot * 35));
    for (let i = 1; i < PTS.length; i++) { const [x0, y0] = PTS[i - 1], [x1, y1] = PTS[i]; if (r <= x1) return Math.round(y0 + (r - x0) / (x1 - x0) * (y1 - y0)) }
    return 75;
  }
  window.cz75 = conv75;

  /* ---------- Edge Function call ---------- */
  async function fnPost(body) {
    const c = CLOUD(); let r, d;
    try { r = await fetch(c.url.replace(/\/+$/, '') + '/functions/v1/student-bot', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.key }, body: JSON.stringify(body) }); d = await r.json().catch(() => ({})) }
    catch (e) { return { error: 'net' } }
    if (!r.ok && !d.error) d.error = 'busy';
    return d;
  }
  const b64 = bl => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result).split(',')[1] || ''); f.onerror = rej; f.readAsDataURL(bl) });
  const pickMime = () => { for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']) if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m; return '' };

  /* simple recorder: rec = await recStart(); … const blob = await rec.stop() */
  async function recStart() {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const m = pickMime(), r = new MediaRecorder(s, m ? { mimeType: m, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 }), ch = [];
    r.ondataavailable = e => e.data.size && ch.push(e.data); r.start(250);
    return {
      stream: s,
      stop: () => new Promise(res => { if (r.state === 'inactive') return res(new Blob(ch, { type: r.mimeType || m || 'audio/webm' }));
        r.addEventListener('stop', () => { s.getTracks().forEach(t => t.stop()); res(new Blob(ch, { type: r.mimeType || m || 'audio/webm' })) }, { once: true }); r.stop() }),
    };
  }
  const micErr = e => /NotAllowed|Permission|denied/i.test(String(e && (e.name || e.message))) ? T('The microphone is blocked. Allow it in your browser settings and try again.', 'Mikrofon bloklangan. Brauzer sozlamalarida ruxsat bering va qayta urinib koʻring.') : T('Could not start the microphone on this device.', 'Bu qurilmada mikrofonni yoqib boʻlmadi.');

  /* ---------- styles ---------- */
  const st = document.createElement('style');
  st.textContent = `
.xw{max-width:860px;margin:0 auto}.xw.xwide{max-width:1100px}
.xhd{display:flex;gap:14px;align-items:center;margin-bottom:16px}.xhd h1{margin:0}.xhd .note{margin:4px 0 0;font-size:16px}
.xhi{flex:none;width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font-size:26px;background:color-mix(in srgb,var(--pt-acc,#3ddc97) 22%,transparent);color:var(--pt-ink,#0f2a4a)}
html[data-pt=dark] .xhi{color:#3ddc97}
.xlv{display:inline-block;padding:3px 12px;border-radius:99px;font-weight:800;color:#fff;background:var(--c)}
.xq{font-size:22px;font-weight:700;line-height:1.35;margin:8px 0 6px}
.xtag{display:inline-flex;gap:6px;align-items:center;font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--mut)}
.xrec{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-top:16px}
.xring{--p:0;width:86px;height:86px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#3ddc97 calc(var(--p)*1%),color-mix(in srgb,var(--mut) 18%,transparent) 0);flex:none}
.xring b{width:70px;height:70px;border-radius:50%;display:grid;place-items:center;background:var(--card,#fff);font-size:24px}
html[data-pt=dark] .xring b{background:#13233a}
.xbig{font-size:54px;font-weight:800;line-height:1}.xbig small{font-size:20px;color:var(--mut);font-weight:700}
.xbar{position:relative;height:12px;border-radius:99px;background:color-mix(in srgb,var(--mut) 16%,transparent);margin:14px 0 22px}
.xbar i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:linear-gradient(90deg,#14a39a,#3ddc97)}
.xbar span{position:absolute;top:16px;transform:translateX(-50%);font-size:11px;font-weight:700;color:var(--mut)}
.xbar em{position:absolute;top:-3px;bottom:-3px;width:2px;background:color-mix(in srgb,var(--mut) 55%,transparent)}
.xgrid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.xsk{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;align-items:center}
.xsk .ic{grid-row:span 2;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;color:#fff;background:var(--c);font-size:20px}
.xsk b{font-size:17px}.xin{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}
.xin input[type=number]{width:90px;font-size:20px;font-weight:800;text-align:center}.xin input[type=range]{flex:1;min-width:140px;accent-color:#14a39a}
.xseg{display:inline-flex;border:1px solid var(--line);border-radius:99px;padding:3px;gap:2px}.xseg button{min-height:32px;padding:4px 12px;border:0;border-radius:99px;background:none;font-size:13px;font-weight:700}
.xseg button.on{background:var(--pt-ink,#0f2a4a);color:#fff}
html[data-pt=dark] .xseg button.on{background:#3ddc97;color:#0b1625}
.xtl{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));margin-top:14px}
.xtool{display:flex;gap:12px;align-items:flex-start;text-align:left;padding:16px;border:1px solid var(--line);border-radius:18px;background:var(--card,#fff);min-height:0;font-weight:500;width:100%}
html[data-pt=dark] .xtool{background:#13233a}
.xtool .ic{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;color:#fff;background:var(--c);font-size:20px}
.xtool b{display:block;font-size:16px}.xtool small{display:block;color:var(--mut);margin-top:2px;font-size:13px;line-height:1.35}
.xtool .xb{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:99px;font-size:11px;font-weight:800;background:#ffe94d;color:#3a2a00;vertical-align:2px}
.xdemo{display:grid;grid-template-columns:1.2fr 1fr;gap:22px;align-items:center}
.xdemo .qbox{border-radius:18px;padding:18px;background:color-mix(in srgb,#3ddc97 14%,transparent);border:1px dashed color-mix(in srgb,#14a39a 50%,transparent)}
@media (max-width:760px){.xdemo{grid-template-columns:1fr}.xbig{font-size:44px}}
.xchips{display:flex;flex-wrap:wrap;gap:8px}.xchips button{min-height:36px;padding:6px 14px;border-radius:99px;font-size:14px}
.xchips button.on{background:var(--pt-ink,#0f2a4a);color:#fff;border-color:transparent}
.xsent{font-size:22px;line-height:1.5;font-weight:600;margin:10px 0}
.xtext span{cursor:pointer;border-radius:6px;padding:1px 2px}.xtext span.on{background:color-mix(in srgb,#3ddc97 35%,transparent)}.xtext span.dn{color:#0b7a4f}
.xdiff .ok{color:#0b7a4f;font-weight:700}.xdiff .miss{color:#b45309;text-decoration:underline wavy;font-weight:700}.xdiff .bad{color:#c0392b;text-decoration:line-through}
.xchat{display:flex;flex-direction:column;gap:10px;min-height:240px;max-height:62vh;overflow:auto;padding:6px 2px}
.xmsg{max-width:86%;padding:12px 14px;border-radius:16px;line-height:1.5;font-size:16px;white-space:normal;overflow-wrap:anywhere}
.xmsg.u{align-self:flex-end;background:var(--pt-ink,#0f2a4a);color:#fff;border-bottom-right-radius:4px}
.xmsg.a{align-self:flex-start;background:color-mix(in srgb,var(--mut) 12%,transparent);border-bottom-left-radius:4px}
.xmsg ul{margin:6px 0;padding-left:20px}.xmsg code{background:rgba(0,0,0,.08);padding:1px 5px;border-radius:5px}
.xsend{display:flex;gap:8px;margin-top:10px}.xsend textarea{flex:1;min-height:52px;max-height:160px;resize:vertical}
.xrep table{width:100%;border-collapse:collapse;font-size:15px}.xrep th,.xrep td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line)}
.xrep h2{margin:22px 0 8px;font-size:20px}.xrep .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.xrep .tile{border:1px solid var(--line);border-radius:14px;padding:12px}.xrep .tile b{display:block;font-size:26px}.xrep .tile span{color:var(--mut);font-size:13px}
@media print{header,#tabbar,#psheet,footer,#foot,.noprint,.ptoast{display:none!important}body{background:#fff!important}.xw{max-width:none}.card{box-shadow:none!important;break-inside:avoid}}
`;
  document.head.appendChild(st);

  /* =====================================================================
     1. Free Speaking demo (no sign-up)
     ===================================================================== */
  async function demoQ() { try { const B = await bank(), Q = []; B.topics.forEach(t => t.p11.forEach(x => Q.push(x.q))); return Q[Math.floor(Math.random() * Q.length)] } catch (e) { return 'Tell me about your hometown. What do you like most about living there?' } }
  const devId = () => { let d = store.get('demodev', ''); if (!d) { d = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('demodev', d) } return d };
  let demoRec = null, demoTm = 0;
  RV.demo = async function () {
    clearInterval(demoTm); if (demoRec) { try { await demoRec.stop() } catch (e) { } demoRec = null }
    const q = await demoQ();
    app.innerHTML = page('mic', T('Free Speaking demo', 'Bepul Speaking demo'), T('Find out your level without signing up: answer one question for 15 seconds.', 'Roʻyxatdan oʻtmasdan darajangizni biling: bitta savolga 15 soniya javob bering.'), `
     <div class="card"><span class="xtag">${I('audio-lines')} Part 1 · ${T('Question', 'Savol')}</span><p class="xq" id="dmQ">"${esc(q)}"</p>
      <p class="note" style="margin:0">${T('Tip: talk about yourself, give a reason and an example.', 'Maslahat: oʻzingiz haqingizda gapiring, sabab va misol keltiring.')}</p>
      <div class="xrec" id="dmR"><button class="pri big" id="dmGo">${I('mic')}${T('Turn on the microphone and speak', 'Mikrofonni yoqish va gapirish')}</button><button id="dmNew">${I('shuffle')}${T('Another question', 'Boshqa savol')}</button></div>
      <p class="note" style="margin:14px 0 0">${I('shield-check')} ${T('15 seconds · free · your voice is only used for the estimate and is not saved.', '15 soniya · bepul · ovozingiz faqat baholash uchun ishlatiladi va saqlanmaydi.')}</p></div>
     <div id="dmOut"></div>
     <div class="row" style="margin-top:16px"><button data-go="calc">${I('calculator')}${T('Score calculator', 'Ball kalkulyatori')}</button><button data-go="learn">${I('mic')}${T('Speaking practice', 'Speaking mashqlari')}</button></div>`);
    q$('#dmNew').onclick = () => RV.demo();
    q$('#dmGo').onclick = () => demoRun(q);
  };
  async function demoRun(q) {
    const R = q$('#dmR'), out = q$('#dmOut'); out.innerHTML = '';
    try { demoRec = await recStart() } catch (e) { out.innerHTML = `<div class="card" style="margin-top:14px"><p style="margin:0">${micErr(e)}</p></div>`; return }
    const t0 = Date.now(), LEN = 15;
    R.innerHTML = `<span class="xring" id="dmRing"><b id="dmS">${LEN}</b></span><div><b style="font-size:18px">${T('Speak now…', 'Gapiring…')}</b><p class="note" style="margin:4px 0 10px">${T('The recording stops by itself after 15 seconds.', '15 soniyadan keyin yozish oʻzi toʻxtaydi.')}</p><button id="dmStop" disabled>${I('square-stop')}${T('Finish', 'Tugatish')}</button></div>`;
    const finish = async () => {
      clearInterval(demoTm); if (!demoRec) return; const r = demoRec; demoRec = null; const blob = await r.stop();
      if (!q$('#dmR')) return;
      if (blob.size < 3000 || Date.now() - t0 < 3500) { R.innerHTML = `<button class="pri big" id="dmGo">${I('mic')}${T('Try again', 'Qayta urinish')}</button>`; q$('#dmGo').onclick = () => demoRun(q); out.innerHTML = `<div class="card" style="margin-top:14px"><p style="margin:0">${T('The recording is too short. Speak for at least 5 seconds.', 'Yozuv juda qisqa. Kamida 5 soniya gapiring.')}</p></div>`; return }
      R.innerHTML = `<div class="spin"></div><b>${T('Listening to your answer… (10–30 seconds)', 'Javobingiz tinglanmoqda… (10–30 soniya)')}</b>`;
      const d = await fnPost({ demo: { dev: devId(), q, mime: blob.type, b64: await b64(blob), lang: LANG() } });
      if (!q$('#dmR')) return;
      if (!d.fb) {
        const m = { used: T('You have already used today\'s free demo on this device. Sign up for free to practise with feedback every day.', 'Bugungi bepul demo bu qurilmada ishlatib boʻlindi. Har kuni feedback bilan mashq qilish uchun bepul roʻyxatdan oʻting.'), net: T('No internet connection.', 'Internet aloqasi yoʻq.') }[d.error] || T('The demo is busy right now. Try again in a few minutes.', 'Demo hozir band. Bir necha daqiqadan keyin qayta urinib koʻring.');
        R.innerHTML = d.error === 'used' ? `<button class="pri big" data-go="account">${I('log-in')}${T('Sign up free', 'Bepul roʻyxatdan oʻtish')}</button>` : `<button class="pri big" id="dmGo">${I('rotate-ccw')}${T('Try again', 'Qayta urinish')}</button>`;
        const g = q$('#dmGo'); if (g) g.onclick = () => demoRun(q);
        out.innerHTML = `<div class="card" style="margin-top:14px"><p style="margin:0">${m}</p></div>`; return;
      }
      R.innerHTML = `<button id="dmNew2">${I('shuffle')}${T('Another question', 'Boshqa savol')}</button>`; q$('#dmNew2').onclick = () => RV.demo();
      out.innerHTML = demoResult(d.fb);
      if (window.prepCelebrate && d.fb.score75 >= 38) prepCelebrate(Math.min(1, d.fb.score75 / 75 + .2), T('Demo finished', 'Demo tugadi'));
    };
    q$('#dmStop').onclick = finish;
    demoTm = setInterval(() => {
      const s = (Date.now() - t0) / 1000, ring = q$('#dmRing'); if (!ring) { clearInterval(demoTm); if (demoRec) demoRec.stop(); demoRec = null; return }
      ring.style.setProperty('--p', Math.min(100, s / LEN * 100)); q$('#dmS').textContent = Math.max(0, Math.ceil(LEN - s));
      if (s >= 5) q$('#dmStop').disabled = false; if (s >= LEN) finish();
    }, 200);
  }
  function scoreBar(s) {
    const tick = (v, l) => `<em style="left:${v / 75 * 100}%"></em><span style="left:${v / 75 * 100}%">${l} ${v}</span>`;
    return `<div class="xbar"><i style="width:${Math.max(3, (s || 0) / 75 * 100)}%"></i>${tick(38, 'B1')}${tick(51, 'B2')}${tick(65, 'C1')}</div>`;
  }
  function demoResult(f) {
    const ok = f.level && f.level !== '—', s = Math.max(0, Math.min(75, Math.round(+f.score75 || 0)));
    return `<div class="card" style="margin-top:14px"><span class="xtag">${I('gauge')} ${T('Your estimated level', 'Taxminiy darajangiz')}</span>
      ${ok ? `<div class="row" style="align-items:flex-end;gap:16px;margin-top:8px"><div class="xbig">${s}<small> / 75</small></div>${chip(f.level)}</div>${scoreBar(s)}` : ''}
      ${f.summary ? `<p style="font-size:17px">${esc(f.summary)}</p>` : ''}
      ${f.good ? `<p>${I('thumbs-up', 't-ok')} <b>${T('Good', 'Yaxshi')}:</b> ${esc(f.good)}</p>` : ''}
      ${(f.improve || []).length ? `<p style="margin-bottom:4px">${I('target')} <b>${T('To improve', 'Yaxshilash uchun')}:</b></p><ul>${f.improve.slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${f.better ? `<p>${I('sparkles')} <b>${T('A stronger way to say it', 'Kuchliroq variant')}:</b> <i>${esc(f.better)}</i></p>` : ''}
      ${f.transcript ? `<details><summary>${T('What we heard', 'Biz eshitgan matn')}</summary><p class="note">${esc(f.transcript)}</p></details>` : ''}
      <p class="note">${T('This is a rough estimate from a 15-second sample, not an official result.', 'Bu 15 soniyalik namunadan olingan taxminiy baho, rasmiy natija emas.')}</p>
      <div class="row">${ME() ? `<button class="pri" data-go="learn">${I('mic')}${T('Practise Speaking with feedback', 'Feedback bilan Speaking mashqi')}</button>` : `<button class="pri" data-go="account">${I('log-in')}${T('Sign up free and practise', 'Bepul roʻyxatdan oʻting va mashq qiling')}</button>`}<button data-go="predict">${I('trending-up')}${T('Score prediction', 'Ball prognozi')}</button></div></div>`;
  }

  /* =====================================================================
     2. 0–75 score calculator
     ===================================================================== */
  const SKL = [['l', 'Listening', 'headphones', '#14a39a', 1], ['r', 'Reading', 'book-open', '#2f6fd6', 1], ['w', 'Writing', 'pen-line', '#e0702e', 0], ['s', 'Speaking', 'mic', '#9b4fc4', 0]];
  RV.calc = async function () {
    const S = Object.assign({ l: { raw: 1, v: 20 }, r: { raw: 1, v: 20 }, w: { v: 50 }, s: { v: 50 } }, store.get('calc', {}));
    app.innerHTML = page('calculator', T('Score calculator', 'Ball kalkulyatori'), T('Enter your scores (0–75) or correct answers and see your Multilevel level.', 'Ballaringizni (0–75) yoki toʻgʻri javoblar sonini kiriting va Multilevel darajangizni biling.'), `
     <div class="xdemo" style="align-items:start"><div class="card">${SKL.map(([k, n, ic, c, rl]) => `<div class="xsk" style="--c:${c};margin-bottom:18px"><span class="ic">${I(ic)}</span><b>${n}</b>
       ${rl ? `<span class="xseg" data-k="${k}"><button data-m="1">${T('Correct of 35', '35 tadan toʻgʻri')}</button><button data-m="0">${T('Score 0–75', 'Ball 0–75')}</button></span>` : `<span class="note">${T('Score 0–75', 'Ball 0–75')}</span>`}
       <div class="xin" style="grid-column:1/-1"><input type="number" inputmode="numeric" data-k="${k}" min="0"><input type="range" data-k="${k}" min="0"><span class="note" data-o="${k}"></span></div></div>`).join('')}</div>
      <div class="card" id="clOut" style="position:sticky;top:90px"></div></div>
     <p class="note">${T('Listening and Reading: correct answers are turned into points with the commonly used approximate bands (10 ≈ 38, 18 ≈ 51, 28 ≈ 65); the official table is not published. The overall score is the average of the four skills.', 'Listening va Reading: toʻgʻri javoblar keng qoʻllanadigan taxminiy jadval boʻyicha ballga oʻtkaziladi (10 ≈ 38, 18 ≈ 51, 28 ≈ 65), rasmiy jadval eʼlon qilinmagan. Umumiy ball toʻrt koʻnikmaning oʻrtachasi.')}</p>`);
    const pts = k => { const x = S[k]; return x.raw ? conv75(x.v, 35) : x.v };
    const draw = () => {
      store.set('calc', S);
      SKL.forEach(([k, , , , rl]) => {
        const x = S[k], mx = x.raw ? 35 : 75, n = app.querySelector(`input[type=number][data-k="${k}"]`), r = app.querySelector(`input[type=range][data-k="${k}"]`);
        n.max = r.max = mx; x.v = Math.max(0, Math.min(mx, +x.v || 0)); if (document.activeElement !== n) n.value = x.v; r.value = x.v;
        if (rl) app.querySelectorAll(`.xseg[data-k="${k}"] button`).forEach(b => b.classList.toggle('on', +b.dataset.m === (x.raw ? 1 : 0)));
        const p = pts(k); q$(`[data-o="${k}"]`).innerHTML = `${x.raw ? `= <b>${p}</b>/75 · ` : ''}${chip(lvOf(p))}`;
      });
      const all = SKL.map(([k]) => pts(k)), o = Math.round(avg(all)), lv = lvOf(o), nx = o < 38 ? 38 : o < 51 ? 51 : o < 65 ? 65 : null;
      q$('#clOut').innerHTML = `<span class="xtag">${I('gauge')} ${T('Overall', 'Umumiy')}</span><div class="row" style="align-items:flex-end;gap:16px;margin-top:8px"><div class="xbig">${o}<small> / 75</small></div>${chip(lv)}</div>${scoreBar(o)}
        ${nx ? `<p>${T(`For ${lvOf(nx)} you need <b>${nx - o}</b> more points on average (<b>${(nx - o) * 4}</b> in total across the four skills).`, `${lvOf(nx)} uchun oʻrtacha yana <b>${nx - o}</b> ball kerak (toʻrt koʻnikma boʻyicha jami <b>${(nx - o) * 4}</b> ball).`)}</p>` : `<p>${T('This is the highest level of the exam. Excellent!', 'Bu imtihonning eng yuqori darajasi. Ajoyib!')}</p>`}
        <table class="tbl">${SKL.map(([k, n], i) => `<tr><td>${n}</td><td><b>${all[i]}</b></td><td>${chip(lvOf(all[i]))}</td></tr>`).join('')}</table>
        <p class="note">${T('Weakest skill', 'Eng zaif koʻnikma')}: <b>${SKL[all.indexOf(Math.min(...all))][1]}</b></p>
        <div class="row"><button class="pri" data-go="predict">${I('trending-up')}${T('Predict from my results', 'Natijalarimdan prognoz')}</button></div>`;
    };
    app.querySelectorAll('input[data-k]').forEach(n => n.oninput = () => { S[n.dataset.k].v = +n.value || 0; draw() });
    app.querySelectorAll('.xseg button').forEach(b => b.onclick = () => { const k = b.closest('.xseg').dataset.k, x = S[k], raw = +b.dataset.m === 1; if (!!x.raw === raw) return; x.v = raw ? Math.round(PTS.reduce((best, p) => Math.abs(conv75(p[0], 35) - x.v) < Math.abs(conv75(best, 35) - x.v) ? p[0] : best, 0)) : conv75(x.v, 35); if (raw) { let b2 = 0; for (let c = 0; c <= 35; c++) if (Math.abs(conv75(c, 35) - x.v) <= Math.abs(conv75(b2, 35) - x.v)) b2 = c; x.v = b2 } x.raw = raw ? 1 : 0; draw() });
    draw();
  };

  /* =====================================================================
     3. Shadowing and dictation (question-bank audio, split into sentences)
     ===================================================================== */
  let AC = null; const ac = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());
  const splitS = txt => String(txt).replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["”’)]*|[^.!?]+$/g).map(s => s.trim()).filter(Boolean);
  const CLIPS = t => [...t.p11.map((x, i) => ['p11_' + (i + 1), 'Part 1.1', x.q, x]), ['p2', 'Part 2', t.p2.qs[0], t.p2], ['p3', 'Part 3', t.p3.topic, t.p3]];
  async function segment(url, n) {
    const ab = await (await fetch(url)).arrayBuffer(), buf = await ac().decodeAudioData(ab);
    const ch = buf.getChannelData(0), sr = buf.sampleRate, fl = Math.round(sr * .02), N = Math.floor(ch.length / fl), E = new Float32Array(N); let mx = 0;
    for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < fl; j++) { const v = ch[i * fl + j]; s += v * v } E[i] = Math.sqrt(s / fl); if (E[i] > mx) mx = E[i] }
    const th = mx * .05, runs = []; let s0 = -1;
    for (let i = 0; i < N; i++) { const sil = E[i] < th; if (sil && s0 < 0) s0 = i; if ((!sil || i === N - 1) && s0 >= 0) { runs.push([s0, i]); s0 = -1 } }
    const a = runs.length && runs[0][0] === 0 ? runs[0][1] : 0, lr = runs.length && runs[runs.length - 1][1] >= N - 2 ? runs[runs.length - 1] : null, z = lr ? lr[0] : N;
    const inner = runs.filter(r => r[0] > a && r[1] < z && r[1] - r[0] >= 5).sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, n - 1).sort((x, y) => x[0] - y[0]);
    let cuts = inner.map(r => (r[0] + r[1]) / 2);
    if (cuts.length < n - 1) cuts = [...Array(n - 1)].map((_, i) => a + (z - a) * (i + 1) / n); // fallback: equal parts
    const B = [a, ...cuts, z].map(f => f * fl / sr);
    return { buf, seg: B.slice(0, -1).map((s, i) => [Math.max(0, s - .08), Math.min(buf.duration, B[i + 1] + .12)]) };
  }
  let SH = null;
  function shStop() { if (SH && SH.src) { try { SH.src.stop() } catch (e) { } SH.src = null } }
  function shPlay(i, rate) {
    shStop(); const [s, e] = i < 0 ? [0, SH.buf.duration] : SH.seg[i], c = ac(); if (c.state === 'suspended') c.resume();
    const src = c.createBufferSource(); src.buffer = SH.buf; src.playbackRate.value = rate || SH.rate; src.connect(c.destination);
    return new Promise(res => { src.onended = () => res(); SH.src = src; src.start(0, s); src.stop(c.currentTime + (e - s) / src.playbackRate.value) });
  }
  RV.shadow = async function (arg) {
    shStop();
    let B; try { B = await bank() } catch (e) { app.innerHTML = `<div class="card"><p>${T('Could not load the materials. Check your internet.', 'Materiallarni yuklab boʻlmadi. Internetni tekshiring.')}</p></div>`; return }
    const done = store.get('shdone', {});
    const [tid, ck, lvl] = String(arg || '').split('|'), t = B.topics.find(x => x.id === tid);
    if (!t) {
      app.innerHTML = page('audio-lines', T('Shadowing and dictation', 'Shadowing va diktant'), T('Listen to native-like answers sentence by sentence, repeat them aloud or write them down.', 'Namuna javoblarni gapma-gap tinglang, ovoz chiqarib takrorlang yoki yozib oling.'), `
       <div class="xgrid" style="margin-bottom:16px"><div class="card"><b>${I('mic')} Shadowing</b><p class="note" style="margin:6px 0 0">${T('Listen to a sentence, then say it the same way: speed, stress and intonation. Compare your voice with the model.', 'Gapni tinglang va xuddi shunday ayting: tezlik, urgʻu va ohang. Ovozingizni namuna bilan solishtiring.')}</p></div>
       <div class="card"><b>${I('pen-line')} ${T('Dictation', 'Diktant')}</b><p class="note" style="margin:6px 0 0">${T('Listen and type what you hear. You see your mistakes and missing words at once.', 'Eshitganingizni yozing. Xatolar va tushib qolgan soʻzlar darhol koʻrinadi.')}</p></div></div>
       <h2>${T('Choose a topic', 'Mavzuni tanlang')}</h2><div class="xtl">${B.topics.map(x => { const n = Object.keys(done).filter(k => k.startsWith(x.id + '|')).length; return `<button class="xtool" data-go="shadow" data-id="${x.id}" style="--c:#14a39a"><span class="ic">${esc(x.icon || '')}</span><span><b>${esc(LANG() === 'uz' ? x.uz : x.en)}</b><small>${T('10 recordings · B2 and C1', '10 ta audio · B2 va C1')}${n ? ` · ${I('check')} ${n}` : ''}</small></span></button>` }).join('')}</div>`, 1);
      return;
    }
    if (!ck) {
      app.innerHTML = page('audio-lines', esc(LANG() === 'uz' ? t.uz : t.en), T('Choose a recording. B2 is easier, C1 is faster and richer.', 'Audioni tanlang. B2 osonroq, C1 tezroq va boyroq.'), `
       <div class="xgrid">${CLIPS(t).map(([k, p, q]) => `<div class="card"><span class="xtag">${p}</span><p style="font-weight:700;margin:6px 0 10px">${esc(q)}</p><div class="row">${['b2', 'c1'].map(l => `<button ${l === 'b2' ? 'class="pri"' : ''} data-go="shadow" data-id="${t.id}|${k}|${l}">${l.toUpperCase()}${done[t.id + '|' + k + '|' + l] ? ' ' + I('check') : ''}</button>`).join('')}</div></div>`).join('')}</div>
       <div class="row" style="margin-top:16px"><button data-go="shadow">${I('chevron-left')}${T('All topics', 'Barcha mavzular')}</button></div>`);
      return;
    }
    const clip = CLIPS(t).find(c => c[0] === ck); if (!clip) return go('shadow', t.id);
    const ans = clip[3][lvl] || clip[3].b2, S = splitS(ans.text), key = t.id + '|' + ck + '|' + lvl;
    app.innerHTML = page('audio-lines', `${clip[1]} · ${lvl.toUpperCase()}`, esc(clip[2]), `<div class="card"><div class="spin" style="margin:10px auto"></div><p class="note" style="text-align:center">${T('Preparing the audio…', 'Audio tayyorlanmoqda…')}</p></div>`);
    let seg; try { seg = await segment(`bank/audio/${t.id}_${ck}_${lvl}.mp3`, S.length) } catch (e) { q$('.card').innerHTML = `<p>${T('Could not load the audio. Check your internet.', 'Audioni yuklab boʻlmadi. Internetni tekshiring.')}</p>`; return }
    if (__curView() !== 'shadow') return;
    SH = Object.assign(seg, { S, i: 0, rate: 1, mode: store.get('shmode', 'sh'), key, my: null, dict: [], with: false });
    shRender(t, clip, lvl);
  };
  function shRender(t, clip, lvl) {
    const S = SH.S, i = SH.i, back = `<button data-go="shadow" data-id="${t.id}">${I('chevron-left')}${T('Recordings', 'Audiolar')}</button>`;
    const top = `<div class="row" style="justify-content:space-between;margin-bottom:12px"><span class="xseg" id="shM"><button data-m="sh" class="${SH.mode === 'sh' ? 'on' : ''}">${I('mic')} Shadowing</button><button data-m="dc" class="${SH.mode === 'dc' ? 'on' : ''}">${I('pen-line')} ${T('Dictation', 'Diktant')}</button></span>
      <span class="xseg" id="shR"><button data-r="1" class="${SH.rate === 1 ? 'on' : ''}">1×</button><button data-r="0.8" class="${SH.rate === .8 ? 'on' : ''}">0.8×</button><button data-r="0.65" class="${SH.rate === .65 ? 'on' : ''}">0.65×</button></span></div>`;
    const nav = `<div class="row" style="justify-content:space-between;margin-top:14px"><button id="shP" ${i ? '' : 'disabled'}>${I('chevron-left')}${T('Back', 'Orqaga')}</button><b>${i + 1} / ${S.length}</b><button class="pri" id="shN">${i < S.length - 1 ? T('Next', 'Keyingisi') + ' ' + I('arrow-right') : T('Finish', 'Tugatish') + ' ' + I('check')}</button></div>`;
    let body;
    if (SH.mode === 'sh') {
      body = `<div class="card">${top}<span class="xtag">${T('Sentence', 'Gap')} ${i + 1}</span><p class="xsent">${esc(S[i])}</p>
        <div class="row"><button class="pri" id="shL">${I('volume-2')}${T('Listen', 'Tinglash')}</button><button id="shRec">${I('mic')}${T('Repeat after it', 'Takrorlash')}</button><button id="shMy" ${SH.my ? '' : 'disabled'}>${I('play')}${T('My voice', 'Mening ovozim')}</button><button id="shCmp" ${SH.my ? '' : 'disabled'}>${I('repeat')}${T('Compare', 'Solishtirish')}</button></div>
        <label class="row" style="gap:8px;margin-top:12px;font-weight:500"><input type="checkbox" id="shW" ${SH.with ? 'checked' : ''} style="width:auto;min-height:0"> ${T('Speak along with the audio (use headphones)', 'Audio bilan birga gapirish (quloqchin bilan)')}</label>
        <p class="note" id="shRes" style="min-height:24px;margin:10px 0 0"></p>${nav}</div>
        <div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between"><b>${T('Whole text', 'Butun matn')}</b><button class="sm" id="shAll">${I('volume-2')}${T('Play all', 'Hammasini tinglash')}</button></div><p class="xtext" style="line-height:1.7;margin:8px 0 0">${S.map((s, k) => `<span data-s="${k}" class="${k === i ? 'on' : k < i ? 'dn' : ''}">${esc(s)}</span>`).join(' ')}</p></div>`;
    } else {
      const r = SH.dict[i];
      body = `<div class="card">${top}<span class="xtag">${T('Sentence', 'Gap')} ${i + 1} · ${S[i].split(/\s+/).length} ${T('words', 'soʻz')}</span>
        <div class="row" style="margin:10px 0"><button class="pri" id="shL">${I('volume-2')}${T('Listen', 'Tinglash')}</button><button id="shL2">${I('volume-2')}${T('Slowly', 'Sekin')}</button></div>
        <textarea id="shT" rows="3" placeholder="${T('Type what you hear…', 'Eshitganingizni yozing…')}" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(r ? r.typed : '')}</textarea>
        <div class="row" style="margin-top:10px"><button class="pri" id="shC">${I('check')}${T('Check', 'Tekshirish')}</button></div>
        <div id="shRes" class="xdiff" style="margin-top:12px">${r ? dictHTML(r) : ''}</div>${nav}</div>`;
    }
    app.innerHTML = page('audio-lines', `${clip[1]} · ${lvl.toUpperCase()}`, esc(clip[2]), body + `<div class="row" style="margin-top:14px">${back}</div>`);
    app.querySelectorAll('#shM button').forEach(b => b.onclick = () => { shStop(); SH.mode = b.dataset.m; store.set('shmode', SH.mode); shRender(t, clip, lvl) });
    app.querySelectorAll('#shR button').forEach(b => b.onclick = () => { SH.rate = +b.dataset.r; app.querySelectorAll('#shR button').forEach(x => x.classList.toggle('on', x === b)) });
    const P = q$('#shP'), N = q$('#shN');
    P.onclick = () => { shStop(); SH.i--; SH.my = null; shRender(t, clip, lvl) };
    N.onclick = () => { shStop(); if (SH.i < S.length - 1) { SH.i++; SH.my = null; shRender(t, clip, lvl); return } shFinish(t, clip, lvl) };
    q$('#shL').onclick = () => shPlay(i);
    if (SH.mode === 'dc') {
      q$('#shL2').onclick = () => shPlay(i, .7);
      const ta = q$('#shT'); setTimeout(() => ta.focus(), 50);
      ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); q$('#shC').click() } };
      q$('#shC').onclick = () => { const r = diff(S[i], ta.value); r.typed = ta.value; SH.dict[i] = r; q$('#shRes').innerHTML = dictHTML(r) };
      setTimeout(() => shPlay(i), 300);
      return;
    }
    q$('#shW').onchange = e => SH.with = e.target.checked;
    app.querySelectorAll('.xtext [data-s]').forEach(s => s.onclick = () => { shStop(); SH.i = +s.dataset.s; SH.my = null; shRender(t, clip, lvl) });
    q$('#shAll').onclick = () => shPlay(-1);
    q$('#shMy').onclick = () => SH.my && new Audio(URL.createObjectURL(SH.my)).play();
    q$('#shCmp').onclick = async () => { await shPlay(i); await new Promise(r => setTimeout(r, 300)); if (SH.my) new Audio(URL.createObjectURL(SH.my)).play() };
    q$('#shRec').onclick = async () => {
      const btn = q$('#shRec'), res = q$('#shRes'), [s, e] = SH.seg[i], len = (e - s) / SH.rate; btn.disabled = true;
      if (!SH.with) { res.textContent = T('Listen…', 'Tinglang…'); await shPlay(i) }
      let rec; try { rec = await recStart() } catch (er) { res.textContent = micErr(er); btn.disabled = false; return }
      let heard = ''; const SRc = window.SpeechRecognition || window.webkitSpeechRecognition; let sr = null;
      if (SRc) { try { sr = new SRc(); sr.lang = 'en-GB'; sr.interimResults = false; sr.continuous = true; sr.onresult = ev => { heard = [...ev.results].map(x => x[0].transcript).join(' ') }; sr.start() } catch (er) { sr = null } }
      res.innerHTML = `${I('mic', 't-bad')} <b>${T('Say it now…', 'Endi ayting…')}</b>`;
      if (SH.with) shPlay(i);
      await new Promise(r => setTimeout(r, len * 1000 * (SH.with ? 1 : 1.5) + 1400));
      SH.my = await rec.stop(); if (sr) { try { sr.stop() } catch (er) { } await new Promise(r => setTimeout(r, 700)) }
      if (!q$('#shRec')) return;
      q$('#shMy').disabled = q$('#shCmp').disabled = false; btn.disabled = false;
      if (heard) { const d = diff(S[i], heard); res.innerHTML = `${T('Match', 'Mos kelish')}: <b>${d.pct}%</b> · <span class="xdiff">${d.ref.map(w => `<span class="${w.ok ? 'ok' : 'miss'}">${esc(w.w)}</span>`).join(' ')}</span>` }
      else res.textContent = T('Recorded. Press "My voice" or "Compare".', 'Yozib olindi. "Mening ovozim" yoki "Solishtirish" ni bosing.');
    };
    setTimeout(() => shPlay(i), 250);
  }
  /* word diff (longest common subsequence) */
  const norm = s => String(s).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean);
  function diff(ref, typed) {
    const R = String(ref).split(/\s+/).filter(Boolean), A = R.map(w => norm(w).join(' ')), B = norm(typed), n = A.length, m = B.length;
    const L = [...Array(n + 1)].map(() => new Int16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = [], refR = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) { out.push({ t: 'ok', w: R[i] }); refR.push({ w: R[i], ok: 1 }); i++; j++ }
      else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { out.push({ t: 'bad', w: B[j] }); j++ }
      else { out.push({ t: 'miss', w: R[i] }); refR.push({ w: R[i], ok: 0 }); i++ }
    }
    const ok = refR.filter(x => x.ok).length;
    return { out, ref: refR, pct: n ? Math.round(ok / n * 100) : 0 };
  }
  const dictHTML = r => `<p style="font-size:18px;line-height:1.7;margin:0">${r.out.map(x => `<span class="${x.t}">${esc(x.w)}</span>`).join(' ')}</p><p style="margin:8px 0 0"><b>${r.pct}%</b> · <span class="ok">${T('correct', 'toʻgʻri')}</span> · <span class="miss">${T('missing', 'tushib qolgan')}</span> · <span class="bad">${T('wrong / extra', 'xato / ortiqcha')}</span></p>`;
  function shFinish(t, clip, lvl) {
    const done = store.get('shdone', {}), D = SH.dict.filter(Boolean), pct = D.length ? Math.round(avg(D.map(x => x.pct))) : null;
    done[SH.key] = { at: Date.now(), m: SH.mode, pct }; store.set('shdone', done); if (window.exPts) exPts(SH.mode === 'dc' ? 'dictation' : 'shadow', SH.key, SH.mode === 'dc' ? Math.max(3, Math.round((pct || 0) / 10)) : 5);
    if (window.prepCelebrate) prepCelebrate(pct == null ? 1 : pct / 100, SH.mode === 'dc' ? T('Dictation', 'Diktant') + (pct != null ? ` · ${pct}%` : '') : 'Shadowing');
    app.innerHTML = page('audio-lines', T('Well done!', 'Barakalla!'), esc(clip[2]), `<div class="card">${SH.mode === 'dc' && pct != null ? `<div class="xbig">${pct}%<small> ${T('correct words', 'toʻgʻri soʻz')}</small></div>` : `<p style="font-size:18px">${T('You shadowed every sentence. Do it once more at full speed, then try the C1 version.', 'Hamma gaplarni takrorladingiz. Yana bir marta toʻliq tezlikda bajaring, keyin C1 variantini sinab koʻring.')}</p>`}
      <div class="row" style="margin-top:12px"><button class="pri" data-go="shadow" data-id="${t.id}|${clip[0]}|${lvl}">${I('rotate-ccw')}${T('Again', 'Qayta')}</button>${lvl === 'b2' ? `<button data-go="shadow" data-id="${t.id}|${clip[0]}|c1">C1 ${I('arrow-right')}</button>` : ''}<button data-go="shadow" data-id="${t.id}">${T('Other recordings', 'Boshqa audiolar')}</button></div></div>`);
  }

  /* =====================================================================
     4. Score prediction (student_report)
     ===================================================================== */
  const LV2S = { C1: 68, B2: 57, B1: 44, 'below B1': 30 };
  function skillRL(arr) {
    arr = arr || []; const mk = arr.filter(a => a.n >= 30);
    if (mk.length) { const last = mk.slice(-3); return { v: Math.round(avg(last.map(a => conv75(a.c, a.n)))), n: mk.length, src: 'mock', series: mk.map(a => [+new Date(a.at), conv75(a.c, a.n)]) } }
    const pt = arr.slice(-10); if (pt.length) { const c = pt.reduce((s, a) => s + a.c, 0), n = pt.reduce((s, a) => s + a.n, 0); return { v: conv75(c, n), n: pt.length, src: 'part' } }
    return null;
  }
  function predict(rep) {
    const K = {};
    K.l = skillRL(rep.listening); K.r = skillRL(rep.reading);
    const W = rep.writing || [], wm = W.filter(x => x.sc != null);
    if (wm.length) K.w = { v: Math.round(avg(wm.slice(-2).map(x => +x.sc))), n: wm.length, src: 'mock' };
    else { const L = []; W.slice(-3).forEach(x => Object.values(x.lv || {}).forEach(l => LV2S[l] && L.push(LV2S[l]))); if (L.length) K.w = { v: Math.round(avg(L)), n: W.length, src: 'task' } }
    const S = (rep.speaking || []).map(x => x.s75 != null ? +x.s75 : LV2S[x.level]).filter(x => x != null);
    if (S.length) K.s = { v: Math.round(avg(S.slice(-2))), n: S.length, src: 'mock' };
    const have = SKL.filter(([k]) => K[k]), o = have.length ? Math.round(avg(have.map(([k]) => K[k].v))) : null;
    // pace: Listening / Reading mocks over time, projected to the exam date
    let exam = rep.goal && rep.goal.exam ? new Date(rep.goal.exam) : null; if (exam && (isNaN(exam) || exam < Date.now())) exam = null;
    let proj = null;
    if (exam && o != null) {
      const days = (exam - Date.now()) / 864e5, P = {};
      have.forEach(([k]) => { let v = K[k].v; const s = K[k].series; if (s && s.length >= 3) { const xs = s.map(p => p[0] / 864e5), ys = s.map(p => p[1]), mx = avg(xs), my = avg(ys); const sl = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / (xs.reduce((a, x) => a + (x - mx) ** 2, 0) || 1); v = Math.max(0, Math.min(75, v + Math.max(-5, Math.min(10, sl * days)))) } P[k] = v });
      proj = { at: exam, v: Math.round(avg(Object.values(P))) };
    }
    return { K, o, n: have.length, proj, weak: have.length ? have.reduce((a, b) => K[a[0]].v <= K[b[0]].v ? a : b) : null };
  }
  const SRC = () => ({ mock: T('from full mocks', 'toʻliq mocklardan'), part: T('from parts (rough)', 'partlardan (taxminiy)'), task: T('from task feedback (rough)', 'topshiriq feedbackidan (taxminiy)') });
  const GO = { l: 'listening', r: 'reading', w: 'writing', s: 'pmock' };
  function predHTML(p, forParent) {
    if (p.o == null) return `<div class="card"><p style="margin:0">${forParent ? T('There are no test results yet.', 'Hali test natijalari yoʻq.') : T('No results yet. Take a Reading or Listening test and come back.', 'Hali natija yoʻq. Reading yoki Listening test ishlang va qayting.')}</p>${forParent ? '' : `<div class="row" style="margin-top:12px"><button class="pri" data-go="reading">Reading</button><button data-go="listening">Listening</button></div>`}</div>`;
    const r = p.n === 4 ? 4 : 6, lo = Math.max(0, p.o - r), hi = Math.min(75, p.o + r);
    return `<div class="card"><span class="xtag">${I('trending-up')} ${T('Predicted exam score', 'Taxminiy imtihon bali')}</span>
      <div class="row" style="align-items:flex-end;gap:16px;margin-top:8px"><div class="xbig">${p.o}<small> / 75</small></div>${chip(lvOf(p.o))}<span class="note">${T('likely range', 'ehtimoliy oraliq')} ${lo}–${hi}</span></div>${scoreBar(p.o)}
      <p class="note" style="margin:0">${T(`Based on ${p.n} of 4 skills.`, `4 ta koʻnikmadan ${p.n} tasi boʻyicha.`)}${p.n < 4 ? ' ' + T('Results in every skill make the prediction more accurate.', 'Har bir koʻnikmadan natija boʻlsa, prognoz aniqroq boʻladi.') : ''}</p>
      ${p.proj ? `<p style="margin:10px 0 0">${I('calendar-days')} ${T(`At this pace, on the exam day (${fmtD(p.proj.at)}): about <b>${p.proj.v}</b>`, `Shu surʼatda imtihon kuni (${fmtD(p.proj.at)}): taxminan <b>${p.proj.v}</b>`)} ${chip(lvOf(p.proj.v))}</p>` : ''}</div>
      <div class="xgrid" style="margin-top:14px">${SKL.map(([k, n, ic, c]) => { const x = p.K[k]; return `<div class="card xsk" style="--c:${c}"><span class="ic">${I(ic)}</span><b>${n}</b>${x ? `<span><b style="font-size:22px">${x.v}</b> <span class="note">/75</span> ${chip(lvOf(x.v))}<br><small class="note">${SRC()[x.src]} · ${x.n}</small></span>` : `<span class="note">${T('No results yet', 'Hali natija yoʻq')}${forParent ? '' : ` · <a href="#" data-go="${GO[k]}">${T('take a test', 'test ishlash')}</a>`}</span>`}</div>` }).join('')}</div>
      ${p.weak ? `<div class="card" style="margin-top:14px"><b>${I('target')} ${T('Focus', 'Eʼtibor bering')}: ${p.weak[1]}</b><p class="note" style="margin:6px 0 0">${T('Raising your weakest skill raises the overall score fastest.', 'Eng zaif koʻnikmani koʻtarish umumiy ballni eng tez oshiradi.')}</p>${forParent ? '' : `<div class="row" style="margin-top:10px"><button class="pri" data-go="${GO[p.weak[0]]}">${p.weak[1]} ${I('arrow-right')}</button></div>`}</div>` : ''}`;
  }
  const needLogin = (icon, title, text) => page(icon, title, text, `<div class="card"><p style="margin:0 0 12px">${T('Log in to use this. It is free.', 'Buning uchun kiring. Bu bepul.')}</p><button class="pri" data-go="account">${I('log-in')}${T('Log in', 'Kirish')}</button></div>`);
  RV.predict = async function () {
    const me = ME();
    if (!me) { app.innerHTML = needLogin('trending-up', T('Score prediction', 'Ball prognozi'), T('Your likely exam score from your test results.', 'Test natijalaringizdan taxminiy imtihon balingiz.')); return }
    app.innerHTML = skel(3);
    let rep; try { rep = await rpc('student_report', { p_sid: me.sid, p_pin: me.pin }) } catch (e) { app.innerHTML = `<div class="card"><p>${/function|schema/i.test(e.message) ? T('This feature is being set up. Try again later.', 'Bu imkoniyat sozlanmoqda. Keyinroq urinib koʻring.') : esc(e.message)}</p></div>`; return }
    if (__curView() !== 'predict') return;
    app.innerHTML = page('trending-up', T('Score prediction', 'Ball prognozi'), T('Your likely exam score from your results on CEFRprep.', 'CEFRprep dagi natijalaringizdan taxminiy imtihon balingiz.'), predHTML(predict(rep)) + `<div class="row" style="margin-top:14px"><button data-go="calc">${I('calculator')}${T('Score calculator', 'Ball kalkulyatori')}</button></div><p class="note">${T('A prediction, not a promise: it uses your latest results and the approximate 0–75 bands.', 'Bu vaʼda emas, prognoz: oxirgi natijalaringiz va taxminiy 0–75 jadvalidan foydalanadi.')}</p>`);
  };

  /* =====================================================================
     5. AI tutor (Premium)
     ===================================================================== */
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
    .split(/\n/).reduce((a, l) => { const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/); if (m) { if (!a.ul) { a.h += '<ul>'; a.ul = 1 } a.h += `<li>${m[1]}</li>` } else { if (a.ul) { a.h += '</ul>'; a.ul = 0 } a.h += l.trim() ? `<p style="margin:4px 0">${l}</p>` : '' } return a }, { h: '', ul: 0 });
  const mdH = s => { const r = md(s); return r.h + (r.ul ? '</ul>' : '') };
  RV.tutor = async function () {
    const me = ME(), title = T('AI tutor', 'AI tutor'), sub = T('Ask about grammar, words, exam tasks or send your text for a check. Answers in your language.', 'Grammatika, soʻzlar, imtihon topshiriqlari haqida soʻrang yoki matningizni tekshirtiring. Javob oʻz tilingizda.');
    if (!me) { app.innerHTML = needLogin('bot', title, sub); return }
    app.innerHTML = skel(3);
    let prem = false; try { prem = !!(await pmState()) } catch (e) { }
    if (__curView() !== 'tutor') return;
    if (!prem) { app.innerHTML = window.pmLockHTML ? pmLockHTML(title, sub) : page('bot', title, sub, `<div class="card"><button class="pri" data-go="premium">Premium</button></div>`); return }
    const H = store.get('tutor', []);
    const QS = [T('Explain Present Perfect vs Past Simple with examples', 'Present Perfect va Past Simple farqini misollar bilan tushuntiring'), T('How do I plan a Part 3 (for and against) answer?', 'Part 3 (for/against) javobini qanday rejalashtiraman?'), T('Give me 10 linking words for Writing Part 2', 'Writing Part 2 uchun 10 ta bogʻlovchi soʻz bering'), T('How do I start and end a formal email (Task 1.2)?', 'Rasmiy xatni (Task 1.2) qanday boshlash va tugatish kerak?'), T('Check my sentence: ', 'Gapimni tekshiring: ')];
    app.innerHTML = page('bot', title, sub, `<div class="card"><div class="xchat" id="tuC"></div>
      <div class="xchips" id="tuQ" style="margin-top:10px">${QS.map(q => `<button type="button">${esc(q)}</button>`).join('')}</div>
      <div class="xsend"><textarea id="tuT" placeholder="${T('Write your question…', 'Savolingizni yozing…')}" maxlength="2000"></textarea><button class="pri" id="tuS" aria-label="${T('Send', 'Yuborish')}">${I('send')}</button></div>
      <div class="row" style="justify-content:space-between;margin-top:8px"><span class="note" id="tuL"></span><button class="sm" id="tuX">${I('rotate-ccw')}${T('New chat', 'Yangi suhbat')}</button></div></div>`);
    const C = q$('#tuC'), ta = q$('#tuT');
    const draw = () => { C.innerHTML = H.length ? H.map(m => `<div class="xmsg ${m.r}">${m.r === 'a' ? mdH(m.t) : esc(m.t).replace(/\n/g, '<br>')}</div>`).join('') : `<div class="xmsg a">${T('Hello! I am your English tutor. What shall we work on today?', 'Salom! Men ingliz tili tutoringizman. Bugun nima ustida ishlaymiz?')}</div>`; C.scrollTop = C.scrollHeight };
    draw();
    const left = n => { const l = q$('#tuL'); if (l) l.textContent = n != null ? T(`Questions left today: ${n}`, `Bugun qolgan savollar: ${n}`) : '' };
    rpc('tutor_left', { p_sid: me.sid, p_pin: me.pin }).then(r => left(r && r.left)).catch(() => { });
    let busy = false;
    const send = async () => {
      const t = ta.value.trim(); if (!t || busy) return; busy = true; ta.value = ''; H.push({ r: 'u', t }); draw();
      C.insertAdjacentHTML('beforeend', `<div class="xmsg a" id="tuW"><span class="spin" style="width:18px;height:18px;display:inline-block;vertical-align:middle"></span></div>`); C.scrollTop = C.scrollHeight;
      const ctx = [store.get('plv', null) ? 'last Writing level ' + store.get('plv', null) : ''].filter(Boolean).join('; ');
      const d = await fnPost({ tutor: { sid: me.sid, pin: me.pin, lang: LANG(), msgs: H.slice(-10), ctx } });
      busy = false; if (!q$('#tuC')) return;
      if (d.a) { H.push({ r: 'a', t: d.a }); store.set('tutor', H.slice(-40)); left(d.left) }
      else { H.pop(); ta.value = t; store.set('tutor', H.slice(-40)) }
      draw();
      if (!d.a) C.insertAdjacentHTML('beforeend', `<div class="xmsg a">${{ limit: T('Today\'s questions are used up. Come back tomorrow!', 'Bugungi savollar tugadi. Ertaga qayting!'), premium: T('The tutor is a Premium feature.', 'Tutor Premium imkoniyati.'), login: T('Please log in again.', 'Iltimos, qaytadan kiring.'), net: T('No internet connection.', 'Internet aloqasi yoʻq.') }[d.error] || T('The tutor is busy right now. Try again in a minute.', 'Tutor hozir band. Bir daqiqadan keyin qayta urinib koʻring.')}</div>`);
    };
    q$('#tuS').onclick = send;
    ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } };
    q$('#tuQ').onclick = e => { const b = e.target.closest('button'); if (!b) return; ta.value = b.textContent; ta.focus(); if (!/: $/.test(b.textContent)) send() };
    q$('#tuX').onclick = () => { H.length = 0; store.set('tutor', []); draw() };
  };

  /* =====================================================================
     6. Entry points on the landing page and the dashboard
     ===================================================================== */
  const TOOLS = () => [
    ['today', 'zap', '#16a06a', T('Today\'s 20 minutes', 'Bugungi 20 daqiqa'), T('Mistakes, weak part, words: one button', 'Xatolar, zaif part, soʻzlar: bitta tugma')],
    ['map', 'map', '#e5484d', T('Level map', 'Daraja xaritasi'), T('Where you lose the most points', 'Eng koʻp ball qayerda ketayotgani')],
    ['mistakes', 'notebook-pen', '#d97706', T('Mistake book', 'Xato daftari'), T('Your mistakes come back until you fix them', 'Xatolar tuzatilguncha qaytib keladi')],
    ['level', 'flag', '#0f2a4a', T('Level test', 'Daraja testi'), T('20 minutes · estimated 0–75 score', '20 daqiqa · taxminiy 0–75 ball')],
    ['predict', 'trending-up', '#0f8a5f', T('Score prediction', 'Ball prognozi'), T('Your likely exam score from your results', 'Natijalaringizdan taxminiy imtihon bali')],
    ['shadow', 'audio-lines', '#14a39a', T('Shadowing and dictation', 'Shadowing va diktant'), T('Repeat or write model answers sentence by sentence', 'Namuna javoblarni gapma-gap takrorlang yoki yozing')],
    ['tutor', 'bot', '#7c3aed', T('AI tutor', 'AI tutor'), T('Ask anything about English and the exam', 'Ingliz tili va imtihon haqida istalgan savol'), 1],
    ['calc', 'calculator', '#2f6fd6', T('Score calculator', 'Ball kalkulyatori'), T('0–75 points to B1, B2, C1', '0–75 ball → B1, B2, C1')],
    ['demo', 'mic', '#9b4fc4', T('Free Speaking demo', 'Bepul Speaking demo'), T('Your level in 15 seconds', '15 soniyada darajangiz')],
  ];
  const toolBtn = ([g, ic, c, n, s, pm]) => `<button class="xtool rv" data-go="${g}" style="--c:${c}"><span class="ic">${I(ic)}</span><span><b>${n}${pm ? '<span class="xb">Premium</span>' : ''}</b><small>${s}</small></span></button>`;
  window.prepTools = () => TOOLS();
  window.prepExtra = function (where) {
    if (where === 'landing') {
      const h = app.querySelector('.ph'); if (!h || app.querySelector('#xDemo')) return;
      h.insertAdjacentHTML('afterend', `<section class="ls" id="xDemo"><div class="card xdemo"><div><span class="xtag">${I('zap')} ${T('Instant demo', 'Tezkor demo')}</span><h2 style="margin:8px 0">${T('Find out your level without signing up', 'Roʻyxatdan oʻtmasdan darajangizni biling')}</h2><p class="note" style="font-size:16px">${T('Answer one Speaking question for 15 seconds and get your estimated level with tips. Free.', 'Bitta Speaking savoliga 15 soniya javob bering va maslahatlar bilan taxminiy darajangizni oling. Bepul.')}</p>
        <div class="row"><button class="pri big" data-go="demo">${I('mic')}${T('Try the free demo', 'Bepul demoni sinash')}</button><button class="big" data-go="calc">${I('calculator')}${T('Score calculator', 'Ball kalkulyatori')}</button></div></div>
        <div class="qbox"><span class="xtag">${I('audio-lines')} Part 1</span><p class="xq">"Tell me about your hometown. What do you like most about living there?"</p><p class="note" style="margin:0">${I('timer')} 15 ${T('seconds', 'soniya')} · ${I('shield-check')} ${T('no sign-up', 'roʻyxatdan oʻtmasdan')}</p></div></div></section>`);
    }
    if (where === 'dashboard') {
      const g = app.querySelector('#pdEnd') || app.querySelector('.pdg'); if (!g || app.querySelector('#xTools')) return;
      g.insertAdjacentHTML(g.id === 'pdEnd' ? 'beforebegin' : 'afterend', `<section class="hub hgrp" id="xTools"><div class="hh"><div><h2><span class="hgi">${I('zap')}</span>${T('Tools', 'Vositalar')}</h2><p>${T('Prediction, shadowing, AI tutor and more.', 'Prognoz, shadowing, AI tutor va boshqalar.')}</p></div></div><div class="xtl">${TOOLS().filter(t => !['demo', 'today', 'map', 'mistakes', 'level'].includes(t[0])).map(toolBtn).join('')}</div></section>`);
    }
  };
})();
