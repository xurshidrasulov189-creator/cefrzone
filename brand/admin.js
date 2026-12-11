/* CEFRprep — admin statistics dashboard (view 'stats'), visit tracking and error reporting.
   Needs online-results/admin_dashboard.sql. Uses main-script globals at call time: app, T, esc, rpc, ME, store, go, isT, isAdm, tpw, cloudOn, skel, anim. */
(function () {
  const PREP = () => (window.SITE || 'prep') === 'prep';
  const ok = () => PREP() && typeof cloudOn === 'function' && cloudOn();

  /* ---------- device id + where the visitor came from ---------- */
  function dev() {
    let d = null; try { d = localStorage.getItem('czm_dev') } catch (e) { }
    if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '').slice(0, 24); try { localStorage.setItem('czm_dev', d) } catch (e) { } }
    return d;
  }
  function source() {
    let s = null; try { s = localStorage.getItem('czm_src') } catch (e) { }
    const q = new URLSearchParams(location.search), u = (q.get('utm_source') || q.get('src') || q.get('ref') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
    if (u) s = u;
    else if (!s) {
      const r = (document.referrer || '').toLowerCase();
      s = !r || r.includes(location.host) ? 'direct' : /instagram|ig\.me/.test(r) ? 'instagram' : /t\.me|telegram/.test(r) ? 'telegram' : /google\./.test(r) ? 'google' : /yandex/.test(r) ? 'yandex' : /facebook|fb\./.test(r) ? 'facebook' : /youtube/.test(r) ? 'youtube' : 'other';
    }
    try { localStorage.setItem('czm_src', s) } catch (e) { }
    return s;
  }
  const mob = () => matchMedia('(max-width: 760px)').matches || /Mobi|Android|iPhone/i.test(navigator.userAgent);
  const curV = () => { try { return window.__curView ? window.__curView() : '' } catch (e) { return '' } };

  /* ---------- visits: on open, on every new page, and every 5 min while the tab is visible ---------- */
  let lastV = '', lastAt = 0, sentV = {}, SRC = null;
  function track(force) {
    if (!ok() || (typeof isT === 'function' && isT())) return;
    const v = curV() || 'home', now = Date.now();
    if (!force && v === lastV && now - lastAt < 290e3) return;
    if (!force && v !== lastV && sentV[v] && now - sentV[v] < 600e3 && now - lastAt < 290e3) { lastV = v; return }
    lastV = v; lastAt = now; sentV[v] = now;
    const me = typeof ME === 'function' ? ME() : null;
    rpc('track', { p_dev: dev(), p_view: v, p_src: SRC || (SRC = source()), p_mob: mob(), p_sid: me && me.sid || null }).catch(() => { });
  }
  window.addEventListener('load', () => {
    SRC = source();
    setTimeout(() => track(true), 2500);
    setInterval(() => { if (document.visibilityState === 'visible') track(false) }, 15e3);
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') track(false) });

  /* ---------- errors seen on students' devices ---------- */
  let errN = 0; const errSeen = new Set();
  function report(msg, src) {
    msg = String(msg || '').slice(0, 300);
    if (!ok() || errN >= 5 || !msg || errSeen.has(msg)) return;
    if (/^Script error\.?$|ResizeObserver|extension:\/\/|AbortError|play\(\) (request|failed)|NotAllowedError|Load failed|Failed to fetch|NetworkError|The user aborted/i.test(msg + ' ' + (src || ''))) return;
    errSeen.add(msg); errN++;
    rpc('err_report', { p_dev: dev(), p_view: curV(), p_msg: msg, p_src: String(src || '').slice(0, 200), p_ua: navigator.userAgent.slice(0, 200) }).catch(() => { });
  }
  window.addEventListener('error', e => { if (e && e.message) report(e.message, (e.filename || '').replace(location.origin, '') + ':' + (e.lineno || 0)) });
  window.addEventListener('unhandledrejection', e => { const r = e && e.reason; report(r && (r.message || String(r)), r && r.stack ? String(r.stack).split('\n')[1] : '') });

  /* ---------- dashboard ---------- */
  const css = `
.ad{max-width:1180px;margin:0 auto}.ad h1{margin:0}.ad h2{margin:26px 0 10px;font-size:20px}
.ad .top{display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:space-between}
.ad .seg{display:inline-flex;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--card)}.ad .seg button{border:0;border-radius:0;min-height:38px;padding:6px 14px;background:transparent;box-shadow:none}.ad .seg button.on{background:var(--ink);color:var(--card)}
.ad .kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:16px}@media(max-width:900px){.ad .kp{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ad .k{padding:16px 18px;border-radius:16px;background:var(--card);border:1px solid var(--line);text-align:left;display:block;width:100%}
.ad .k .l{font-size:13px;color:var(--mut);font-weight:600}.ad .k .v{font-size:30px;font-weight:800;line-height:1.15;margin-top:4px;font-variant-numeric:tabular-nums}.ad .k .s{font-size:13px;color:var(--mut);margin-top:4px}
.ad .dl{font-size:12px;font-weight:700;padding:1px 6px;border-radius:6px;margin-left:6px;vertical-align:middle}.ad .dl.up{background:var(--mint-s,#e2f8ee);color:var(--mint-d,#16a06a)}.ad .dl.dn{background:#fde8e8;color:#c2353a}
.ad .live{display:inline-block;flex:none;width:9px;height:9px;min-height:0;min-width:0;padding:0;vertical-align:1px;border-radius:50%;background:#16a06a;margin-right:6px;box-shadow:0 0 0 4px rgba(22,160,106,.18)}
.ad .g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}@media(max-width:900px){.ad .g2{grid-template-columns:1fr}}
.ad .card{margin:0}.ad .ch{position:relative}.ad svg{display:block;width:100%;height:auto;overflow:visible}
.ad .tip{position:absolute;pointer-events:none;background:var(--ink);color:var(--card);font-size:13px;padding:6px 10px;border-radius:8px;white-space:nowrap;transform:translate(-50%,-110%);display:none;z-index:2}
.ad .lg{display:flex;gap:16px;font-size:13px;color:var(--mut);margin-bottom:6px;flex-wrap:wrap}.ad .lg i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}
.ad .hb{display:grid;grid-template-columns:minmax(90px,150px) 1fr auto;gap:8px 10px;align-items:center;font-size:14px}.ad .hb .b{height:12px;border-radius:0 4px 4px 0;background:var(--s1);min-width:2px}.ad .hb .n{font-variant-numeric:tabular-nums;font-weight:700;text-align:right}
.ad table{width:100%;border-collapse:collapse;font-size:14px}.ad td,.ad th{padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}.ad th{font-size:12px;color:var(--mut);font-weight:600}
.ad .pl{display:inline-block;font-size:11px;font-weight:700;padding:1px 6px;border-radius:6px;background:var(--soft);margin-left:4px}
.ad .hm{display:grid;grid-template-columns:28px repeat(24,minmax(0,1fr));gap:2px;font-size:10px;color:var(--mut)}.ad .hm div{height:16px;border-radius:3px}.ad .hm .x{text-align:center;height:auto}
.ad .note2{font-size:13px;color:var(--mut)}
.ad{--s1:#2f6fd6;--s2:#16a06a}html[data-pt=dark] .ad{--s1:#5b9cf0;--s2:#22b073}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const fmt = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const som = n => fmt(n) + ' soʻm';
  const dt = s => { if (!s) return '—'; const x = new Date(new Date(s).getTime() + 5 * 3600e3), z = n => String(n).padStart(2, '0'); return `${z(x.getUTCDate())}.${z(x.getUTCMonth() + 1)} ${z(x.getUTCHours())}:${z(x.getUTCMinutes())}` };  // Tashkent = UTC+5, no DST
  const ago = s => { if (!s) return '—'; const m = Math.round((Date.now() - new Date(s)) / 60e3); return m < 1 ? T('now', 'hozir') : m < 60 ? m + ' ' + T('min ago', 'daq oldin') : m < 1440 ? Math.round(m / 60) + ' ' + T('h ago', 'soat oldin') : Math.round(m / 1440) + ' ' + T('d ago', 'kun oldin') };
  const delta = (a, b) => { if (!b) return ''; const p = Math.round((a - b) / b * 100); return p ? `<span class="dl ${p > 0 ? 'up' : 'dn'}">${p > 0 ? '+' : ''}${p}%</span>` : '' };
  const tg = ph => ph ? `<a href="https://t.me/+${esc(ph)}" target="_blank" rel="noopener">+${esc(ph)}</a>` : '';
  const PAGES = { home: 'Bosh sahifa', reading: 'Reading', rtest: 'Reading test', rpart: 'Reading part', listening: 'Listening', ltest: 'Listening test', lpart: 'Listening part', writing: 'Writing', wtest: 'Writing test', wtask: 'Writing task', learn: 'Speaking', topic: 'Speaking mavzu', vocab: 'Iboralar', articles: 'Maqolalar', article: 'Maqola', podcasts: 'Podkastlar', pod: 'Podkast', grammar: 'Grammatika', gram: 'Grammatika dars', premium: 'Premium', rprem: 'Premium olish', account: 'Profil', plan: 'Mening rejam', leaders: 'Reyting', tests: 'Barcha boʻlimlar', demo: 'Demo', calc: 'Kalkulyator', shadow: 'Shadowing', predict: 'Prognoz', tutor: 'AI tutor', today: 'Bugungi 20 daqiqa', map: 'Daraja xaritasi', mistakes: 'Xato daftari', level: 'Daraja testi', welcome: 'Tanishuv', pmock: 'Premium mock', goal: 'Reja anketasi', month: 'Oylik reja' };
  const SEC = () => [['reading', 'Reading'], ['listening', 'Listening'], ['writing', 'Writing'], ['speaking', T('Speaking practice', 'Speaking mashq')], ['mock', 'Speaking mock'], ['cards', T('Word cards', 'Soʻz kartalari')], ['tutor', 'AI tutor']];
  const SRCN = () => ({ direct: T('Direct / link', 'Toʻgʻridan-toʻgʻri'), instagram: 'Instagram', telegram: 'Telegram', google: 'Google', yandex: 'Yandex', facebook: 'Facebook', youtube: 'YouTube', other: T('Other sites', 'Boshqa saytlar') });

  function hbars(rows, color) {
    const max = Math.max(1, ...rows.map(r => r[1]));
    return `<div class="hb">${rows.map(([l, n, sub]) => `<span>${esc(l)}</span><div><div class="b" style="width:${Math.max(1, n / max * 100)}%;${color ? 'background:' + color : ''}"></div></div><span class="n">${fmt(n)}${sub ? ` <span class="note2" style="font-weight:400">${sub}</span>` : ''}</span>`).join('')}</div>`;
  }

  const adW = () => matchMedia('(max-width: 760px)').matches ? 440 : 760;
  function lineChart(D) {
    const W = adW(), H = adW() < 600 ? 260 : 240, L = 36, R = 92, Tp = 12, B = 26, w = W - L - R, h = H - Tp - B, n = D.length;
    const max = Math.max(4, ...D.map(d => Math.max(d.v, d.a)));
    const nice = (() => { const s = Math.pow(10, Math.floor(Math.log10(max))), m = max / s; return (m <= 2 ? 2 : m <= 5 ? 5 : 10) * s })();
    const x = i => L + (n <= 1 ? w / 2 : i / (n - 1) * w), y = v => Tp + h - v / nice * h;
    const path = k => D.map((d, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[k]).toFixed(1)).join('');
    const grid = [0, .25, .5, .75, 1].map(f => `<line x1="${L}" x2="${L + w}" y1="${y(nice * f)}" y2="${y(nice * f)}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${y(nice * f) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${fmt(nice * f)}</text>`).join('');
    const step = Math.ceil(n / 8), lab = D.map((d, i) => (i % step === 0 && n - 1 - i >= step / 2) || i === n - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--mut)">${d.d.slice(8, 10)}.${d.d.slice(5, 7)}</text>` : '').join('');
    const last = D[n - 1] || { v: 0, a: 0 }, ly1 = y(last.v), ly2 = y(last.a), sep = Math.abs(ly1 - ly2) < 14 ? (ly1 < ly2 ? -7 : 7) : 0;
    return `<div class="lg"><span><i style="background:var(--s1)"></i>${T('Visitors (devices)', 'Tashrif buyuruvchilar (qurilma)')}</span><span><i style="background:var(--s2)"></i>${T('Active students', 'Faol oʻquvchilar')}</span></div>
     <div class="ch" id="adLine"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Daily visitors and active students', 'Kunlik tashriflar va faol oʻquvchilar')}">${grid}${lab}
      <path d="${path('v')}" fill="none" stroke="var(--s1)" stroke-width="2" stroke-linejoin="round"/><path d="${path('a')}" fill="none" stroke="var(--s2)" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="${x(n - 1)}" cy="${ly1}" r="4" fill="var(--s1)" stroke="var(--card)" stroke-width="2"/><circle cx="${x(n - 1)}" cy="${ly2}" r="4" fill="var(--s2)" stroke="var(--card)" stroke-width="2"/>
      <text x="${x(n - 1) + 8}" y="${ly1 + 4 + sep}" font-size="12" fill="var(--ink)">${fmt(last.v)} ${T('visitors', 'tashrif')}</text><text x="${x(n - 1) + 8}" y="${ly2 + 4 - sep}" font-size="12" fill="var(--ink)">${fmt(last.a)} ${T('active', 'faol')}</text>
      <line id="adX" x1="0" x2="0" y1="${Tp}" y2="${Tp + h}" stroke="var(--mut)" stroke-width="1" stroke-dasharray="3 3" visibility="hidden"/>
      <rect x="${L}" y="${Tp}" width="${w}" height="${h}" fill="transparent" id="adHit"/></svg><div class="tip" id="adTip"></div></div>`;
  }
  function bindLine(D) {
    const box = document.getElementById('adLine'); if (!box) return;
    const svg = box.querySelector('svg'), hit = box.querySelector('#adHit'), xl = box.querySelector('#adX'), tip = box.querySelector('#adTip');
    const W = adW(), L = 36, R = 92, w = W - L - R, n = D.length;
    const move = e => {
      const r = svg.getBoundingClientRect(), px = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * W;
      const i = Math.max(0, Math.min(n - 1, Math.round((px - L) / w * (n - 1)))), xx = L + (n <= 1 ? w / 2 : i / (n - 1) * w), d = D[i];
      xl.setAttribute('x1', xx); xl.setAttribute('x2', xx); xl.setAttribute('visibility', 'visible');
      tip.style.display = 'block'; tip.style.left = (xx / W * r.width) + 'px'; tip.style.top = '20px';
      tip.innerHTML = `<b>${d.d.slice(8, 10)}.${d.d.slice(5, 7)}</b> · ${T('visitors', 'tashrif')} ${fmt(d.v)} · ${T('active', 'faol')} ${fmt(d.a)} · ${T('new', 'yangi')} ${fmt(d.n)}`;
    };
    const out = () => { xl.setAttribute('visibility', 'hidden'); tip.style.display = 'none' };
    hit.addEventListener('mousemove', move); hit.addEventListener('touchstart', move, { passive: true }); hit.addEventListener('touchmove', move, { passive: true }); hit.addEventListener('mouseleave', out);
  }

  function heat(H) {
    const m = {}; let max = 1; for (const [dw, hr, n] of H) { m[dw + ':' + hr] = n; max = Math.max(max, n) }
    const days = [T('Mon', 'Du'), T('Tue', 'Se'), T('Wed', 'Ch'), T('Thu', 'Pa'), T('Fri', 'Ju'), T('Sat', 'Sh'), T('Sun', 'Ya')];
    let h = `<div class="hm"><span></span>${Array.from({ length: 24 }, (_, i) => `<span class="x">${i % 3 === 0 ? i : ''}</span>`).join('')}`;
    for (let d = 1; d <= 7; d++) { h += `<span>${days[d - 1]}</span>`; for (let i = 0; i < 24; i++) { const n = m[d + ':' + i] || 0; h += `<div title="${days[d - 1]} ${i}:00 — ${n}" style="background:${n ? `color-mix(in srgb,var(--s1) ${Math.round(12 + n / max * 88)}%,var(--card))` : 'var(--soft)'}"></div>` } }
    return h + '</div>';
  }

  RV.stats = async function (arg) {
    if (!isT() || !isAdm()) return go('teacher');
    const days = [1, 7, 30, 90].includes(+arg) ? +arg : (store.get('adDays', 7) || 7);
    store.set('adDays', days);
    app.innerHTML = skel(4);
    let S;
    try { S = await rpc('admin_stats', { pw: tpw(), p_days: days }) }
    catch (e) {
      app.innerHTML = `<div class="card" style="max-width:720px;margin:0 auto"><h3>📊 ${T('Statistics', 'Statistika')}</h3><p class="note">${/could not find|schema|does not exist/i.test(e.message) ? T('Run admin_dashboard.sql in Supabase (SQL Editor → New query → paste → Run), then open this page again.', 'Supabase’da admin_dashboard.sql ni ishga tushiring (SQL Editor → New query → paste → Run), keyin bu sahifani qayta oching.') : esc(e.message)}</p></div>`;
      return;
    }
    if (window.__curView && window.__curView() !== 'stats') return;
    const P = { 1: T('today', 'bugun'), 7: T('7 days', '7 kun'), 30: T('30 days', '30 kun'), 90: T('90 days', '90 kun') }[days];
    const F = S.funnel || {}, fr = [[T('Visited the site', 'Saytga kirdi'), F.visitors], [T('Signed up', 'Roʻyxatdan oʻtdi'), F.signed], [T('Did a test or exercise', 'Test yoki mashq ishladi'), F.tried], [T('Paid for Premium', 'Premium toʻladi'), F.paid]];
    const fpct = fr.map((r, i) => [r[0], r[1] || 0, i ? (fr[i - 1][1] ? Math.round((r[1] || 0) / fr[i - 1][1] * 100) + '%' : '') : '']);
    const tests = (L, name) => L.length ? `<table><tr><th>${name}</th><th>${T('avg. correct', 'oʻrtacha toʻgʻri')}</th><th>${T('tries', 'urinish')}</th></tr>${[...L.slice(0, 5), ...(L.length > 10 ? L.slice(-5) : L.slice(5))].map((t, i) => `<tr><td>Test ${t.t}${i < 5 && L.length > 5 && t.p < 45 ? ' <span class="pl">' + T('hard', 'qiyin') + '</span>' : ''}${t.p > 85 ? ' <span class="pl">' + T('easy', 'oson') + '</span>' : ''}</td><td>${t.p}%</td><td>${t.n}</td></tr>`).join('')}</table>` : `<p class="note2">${T('Not enough attempts yet (3+ per test).', 'Hali urinishlar yetarli emas (har bir testga 3+).')}</p>`;
    const tf = S.track_from ? new Date(S.track_from) : null, young = !tf || Date.now() - tf < days * 864e5;

    app.innerHTML = `<div class="ad">
     <div class="top"><div><h1>📊 ${T('Statistics', 'Statistika')}</h1><div class="note2">${T('Updated', 'Yangilandi')} ${dt(S.now)} · ${T('Tashkent time', 'Toshkent vaqti')}</div></div>
      <div class="row" style="gap:8px"><div class="seg">${[1, 7, 30, 90].map(d => `<button class="${d === days ? 'on' : ''}" data-go="stats" data-id="${d}">${{ 1: T('Today', 'Bugun'), 7: T('7 days', '7 kun'), 30: T('30 days', '30 kun'), 90: T('90 days', '90 kun') }[d]}</button>`).join('')}</div><button data-go="stats" data-id="${days}">↻</button></div></div>
     ${young ? `<p class="note2" style="margin:10px 0 0">ℹ️ ${tf ? T(`Visits are counted since ${dt(S.track_from)}; earlier days show 0 visitors. Tests, activity, sign-ups and payments are complete.`, `Tashriflar ${dt(S.track_from)} dan beri sanalmoqda, undan oldingi kunlarda 0 koʻrinadi. Testlar, faollik, roʻyxatdan oʻtish va toʻlovlar toʻliq.`) : T('No visits counted yet: they appear after the first student opens the site.', 'Hali tashrif sanalmadi: birinchi oʻquvchi saytni ochgandan keyin koʻrinadi.')}</p>` : ''}
     <div class="kp">
      <div class="k"><div class="l"><span class="live"></span>${T('On the site now', 'Hozir saytda')}</div><div class="v">${fmt(S.online)}</div><div class="s">${(S.online_names || []).length ? esc(S.online_names.slice(0, 4).join(', ')) + (S.online_names.length > 4 ? ' +' + (S.online_names.length - 4) : '') : T('last 5 minutes', 'oxirgi 5 daqiqa')}</div></div>
      <div class="k"><div class="l">${T('Visitors', 'Tashriflar')} · ${P}${delta(S.visitors, S.visitors_prev)}</div><div class="v">${fmt(S.visitors)}</div><div class="s">${fmt(S.views)} ${T('page opens', 'sahifa ochilishi')} · 📱 ${fmt(S.mobile)} · 💻 ${fmt(S.desktop)}</div></div>
      <div class="k"><div class="l">${T('Active students', 'Faol oʻquvchilar')} · ${P}${delta(S.active, S.active_prev)}</div><div class="v">${fmt(S.active)}</div><div class="s">${T('today', 'bugun')} ${fmt(S.dau)} · 7 ${T('d', 'kun')} ${fmt(S.wau)} · 30 ${T('d', 'kun')} ${fmt(S.mau)}</div></div>
      <div class="k"><div class="l">${T('New students', 'Yangi oʻquvchilar')} · ${P}${delta(S.new, S.new_prev)}</div><div class="v">${fmt(S.new)}</div><div class="s">${T('total', 'jami')} ${fmt(S.total)} · Telegram ${fmt(S.tg)}</div></div>
      <div class="k"><div class="l">⭐ ${T('Premium now', 'Premium hozir')}</div><div class="v">${fmt(S.premium)}</div><div class="s">${S.total ? Math.round(S.premium / S.total * 100) : 0}% ${T('of all students', 'barcha oʻquvchilardan')}</div></div>
      <div class="k"><div class="l">${T('Revenue', 'Daromad')} · ${P}${delta(S.revenue, S.revenue_prev)}</div><div class="v" style="font-size:24px">${som(S.revenue)}</div><div class="s">${fmt(S.paid)} ${T('payments', 'ta toʻlov')}</div></div>
      <button class="k" data-go="rpay"><div class="l">${T('Payments to check', 'Tekshiriladigan toʻlovlar')}</div><div class="v" style="${S.pending ? 'color:var(--warn)' : ''}">${fmt(S.pending)}</div><div class="s">${T('open Payments →', 'Toʻlovlarni ochish →')}</div></button>
      <div class="k"><div class="l">${T('Signed up, never practised', 'Kirib, hech narsa ishlamagan')}</div><div class="v">${fmt(S.never_n)}</div><div class="s">${T('older than 2 days', '2 kundan eski akkauntlar')}</div></div>
     </div>

     <h2>${T('Every day', 'Kunma-kun')}</h2><div class="card">${lineChart(S.daily || [])}</div>

     <div class="g2" style="margin-top:12px">
      <div class="card"><h3 style="margin-top:0">${T('What students use', 'Nimadan foydalanishyapti')} · ${P}</h3>${hbars(SEC().map(([k, l]) => [l, (S.sections || {})[k] || 0]))}<p class="note2" style="margin:10px 0 0">${T('Number of tests, checks and exercises.', 'Ishlangan test, tekshiruv va mashqlar soni.')}</p></div>
      <div class="card"><h3 style="margin-top:0">${T('From visit to payment', 'Tashrifdan toʻlovgacha')} · ${P}</h3>${hbars(fpct, 'var(--s2)')}<p class="note2" style="margin:10px 0 0">${T('% = share of the step above.', '% = oldingi bosqichdan qancha qismi oʻtgani.')}</p></div>
      <div class="card"><h3 style="margin-top:0">${T('Most opened pages', 'Eng koʻp ochilgan sahifalar')}</h3>${(S.pages || []).length ? hbars(S.pages.slice(0, 10).map(p => [PAGES[p.v] || p.v, p.n])) : `<p class="note2">${T('No data yet.', 'Hali maʼlumot yoʻq.')}</p>`}<p class="note2" style="margin:10px 0 0">${T('Devices that opened the page.', 'Sahifani ochgan qurilmalar soni.')}</p></div>${window.newsFeat ? (() => { const P = {}; (S.pages || []).forEach(p => P[p.v] = p.n); const low = newsFeat().map(f => [T(f[3], f[4]), P[f[0]] || 0]).sort((a, b) => a[1] - b[1]).slice(0, 8); return `<div class="card"><h3 style="margin-top:0">${T('Least used features', 'Eng kam ishlatilayotgan imkoniyatlar')}</h3>${low.map(([n, c]) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--line)"><span>${esc(n)}</span><b>${c ? fmt(c) : T('almost none', 'deyarli yoʻq')}</b></div>`).join('')}<p class="note2" style="margin:10px 0 0">${T('Students get a daily tip and a "Try these" row for features they have not opened.', 'Oʻquvchilar ochmagan boʻlimlari uchun har kuni maslahat va «Buni sinab koʻring» qatorini koʻradi.')}</p></div>` })() : ''}
      <div class="card"><h3 style="margin-top:0">${T('Where visitors come from', 'Qayerdan kelishyapti')}</h3>${(S.sources || []).length ? hbars(S.sources.map(s => [SRCN()[s.s] || s.s, s.n])) : `<p class="note2">${T('No data yet.', 'Hali maʼlumot yoʻq.')}</p>`}<p class="note2" style="margin:10px 0 0">${T('Tip: add ?src=insta1 to a post link to see which post brings students.', 'Maslahat: post havolasiga ?src=insta1 qoʻshsangiz, qaysi post oʻquvchi olib kelganini koʻrasiz.')}</p></div>
     </div>

     <div class="card" style="margin-top:12px"><h3 style="margin-top:0">${T('Busy hours', 'Eng faol soatlar')}</h3>${heat(S.heat || [])}<p class="note2" style="margin:10px 0 0">${T('Darker = more visits (last 7–30 days, Tashkent time). Good time for Telegram posts and reminders.', 'Toʻqroq = koʻproq tashrif (oxirgi 7–30 kun, Toshkent vaqti). Telegram post va eslatmalar uchun qulay vaqt.')}</p></div>

     <h2>${T('Students', 'Oʻquvchilar')}</h2>
     <div class="g2">
      <div class="card"><h3 style="margin-top:0">${T('Last seen', 'Oxirgi kirganlar')}</h3>${(S.recent || []).length ? `<table><tr><th>${T('Name', 'Ism')}</th><th>${T('Seen', 'Kirgan')}</th><th>${T('Phone', 'Telefon')}</th></tr>${S.recent.slice(0, 15).map(r => `<tr><td>${esc(r.name)}${r.prem ? ' <span class="pl">⭐</span>' : ''}${r.group && !/onlayn|sayt/i.test(r.group) ? `<div class="note2">${esc(r.group)}</div>` : ''}</td><td>${ago(r.seen)}</td><td>${tg(r.phone)}</td></tr>`).join('')}</table>` : `<p class="note2">${T('Appears after students open the site with the new version.', 'Oʻquvchilar saytning yangi versiyasini ochgandan keyin koʻrinadi.')}</p>`}</div>
      <div class="card"><h3 style="margin-top:0">${T('Most active', 'Eng faollar')} · ${P}</h3>${(S.top || []).length ? `<table><tr><th>#</th><th>${T('Name', 'Ism')}</th><th>${T('actions', 'harakat')}</th><th>${T('points', 'ball')}</th></tr>${S.top.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${fmt(r.n)}</td><td>${fmt(r.pts)}</td></tr>`).join('')}</table>` : `<p class="note2">${T('No activity in this period.', 'Bu davrda faollik yoʻq.')}</p>`}</div>
      <div class="card"><h3 style="margin-top:0">⚠️ ${T('Needs attention', 'Eʼtibor kerak')}</h3>
       <p class="note2" style="margin:0 0 6px"><b>${T('Premium ends in 3 days', 'Premium 3 kunda tugaydi')} (${(S.expiring || []).length})</b></p>${(S.expiring || []).length ? `<table>${S.expiring.slice(0, 10).map(r => `<tr><td>${esc(r.name)}</td><td>${dt(r.until)}</td><td>${tg(r.phone)}</td></tr>`).join('')}</table>` : `<p class="note2">—</p>`}
       <p class="note2" style="margin:12px 0 6px"><b>${T('Were active, quiet for 7+ days', 'Faol edi, 7+ kundan beri kirmagan')} (${(S.idle || []).length})</b></p>${(S.idle || []).length ? `<table>${S.idle.slice(0, 12).map(r => `<tr><td>${esc(r.name)}${r.tg ? ' <span class="pl">TG</span>' : ''}</td><td>${ago(r.last)}</td><td>${tg(r.phone)}</td></tr>`).join('')}</table>` : `<p class="note2">—</p>`}</div>
      <div class="card"><h3 style="margin-top:0">${T('Newest accounts', 'Yangi akkauntlar')}</h3>${(S.newest || []).length ? `<table>${S.newest.map(r => `<tr><td>${esc(r.name)}</td><td>${dt(r.at)}</td><td>${tg(r.phone)}</td></tr>`).join('')}</table>` : `<p class="note2">—</p>`}</div>
     </div>

     <h2>${T('Tests', 'Testlar')}</h2>
     <div class="g2"><div class="card"><h3 style="margin-top:0">Reading</h3>${tests(S.tests_r || [], 'Reading')}</div><div class="card"><h3 style="margin-top:0">Listening</h3>${tests(S.tests_l || [], 'Listening')}</div></div>
     <p class="note2">${T('Hardest and easiest tests in the last 90 days. A very low or very high score can mean a wrong key or a test that is too easy.', 'Oxirgi 90 kundagi eng qiyin va eng oson testlar. Juda past yoki juda yuqori natija notoʻgʻri kalit yoki juda oson testni bildirishi mumkin.')}</p>

     <h2>🐞 ${T('Errors on students’ devices', 'Oʻquvchilar qurilmasidagi xatolar')} · 7 ${T('days', 'kun')}</h2>
     <div class="card">${(S.errors || []).length ? `<table><tr><th>${T('Error', 'Xato')}</th><th>${T('Page', 'Sahifa')}</th><th>${T('times', 'marta')}</th><th>${T('devices', 'qurilma')}</th><th>${T('last', 'oxirgi')}</th></tr>${S.errors.map(r => `<tr><td style="word-break:break-word"><code style="font-size:12px">${esc(r.msg)}</code><div class="note2" style="font-size:11px">${esc((r.ua || '').replace(/^Mozilla\/5\.0 /, '').slice(0, 80))}</div></td><td>${esc(PAGES[r.view] || r.view || '')}</td><td>${r.n}</td><td>${r.devs}</td><td>${ago(r.last)}</td></tr>`).join('')}</table>` : `<p class="note2" style="margin:0">✅ ${T('No errors reported.', 'Xato qayd etilmagan.')}</p>`}</div>
    </div>`;
    bindLine(S.daily || []);
    if (typeof anim === "function") anim();
  };
})();
