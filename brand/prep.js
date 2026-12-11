/* CEFRprep brand layer: logo, theme (light / dark), landing page, student dashboard, mobile tab bar,
   finish celebration and the activity streak. Loaded only when window.SITE==='prep', in <head>, after brand/icons.js.
   Uses the main script's helpers (T, esc, app, go, store, ME, hubCards …) at call time only. */
(function () {
  const $q = s => document.querySelector(s);
  const cv = () => window.__curView ? __curView() : 'home';
  const I = (n, c) => window.LI ? LI(n, c) : '';

  /* ---------- theme: light / dark / follows the phone ---------- */
  const TK = 'czm_theme', sys = matchMedia('(prefers-color-scheme: dark)');
  const pref = () => { try { return localStorage.getItem(TK) } catch (e) { return null } };
  const isDark = () => document.documentElement.dataset.pt === 'dark';
  function applyTheme() {
    const p = pref(), d = p ? p === 'dark' : sys.matches;
    document.documentElement.dataset.pt = d ? 'dark' : 'light';
    const m = $q('meta[name=theme-color]'); if (m) m.content = d ? '#0b1625' : '#0f2a4a';
    const b = document.getElementById('thBtn');
    if (b) { b.innerHTML = I(d ? 'sun' : 'moon'); const l = window.T ? T(d ? 'Light mode' : 'Dark mode', d ? 'Yorugʻ rejim' : 'Qorongʻi rejim') : 'Theme'; b.title = l; b.setAttribute('aria-label', l) }
  }
  applyTheme();
  sys.addEventListener && sys.addEventListener('change', applyTheme);
  window.prepToggleTheme = function () {
    const d = !isDark(); try { localStorage.setItem(TK, d ? 'dark' : 'light') } catch (e) { }
    document.documentElement.classList.add('pt-swap'); applyTheme(); setTimeout(() => document.documentElement.classList.remove('pt-swap'), 400);
  };

  /* ---------- logo ---------- */
  const icon = sz => `<svg viewBox="0 0 120 120" width="${sz}" height="${sz}" aria-hidden="true" style="flex:none"><rect width="120" height="120" rx="30" fill="#0f2a4a"/><path d="M22 92 H44 V70 H66 V48 H80" fill="none" stroke="#3ddc97" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><circle cx="92" cy="31" r="10.5" fill="#fff"/></svg>`;
  window.prepMark = function (sz, full) {
    if (!full) return icon(sz);
    return `<span class="pw" role="img" aria-label="CEFRprep by Xurshidbek Rasulov">${icon(sz)}<span class="pwt"><b style="font-size:${Math.round(sz * .58)}px">CEFR<i>prep</i></b><small>by Xurshidbek Rasulov</small></span></span>`;
  };

  /* ---------- activity days (streak) and last result ---------- */
  const DAY = () => Math.floor((Date.now() + 5 * 36e5) / 864e5); // Tashkent day number
  const sget = (k, d) => { try { const v = localStorage.getItem('czm_' + k); return v ? JSON.parse(v) : d } catch (e) { return d } };
  const sset = (k, v) => { try { localStorage.setItem('czm_' + k, JSON.stringify(v)) } catch (e) { } };
  function touch() { const S = sget('pdays', []), d = DAY(); if (!S.includes(d)) { S.push(d); sset('pdays', S.slice(-200)) } }
  function streak() { const S = new Set(sget('pdays', [])); let d = DAY(); const today = S.has(d); if (!today) d--; let n = 0; while (S.has(d)) { n++; d-- } return { n, today } }
  window.prepStreak = streak;
  function lastResult() {
    let best = sget('plast', null);
    const scan = (key, s, view) => { const L = sget(key, {}); for (const k in L) { const x = L[k]; if (x && x.at && (!best || x.at > best.at)) { const [n, m, pp] = k.split(':'); best = x.c != null ? { s, t: n, m, p: pp, c: x.c, tot: x.n, at: x.at, view } : { s, t: n, m, sc: x.s, lv: x.lv, at: x.at, view } } } };
    if (!best) { scan('rdbest', 'Reading', 'reading'); scan('lsbest', 'Listening', 'listening'); scan('wrdone', 'Writing', 'writing') }
    return best;
  }
  function hooks() {
    if (hooks.done || typeof store === 'undefined') return; hooks.done = 1;
    const ACT = ['rdbest', 'lsbest', 'wrdone', 'done', 'grDone', 'arDone', 'pcdone', 'srs', 'wrdrill', 'wrbuild'];
    const os = store.set; store.set = function (k, v) { const r = os.apply(store, arguments); if (ACT.includes(k)) touch(); return r };
    const wrap = (name, after) => { const o = window[name]; if (typeof o !== 'function') return; window[name] = function () { const r = o.apply(this, arguments); try { after.apply(null, arguments) } catch (e) { } return r } };
    const fin = (s, view) => (n, m, p, c, tot) => { sset('plast', { s, t: n, m, p, c, tot, at: Date.now(), view }); setTimeout(() => celebrate(tot ? c / tot : 0, `${s} · ${c}/${tot}`), 450) };
    wrap('rdSaveLocal', fin('Reading', 'reading'));
    wrap('lsSaveLocal', fin('Listening', 'listening'));
    wrap('wrMarkDone', (n, m, k, s, lv) => { sset('plast', { s: 'Writing', t: n, m, sc: s, lv, at: Date.now(), view: 'writing' }); if (lv) sset('plv', lv); setTimeout(() => celebrate(1, 'Writing' + (lv ? ' · ' + lv : '')), 450) });
    if (typeof window.logAct === 'function') { const o = window.logAct; window.logAct = function () { touch(); return o.apply(this, arguments) } }
  }

  /* ---------- small celebration when a test is finished ---------- */
  function celebrate(r, label) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = document.createElement('div'); t.className = 'ptoast'; t.setAttribute('role', 'status');
    const msg = r >= .8 ? T('Excellent result!', 'Ajoyib natija!') : r >= .5 ? T('Well done!', 'Barakalla!') : T('Test finished. Check your mistakes below.', 'Test tugadi. Xatolaringizni koʻrib chiqing.');
    t.innerHTML = `<span class="pti">${I(r >= .5 ? 'party-popper' : 'target')}</span><span><b>${msg}</b><small>${esc(label || '')}</small></span>`;
    document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 3600); setTimeout(() => t.remove(), 4200);
    if (calm || r < .5) return;
    const box = document.createElement('div'); box.className = 'pconf'; box.setAttribute('aria-hidden', 'true');
    const C = ['#3ddc97', '#0f2a4a', '#2f6fd6', '#f5b700', '#14a39a', '#ff7a59'];
    for (let i = 0; i < 70; i++) { const p = document.createElement('i'); p.style.cssText = `left:${Math.random() * 100}%;background:${C[i % C.length]};animation-delay:${Math.random() * .5}s;animation-duration:${1.8 + Math.random() * 1.4}s;--x:${(Math.random() - .5) * 160}px;--r:${(Math.random() * 720 - 360) | 0}deg;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px`; box.appendChild(p) }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3800);
  }
  window.prepCelebrate = celebrate;

  /* ---------- hero art ---------- */
  const ic = (n, x, y, s, c) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${(window.LIP || {})[n] || ''}</svg>`;
  const pill = (x, y, w, n, label, solid) => `<g class="pa"><rect x="${x}" y="${y}" width="${w}" height="40" rx="20" fill="${solid ? '#fff' : 'rgba(255,255,255,.12)'}"/>${ic(n, x + 14, y + 11, 18, solid ? '#16a06a' : '#3ddc97')}<text x="${x + 40}" y="${y + 25}" fill="${solid ? '#0f2a4a' : '#fff'}">${label}</text></g>`;
  const art = () => `<svg viewBox="0 0 440 440" aria-hidden="true">
   <defs><linearGradient id="pg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ddc97"/><stop offset="1" stop-color="#1fa873"/></linearGradient></defs>
   <circle cx="220" cy="220" r="200" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.08)"/>
   <circle class="spin" cx="220" cy="220" r="140" fill="none" stroke="rgba(255,255,255,.09)" stroke-dasharray="4 8"/>
   <g>
    <rect class="b b1" x="110" y="250" width="56" height="90" rx="14" fill="url(#pg1)" opacity=".5"/><text x="138" y="372" text-anchor="middle" fill="#a9bcd1" font-size="18" font-weight="700" font-family="Plus Jakarta Sans,sans-serif">B1</text>
    <rect class="b b2" x="192" y="190" width="56" height="150" rx="14" fill="url(#pg1)" opacity=".78"/><text x="220" y="372" text-anchor="middle" fill="#a9bcd1" font-size="18" font-weight="700" font-family="Plus Jakarta Sans,sans-serif">B2</text>
    <rect class="b b3" x="274" y="110" width="56" height="230" rx="14" fill="url(#pg1)"/><text x="302" y="372" text-anchor="middle" fill="#fff" font-size="18" font-weight="800" font-family="Plus Jakarta Sans,sans-serif">C1</text>
    <path class="ln" d="M120 230 L205 168 L290 92" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>
    <circle cx="290" cy="92" r="11" fill="#fff"/><circle cx="290" cy="92" r="5" fill="#0f2a4a"/>
   </g>
   <g font-family="Plus Jakarta Sans,sans-serif" font-weight="700" font-size="15">
    ${pill(22, 96, 134, 'book-open', 'Reading', 1)}${pill(292, 196, 140, 'headphones', 'Listening', 1)}
    ${pill(34, 168, 124, 'pen-line', 'Writing', 0)}${pill(292, 262, 140, 'mic', 'Speaking', 0)}
   </g></svg>`;

  /* ---------- small helpers ---------- */
  const som = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' soʻm';
  const ago = at => { const d = DAY() - Math.floor((at + 5 * 36e5) / 864e5); return d <= 0 ? T('today', 'bugun') : d === 1 ? T('yesterday', 'kecha') : T(d + ' days ago', d + ' kun oldin') };
  const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(undefined), ms))]);
  const sec = (head, sub, body, cls) => `<section class="ls ${cls || ''}"><div class="lsh"><h2>${head}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${body}</section>`;
  const SK = { reading: ['book-open', '#2f6fd6'], listening: ['headphones', '#14a39a'], writing: ['pen-line', '#e0702e'], speaking: ['mic', '#9b4fc4'], grammar: ['ruler', '#5b8def'], vocabulary: ['a-large-small', '#0f8a5f'], mock: ['star', '#f5b700'], review: ['repeat', '#5b6b80'] };

  /* ---------- landing page (not logged in) ---------- */
  function landing() {
    const nR = typeof RD !== 'undefined' && RD.n || 30, nL = typeof LS !== 'undefined' && LS.n || 30, nW = typeof WR !== 'undefined' && WR.tests && WR.tests.length || 70;
    const st = [[nR, 'Reading'], [nL, 'Listening'], [nW, 'Writing'], ['30', T('Speaking topics', 'Speaking mavzu')]];
    /* the three things only CEFRprep does, each with a tiny picture of the screen */
    const mapArt = `<div class="lsa lsa-map">${[['P1', 88, '#12a36b'], ['P2', 72, '#f5b700'], ['P3', 34, '#e5484d'], ['P4', 61, '#f5b700'], ['P5', 80, '#12a36b']].map(([p, v, c]) => `<div><span>${p}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${v}%</em></div>`).join('')}<small>${I('target')} ${T('Part 3 costs you ~8 points', 'Part 3 sizga ~8 ball yoʻqotmoqda')}</small></div>`;
    const bookArt = `<div class="lsa lsa-book"><span class="tg">Reading · Part 3</span><p>${T('Paragraph C: which heading fits?', 'C paragraf: qaysi sarlavha mos?')}</p><div><s>F</s>${I('arrow-right')}<b>D</b></div><small>${T('Comes back in 3 days', '3 kundan keyin qaytadi')}</small></div>`;
    const dayArt = `<div class="lsa lsa-day">${[[1, T('5 old mistakes', '5 ta eski xato'), 1], [2, 'Listening · Part 5', 1], [3, T('5 words', '5 ta soʻz'), 0]].map(([n, t, ok]) => `<div class="${ok ? 'ok' : ''}"><i>${ok ? I('check') : n}</i>${t}</div>`).join('')}</div>`;
    const SIG = [
      [mapArt, T('Level map', 'Daraja xaritasi'), T('Every part of Reading and Listening on one screen: how you do and how many points each part costs you. You know exactly what to fix first.', 'Reading va Listening ning har bir parti bitta ekranda: qanday ishlayapsiz va har bir part sizga necha ball yoʻqotmoqda. Avval nimani tuzatishni aniq bilasiz.')],
      [bookArt, T('Mistake book', 'Xato daftari'), T('Every wrong answer is saved with its explanation in Uzbek and asked again 1, 3 and 7 days later, until you get it right.', 'Har bir xato oʻzbekcha izohi bilan saqlanadi va 1, 3, 7 kundan keyin qayta soʻraladi, toʻgʻri javob bermaguningizcha.')],
      [dayArt, T('Today\'s 20 minutes', 'Bugungi 20 daqiqa'), T('One button a day: your old mistakes, your weakest part and new words. The Telegram bot reminds you at 19:00.', 'Kuniga bitta tugma: eski xatolar, eng zaif part va yangi soʻzlar. Telegram bot soat 19:00 da eslatadi.')],
    ];
    const H = [
      ['clipboard-list', T('Answer 5 questions', '5 ta savolga javob bering'), T('Your target, exam date and what is hard. One minute, no sign-up.', 'Maqsad, imtihon sanasi va nima qiyinligi. Bir daqiqa, roʻyxatdan oʻtmasdan.')],
      ['flag', T('Take the 20-minute level test', '20 daqiqalik daraja testini ishlang'), T('3 short parts give your estimated 0–75 score and your level map.', '3 ta qisqa part taxminiy 0–75 balingizni va daraja xaritangizni beradi.')],
      ['zap', T('Practise 20 minutes a day', 'Har kuni 20 daqiqa mashq qiling'), T('Today\'s 20 minutes fixes the parts that cost you the most.', '"Bugungi 20 daqiqa" eng koʻp ball yoʻqotayotgan joylarni tuzatadi.')],
    ];
    const dd = p => +(p && (p.d || p.m * 30)) || 0, len = p => { const d = dd(p); return d % 30 ? d + ' ' + T('days', 'kun') : d / 30 + ' ' + T(d === 30 ? 'month' : 'months', 'oy') };
    const P = (window.PM && PM.cfg && PM.cfg.plans || []).filter(p => p && dd(p) > 0 && p.price > 0).sort((a, b) => dd(a) - dd(b));
    const plans = P.length ? P : [{ d: 15, price: 20000 }, { m: 1, price: 49000 }, { m: 3, price: 129000 }];
    const free = [T('Level test, level map, mistake book, Today\'s 20 minutes', 'Daraja testi, daraja xaritasi, xato daftari, Bugungi 20 daqiqa'), T('3 Reading and 3 Listening tests', '3 ta Reading va 3 ta Listening test'), T('3 Writing checks with feedback', '3 ta Writing tekshiruvi, feedback bilan'), T('5 Speaking practice topics', '5 ta Speaking mashq mavzusi'), T('First grammar lessons, articles, BBC podcasts', 'Birinchi grammatika darslari, maqolalar, BBC podkastlar')];
    const prem = [T('All tests in every section', 'Har boʻlimda barcha testlar'), T('Full mocks with timing', 'Vaqtli toʻliq mocklar'), T('All Speaking topics, sample answers, idioms', 'Barcha Speaking mavzulari, namuna javoblar, iboralar'), T('Personal monthly plan + Telegram bot', 'Shaxsiy oylik reja + Telegram bot'), T('Word cards, progress chart, AI tutor', 'Soʻz kartalari, progress grafigi, AI tutor')];
    const li = (a, ok) => a.map(x => `<li>${I(ok ? 'circle-check' : 'check')}<span>${x}</span></li>`).join('');
    const one = plans.find(p => dd(p) === 30);
    const Q = [
      [T('Is it free?', 'Bepulmi?'), T('Yes. The level test, level map, mistake book, Today\'s 20 minutes and part of every section are free forever. Premium opens all tests, full mocks and the personal plan.', 'Ha. Daraja testi, daraja xaritasi, xato daftari, Bugungi 20 daqiqa va har bir boʻlimning bir qismi doim bepul. Premium barcha testlar, toʻliq mocklar va shaxsiy rejani ochadi.')],
      [T('Does it work on a phone?', 'Telefonda ishlaydimi?'), T('Yes. It opens in any browser and inside Telegram; there is a menu at the bottom on phones.', 'Ha. Istalgan brauzerda va Telegram ichida ochiladi, telefonda pastki menyu bor.')],
      [T('Which exam is it for?', 'Qaysi imtihon uchun?'), T('The Multilevel (CEFR) exam in Uzbekistan: Reading, Listening, Writing and Speaking, levels B1 to C1.', 'Oʻzbekistondagi Multilevel (CEFR) imtihoni uchun: Reading, Listening, Writing va Speaking, B1 dan C1 gacha.')],
      [T('How do I buy Premium?', 'Premiumni qanday olaman?'), T('Log in, open Premium, choose a plan and follow the steps on that page.', 'Kiring, Premium sahifasini oching, tarifni tanlang va oʻsha sahifadagi koʻrsatmaga amal qiling.')],
    ];
    const chips = [T('Real exam format', 'Haqiqiy imtihon formati'), T('Explanations in Uzbek', 'Oʻzbekcha izohlar'), T('Writing feedback', 'Writing feedback'), T('Telegram reminders', 'Telegram eslatmalar'), T('Works in Telegram', 'Telegram ichida ishlaydi')];
    app.innerHTML = `<section class="ph"><div class="in"><div>
      <span class="eyb"><i></i>${T('Multilevel / CEFR preparation', 'Multilevel / CEFR tayyorgarlik')}</span>
      <h1>${T('See where you <span>lose points</span>. Fix it in 20 minutes a day.', 'Qayerda <span>ball yoʻqotayotganingizni</span> biling. Har kuni 20 daqiqada tuzating.')}</h1>
      <p class="lead">${T('A 20-minute level test, a map of every exam part and a mistake book that asks your mistakes again. Reading, Listening, Writing and Speaking, explained in Uzbek.', '20 daqiqalik daraja testi, imtihonning har bir parti boʻyicha xarita va xatolaringizni qayta soʻraydigan daftar. Reading, Listening, Writing va Speaking, oʻzbekcha izohlar bilan.')}</p>
      <div class="cta"><button class="pri big" data-go="welcome">${T('Start for free', 'Bepul boshlash')} ${I('arrow-right')}</button><button class="big ghost" data-go="account">${I('log-in')}${T('Log in', 'Kirish')}</button></div>
      <p class="lsub">${I('shield-check')} ${T('1 minute · no card · or try the', '1 daqiqa · karta kerak emas · yoki')} <a href="#" data-go="demo">${T('15-second Speaking demo', '15 soniyalik Speaking demo')} →</a></p>
      <div class="stats">${st.map(([n, l]) => `<div><b>${n}</b>${l}</div>`).join('')}</div>
     </div><div class="art">${art()}</div></div></section>
     ${sec(T('Only on CEFRprep', 'Faqat CEFRprep da'), T('Not another pile of tests: a clear route from your first test to your target.', 'Yana bir test toʻplami emas: birinchi testdan maqsadingizgacha aniq yoʻl.'), `<div class="lsig">${SIG.map(([art, b, sx]) => `<div class="card rv">${art}<b>${b}</b><span>${sx}</span></div>`).join('')}</div><div class="lchips">${chips.map(c => `<span>${I('check')}${c}</span>`).join('')}</div>`)}
     ${sec(T('How it works', 'Qanday ishlaydi'), '', `<ol class="lhow">${H.map(([n, b, sx], i) => `<li class="rv"><span class="hn">${i + 1}</span><span class="fi">${I(n)}</span><b>${b}</b><span>${sx}</span></li>`).join('')}</ol><div style="text-align:center;margin-top:22px"><button class="pri big" data-go="welcome">${T('Start with 5 questions', '5 ta savoldan boshlash')} ${I('arrow-right')}</button></div>`)}
     ${sec(T('Prices', 'Narxlar'), T('Start free. Go Premium when you are ready.', 'Bepul boshlang. Tayyor boʻlganingizda Premiumga oʻting.'), `<div class="lp">
       <div class="card rv"><span class="ptag">${T('Free', 'Bepul')}</span><div class="ppr">0 <small>soʻm</small></div><p class="note">${T('Always free, no card needed.', 'Doim bepul, karta kerak emas.')}</p><ul>${li(free)}</ul><button class="big" data-go="welcome">${T('Start free', 'Bepul boshlash')}</button></div>
       <div class="card rv pprem"><span class="ptag">${I('star')} Premium</span><div class="ppr">${som(one ? one.price : plans[0].price)} <small>/ ${T('month', 'oy')}</small></div><p class="note">${plans.filter(p => p !== one).map(p => `${len(p)}: <b>${som(p.price)}</b>`).join(' · ')}</p><ul>${li(prem, 1)}</ul><button class="pri big" data-go="premium">${T('See Premium', 'Premiumni koʻrish')} ${I('arrow-right')}</button></div>
     </div>`)}
     ${sec(T('Questions', 'Savollar'), '', `<div class="lq">${Q.map(([q, a]) => `<details class="card"><summary>${q}${I('chevron-right')}</summary><p>${a}</p></details>`).join('')}</div>`)}
     <section class="lcta"><div><h2>${T('Your next level starts today.', 'Keyingi darajangiz bugundan boshlanadi.')}</h2><p>${T('Five questions, then the level test.', 'Beshta savol, keyin daraja testi.')}</p></div><button class="pri big" data-go="welcome">${T('Start for free', 'Bepul boshlash')} ${I('arrow-right')}</button></section>`;
    reveal();
    if (!P.length && typeof pmState === 'function' && typeof cloudOn === 'function' && cloudOn()) within(pmState(), 5000).then(() => { if (cv() === 'home' && !ME() && PM.cfg && (PM.cfg.plans || []).length) landing() });
  }

  const dateLbl = () => { const d = new Date(Date.now() + 5 * 36e5), wd = d.getUTCDay(), m = d.getUTCMonth(), n = d.getUTCDate();
    if (LANG() === 'ru') return ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'][wd] + ', ' + n + ' ' + ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'][m];
    if (LANG() !== 'uz') return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][wd] + ', ' + n + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m];
    return ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'][wd] + ', ' + n + '-' + ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'][m] };
  /* ---------- dashboard (logged in): one main button, then level · weak spot · mistakes · streak ---------- */
  function dashboard(me) {
    const first = esc(me.name.trim().split(/\s+/)[0]);
    const s = streak(), wk = (DAY() + 3) % 7; // 0 = Monday (day 0 was a Thursday)
    const U = window.uxInfo ? uxInfo() : { tried: true, today: { s: [0, 0, 0] } };
    const dots = [...Array(7)].map((_, i) => { const d = DAY() - wk + i, S = sget('pdays', []); return `<i class="${S.includes(d) ? 'on' : ''}${d === DAY() ? ' td' : ''}"></i>` }).join('');
    const WD = LANG() === 'ru' ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] : LANG() !== 'uz' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
    const fresh = !U.tried && !U.lv, tn = (U.today.s || []).filter(Boolean).length;
    const lead = fresh ? T('Start with the 20-minute level test: it shows where you lose points.', '20 daqiqalik daraja testidan boshlang: u qayerda ball yoʻqotayotganingizni koʻrsatadi.')
      : tn === 3 ? T('Today\'s 20 minutes are done. Great work!', 'Bugungi 20 daqiqa bajarildi. Barakalla!') : T('Today\'s plan: three short steps, about 20 minutes.', 'Bugungi reja: uchta qisqa qadam, taxminan 20 daqiqa.');
    const main = fresh ? `<button class="pri big" data-go="level">${I('flag')}${T('Start the level test · 20 min', 'Daraja testini boshlash · 20 daq')}</button>`
      : `<button class="pri big" data-go="today">${I('zap')}${tn === 3 ? T('Today: done', 'Bugun: bajarildi') + ' ✓' : T('Today\'s 20 minutes', 'Bugungi 20 daqiqa') + ` · ${tn}/3`}</button>`;
    const lvV = U.lv ? U.lv.v : U.eR || U.eL ? Math.round(((U.eR ? U.eR.v : 0) + (U.eL ? U.eL.v : 0)) / ((U.eR ? 1 : 0) + (U.eL ? 1 : 0))) : null;
    const lvCard = lvV != null ? `<div class="pdv lvl3">${lvV}<small>/75</small></div><p class="note">${esc(lvLbl(lvV))} · ${U.lv ? T('level test', 'daraja testi') : T('from your tests', 'testlaringizdan')}</p><button class="sm" data-go="map">${T('Level map', 'Daraja xaritasi')} ${I('arrow-right')}</button>`
      : `<div class="pdv lvl3">—</div><p class="note">${T('The level test shows your estimated score.', 'Daraja testi taxminiy balingizni koʻrsatadi.')}</p><button class="sm" data-go="level">${T('Level test', 'Daraja testi')} ${I('arrow-right')}</button>`;
    const weakCard = U.w && U.w.lost ? `<b class="pdb">${esc(U.wname)}</b><p class="note">${T(`${Math.round(U.w.acc * 100)}% right · about −${U.w.lost} points`, `${Math.round(U.w.acc * 100)}% toʻgʻri · taxminan −${U.w.lost} ball`)}</p><button class="sm" id="pdWeak">${T('Practise', 'Mashq qilish')} ${I('arrow-right')}</button>`
      : `<p class="note" style="margin:6px 0 10px">${T('After your first parts we show where you lose the most points.', 'Birinchi partlardan keyin eng koʻp ball qayerda ketayotganini koʻrsatamiz.')}</p><button class="sm" data-go="map">${T('Level map', 'Daraja xaritasi')} ${I('arrow-right')}</button>`;
    const bookCard = U.mb ? `<div class="pdv">${U.mb}<small> ${T('mistakes', 'ta xato')}</small></div><p class="note">${U.due ? T(`${U.due} to review today`, `Bugun ${U.due} ta takrorlash`) : T('Nothing due today', 'Bugun takrorlash yoʻq')}${U.fixed ? ' · ' + T(`${U.fixed} fixed`, `${U.fixed} ta tuzatildi`) : ''}</p><button class="sm" data-go="mistakes"${U.due ? ' data-id="quiz"' : ''}>${U.due ? T('Review', 'Takrorlash') : T('Open', 'Ochish')} ${I('arrow-right')}</button>`
      : `<p class="note" style="margin:6px 0 10px">${T('Your wrong answers will be saved here with explanations.', 'Xato javoblaringiz izohi bilan shu yerda saqlanadi.')}</p><button class="sm" data-go="mistakes">${T('Open', 'Ochish')} ${I('arrow-right')}</button>`;
    app.innerHTML = `<section class="pdh"><div class="in">
      <div><span class="eyb"><i></i>${dateLbl()}</span>
      <h1>${T('Hello', 'Salom')}, <span>${first}</span>!</h1>
      <p class="lead">${lead}</p></div>
      <div class="cta">${main}<button class="big ghost" data-go="tests">${I('layout-grid')}${T('Sections', 'Boʻlimlar')}</button></div>
     </div></section>
     <div class="pdg">
      <div class="card pdt" id="pdLvl"><div class="pdl">${I('graduation-cap')}${T('My level', 'Darajam')}</div>${lvCard}</div>
      <div class="card pdt pd-weak"><div class="pdl">${I('target')}${T('Weakest spot', 'Eng zaif joy')}</div>${weakCard}</div>
      <div class="card pdt"><div class="pdl">${I('notebook-pen')}${T('Mistake book', 'Xato daftari')}</div>${bookCard}</div>
      <div class="card pdt pd-str"><div class="pdl">${I('flame')}${T('Streak', 'Ketma-ket kunlar')}</div><div class="pdv">${s.n}<small> ${T(s.n === 1 ? 'day' : 'days', 'kun')}</small></div><div class="wkd">${dots}</div><div class="wkl">${WD.map(x => `<span>${x}</span>`).join('')}</div></div>
     </div>
     ${fresh && !U.onb ? `<button class="card pdonb" data-go="welcome"><span class="pdi" style="--c:#16a06a">${I('sparkles')}</span><span><b>${T('Tell us your target · 1 minute', 'Maqsadingizni ayting · 1 daqiqa')}</b><small class="note">${T('5 questions: exam date, target level, what is hard', '5 ta savol: imtihon sanasi, maqsad daraja, nima qiyin')}</small></span>${I('arrow-right')}</button>` : ''}
     <div class="card pdt pd-today" id="pdToday" hidden></div>
     ${window.hubCards ? hubCards({ title: T('Sections', 'Boʻlimlar') }) : ''}<span id="pdEnd"></span>${window.prepBanner ? prepBanner() : ''}`;
    const pw = $q('#pdWeak'); if (pw && U.w) pw.onclick = () => { pw.disabled = true; uxPractise(U.w.s, U.w.p) };
    if (window.prepExtra) prepExtra('dashboard');
    reveal();
    fillDash(me);
  }
  const lvLbl = v => v >= 65 ? 'C1' : v >= 51 ? 'B2' : v >= 38 ? 'B1' : T('below B1', 'B1 dan past');
  /* Premium personal plan: today's task from the plan (only shown to Premium students) */
  async function fillDash(me) {
    let prem = false, g = null;
    try { prem = !!(await within(typeof pmState === 'function' ? pmState() : Promise.resolve(false), 6000)) } catch (e) { }
    try { g = prem && typeof pmGoal === 'function' ? await within(pmGoal(), 6000) : null } catch (e) { }
    const t = $q('#pdToday'); if (!t || cv() !== 'home' || !prem) return;
    const head = (n, x) => `<div class="pdl">${I(n)}${x}</div>`;
    let tb = '';
    if (g && g.plan && typeof pmDayNo === 'function') {
      const dn = pmDayNo(g), D = g.plan.days || [], day = D[dn - 1];
      if (!day) tb = `<b class="pdb">${T('Your plan is finished.', 'Rejangiz tugadi.')}</b><p class="note">${T('Build next month\'s plan.', 'Keyingi oy uchun reja tuzing.')}</p><button class="pri" data-go="goal">${I('sparkles')}${T('New plan', 'Yangi reja')}</button>`;
      else if (day.rest && !day.tasks.length) tb = `<b class="pdb">${T('Rest day', 'Dam olish kuni')}</b><p class="note">${T('If you like, review word cards for 10 minutes.', 'Xohlasangiz, 10 daqiqa soʻz kartalarini takrorlang.')}</p><button data-go="cards">${I('layers')}${T('Word cards', 'Soʻz kartalari')}</button>`;
      else {
        const left = day.tasks.map((x, i) => [x, i]).filter(([, i]) => !g.done?.[dn + ':' + i]), dd = day.tasks.length - left.length;
        const nx = left[0] && left[0][0], k = nx && (SK[nx.s] || SK.review);
        tb = nx ? `<div class="pdtask"><span class="pdi" style="--c:${k[1]}">${I(k[0])}</span><span><b class="pdb">${esc(nx.t)}</b><small class="note">${dn}-${T('day', 'kun')} · ${esc(day.focus || '')}${nx.m ? ' · ~' + nx.m + ' ' + T('min', 'daq') : ''}</small></span></div><div class="pbar2"><i style="width:${Math.round(dd / day.tasks.length * 100)}%"></i></div><p class="note">${T('Done', 'Bajarildi')}: ${dd}/${day.tasks.length}</p><div class="row"><button class="pri" ${nx.go ? `data-go="${esc(nx.go)}"${nx.id ? ` data-id="${esc(nx.id)}"` : ''}` : 'data-go="plan"'}>${T('Start', 'Boshlash')} ${I('arrow-right')}</button><button data-go="plan">${T('Whole plan', 'Butun reja')}</button></div>`
          : `<b class="pdb">${I('circle-check', 't-ok')} ${T('Today\'s plan is done. Great work!', 'Bugungi reja bajarildi. Barakalla!')}</b><p class="note">${T('Come back tomorrow for new tasks.', 'Ertaga yangi vazifalar uchun qayting.')}</p><button data-go="plan">${T('Open my plan', 'Rejani ochish')}</button>`;
      }
    } else tb = `<b class="pdb">${T('Build your 1-month plan', '1 oylik rejangizni tuzing')}</b><p class="note">${T('9 short questions, then a day-by-day plan and Telegram reminders.', '9 ta qisqa savol, keyin kunma-kun reja va Telegram eslatmalar.')}</p><button class="pri" data-go="goal">${I('sparkles')}${T('Build my plan', 'Reja tuzish')}</button>`;
    t.innerHTML = head('star', T('My Premium plan', 'Premium rejam')) + tb; t.hidden = false;
  }

  window.prepHome = function () { hooks(); const me = window.ME && ME(); document.body.classList.toggle('plnd', !me); return me ? dashboard(me) : landing() };

  /* reveal on scroll (landing and dashboard) */
  function reveal() {
    const E = app.querySelectorAll('.rv,.hubc,.hubp');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(R => R.forEach(r => { if (r.isIntersecting) { r.target.classList.add('in'); io.unobserve(r.target) } }), { rootMargin: '0px 0px -40px 0px' });
    E.forEach((e, i) => { e.classList.add('rvh'); e.style.setProperty('--d', (i % 6) * 60 + 'ms'); io.observe(e) });
  }

  /* ---------- mobile bottom menu: Bosh · Multilevel ▴ · Mashqlar ▴ · Vositalar ▴ · Men ▴ (plan, leaderboard, Premium, profile) ---------- */
  const TABG = { ml: 'ml', ex: 'ex', tools: 'tools', plan: 'me', leaders: 'me', premium: 'me', me: 'me' };
  const tabOf = v => ['home', 'check', 'welcome'].includes(v) ? 'home' : TABG[window.prepGroupOf ? prepGroupOf(v) : ''] || 'home';
  const SHT = () => ({ ml: 'Multilevel', ex: T('Exercises', 'Mashqlar'), tools: T('Tools', 'Vositalar'), me: T('Me', 'Men') });
  function sheetItems(k) {
    const prem = !!(window.pmIsPrem && window.pmIsPrem());
    const it = ([go, n, c, name, sub, pm]) => `<button class="shi" data-go="${go}" style="--c:${c}"><span class="dic">${I(n)}</span><span><b>${name}${pm && !prem ? ' <span class="xb">Premium</span>' : ''}</b><small>${sub}</small></span></button>`;
    const C = window.prepCats ? prepCats() : { ml: [], mlx: [], ex: [], me: [] };
    const all = id => `<button class="shi shall" data-go="tests" data-id="${id}"><span class="dic" style="--c:#5b6b80">${I('layout-grid')}</span><span><b>${T('All sections', 'Barcha boʻlimlar')}</b><small>${T('Everything in one list', 'Hammasi bir roʻyxatda')}</small></span></button>`;
    if (k === 'ml') return C.ml.map(it).join('') + C.mlx.map(it).join('') + all('ml');
    if (k === 'ex') return C.ex.map(it).join('') + all('ex');
    if (k === 'me') { const me = window.ME && ME(); return it(['account', 'user', '#0f2a4a', me ? T('My profile', 'Mening profilim') : T('Log in', 'Kirish'), me ? T('Points, homework, Telegram', 'Ballar, vazifalar, Telegram') : T('With your phone number', 'Telefon raqam bilan')]) + C.me.map(it).join('') }
    return window.prepTools ? prepTools().map(it).join('') : '';
  }
  function closeSheet() { const s = $q('#psheet'); if (!s) return; s.classList.remove('open'); document.querySelectorAll('#tabbar [aria-expanded]').forEach(b => b.setAttribute('aria-expanded', 'false')); setTimeout(() => { if (!s.classList.contains('open')) s.hidden = true }, 260) }
  function openSheet(k) {
    let s = $q('#psheet');
    if (!s) { s = document.createElement('div'); s.id = 'psheet'; s.hidden = true; s.innerHTML = '<div class="shb"></div><div class="shp" role="dialog" aria-modal="true"><span class="shg"></span><h3></h3><div class="shl"></div></div>'; document.body.appendChild(s);
      s.querySelector('.shb').onclick = closeSheet; s.addEventListener('click', e => { if (e.target.closest('[data-go]')) closeSheet() }) }
    if (s.classList.contains('open') && s.dataset.k === k) return closeSheet();
    s.dataset.k = k; s.querySelector('h3').textContent = SHT()[k]; s.querySelector('.shl').innerHTML = sheetItems(k);
    s.hidden = false; requestAnimationFrame(() => s.classList.add('open'));
    document.querySelectorAll('#tabbar [data-sheet]').forEach(b => b.setAttribute('aria-expanded', b.dataset.sheet === k));
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet() });
  function tabs(view) {
    let bar = document.getElementById('tabbar');
    const on = !(window.isT && isT());
    document.body.classList.toggle('tabon', on);
    closeSheet();
    if (!on) { if (bar) bar.remove(); return }
    if (!bar) { bar = document.createElement('nav'); bar.id = 'tabbar'; bar.className = 'tabbar ptab'; document.body.appendChild(bar);
      bar.addEventListener('click', e => { const b = e.target.closest('[data-sheet]'); if (b) openSheet(b.dataset.sheet) }) }
    bar.setAttribute('aria-label', T('Main menu', 'Asosiy menyu'));
    const cur = tabOf(view), me = window.ME && ME();
    const t = [['home', 'house', T('Home', 'Bosh')], ['ml', 'layers', 'Multilevel', 1], ['ex', 'puzzle', T('Exercises', 'Mashqlar'), 1], ['tools', 'zap', T('Tools', 'Vositalar'), 1], ['me', 'user', me ? esc(me.name.split(' ')[0]) : T('Me', 'Men'), 1]];
    bar.innerHTML = t.map(([k, n, l, sh]) => `<button ${sh ? `type="button" data-sheet="${k}" aria-haspopup="dialog" aria-expanded="false"` : `data-go="${k}"`} class="${k === cur ? 'on' : ''}"${k === cur ? ' aria-current="page"' : ''}><span class="ic">${I(n)}</span><span>${l}</span></button>`).join('');
  }
  let origTabs = null;
  try { Object.defineProperty(window, 'hubTabs', { configurable: true, get: () => tabs, set: v => { origTabs = v } }) } catch (e) { }

  /* ---------- header theme button, start-up ---------- */
  function boot() {
    hooks();
    const h = $q('header'); if (h && !$q('#pmPill')) { const p = document.createElement('button'); p.id = 'pmPill'; p.type = 'button'; p.className = 'pmpill'; p.dataset.go = 'premium'; p.innerHTML = I('star') + '<span>Premium</span>'; h.appendChild(p) }
    if (h && !$q('#thBtn')) { const b = document.createElement('button'); b.id = 'thBtn'; b.className = 'thb'; b.type = 'button'; b.onclick = window.prepToggleTheme; h.appendChild(b); applyTheme() }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  addEventListener('load', boot);
})();
