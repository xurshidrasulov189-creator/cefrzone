/* CEFRprep — admin dashboard, part 2 (adds to view 'stats' from admin.js):
   student finder + profile, CSV export, money, retention cohorts, sources → sign-ups → payments,
   section reach (free vs Premium), levels and exam dates, groups, weekly results, unused tests.
   Needs tools/admin_insights.sql in Supabase; without it the first page works as before and shows a note. */
(function () {
  if (typeof RV === 'undefined' || !RV.stats) return;
  const css = `
.ad .find{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}.ad .find input{flex:1;min-width:200px;max-width:420px}
.ad .co td,.ad .co th{text-align:center;font-variant-numeric:tabular-nums}.ad .co td:first-child,.ad .co th:first-child{text-align:left}
.ad .co td.c{border-radius:4px;font-weight:600}@media(max-width:600px){.ad .co{font-size:12px}.ad .co td,.ad .co th{padding:6px 3px}}.ad .cow{overflow-x:auto}
.ad .mb{display:flex;align-items:flex-end;gap:10px;height:170px;padding-top:18px}.ad .mb .c{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:12px;color:var(--mut)}
.ad .mb .bar{width:100%;max-width:56px;border-radius:4px 4px 0 0;background:var(--s2);min-height:2px;position:relative}.ad .mb .bar b{position:absolute;top:-17px;left:50%;transform:translateX(-50%);font-size:11px;color:var(--ink);white-space:nowrap}
.ad .pr{border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-top:10px;background:var(--card)}.ad .pr .kp{margin-top:10px;grid-template-columns:repeat(4,minmax(0,1fr))}
.ad .pr .k{padding:10px 12px}.ad .pr .k .v{font-size:20px}.ad .chip2{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;background:var(--soft);margin:2px 4px 2px 0}
.ad .tl{font-size:13px;width:auto}.ad .tl td:last-child{padding-left:16px}.ad details.pr>summary{list-style:none}.ad details.pr>summary::-webkit-details-marker{display:none}.ad details.pr>summary::before{content:'▸';margin-right:2px}.ad details.pr[open]>summary::before{content:'▾'}.ad .tl td{padding:4px 6px}
.ad .tw{display:flex;flex-wrap:wrap;gap:4px}.ad .tw span{font-size:12px;padding:2px 7px;border-radius:6px;background:var(--soft);font-variant-numeric:tabular-nums}
.ad{--s3:#d9822b}html[data-pt=dark] .ad{--s3:#f0a04b}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const fmt = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const som = n => fmt(n) + ' soʻm';
  const dd = s => { if (!s) return '—'; const x = new Date(new Date(s).getTime() + 5 * 3600e3), z = n => String(n).padStart(2, '0'); return `${z(x.getUTCDate())}.${z(x.getUTCMonth() + 1)}.${String(x.getUTCFullYear()).slice(2)}` };
  const dm = s => s ? s.slice(8, 10) + '.' + s.slice(5, 7) : '—';
  const ago = s => { if (!s) return '—'; const m = Math.round((Date.now() - new Date(s)) / 60e3); return m < 60 ? Math.max(1, m) + ' ' + T('min ago', 'daq oldin') : m < 1440 ? Math.round(m / 60) + ' ' + T('h ago', 'soat oldin') : Math.round(m / 1440) + ' ' + T('d ago', 'kun oldin') };
  const tg = ph => ph ? `<a href="https://t.me/+${esc(ph)}" target="_blank" rel="noopener">+${esc(ph)}</a>` : '';
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const none = () => `<p class="note2">${T('No data yet.', 'Hali maʼlumot yoʻq.')}</p>`;
  const KN = () => ({ reading: 'Reading', listening: 'Listening', writing: 'Writing', speaking: T('Speaking practice', 'Speaking mashq'), mock: 'Speaking mock', tutor: 'AI tutor', cards: T('Word cards', 'Soʻz kartalari'), article: T('Articles', 'Maqolalar'), podcast: T('Podcasts', 'Podkastlar'), grammar: T('Grammar', 'Grammatika'), mbook: T('Mistake book', 'Xato daftari'), words: T('Words', 'Soʻzlar'), hwitem: T('Homework', 'Uy vazifa'), pay: T('Payment', 'Toʻlov'), topic: 'Speaking', quiz: 'Speaking quiz', mfix: T('Mistake fix', 'Xato tuzatish'), srs: T('Word cards', 'Soʻz kartalari') });
  const SRCN = () => ({ direct: T('Direct / link', 'Toʻgʻridan-toʻgʻri'), instagram: 'Instagram', telegram: 'Telegram', google: 'Google', yandex: 'Yandex', facebook: 'Facebook', youtube: 'YouTube', other: T('Other sites', 'Boshqa saytlar') });
  const hb = (rows, color) => { const max = Math.max(1, ...rows.map(r => r[1])); return `<div class="hb">${rows.map(([l, n, sub]) => `<span>${esc(l)}</span><div><div class="b" style="width:${Math.max(1, n / max * 100)}%;${color ? 'background:' + color : ''}"></div></div><span class="n">${fmt(n)}${sub ? ` <span class="note2" style="font-weight:400">${sub}</span>` : ''}</span>`).join('')}</div>` };

  /* ---- small line chart for weekly results (0–100%) ---- */
  function trendChart(D) {
    const W = 760, H = 220, L = 34, R = 16, Tp = 12, B = 24, w = W - L - R, h = H - Tp - B, n = D.length;
    const x = i => L + (n <= 1 ? w / 2 : i / (n - 1) * w), y = v => Tp + h - v / 100 * h;
    const S = [['r', 'var(--s1)', 'Reading %'], ['l', 'var(--s2)', 'Listening %'], ['w', 'var(--s3)', 'Writing (/75 → %)']];
    const val = (d, k) => d[k] == null ? null : k === 'w' ? Math.round(d.w / 75 * 100) : d[k];
    const path = k => { let p = '', on = false; D.forEach((d, i) => { const v = val(d, k); if (v == null) { on = false; return } p += (on ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); on = true }); return p };
    const dots = (k, c) => D.map((d, i) => { const v = val(d, k); return v == null ? '' : `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${c}"><title>${dm(d.d)}: ${v}%</title></circle>` }).join('');
    const grid = [0, 25, 50, 75, 100].map(v => `<line x1="${L}" x2="${L + w}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mut)">${v}</text>`).join('');
    const lab = D.map((d, i) => i % 2 === 0 || i === n - 1 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="var(--mut)">${dm(d.d)}</text>` : '').join('');
    return `<div class="lg">${S.map(s => `<span><i style="background:${s[1]}"></i>${s[2]}</span>`).join('')}</div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Average results by week', 'Haftalik oʻrtacha natijalar')}">${grid}${lab}${S.map(s => `<path d="${path(s[0])}" fill="none" stroke="${s[1]}" stroke-width="2" stroke-linejoin="round"/>${dots(s[0], s[1])}`).join('')}</svg>`;
  }

  function cohorts(C) {
    if (!C.some(c => c.n)) return none();
    const cell = (p, n) => { if (p == null) return '<td></td>'; const v = pct(p, n); return `<td class="c" title="${p}/${n}" style="background:color-mix(in srgb,var(--s2) ${Math.round(8 + v * .8)}%,var(--card));${v > 55 ? 'color:#fff' : ''}">${n ? v + '%' : '—'}</td>` };
    return `<div class="cow"><table class="co"><tr><th>${T('Joined (week of)', 'Qoʻshilgan hafta')}</th><th>${T('people', 'kishi')}</th><th>${T('week 1', '1-hafta')}</th><th>2</th><th>3</th><th>4</th><th>5</th></tr>${C.map(c => `<tr><td>${dm(c.w)}</td><td>${c.n}</td>${(c.r || []).map(p => cell(p, c.n)).join('')}</tr>`).join('')}</table></div>`;
  }

  function months(M) {
    const max = Math.max(1, ...M.map(m => m.sum)), MN = T('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec', 'Yan Fev Mar Apr May Iyn Iyl Avg Sen Okt Noy Dek').split(' ');
    return `<div class="mb">${M.map(m => `<div class="c"><div class="bar" style="height:${Math.max(1, m.sum / max * 100)}%" title="${som(m.sum)} · ${T('new', 'yangi')} ${m.new} · ${T('renewed', 'uzaytirgan')} ${m.ren}"><b>${m.sum >= 1e6 ? (m.sum / 1e6).toFixed(1) + 'M' : m.sum ? Math.round(m.sum / 1000) + 'k' : '0'}</b></div><div style="margin-top:4px">${MN[+m.m.slice(5) - 1]}</div><div style="font-size:11px">${m.new}+${m.ren}</div></div>`).join('')}</div>`;
  }

  /* ---- student finder ---- */
  function profile(p, i) {
    const r = p.r || {}, l = p.l || {}, w = p.w || {}, g = p.goal;
    return `<details class="pr"${i ? '' : ' open'}><summary class="row" style="gap:8px;flex-wrap:wrap;align-items:baseline;cursor:pointer"><b style="font-size:18px">${esc(p.name)}</b>${p.prem ? `<span class="pl">⭐ ${T('until', 'gacha')} ${dd(p.until)}</span>` : p.until ? `<span class="pl">${T('Premium ended', 'Premium tugagan')} ${dd(p.until)}</span>` : ''}${p.tg ? '<span class="pl">Telegram ✓</span>' : ''}<span class="note2">${tg(p.phone)}</span></summary>
     <div class="note2" style="margin-top:4px">${esc(p.group || '')} · ${T('joined', 'qoʻshilgan')} ${dd(p.joined)} · ${T('last seen', 'oxirgi kirgan')} ${ago(p.seen)} · ${T('days on site', 'saytda boʻlgan kunlar')} ${p.days || 0} · ${T('came from', 'qayerdan')} ${esc(SRCN()[p.src] || p.src || '—')}</div>
     <div class="kp">
      <div class="k"><div class="l">Reading</div><div class="v">${r.p != null ? r.p + '%' : '—'}</div><div class="s">${r.n || 0} ${T('tests', 'test')}</div></div>
      <div class="k"><div class="l">Listening</div><div class="v">${l.p != null ? l.p + '%' : '—'}</div><div class="s">${l.n || 0} ${T('tests', 'test')}</div></div>
      <div class="k"><div class="l">Writing</div><div class="v">${w.s != null ? w.s + '/75' : '—'}</div><div class="s">${w.n || 0} ${T('tries', 'urinish')}${w.best != null ? ' · max ' + w.best : ''}</div></div>
      <div class="k"><div class="l">${T('Points · paid', 'Ball · toʻlagan')}</div><div class="v">${fmt(p.pts)}</div><div class="s">${som(p.paid)} (${p.pays || 0})</div></div></div>
     <div style="margin-top:8px"><span class="chip2">Speaking ${p.sp || 0}</span><span class="chip2">AI tutor ${p.tutor || 0}</span>${g ? `<span class="chip2">🎯 ${esc(g.cur || '?')} → ${esc(g.target || '?')}</span><span class="chip2">${T('exam', 'imtihon')} ${g.exam ? esc(dm(g.exam) + '.' + g.exam.slice(2, 4)) : T('not set', 'belgilanmagan')}</span><span class="chip2">${T('plan tasks done', 'reja vazifalari')} ${g.done}</span>` : `<span class="chip2">${T('no monthly plan', 'oylik reja yoʻq')}</span>`}</div>
     ${(p.feed || []).length ? `<table class="tl" style="margin-top:8px">${p.feed.map(f => `<tr><td style="white-space:nowrap">${dd(f.at)}</td><td>${esc(KN()[f.k] || f.k)}</td><td>${esc(f.x && f.x !== 'x' ? f.x : '')}</td></tr>`).join('')}</table>` : `<p class="note2">${T('No actions yet.', 'Hali harakat yoʻq.')}</p>`}</details>`;
  }
  async function find(q, out) {
    q = q.trim(); if (q.length < 2) { out.innerHTML = ''; return }
    out.innerHTML = `<p class="note2">${T('Searching…', 'Qidirilmoqda…')}</p>`;
    try { const L = await rpc('admin_student', { pw: tpw(), q }); out.innerHTML = L.length ? L.map(profile).join('') + `<p class="note2" style="margin:6px 0 0">${L.length} ${T('found · tap a name to open', 'ta topildi · ochish uchun ismni bosing')}</p>` : `<p class="note2">${T('Nobody found.', 'Hech kim topilmadi.')}</p>` }
    catch (e) { out.innerHTML = `<p class="note2">${esc(e.message)}</p>` }
  }
  async function exportCsv(btn) {
    btn.disabled = true;
    try {
      const L = await rpc('admin_export', { pw: tpw() });
      const head = ['Ism', 'Telefon', 'Guruh', 'Qoʻshilgan', 'Oxirgi kirgan', 'Premium gacha', 'Telegram', 'Reading testlar', 'Reading %', 'Listening testlar', 'Listening %', 'Writing', 'Ball', 'Toʻlagan (soʻm)'];
      const c = v => { v = v == null ? '' : typeof v === 'boolean' ? (v ? 'ha' : 'yoʻq') : /^\d{4}-\d\d-\d\dT/.test(v) ? dd(v) : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v };
      const csv = '﻿' + [head, ...L].map(r => r.map(c).join(';')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = 'cefrprep_oquvchilar_' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000);
    } catch (e) { alert(e.message) }
    btn.disabled = false;
  }

  function render(I, days) {
    const P = { 1: T('today', 'bugun'), 7: T('7 days', '7 kun'), 30: T('30 days', '30 kun'), 90: T('90 days', '90 kun') }[days];
    const reach = (I.reach || []).filter(x => KN()[x.k]), act = I.act_n || 0, pa = I.prem_act || 0;
    const allK = ['reading', 'listening', 'writing', 'speaking', 'mock', 'cards', 'grammar', 'article', 'podcast', 'tutor', 'mbook', 'words'];
    const rmap = Object.fromEntries(reach.map(x => [x.k, x])), rrows = allK.map(k => [KN()[k], pct((rmap[k] || {}).n || 0, act), act ? `${(rmap[k] || {}).n || 0} ${T('ppl', 'kishi')} · ⭐ ${pct((rmap[k] || {}).pr || 0, pa)}%` : '']).sort((a, b) => b[1] - a[1]);
    const low = rrows.filter(r => r[1] < 15 && act >= 5).map(r => r[0]);
    const lv = (o) => ['A1', 'A2', 'B1', 'B2', 'C1', '?'].filter(k => o && o[k]).map(k => [k === '?' ? T("Don't know", 'Bilmaydi') : k, o[k]]);
    const tw = L => L.length ? `<div class="tw">${L.map(t => `<span>${t}</span>`).join('')}</div>` : `<p class="note2" style="margin:0">✅ ${T('All tests were used.', 'Hamma testlar ishlatilgan.')}</p>`;
    const mix = (I.plan_mix || []).map(m => `${m.days >= 80 ? T('3 months', '3 oy') : m.days >= 25 ? T('1 month', '1 oy') : m.days + ' ' + T('days', 'kun')}: ${m.n} (${som(m.sum)})`).join(' · ');
    return `
     <h2>💰 ${T('Money and Premium', 'Pul va Premium')}</h2>
     <div class="kp" style="margin-top:0">
      <div class="k"><div class="l">${T('Revenue, all time', 'Jami daromad')}</div><div class="v" style="font-size:24px">${som(I.rev_all)}</div><div class="s">${fmt(I.payers)} ${T('paying students', 'toʻlagan oʻquvchi')}</div></div>
      <div class="k"><div class="l">${T('Average per payer', 'Bir toʻlovchidan oʻrtacha')}</div><div class="v" style="font-size:24px">${som(I.ltv)}</div><div class="s">${T('all payments together', 'barcha toʻlovlari birga')}</div></div>
      <div class="k"><div class="l">${T('Paid again', 'Qayta toʻlaganlar')}</div><div class="v">${pct(I.repeat, I.payers)}%</div><div class="s">${fmt(I.repeat)} / ${fmt(I.payers)}</div></div>
      <div class="k"><div class="l">${T('Days from sign-up to 1st payment', 'Roʻyxatdan 1-toʻlovgacha')}</div><div class="v">${I.to_pay_days != null ? Math.max(0, I.to_pay_days) : '—'}</div><div class="s">${T('median, days', 'mediana, kun')}${I.declined ? ' · ' + T('declined', 'rad etilgan') + ' ' + I.declined : ''}</div></div>
     </div>
     <div class="g2" style="margin-top:12px">
      <div class="card"><h3 style="margin-top:0">${T('Revenue by month', 'Oylik daromad')}</h3>${months(I.months || [])}<p class="note2" style="margin:10px 0 0">${T('Under each month: new payers + renewals.', 'Har oy ostida: yangi toʻlovchilar + uzaytirganlar.')}${mix ? '<br>' + P + ': ' + esc(mix) : ''}</p></div>
      <div class="card"><h3 style="margin-top:0">🔁 ${T('Win back: Premium ended (30 days)', 'Qaytarish: Premium tugagan (30 kun)')} (${(I.lapsed || []).length})</h3>${(I.lapsed || []).length ? `<table>${I.lapsed.slice(0, 12).map(r => `<tr><td>${esc(r.name)}${r.tg ? ' <span class="pl">TG</span>' : ''}<div class="note2">${T('active', 'faol')}: ${ago(r.last)}</div></td><td>${dd(r.until)}</td><td>${tg(r.phone)}</td></tr>`).join('')}</table>` : '<p class="note2">—</p>'}
       <p class="note2" style="margin:12px 0 6px"><b>😴 ${T('Premium, but not studying (5+ days)', 'Premium bor, lekin 5+ kun ishlamagan')} (${(I.prem_quiet || []).length})</b></p>${(I.prem_quiet || []).length ? `<table>${I.prem_quiet.slice(0, 10).map(r => `<tr><td>${esc(r.name)}</td><td>${r.last ? ago(r.last) : T('never', 'hech qachon')}</td><td>${tg(r.phone)}</td></tr>`).join('')}</table>` : '<p class="note2">—</p>'}
       <p class="note2" style="margin:8px 0 0">${T('A short message to these people now helps them renew.', 'Bu odamlarga hozir qisqa xabar yozish ularni uzaytirishga undaydi.')}</p></div>
     </div>

     <h2>📣 ${T('Which source brings paying students', 'Qaysi manba toʻlovchi olib keladi')}</h2>
     <div class="card">${(I.src_conv || []).length ? `<table><tr><th>${T('Source', 'Manba')}</th><th>${T('visitors', 'tashrif')} · ${P}</th><th>${T('signed up', 'roʻyxatdan oʻtgan')} · ${P}</th><th>${T('paid (all time)', 'toʻlagan (jami)')}</th></tr>${I.src_conv.map(s => `<tr><td>${esc(SRCN()[s.s] || s.s)}</td><td>${fmt(s.v)}</td><td>${fmt(s.st)}</td><td><b>${fmt(s.p)}</b></td></tr>`).join('')}</table>` : none()}
      <p class="note2" style="margin:10px 0 0">${T('A student’s source is where their device first came from. Add ?src=insta_dec to a post link to track one post.', 'Oʻquvchi manbasi — qurilmasi birinchi marta qayerdan kelgani. Bitta postni kuzatish uchun havolaga ?src=insta_dek qoʻshing.')}</p></div>

     <h2>🔁 ${T('Do new students come back?', 'Yangi oʻquvchilar qaytib kelyaptimi?')}</h2>
     <div class="card">${cohorts(I.cohorts || [])}<p class="note2" style="margin:10px 0 0">${T('Each row = students who joined that week. Cells = share who did something in week 1, 2, 3… after joining.', 'Har qator — oʻsha haftada qoʻshilganlar. Kataklar — qoʻshilgandan keyin 1, 2, 3… haftada nimadir ishlaganlar ulushi.')}</p></div>

     <h2>🧭 ${T('Which sections students reach', 'Qaysi boʻlimlarga yetib borishyapti')} · ${P}</h2>
     <div class="g2">
      <div class="card"><h3 style="margin-top:0">${T('% of active students who used it', 'Faol oʻquvchilarning necha % i ishlatgan')}</h3>${act ? hb(rrows.map(r => [r[0], r[1], '%' + (r[2] ? ' · ' + r[2] : '')])) : none()}
       ${low.length ? `<p class="note2" style="margin:10px 0 0">⚠️ ${T('Hardly used', 'Deyarli ishlatilmayapti')}: <b>${esc(low.join(', '))}</b>. ${T('Promote them in Telegram or on the home page.', 'Ularni Telegram yoki bosh sahifada targʻib qiling.')}</p>` : ''}
       <p class="note2" style="margin:6px 0 0">${fmt(act)} ${T('active students', 'faol oʻquvchi')}, ${T('of them', 'ulardan')} ⭐ ${fmt(pa)}. ⭐ % = ${T('share of active Premium students.', 'faol Premium oʻquvchilar ulushi.')}</p></div>
      <div class="card"><h3 style="margin-top:0">🎯 ${T('Levels (from monthly plans)', 'Darajalar (oylik reja anketasidan)')}</h3>${I.goals ? `<p class="note2" style="margin:0 0 6px">${T('Now', 'Hozir')}</p>${hb(lv(I.lv_cur))}<p class="note2" style="margin:12px 0 6px">${T('Goal', 'Maqsad')}</p>${hb(lv(I.lv_target), 'var(--s2)')}` : none()}<p class="note2" style="margin:10px 0 0">${fmt(I.goals)} ${T('students filled the plan form.', 'oʻquvchi reja anketasini toʻldirgan.')}</p></div>
     </div>
     <div class="card" style="margin-top:12px"><h3 style="margin-top:0">📅 ${T('Exams in the next 30 days', 'Keyingi 30 kundagi imtihonlar')} (${(I.exams || []).length})</h3>${(I.exams || []).length ? `<table><tr><th>${T('Exam', 'Imtihon')}</th><th>${T('Name', 'Ism')}</th><th>${T('Level', 'Daraja')}</th><th>${T('Phone', 'Telefon')}</th></tr>${I.exams.slice(0, 25).map(r => `<tr><td>${esc(dm(r.exam))}</td><td>${esc(r.name)}${r.prem ? ' <span class="pl">⭐</span>' : ''}</td><td>${esc(r.cur || '?')} → ${esc(r.target || '?')}</td><td>${tg(r.phone)}</td></tr>`).join('')}</table>` : `<p class="note2">${T('Nobody entered an exam date in the next 30 days.', 'Keyingi 30 kunga imtihon sanasini hech kim kiritmagan.')}</p>`}<p class="note2" style="margin:10px 0 0">${T('Good people to offer a full mock or Premium before the exam.', 'Imtihondan oldin toʻliq mock yoki Premium taklif qilish uchun mos odamlar.')}</p></div>

     <h2>📈 ${T('Results week by week', 'Natijalar haftama-hafta')}</h2>
     <div class="card">${(I.trend || []).some(t => t.r != null || t.l != null || t.w != null) ? trendChart(I.trend) : none()}<p class="note2" style="margin:10px 0 0">${T('Average correct answers of all students (12 weeks). Going up = students are improving.', 'Barcha oʻquvchilarning oʻrtacha toʻgʻri javoblari (12 hafta). Koʻtarilsa — oʻquvchilar oʻsyapti.')}</p></div>

     ${(I.groups || []).length > 1 ? `<h2>👥 ${T('Groups', 'Guruhlar')} · ${P}</h2><div class="card"><table><tr><th>${T('Group', 'Guruh')}</th><th>${T('students', 'oʻquvchi')}</th><th>${T('active', 'faol')}</th><th>⭐</th><th>Reading</th><th>Listening</th><th>Writing</th></tr>${I.groups.map(g => `<tr><td>${esc(g.name)}</td><td>${g.n}</td><td>${g.act} <span class="note2">(${pct(g.act, g.n)}%)</span></td><td>${g.prem}</td><td>${g.r != null ? g.r + '%' : '—'}</td><td>${g.l != null ? g.l + '%' : '—'}</td><td>${g.w != null ? g.w + '/75' : '—'}</td></tr>`).join('')}</table></div>` : ''}

     <h2>🗂 ${T('Tests nobody opened (90 days)', 'Hech kim ochmagan testlar (90 kun)')}</h2>
     <div class="g2">
      <div class="card"><h3 style="margin-top:0">Reading (${(I.unused_r || []).length})</h3>${tw(I.unused_r || [])}</div>
      <div class="card"><h3 style="margin-top:0">Listening (${(I.unused_l || []).length})</h3>${tw(I.unused_l || [])}</div>
      <div class="card"><h3 style="margin-top:0">${T('Most used Writing tests', 'Eng koʻp ishlangan Writing testlar')}</h3>${(I.tests_w || []).length ? `<table><tr><th>Test</th><th>${T('tries', 'urinish')}</th><th>${T('avg. score', 'oʻrtacha ball')}</th></tr>${I.tests_w.map(t => `<tr><td>Test ${t.t}</td><td>${t.n}</td><td>${t.s != null ? t.s + '/75' : '—'}</td></tr>`).join('')}</table>` : none()}
       <p class="note2" style="margin:10px 0 0">${P}: ${T('full mocks', 'toʻliq mock')} ${(I.w_tasks || {}).mock || 0} · Task 1.1 ${(I.w_tasks || {}).t11 || 0} · Task 1.2 ${(I.w_tasks || {}).t12 || 0} · Task 2 ${(I.w_tasks || {}).t2 || 0}</p></div>
      <div class="card"><h3 style="margin-top:0">${T('Other tools', 'Boshqa vositalar')} · ${P}</h3>${hb([[T('AI tutor questions', 'AI tutor savollari'), I.tutor_n || 0], [T('Free demo tests', 'Bepul demo testlar'), I.demo_n || 0]])}</div>
     </div>`;
  }

  const orig = RV.stats;
  RV.stats = async function (arg) {
    await orig.apply(this, arguments);
    const ad = app.querySelector('.ad'); if (!ad || (window.__curView && window.__curView() !== 'stats')) return;
    const days = store.get('adDays', 7) || 7;
    // finder + export under the title
    const top = ad.querySelector('.top'), bar = document.createElement('div');
    bar.innerHTML = `<form class="find" id="adFind"><input id="adQ" type="search" placeholder="🔎 ${T('Find a student: name or phone', 'Oʻquvchini topish: ism yoki telefon')}" autocomplete="off"><button type="submit">${T('Find', 'Topish')}</button><button type="button" id="adCsv">⬇️ ${T('All students (Excel)', 'Barcha oʻquvchilar (Excel)')}</button></form><div id="adRes"></div>`;
    top.after(bar);
    const out = bar.querySelector('#adRes');
    bar.querySelector('#adFind').onsubmit = e => { e.preventDefault(); find(bar.querySelector('#adQ').value, out) };
    bar.querySelector('#adCsv').onclick = e => exportCsv(e.currentTarget);
    // part 2 at the end of the page
    const more = document.createElement('div'); more.innerHTML = `<h2>💰 ${T('More analysis', 'Chuqur tahlil')}</h2>` + skel(2); ad.appendChild(more);
    let I;
    try { I = await rpc('admin_insights', { pw: tpw(), p_days: days }) }
    catch (e) {
      more.innerHTML = `<div class="card" style="margin-top:20px"><h3 style="margin-top:0">💰 ${T('More analysis', 'Chuqur tahlil')}</h3><p class="note2">${/could not find|schema|does not exist/i.test(e.message) ? T('Run admin_insights.sql in Supabase (SQL Editor → New query → paste → Run) to see money, retention, sources, levels and the student finder.', 'Pul, qaytish, manbalar, darajalar va oʻquvchi qidiruvini koʻrish uchun Supabase’da admin_insights.sql ni ishga tushiring (SQL Editor → New query → paste → Run).') : esc(e.message)}</p></div>`;
      return;
    }
    if (!document.body.contains(more)) return;
    more.innerHTML = render(I, days);
  };
})();
