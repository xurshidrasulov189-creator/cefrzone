/* CEFRprep "easy to follow" layer (2026-12-09), prep site only. Three signature features and a first-visit flow:
   - #welcome  5 short questions before sign-up → "your route" card → level test (data: mls_onb)
   - #level    level test: 3 short parts (Listening P2, Listening P5, Reading P3 of Test 3), ~20 min → 0–75 estimate (mls_lvl)
   - #map      level map: every Reading / Listening part, accuracy, points lost, the part that costs the most, next task
   - #mistakes mistake book: every wrong answer with its Uzbek explanation, asked again 1 → 3 → 7 days later (mls_mbook)
   - #today    "Bugungi 20 daqiqa": one button a day = 5 mistakes + 1 weak part + 5 words (mls_today)
   Attempts are recorded by wrapping rdResult / lsResult (mls_patt). A route (mls_route) strings tests together
   (level test, today) and shows a "next step" banner on top of each result page.
   Uses the main script's helpers (T, esc, app, go, store, ME, rdState, lsState, rdLoad, lsLoad …) at call time only. */
(function () {
  if (window.SITE !== 'prep') return;
  const I = (n, c) => window.LI ? LI(n, c) : '';
  const q$ = s => app.querySelector(s);
  const cv = () => window.__curView ? __curView() : 'home';
  const DAY = () => Math.floor((Date.now() + 5 * 36e5) / 864e5);
  const G = (k, d) => store.get(k, d), S = (k, v) => store.set(k, v);
  const lvOf = s => s == null ? '—' : s >= 65 ? 'C1' : s >= 51 ? 'B2' : s >= 38 ? 'B1' : T('below B1', 'B1 dan past');
  const LVC = { C1: '#7c3aed', B2: '#2f6fd6', B1: '#14a39a' };
  const chip = l => `<span class="xlv" style="--c:${LVC[l] || '#9a6b00'}">${esc(l)}</span>`;
  const to75 = (c, n) => window.cz75 ? cz75(c, n) : Math.round(c / n * 75);
  const SKN = { r: 'Reading', l: 'Listening' };
  const SKC = { r: '#2f6fd6', l: '#14a39a' };
  const SKI = { r: 'book-open', l: 'headphones' };
  const PARTS = { r: [1, 2, 3, 4, 5], l: [1, 2, 3, 4, 5, 6] };
  const NQ = { r: { 1: 6, 2: 8, 3: 6, 4: 9, 5: 6 }, l: { 1: 8, 2: 6, 3: 4, 4: 5, 5: 6, 6: 6 } };
  const PN = (s, p) => { try { return s === 'r' ? rdPN(p) : lsPN(p) } catch (e) { return 'Part ' + p } };
  const MIN = { r: { 1: 6, 2: 10, 3: 9, 4: 14, 5: 10 }, l: { 1: 5, 2: 5, 3: 5, 4: 5, 5: 7, 6: 6 } };
  /* one short Uzbek strategy per part (shown on the map and in the mistake book) */
  const TIP = {
    r: {
      1: ['Look at the words around the gap: noun or verb, singular or plural? The answer is a word from the same text.', 'Boʻshliq atrofiga qarang: ot kerakmi yoki feʼl, birlikmi yoki koʻplik? Javob shu matndagi soʻz.'],
      2: ['Underline 2–3 needs of each person (time, price, place), then find the advert that meets ALL of them.', 'Har bir odamning 2–3 ta talabini (vaqt, narx, joy) belgilang va HAMMASIGA mos eʼlonni toping.'],
      3: ['Read the first and last sentence of the paragraph: the heading is its main idea, not one detail.', 'Paragrafning birinchi va oxirgi gapini oʻqing: sarlavha bitta detal emas, asosiy gʻoya.'],
      4: ['Questions follow the text order. True / False / No info: if the text does not say it, the answer is No info.', 'Savollar matn tartibida. True / False / No info: matnda aytilmagan boʻlsa, javob No info.'],
      5: ['Find the paragraph the summary covers first; then check the part of speech each gap needs.', 'Avval summary qaysi paragrafga tegishli ekanini toping, keyin har bir boʻshliqqa qaysi soʻz turkumi kerakligini aniqlang.'],
    },
    l: {
      1: ['Listen for the question word (How often, Where, Why…): the right reply answers exactly that.', 'Savol soʻziga quloq soling (How often, Where, Why…): toʻgʻri javob aynan shunga javob beradi.'],
      2: ['Before the audio, guess what each gap needs: a number, a name, a noun. Check the spelling.', 'Audiodan oldin har bir boʻshliqqa nima kerakligini taxmin qiling: son, ism yoki ot. Imloni tekshiring.'],
      3: ['Speakers often mention several options; the answer is what they finally say they feel or do.', 'Soʻzlovchilar bir nechta variantni tilga oladi; javob ular oxirida nima his qilishi yoki qilishi.'],
      4: ['Follow the speaker on the map from the start point: left, right, opposite, next to.', 'Xaritada boshlangʻich nuqtadan soʻzlovchining yoʻlidan boring: left, right, opposite, next to.'],
      5: ['Read the questions in the pause. The words you hear are usually not the same words as in the options.', 'Pauzada savollarni oʻqing. Eshitgan soʻzlaringiz odatda variantdagi soʻzlar bilan bir xil boʻlmaydi.'],
      6: ['The sentence on the page is a paraphrase; write the exact word you hear, usually 1–2 words.', 'Qogʻozdagi gap qayta ifodalangan; eshitgan soʻzni aynan yozing, odatda 1–2 soʻz.'],
    },
  };
  const tip = (s, p) => { const x = TIP[s] && TIP[s][p]; return x ? T(x[0], x[1]) : '' };

  /* ---------- attempts (per part) ---------- */
  function partsOf(s, E) {
    const t = E.t, out = {};
    if (s === 'r') { const ps = E.mode === 'mock' ? [1, 2, 3, 4, 5] : [E.part]; for (const p of ps) { const q = rdQs(p); out[p] = [q.filter(x => rdOk(t, x, E.ans[x])).length, q.length] } }
    else { const ps = E.mode === 'mock' ? t.parts : [t.parts[E.part - 1]]; for (const P of ps) { const q = lsQs(P); out[P.n] = [q.filter(x => lsOk(t, x, E.ans[x])).length, q.length] } }
    return out;
  }
  function attempts() { return G('patt', []) }
  /* per-part stats: the last 3 attempts of that part (any test), seeded from older best results */
  function stats(s) {
    const A = attempts().filter(a => a.s === s), R = {};
    for (const p of PARTS[s]) {
      const L = A.filter(a => a.P && a.P[p]).slice(-3).map(a => a.P[p]);
      if (!L.length) { const B = G(s === 'r' ? 'rdbest' : 'lsbest', {}); for (const k in B) { const [, m, pp] = k.split(':'); if (m === 'part' && +pp === p && B[k] && B[k].n) L.push([B[k].c, B[k].n]) } }
      if (!L.length) { R[p] = null; continue }
      const c = L.reduce((x, y) => x + y[0], 0), n = L.reduce((x, y) => x + y[1], 0), nq = Math.round(n / L.length) || NQ[s][p];
      const acc = n ? c / n : 0;
      R[p] = { acc, k: L.length, nq, lost: Math.round((1 - acc) * nq * 75 / 35) };
    }
    return R;
  }
  function est(s) {
    const R = stats(s), known = PARTS[s].filter(p => R[p]);
    if (!known.length) return null;
    const avg = known.reduce((x, p) => x + R[p].acc, 0) / known.length;
    let e = 0; for (const p of PARTS[s]) e += (R[p] ? R[p].acc : avg) * NQ[s][p];
    return { v: to75(e, 35), known: known.length, all: PARTS[s].length };
  }
  function weakest() {
    let best = null;
    for (const s of ['r', 'l']) { const R = stats(s); for (const p of PARTS[s]) { const x = R[p]; if (x && (!best || x.lost > best.lost)) best = { s, p, ...x } } }
    return best;
  }
  /* a part to practise when there is no data yet: from the "hardest skill" answer, else Reading Part 1 */
  function firstPick() {
    const o = G('onb', null), h = (o && o.hard) || [];
    if (h.includes('l') && !h.includes('r')) return { s: 'l', p: 2 };
    return { s: 'r', p: h.includes('r') ? 3 : 1 };
  }

  /* ---------- mistake book ---------- */
  const MB = () => G('mbook', { items: {}, done: 0 });
  const BOX = [1, 3, 7];
  const clip = (x, n) => { x = String(x || '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 1) + '…' : x };
  const strip = x => String(x || '').replace(/<[^>]+>/g, ' ');
  /* the question text and its options, taken from the test data */
  function qInfo(s, t, q) {
    const P = s === 'r' ? t.parts[rdPartOf(q) - 1] : lsPartOf(t, q);
    let text = '', opts = null, mode = 'type';
    const find = (o, up) => {
      if (!o || typeof o !== 'object') return null;
      if (Array.isArray(o)) { for (const x of o) { const r = find(x, up); if (r) return r } return null }
      if (+o.n === q && (o.text || o.opts)) return { o, up };
      for (const k in o) if (k !== 'words' && k !== 'script' && typeof o[k] === 'object') { const r = find(o[k], o.opts || o.heads ? o : up); if (r) return r }
      return null;
    };
    const hit = find(P, P);
    if (hit) { text = hit.o.text || ''; opts = hit.o.opts || (hit.up && (hit.up.opts || hit.up.heads)) || P.opts || P.heads || null }
    if (!text) { const all = []; const walk = o => { if (typeof o === 'string') all.push(o); else if (o && typeof o === 'object') for (const k in o) if (k !== 'words' && k !== 'script') walk(o[k]) }; walk(P);
      const src = all.find(x => x.includes('{{' + q + '}}'));
      if (src) { const i = src.indexOf('{{' + q + '}}'), a = Math.max(src.lastIndexOf('.', i - 1), src.lastIndexOf('?', i - 1), src.lastIndexOf('!', i - 1)) + 1; let b = src.slice(i).search(/[.?!](\s|$)/); b = b < 0 ? src.length : i + b + 1;
        text = src.slice(a, b).replace('{{' + q + '}}', '_____').replace(/\{\{\d+\}\}/g, '…') } }
    const A = t.ans[q] || {};
    if (s === 'l' && P && P.type === 'reply') text = T('You hear: ', 'Siz eshitasiz: ') + (A.ev || '').replace(/^[“"]|[”"]$/g, '');
    if (opts && opts.length) mode = 'pick';
    if (s === 'r' && typeof rdTF === 'function' && rdTF(t, q)) { mode = 'pick'; opts = [{ k: 'TRUE', text: 'True' }, { k: 'FALSE', text: 'False' }, { k: 'NOT GIVEN', text: 'No info' }].filter(o => (t.ans[q].a || []).length) }
    if (P && P.type === 'map') { mode = 'reveal'; opts = null }
    if (s === 'r' && P && P.type === 'head') text = clip(strip(text), 420);
    return { x: clip(strip(text), 520), o: opts ? opts.slice(0, 12).map(o => ({ k: String(o.k), text: clip(strip(o.text), 150) })) : null, mode, type: P && P.type };
  }
  function bookAdd(s, E, wrong, right) {
    const B = MB(), t = E.t, now = Date.now(), day = DAY();
    for (const q of wrong) {
      const id = s + ':' + t.id + ':' + q, A = t.ans[q] || {}, inf = qInfo(s, t, q), part = s === 'r' ? rdPartOf(q) : lsPartOf(t, q).n;
      const show = s === 'r' ? rdShow : lsShow, ans = s === 'r' ? rdAns : lsAns;
      B.items[id] = { s, t: t.id, q, p: part, x: inf.x, o: inf.o, mode: inf.mode, a: A.a || [], y: clip(show(t, q, E.ans[q]) || '—', 120), ra: clip(ans(t, q), 160), uz: clip(A.uz || '', 700), ev: clip(A.evuz ? A.ev + ' — ' + A.evuz : A.ev || '', 300), at: now, box: 0, due: day + 1, miss: ((B.items[id] || {}).miss || 0) + 1 };
    }
    let fixed = 0;
    for (const q of right) { const id = s + ':' + t.id + ':' + q; if (B.items[id]) { delete B.items[id]; B.done = (B.done || 0) + 1; fixed++ } }
    const ids = Object.keys(B.items); if (ids.length > 200) ids.sort((a, b) => B.items[a].at - B.items[b].at).slice(0, ids.length - 200).forEach(k => delete B.items[k]);
    S('mbook', B); return fixed;
  }
  const dueList = () => { const B = MB(), d = DAY(); return Object.entries(B.items).filter(([, x]) => x.due <= d).sort((a, b) => a[1].due - b[1].due || a[1].at - b[1].at) };

  /* ---------- routes (level test, today) ---------- */
  const LEVEL = [{ s: 'l', t: 3, p: 2 }, { s: 'l', t: 3, p: 5 }, { s: 'r', t: 3, p: 3 }];
  const stepGo = st => [st.s === 'r' ? 'rtest' : 'ltest', `${st.t}|part|${st.p}`];
  const stepName = st => `${SKN[st.s]} · Part ${st.p}`;
  function startRoute(k, steps) { S('route', { k, steps, i: 0, res: [], at: Date.now() }); const [v, id] = stepGo(steps[0]); go(v, id) }
  function routeAfter(s, E, part) {
    const R = G('route', null); if (!R || !R.steps || R.i >= R.steps.length || Date.now() - R.at > 7 * 864e5) return null;
    const st = R.steps[R.i]; if (st.s !== s || +st.t !== +E.t.id || E.mode !== 'part' || +st.p !== +E.part) return null;
    R.res.push(part[E.part]); R.i++; S('route', R); return R;
  }
  function finishLevel(R) {
    const c = R.res.reduce((x, y) => x + y[0], 0), n = R.res.reduce((x, y) => x + y[1], 0);
    const v = to75(n ? c / n * 35 : 0, 35); S('lvl', { v, lv: lvOf(v), c, n, at: Date.now(), parts: R.res });
    try { localStorage.removeItem('czm_route') } catch (e) { }
    return v;
  }
  function banner(html) { const b = document.createElement('div'); b.className = 'card ubn'; b.innerHTML = html; const w = app.firstElementChild; (w || app).insertBefore(b, w ? w.firstChild : null) }

  /* wrap the result pages: record the attempt once, fill the mistake book, advance a route */
  const seen = new Set();
  function afterResult(s) {
    const E = s === 'r' ? (typeof RD !== 'undefined' && RD.E) : (typeof LS !== 'undefined' && LS.E); if (!E || !E.rev || !E.when) return;
    const key = s + E.t.id + ':' + E.when; let R = null, fixed = 0;
    if (!seen.has(key)) {
      seen.add(key);
      const part = partsOf(s, E), qs = s === 'r' ? rdQsOf(E) : lsQsOf(E), ok = q => s === 'r' ? rdOk(E.t, q, E.ans[q]) : lsOk(E.t, q, E.ans[q]);
      const A = attempts(); A.push({ s, t: E.t.id, m: E.mode, at: E.when, P: part }); S('patt', A.slice(-300));
      try { fixed = bookAdd(s, E, qs.filter(q => !ok(q)), qs.filter(ok)) } catch (e) { console.warn('mbook', e) }
      R = routeAfter(s, E, part);
      if (R && R.k === 'today' && R.i >= R.steps.length) { todayMark(1); try { localStorage.removeItem('czm_route') } catch (e) { } }
      afterResult.last = { key, R, fixed, wrong: qs.filter(q => !ok(q)).length };
    } else if (afterResult.last && afterResult.last.key === key) ({ R, fixed } = afterResult.last);
    const L = afterResult.last && afterResult.last.key === key ? afterResult.last : {};
    if (R && R.k === 'level') {
      if (R.i < R.steps.length) { const nx = R.steps[R.i], [v, id] = stepGo(nx);
        banner(`<div class="ubr"><span class="ubi">${I('flag')}</span><span><b>${T('Level test', 'Daraja testi')}: ${R.i}/${R.steps.length} ${T('done', 'tayyor')}</b><small>${T('Next', 'Keyingisi')}: ${stepName(nx)} · ~${MIN[nx.s][nx.p]} ${T('min', 'daq')}</small></span><button class="pri" data-go="${v}" data-id="${id}">${T('Continue', 'Davom etish')} ${I('arrow-right')}</button></div>`) }
      else { const v = finishLevel(R); banner(`<div class="ubr"><span class="ubi">${I('party-popper')}</span><span><b>${T('Level test finished!', 'Daraja testi tugadi!')}</b><small>${T('Your estimated score', 'Taxminiy balingiz')}: ${v}/75 · ${esc(lvOf(v))}</small></span><button class="pri" data-go="level">${T('See my result', 'Natijani koʻrish')} ${I('arrow-right')}</button></div>`) }
    } else if (R && R.k === 'today') {
      banner(`<div class="ubr"><span class="ubi">${I('zap')}</span><span><b>${T('Today\'s 20 minutes', 'Bugungi 20 daqiqa')}: ${todayDone()}/3</b><small>${T('The part is done. Keep going.', 'Part bajarildi. Davom eting.')}</small></span><button class="pri" data-go="today">${T('Continue', 'Davom etish')} ${I('arrow-right')}</button></div>`);
    } else if (L.wrong || L.fixed) {
      banner(`<div class="ubr"><span class="ubi">${I('notebook-pen')}</span><span><b>${L.wrong ? T(`${L.wrong} mistakes went to your mistake book`, `${L.wrong} ta xato Xato daftariga tushdi`) : ''}${L.wrong && L.fixed ? ' · ' : ''}${L.fixed ? T(`${L.fixed} fixed`, `${L.fixed} tasi tuzatildi`) : ''}</b><small>${T('They come back in a few days until you get them right.', 'Ular toʻgʻri javob bermaguningizcha bir necha kundan keyin qaytib keladi.')}</small></span><button data-go="map">${I('map')}${T('Level map', 'Daraja xaritasi')}</button></div>`);
    }
  }
  function wrapResult(name, s) { const o = window[name]; if (typeof o !== 'function' || o.__ux) return; const f = function () { const r = o.apply(this, arguments); try { afterResult(s) } catch (e) { console.warn('ux', e) } return r }; f.__ux = 1; window[name] = f }

  /* ---------- today ---------- */
  function todayState() { const d = DAY(); let x = G('today', null); if (!x || x.d !== d) x = { d, s: [0, 0, 0] }; return x }
  function todayMark(i) { const x = todayState(); x.s[i] = 1; S('today', x); if (x.s.every(Boolean) && window.prepCelebrate) setTimeout(() => prepCelebrate(1, T('Today\'s 20 minutes done', 'Bugungi 20 daqiqa bajarildi')), 300) }
  const todayDone = () => todayState().s.filter(Boolean).length;
  window.uxToday = () => ({ done: todayDone(), d: todayState() });

  /* ---------- styles ---------- */
  const st = document.createElement('style');
  st.textContent = `
.uw{max-width:760px;margin:0 auto}.uw.wide{max-width:1000px}
.uob{max-width:620px;margin:2vh auto 0}
.uprog{display:flex;gap:6px;margin:4px 0 18px}.uprog i{flex:1;height:6px;border-radius:99px;background:var(--line)}.uprog i.on{background:var(--acc)}
.uobh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.uobh button{min-height:36px;padding:4px 10px;border:0;background:none;color:var(--mut)}
.uob h1{font-size:clamp(26px,4vw,34px);margin:0 0 6px}.uob .sub{color:var(--mut);margin:0 0 18px;font-size:16px}
.uopts{display:grid;gap:10px}.uopts.two{grid-template-columns:1fr 1fr}
.uopt{display:flex;gap:14px;align-items:center;text-align:left;padding:14px 16px;border:1.5px solid var(--line);border-radius:16px;background:var(--card);min-height:64px;font-weight:500;width:100%}
.uopt:hover{border-color:color-mix(in srgb,var(--acc) 60%,var(--line))}
.uopt.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,var(--card));box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 22%,transparent)}
.uopt .oi{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:var(--soft);color:var(--ink);font-size:20px}
.uopt b{display:block;font-size:16.5px;color:var(--ink)}.uopt small{display:block;color:var(--mut);font-size:14px;margin-top:2px;line-height:1.35}
.uopt .ck{margin-left:auto;flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--line);display:grid;place-items:center;color:transparent}
.uopt.on .ck{background:var(--acc);border-color:var(--acc);color:var(--acc-ink)}
.ugo{width:100%;margin-top:18px}
.usum{border-radius:20px;padding:18px;background:linear-gradient(135deg,var(--hero),#173f6b);color:#fff;margin:6px 0 16px}
.usum .ut{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#9fe9c6}
.usum h2{color:#fff;margin:6px 0 12px;font-size:20px}
.ugr{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ugr div{background:rgba(255,255,255,.09);border-radius:12px;padding:10px 12px}.ugr small{display:block;font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#a9bcd1}.ugr b{font-size:16px}
.usteps{list-style:none;padding:0;margin:0;display:grid;gap:10px}
.usteps li{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.usteps .n{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--soft);color:var(--ink);font-size:14px}
.usteps li.ok .n{background:var(--acc);color:var(--acc-ink)}.usteps li.cur{border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 18%,transparent)}
.usteps b{display:block;font-size:16px}.usteps small{display:block;color:var(--mut);font-size:14px;margin-top:2px;line-height:1.35}
.usteps .act{margin-left:auto;flex:none;align-self:center}
.ubn{margin:0 0 14px;padding:12px 14px;border:1.5px solid var(--acc);background:color-mix(in srgb,var(--acc) 10%,var(--card))}
.ubr{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.ubr>span:nth-child(2){flex:1;min-width:200px}.ubr b{display:block;font-size:16px}.ubr small{display:block;color:var(--mut);font-size:14px}
.ubi{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--acc);color:var(--acc-ink);font-size:20px}
.umap{display:grid;gap:8px}
.umr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,2fr) auto;gap:12px;align-items:center;padding:10px 12px;border-radius:14px;border:1px solid var(--line);background:var(--card)}
.umr .pn{font-size:14.5px;line-height:1.25}.umr .pn b{display:block;font-size:15px}.umr .pn small{color:var(--mut);font-size:12.5px}
.umb{height:12px;border-radius:99px;background:color-mix(in srgb,var(--mut) 16%,transparent);overflow:hidden}.umb i{display:block;height:100%;border-radius:99px;background:var(--c)}
.umr .pv{font-weight:800;font-size:15px;text-align:right;min-width:64px}.umr .pv small{display:block;font-weight:600;color:var(--mut);font-size:12px}
.umr.weak{border-color:#e5484d;box-shadow:0 0 0 3px rgba(229,72,77,.12)}
.umr.na .pv{color:var(--mut);font-weight:600}
.utiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0 18px}
.utile{border:1px solid var(--line);border-radius:16px;padding:12px;background:var(--card)}.utile small{display:flex;gap:6px;align-items:center;color:var(--mut);font-weight:700;font-size:13px}.utile b{display:block;font-size:26px;margin-top:4px}.utile b small{display:inline;font-size:14px}
.uweak{border:0;background:linear-gradient(135deg,#fff1f1,#ffe4e4);border-radius:20px;padding:18px;margin:0 0 16px}
html[data-pt=dark] .uweak{background:linear-gradient(135deg,#3a1c22,#2a1519)}
.uweak .ut{color:#c0392b;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
html[data-pt=dark] .uweak .ut{color:#ff8d8d}
.uweak h2{margin:6px 0 4px;font-size:21px}.uweak p{margin:6px 0}
.uq{padding:18px}.uq .uqh{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;color:var(--mut);font-size:13px;font-weight:700}
.uq .uqx{font-size:18px;line-height:1.5;margin:12px 0;font-weight:600}
.uq .uqo{display:grid;gap:8px}.uq .uqo button{justify-content:flex-start;text-align:left;font-weight:500;min-height:46px;padding:8px 12px;gap:10px}
.uq .uqo button b{flex:none;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:var(--soft)}
.uq .uqo button.good{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,var(--card))}.uq .uqo button.bad{border-color:var(--red);background:color-mix(in srgb,var(--red) 12%,var(--card))}
.uq .ufb{margin-top:12px;padding:12px 14px;border-radius:14px;background:var(--soft);line-height:1.5}
.uq input{font-size:18px}
.umi{padding:14px 16px}.umi .uqh{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px;color:var(--mut);font-weight:700}
.umi .x{margin:8px 0;font-weight:600;line-height:1.45}.umi .ya{display:flex;gap:10px;flex-wrap:wrap;align-items:center;font-size:15px}
.umi .ya s{color:var(--red)}.umi .ya b{color:var(--ok)}.umi details{margin-top:8px}.umi summary{cursor:pointer;color:var(--blue-d);font-weight:700;font-size:14px}
.utag{display:inline-flex;gap:4px;align-items:center;padding:2px 9px;border-radius:99px;font-size:12px;font-weight:800;color:#fff;background:var(--c)}
.uempty{text-align:center;padding:26px 18px}.uempty .ubi{margin:0 auto 10px;width:56px;height:56px;font-size:28px}
.uchips{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px}.uchips button{min-height:36px;padding:4px 14px;border-radius:99px;font-size:14px}.uchips button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.uring{--p:0;width:92px;height:92px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--acc) calc(var(--p)*1%),color-mix(in srgb,var(--mut) 18%,transparent) 0);flex:none}
.uring b{width:74px;height:74px;border-radius:50%;display:grid;place-items:center;background:var(--card);font-size:22px}
.uwc{display:grid;gap:10px}.uwc .card{padding:14px 16px;display:flex;justify-content:space-between;gap:12px;align-items:center;cursor:pointer}.uwc .card b{font-size:18px}.uwc .card span{color:var(--mut)}
.uwc .card.op span{color:var(--ink);font-weight:700}
@media(max-width:560px){.usteps li{flex-wrap:wrap}.usteps li>span:nth-child(2){flex:1 1 calc(100% - 50px);min-width:0}.usteps .act{margin-left:42px;align-self:auto}}
@media(max-width:760px){.uopts.two{grid-template-columns:1fr}.utiles{grid-template-columns:1fr 1fr}.umr{grid-template-columns:1fr auto;gap:6px 10px}.umr .umb{grid-column:1/-1;grid-row:2}.ugr{grid-template-columns:1fr 1fr}}
`;
  document.head.appendChild(st);

  /* =====================================================================
     1. first visit: 5 questions → route
     ===================================================================== */
  const OBQ = () => [
    { k: 'first', h: T('Have you taken the Multilevel exam before?', 'Multilevel imtihonini avval topshirganmisiz?'), sub: T('We will fit the route to you.', 'Yoʻlni sizga moslaymiz.'), o: [
      ['first', 'sparkles', T('This is my first time', 'Birinchi marta'), T('I want the format to feel familiar', 'Formatni yaxshi tushunib olmoqchiman')],
      ['mock', 'clipboard-list', T('I have taken mock tests', 'Mock test ishlaganman'), T('I roughly know my level but have no plan', 'Darajamni taxminan bilaman, rejam yoʻq')],
      ['real', 'award', T('I took the real exam', 'Haqiqiy imtihon topshirganman'), T('I want a higher score next time', 'Keyingi safar balimni oshirmoqchiman')]] },
    { k: 'target', h: T('Which level do you need?', 'Qaysi daraja kerak?'), sub: T('On the 0–75 Multilevel scale.', 'Multilevel 0–75 ballik shkalasi boʻyicha.'), o: [
      ['B1', 'flag', 'B1', T('38–50 points', '38–50 ball')], ['B2', 'flag', 'B2', T('51–64 points', '51–64 ball')], ['C1', 'trophy', 'C1', T('65–75 points', '65–75 ball')], ['?', 'circle-help', T('Not sure yet', 'Hali bilmayman'), T('The level test will show where you are', 'Daraja testi qayerdaligingizni koʻrsatadi')]] },
    { k: 'when', h: T('When is your exam?', 'Imtihon qachon?'), sub: T('This sets the pace.', 'Shunga qarab surʼatni tanlaymiz.'), o: [
      ['1', 'timer', T('In less than a month', '1 oydan kam'), T('Mocks and the biggest fixes first', 'Avval mocklar va eng katta xatolar')], ['3', 'calendar-days', T('In 1–3 months', '1–3 oy ichida'), T('Accuracy, timing and daily review', 'Aniqlik, vaqt va har kungi takrorlash')], ['6', 'calendar-range', T('In more than 3 months', '3 oydan koʻp'), T('Steady daily practice', 'Har kuni bir maromda mashq')], ['0', 'circle-help', T('No date yet', 'Sana hali yoʻq'), T('A flexible route', 'Moslashuvchan yoʻl')]] },
    { k: 'hard', multi: 1, h: T('What is hardest for you?', 'Sizga nima qiyin?'), sub: T('Pick one or more.', 'Bittasini yoki bir nechtasini tanlang.'), o: [
      ['r', 'book-open', 'Reading', ''], ['l', 'headphones', 'Listening', ''], ['w', 'pen-line', 'Writing', ''], ['s', 'mic', 'Speaking', ''], ['g', 'ruler', T('Grammar', 'Grammatika'), ''], ['v', 'a-large-small', T('Vocabulary', 'Soʻz boyligi'), ''], ['t', 'hourglass', T('Not enough time in the exam', 'Imtihonda vaqt yetmaydi'), '']] },
    { k: 'mins', h: T('How much time a day can you study?', 'Kuniga qancha vaqt ajrata olasiz?'), sub: T('Even 20 minutes a day works if it is every day.', 'Har kuni boʻlsa, 20 daqiqa ham natija beradi.'), o: [
      ['15', 'clock', T('15–20 minutes', '15–20 daqiqa'), T('One short session', 'Bitta qisqa mashgʻulot')], ['30', 'clock', T('About 30 minutes', '30 daqiqa atrofida'), T('A session and one extra part', 'Mashgʻulot va yana bitta part')], ['60', 'clock', T('An hour or more', '1 soat va undan koʻp'), T('Daily session plus a full mock each week', 'Har kungi mashgʻulot va haftada bitta toʻliq mock')]] },
  ];
  const HN = () => ({ r: 'Reading', l: 'Listening', w: 'Writing', s: 'Speaking', g: T('Grammar', 'Grammatika'), v: T('Vocabulary', 'Soʻz boyligi'), t: T('Timing', 'Vaqt') });
  RV.welcome = async function (arg) {
    const Q = OBQ(), A = Object.assign({ hard: [] }, G('onbd', {}));
    let i = arg === 'edit' ? 0 : Math.min(+(G('onbi', 0)) || 0, Q.length);
    const saveD = () => { S('onbd', A); S('onbi', i) };
    const draw = () => {
      if (cv() !== 'welcome') return;
      if (i >= Q.length) return summary();
      const q = Q[i], multi = !!q.multi, sel = v => multi ? A.hard.includes(v) : A[q.k] === v;
      app.innerHTML = `<div class="uob"><div class="uobh">${i ? `<button id="obBack">${I('chevron-left')}${T('Back', 'Orqaga')}</button>` : `<span></span>`}<span class="note">${i + 1} / ${Q.length}</span></div>
        <div class="uprog">${Q.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
        <h1>${q.h}</h1><p class="sub">${q.sub}</p>
        <div class="uopts${q.o.length > 4 ? ' two' : ''}" role="${multi ? 'group' : 'radiogroup'}">${q.o.map(([v, ic, b, s]) => `<button type="button" class="uopt${sel(v) ? ' on' : ''}" data-v="${esc(v)}" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${sel(v)}"><span class="oi">${I(ic)}</span><span><b>${b}</b>${s ? `<small>${s}</small>` : ''}</span><span class="ck">${I('check')}</span></button>`).join('')}</div>
        ${multi ? `<button class="pri big ugo" id="obNext" ${A.hard.length ? '' : 'disabled'}>${T('Continue', 'Davom etish')} ${I('arrow-right')}</button>` : ''}
        ${i === 0 ? `<p class="note" style="text-align:center;margin-top:18px">${T('Already have an account?', 'Akkauntingiz bormi?')} <a href="#" data-go="account">${T('Log in', 'Kirish')}</a> · <a href="#" data-go="tests">${T('Skip and see the tests', 'Oʻtkazib yuborish, testlarni koʻrish')}</a></p>` : ''}</div>`;
      app.querySelectorAll('.uopt').forEach(b => b.onclick = () => {
        const v = b.dataset.v;
        if (multi) { A.hard = A.hard.includes(v) ? A.hard.filter(x => x !== v) : A.hard.concat(v); b.classList.toggle('on'); b.setAttribute('aria-checked', b.classList.contains('on')); q$('#obNext').disabled = !A.hard.length; saveD(); return }
        A[q.k] = v; app.querySelectorAll('.uopt').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b) }); i++; saveD(); setTimeout(draw, 220);
      });
      const nb = q$('#obNext'); if (nb) nb.onclick = () => { i++; saveD(); draw() };
      const bk = q$('#obBack'); if (bk) bk.onclick = () => { i--; saveD(); draw() };
      window.scrollTo(0, 0);
    };
    const summary = () => {
      const o = { first: A.first, target: A.target, when: A.when, hard: A.hard, mins: A.mins, at: Date.now() }; S('onb', o);
      const hn = HN(), focus = (o.hard || []).map(h => hn[h]).slice(0, 2).join(', ') || '—';
      const WH = { 1: T('under 1 month', '1 oydan kam'), 3: T('1–3 months', '1–3 oy'), 6: T('3+ months', '3+ oy'), 0: T('no date yet', 'sana yoʻq') };
      const lead = o.when === '1' ? T('Little time: we start with the level test and go straight to the parts that cost you the most points.', 'Vaqt kam: daraja testidan boshlaymiz va eng koʻp ball yoʻqotayotgan partlarga oʻtamiz.')
        : T('First we find where you lose points, then you fix it a little every day.', 'Avval qayerda ball yoʻqotayotganingizni topamiz, keyin har kuni ozgina tuzatib borasiz.');
      const me = ME();
      app.innerHTML = `<div class="uob"><div class="uprog">${Q.map(() => '<i class="on"></i>').join('')}</div>
        <h1>${T('Your route is ready', 'Yoʻlingiz tayyor')}</h1><p class="sub">${lead}</p>
        <div class="usum"><span class="ut">${T('Built from your answers', 'Javoblaringizdan tuzildi')}</span><h2>${T('Target', 'Maqsad')}: ${o.target && o.target !== '?' ? esc(o.target) : T('find out with the level test', 'daraja testi koʻrsatadi')}</h2>
          <div class="ugr"><div><small>${T('Focus', 'Eʼtibor')}</small><b>${esc(focus)}</b></div><div><small>${T('Exam', 'Imtihon')}</small><b>${WH[o.when] || '—'}</b></div><div><small>${T('Every day', 'Har kuni')}</small><b>${esc(o.mins || '20')} ${T('min', 'daq')}</b></div><div><small>${T('Start', 'Boshlash')}</small><b>${T('Level test', 'Daraja testi')}</b></div></div></div>
        <ol class="usteps">
          <li class="cur"><span class="n">1</span><span><b>${T('Level test · ~20 min', 'Daraja testi · ~20 daqiqa')}</b><small>${T('3 short parts. You get an estimated 0–75 score.', '3 ta qisqa part. Taxminiy 0–75 ball olasiz.')}</small></span></li>
          <li><span class="n">2</span><span><b>${T('Level map', 'Daraja xaritasi')}</b><small>${T('Every part of Reading and Listening: where you lose the most points.', 'Reading va Listening ning har bir parti: eng koʻp ball qayerda ketayotgani.')}</small></span></li>
          <li><span class="n">3</span><span><b>${T('Today\'s 20 minutes, every day', 'Har kuni "Bugungi 20 daqiqa"')}</b><small>${T('One button: your old mistakes, your weakest part and new words.', 'Bitta tugma: eski xatolaringiz, eng zaif partingiz va yangi soʻzlar.')}</small></span></li>
        </ol>
        <button class="pri big ugo" id="obLvl">${I('circle-play')}${T('Start the level test', 'Daraja testini boshlash')}</button>
        ${me ? '' : `<button class="big ugo" style="margin-top:10px" id="obSave">${I('log-in')}${T('Save my route with my phone number', 'Yoʻlimni telefon raqam bilan saqlash')}</button><p class="note" style="text-align:center">${T('No card needed. Your results stay with your account.', 'Karta kerak emas. Natijalaringiz akkauntingizda saqlanadi.')}</p>`}
        <p class="note" style="text-align:center;margin-top:14px"><a href="#" id="obEdit">${T('Change answers', 'Javoblarni oʻzgartirish')}</a></p></div>`;
      q$('#obLvl').onclick = () => startRoute('level', LEVEL);
      const sv = q$('#obSave'); if (sv) sv.onclick = () => { S('afterLogin', 'level'); try { localStorage.setItem('czm_loginMode', JSON.stringify('phone')) } catch (e) { } go('account') };
      q$('#obEdit').onclick = e => { e.preventDefault(); i = 0; saveD(); draw() };
      window.scrollTo(0, 0);
    };
    draw();
  };

  /* =====================================================================
     2. level test
     ===================================================================== */
  RV.level = async function () {
    const R = G('route', null), lv = G('lvl', null), on = R && R.k === 'level' && R.i < R.steps.length;
    const steps = (on ? R.steps : LEVEL).map((st, k) => { const ok = on && k < R.i, cur = on ? k === R.i : k === 0, r = on && R.res[k];
      return `<li class="${ok ? 'ok' : ''}${cur ? ' cur' : ''}"><span class="n">${ok ? I('check') : k + 1}</span><span><b>${stepName(st)} · ${esc(PN(st.s, st.p))}</b><small>${ok && r ? `${r[0]}/${r[1]} ${T('correct', 'toʻgʻri')}` : `${NQ[st.s][st.p]} ${T('questions', 'savol')} · ~${MIN[st.s][st.p]} ${T('min', 'daq')}`}</small></span></li>` }).join('');
    const intro = `<div class="xhd"><span class="xhi">${I('flag')}</span><div><h1>${T('Level test', 'Daraja testi')}</h1><p class="note">${T('About 20 minutes · 3 short parts · free · no sign-up needed', 'Taxminan 20 daqiqa · 3 ta qisqa part · bepul · roʻyxatdan oʻtish shart emas')}</p></div></div>`;
    if (on || !lv) {
      app.innerHTML = `<div class="uw">${intro}<div class="card" style="padding:18px"><p style="margin:0 0 14px;font-size:16px">${T('Parts of different levels, B1 to C1. Put on headphones for Listening. At the end you get an estimated score and your level map.', 'B1 dan C1 gacha turli darajadagi partlar. Listening uchun quloqchin taqing. Oxirida taxminiy ball va daraja xaritangizni olasiz.')}</p>
        <ol class="usteps">${steps}</ol>
        <button class="pri big ugo" id="lvGo">${I('circle-play')}${on ? T('Continue', 'Davom etish') + ` (${R.i + 1}/${R.steps.length})` : T('Start', 'Boshlash')}</button>
        ${on ? `<p class="note" style="text-align:center;margin:12px 0 0"><a href="#" id="lvRe">${T('Start again from the first part', 'Birinchi partdan qayta boshlash')}</a></p>` : ''}</div>
        <p class="note">${T('Writing and Speaking are not in this test. For them: a Writing check and the free Speaking demo.', 'Writing va Speaking bu testda yoʻq. Ular uchun: Writing tekshiruvi va bepul Speaking demo.')} <a href="#" data-go="writing">Writing</a> · <a href="#" data-go="demo">Speaking demo</a></p></div>`;
      q$('#lvGo').onclick = () => { if (on) { const [v, id] = stepGo(R.steps[R.i]); go(v, id) } else startRoute('level', LEVEL) };
      const re = q$('#lvRe'); if (re) re.onclick = e => { e.preventDefault(); startRoute('level', LEVEL) };
      return;
    }
    const pct = Math.round(lv.v / 75 * 100), w = weakest();
    app.innerHTML = `<div class="uw">${intro}
      <div class="card" style="padding:20px"><span class="xtag">${I('trending-up')} ${T('Your estimated score', 'Taxminiy balingiz')}</span>
        <div class="row" style="align-items:flex-end;gap:14px;margin-top:8px"><div class="xbig">${lv.v}<small> / 75</small></div>${chip(lv.lv)}<span class="note">${lv.c}/${lv.n} ${T('correct', 'toʻgʻri')}</span></div>
        <div class="xbar"><i style="width:${pct}%"></i><em style="left:${38 / 75 * 100}%"></em><em style="left:${51 / 75 * 100}%"></em><em style="left:${65 / 75 * 100}%"></em><span style="left:${38 / 75 * 100}%">B1</span><span style="left:${51 / 75 * 100}%">B2</span><span style="left:${65 / 75 * 100}%">C1</span></div>
        <ol class="usteps">${LEVEL.map((st, k) => { const r = (lv.parts || [])[k] || [0, 0]; return `<li class="ok"><span class="n">${I('check')}</span><span><b>${stepName(st)} · ${esc(PN(st.s, st.p))}</b><small>${r[0]}/${r[1]} ${T('correct', 'toʻgʻri')}</small></span></li>` }).join('')}</ol>
        <p class="note" style="margin:12px 0 0">${T('An estimate from 18 questions, not an official result. Full mocks give a more exact score.', '18 ta savoldan olingan taxmin, rasmiy natija emas. Toʻliq mocklar aniqroq ball beradi.')}</p></div>
      ${w ? `<div class="card" style="margin-top:14px;padding:16px"><b>${I('target')} ${T('Biggest loss so far', 'Hozircha eng katta yoʻqotish')}: ${SKN[w.s]} Part ${w.p} · ${esc(PN(w.s, w.p))}</b><p class="note" style="margin:6px 0 0">${tip(w.s, w.p)}</p></div>` : ''}
      <div class="row" style="margin-top:16px"><button class="pri big" data-go="today">${I('zap')}${T('Start today\'s 20 minutes', 'Bugungi 20 daqiqani boshlash')}</button><button class="big" data-go="map">${I('map')}${T('Open my level map', 'Daraja xaritasini ochish')}</button></div>
      <p class="note" style="margin-top:14px"><a href="#" id="lvAgain">${T('Take the level test again', 'Daraja testini qayta topshirish')}</a>${ME() ? '' : ` · <a href="#" data-go="account">${T('Save results: sign up with your phone', 'Natijani saqlash: telefon bilan roʻyxatdan oʻting')}</a>`}</p></div>`;
    q$('#lvAgain').onclick = e => { e.preventDefault(); startRoute('level', LEVEL) };
  };

  /* =====================================================================
     3. level map
     ===================================================================== */
  async function bestTest(s, p) {
    try { await (s === 'r' ? rdState() : lsState()) } catch (e) { }
    const B = G(s === 'r' ? 'rdbest' : 'lsbest', {}), lk = n => { try { return s === 'r' ? rdLocked(n) : lsLocked(n) } catch (e) { return n > 3 } };
    const N = (s === 'r' ? typeof RD !== 'undefined' && RD.n : typeof LS !== 'undefined' && LS.n) || 30;
    for (let n = 1; n <= N; n++) if (!lk(n) && !B[`${n}:part:${p}`]) return n;
    for (let n = 1; n <= N; n++) if (!lk(n)) return n;
    return 1;
  }
  async function practisePart(s, p, route) {
    const n = await bestTest(s, p), st = { s, t: n, p };
    if (route) return startRoute(route, [st]);
    const [v, id] = stepGo(st); go(v, id);
  }
  window.uxPractise = practisePart;
  const barC = a => a == null ? 'var(--line)' : a >= .75 ? '#12a36b' : a >= .5 ? '#f5b700' : '#e5484d';
  RV.map = async function () {
    const w = weakest(), eR = est('r'), eL = est('l'), lv = G('lvl', null), wl = G('plv', null), mb = Object.keys(MB().items).length;
    const tile = (ic, name, v, sub) => `<div class="utile"><small>${I(ic)}${name}</small><b>${v == null ? '—' : v}${v == null ? '' : '<small class="note"> /75</small>'}</b><span class="note" style="font-size:12.5px">${sub}</span></div>`;
    const sub = e => e ? `${lvOf(e.v)} · ${e.known}/${e.all} ${T('parts', 'part')}` : T('no results yet', 'hali natija yoʻq');
    const rows = s => { const R = stats(s); return PARTS[s].map(p => { const x = R[p], weak = w && w.s === s && w.p === p;
      return `<div class="umr${x ? '' : ' na'}${weak ? ' weak' : ''}"><span class="pn"><b>Part ${p} · ${esc(PN(s, p))}</b><small>${x ? `${x.k} ${T(x.k === 1 ? 'attempt' : 'attempts', 'urinish')}` : T('not tried yet', 'hali ishlanmagan')}</small></span>
        <span class="umb" style="--c:${barC(x && x.acc)}"><i style="width:${x ? Math.max(4, Math.round(x.acc * 100)) : 0}%"></i></span>
        <span class="pv">${x ? Math.round(x.acc * 100) + '%' : `<button class="sm" data-ux="${s}|${p}">${T('Try', 'Sinash')}</button>`}${x ? `<small>${x.lost ? '−' + x.lost + ' ' + T('pts', 'ball') : T('no loss', 'yoʻqotish yoʻq')}</small>` : ''}</span></div>` }).join('') };
    const none = !eR && !eL;
    app.innerHTML = `<div class="uw wide"><div class="xhd"><span class="xhi">${I('map')}</span><div><h1>${T('Level map', 'Daraja xaritasi')}</h1><p class="note">${T('Every part of the exam: how you do and how many points it costs you.', 'Imtihonning har bir parti: qanday ishlayapsiz va u sizga necha ball yoʻqotmoqda.')}</p></div></div>
      ${none ? `<div class="card uempty"><span class="ubi">${I('flag')}</span><h2 style="margin:0 0 6px">${T('Your map is empty for now', 'Xaritangiz hozircha boʻsh')}</h2><p class="note" style="margin:0 0 14px">${T('Take the 20-minute level test: the map fills in by itself.', '20 daqiqalik daraja testini ishlang: xarita oʻzi toʻladi.')}</p><button class="pri big" data-go="level">${I('circle-play')}${T('Start the level test', 'Daraja testini boshlash')}</button></div>` : ''}
      <div class="utiles">${tile('book-open', 'Reading', eR && eR.v, sub(eR))}${tile('headphones', 'Listening', eL && eL.v, sub(eL))}${tile('pen-line', 'Writing', null, wl ? T('last check', 'oxirgi tekshiruv') + ': ' + esc(wl) : `<a href="#" data-go="writing">${T('get a check', 'tekshiruvdan oʻting')}</a>`)}${tile('flag', T('Level test', 'Daraja testi'), lv && lv.v, lv ? esc(lv.lv) : `<a href="#" data-go="level">${T('take it', 'topshirish')}</a>`)}</div>
      ${w && w.lost ? `<div class="uweak"><span class="ut">${I('target')} ${T('Most points are lost here', 'Eng koʻp ball shu yerda ketmoqda')}</span><h2>${SKN[w.s]} Part ${w.p} · ${esc(PN(w.s, w.p))}</h2>
        <p>${T(`You get about ${Math.round(w.acc * 100)}% right here. That costs you about <b>${w.lost} points</b> out of 75.`, `Bu yerda taxminan ${Math.round(w.acc * 100)}% toʻgʻri ishlayapsiz. Bu sizga 75 dan taxminan <b>${w.lost} ball</b> yoʻqotmoqda.`)}</p>
        <p><b>${T('How to fix it', 'Qanday tuzatish')}:</b> ${tip(w.s, w.p)}</p>
        <div class="row" style="margin-top:10px"><button class="pri" data-ux="${w.s}|${w.p}">${I('circle-play')}${T('Practise this part', 'Shu partni mashq qilish')} · ~${MIN[w.s][w.p]} ${T('min', 'daq')}</button>${mb ? `<button data-go="mistakes">${I('notebook-pen')}${T('Mistake book', 'Xato daftari')} (${mb})</button>` : ''}</div></div>` : ''}
      <h2>${I('book-open')} Reading</h2><div class="umap">${rows('r')}</div>
      <h2 style="margin-top:22px">${I('headphones')} Listening</h2><div class="umap">${rows('l')}</div>
      <p class="note" style="margin-top:16px">${T('Each bar is your last 3 attempts of that part, in any test. Points are an estimate on the 0–75 scale. Your map is kept on this device.', 'Har bir chiziq shu partdagi oxirgi 3 ta urinishingiz (istalgan testda). Ballar 0–75 shkalasida taxminiy. Xarita shu qurilmada saqlanadi.')}</p></div>`;
    app.querySelectorAll('[data-ux]').forEach(b => b.onclick = () => { const [s, p] = b.dataset.ux.split('|'); b.disabled = true; practisePart(s, +p) });
  };

  /* =====================================================================
     4. mistake book
     ===================================================================== */
  function quizCard(id, x, k, tot, onDone) {
    const head = `<div class="uqh"><span class="utag" style="--c:${SKC[x.s]}">${I(SKI[x.s])}${SKN[x.s]} · Part ${x.p}</span><span>${k + 1} / ${tot}</span></div>`;
    const ans = (x.a || []).map(a => String(a).toLowerCase().replace(/[’‘]/g, "'").replace(/[".,;:!?]/g, '').trim());
    const norm = v => String(v || '').toLowerCase().replace(/[’‘]/g, "'").replace(/^(a|an|the) /, '').replace(/[".,;:!?]/g, '').replace(/\s+/g, ' ').trim();
    const fb = ok => `<div class="ufb"><b style="color:${ok ? 'var(--ok)' : 'var(--red)'}">${ok ? I('circle-check') + ' ' + T('Correct!', 'Toʻgʻri!') : I('circle-x') + ' ' + T('Not quite', 'Notoʻgʻri')}</b><br>${T('Answer', 'Javob')}: <b>${esc(x.ra)}</b>${x.uz ? `<p style="margin:8px 0 0">${esc(x.uz)}</p>` : ''}${x.ev && x.s === 'l' ? `<p class="note" style="margin:6px 0 0">${I('volume-2')} ${esc(x.ev)}</p>` : ''}</div><button class="pri big ugo" id="uqNext">${k + 1 < tot ? T('Next', 'Keyingisi') : T('Finish', 'Tugatish')} ${I('arrow-right')}</button>`;
    let body = '';
    if (x.mode === 'pick' && x.o) body = `<div class="uqo">${x.o.map(o => `<button data-k="${esc(o.k)}"><b>${esc(o.k.length > 3 ? o.k[0] : o.k)}</b><span>${esc(o.text)}</span></button>`).join('')}</div>`;
    else if (x.mode === 'type') body = `<form id="uqF" class="row" style="gap:8px"><input id="uqI" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${T('Your answer', 'Javobingiz')}" style="flex:1;min-width:180px"><button class="pri">${T('Check', 'Tekshirish')}</button></form>`;
    else body = `<p class="note">${T('Remember the answer, then check.', 'Javobni eslang, keyin tekshiring.')}</p><div class="row"><button class="pri" id="uqShow">${T('Show the answer', 'Javobni koʻrish')}</button></div>`;
    app.innerHTML = `<div class="uw"><div class="row" style="justify-content:space-between"><button data-go="mistakes">← ${T('Mistake book', 'Xato daftari')}</button><span class="note">${T('Test', 'Test')} ${x.t} · ${T('question', 'savol')} ${x.q}</span></div>
      <div class="card uq" style="margin-top:12px">${head}<div class="uqx">${esc(x.x || T('Question ', 'Savol ') + x.q)}</div>${body}<div id="uqFb"></div></div>
      <p class="note">${T('Last time you wrote', 'Oldingi safar javobingiz')}: <s>${esc(x.y)}</s></p></div>`;
    const done = ok => {
      const B = MB(), it = B.items[id];
      if (it) { if (ok) { if (it.box >= BOX.length - 1) { delete B.items[id]; B.done = (B.done || 0) + 1 } else { it.box++; it.due = DAY() + BOX[it.box] } } else { it.box = 0; it.due = DAY() + 1; it.miss = (it.miss || 0) + 1 } S('mbook', B) }
      q$('#uqFb').innerHTML = fb(ok); q$('#uqNext').onclick = () => onDone(ok); q$('#uqNext').focus();
    };
    if (x.mode === 'pick') app.querySelectorAll('.uqo button').forEach(b => b.onclick = () => { if (q$('#uqNext')) return; const ok = ans.includes(norm(b.dataset.k)) || ans.includes(norm(b.dataset.k[0])); b.classList.add(ok ? 'good' : 'bad'); if (!ok) app.querySelectorAll('.uqo button').forEach(z => { if (ans.includes(norm(z.dataset.k)) || ans.includes(norm(z.dataset.k[0]))) z.classList.add('good') }); done(ok) });
    else if (x.mode === 'type') { q$('#uqI').focus(); q$('#uqF').onsubmit = e => { e.preventDefault(); if (q$('#uqNext')) return; const v = norm(q$('#uqI').value); if (!v) return; done(ans.some(a => norm(a) === v)) } }
    else q$('#uqShow').onclick = () => { q$('#uqShow').parentNode.innerHTML = `<button class="srsb no" id="uqN">${T('Didn\'t know', 'Bilmadim')}</button><button class="srsb yes pri" id="uqY">${T('Knew it', 'Bildim')}</button>`; q$('#uqFb').innerHTML = `<div class="ufb">${T('Answer', 'Javob')}: <b>${esc(x.ra)}</b>${x.uz ? `<p style="margin:8px 0 0">${esc(x.uz)}</p>` : ''}</div>`; q$('#uqN').onclick = () => done(false); q$('#uqY').onclick = () => done(true) };
  }
  function runQuiz(list, after) {
    let k = 0, good = 0;
    const next = () => { if (cv() !== 'mistakes') return; if (k >= list.length) return after(good, list.length); const [id, x] = list[k]; quizCard(id, x, k, list.length, ok => { if (ok) good++; k++; next() }) };
    next();
  }
  RV.mistakes = async function (arg) {
    const B = MB(), all = Object.entries(B.items), due = dueList();
    if (arg === 'quiz' || arg === 'today') {
      const list = due.length ? due.slice(0, arg === 'today' ? 5 : 15) : [];
      if (!list.length) { if (arg === 'today') { todayMark(0); return go('today') } return go('mistakes') }
      return runQuiz(list, (g, n) => {
        if (window.exPts && g) exPts('mbook', arg + ':' + new Date().toISOString().slice(0, 10), Math.min(10, g));
        if (arg === 'today') todayMark(0);
        app.innerHTML = `<div class="uw"><div class="card uempty"><span class="ubi">${I(g === n ? 'party-popper' : 'notebook-pen')}</span><h2 style="margin:0 0 6px">${T(`${g} of ${n} right`, `${n} tadan ${g} tasi toʻgʻri`)}</h2><p class="note" style="margin:0 0 14px">${T('Right answers come back later; after three in a row a mistake leaves the book. Wrong ones come back tomorrow.', 'Toʻgʻri javoblar keyinroq qaytadi; ketma-ket uch marta toʻgʻri boʻlsa, xato daftardan chiqadi. Notoʻgʻrilari ertaga qaytadi.')}</p>
          <div class="row" style="justify-content:center">${arg === 'today' ? `<button class="pri big" data-go="today">${T('Back to today', 'Bugungi rejaga qaytish')} ${I('arrow-right')}</button>` : `<button class="pri big" data-go="mistakes">${T('Back to the book', 'Daftarga qaytish')}</button><button class="big" data-go="map">${I('map')}${T('Level map', 'Daraja xaritasi')}</button>`}</div></div></div>`;
      });
    }
    const flt = arg === 'r' || arg === 'l' ? arg : '';
    const L = all.filter(([, x]) => !flt || x.s === flt).sort((a, b) => b[1].at - a[1].at);
    const byPart = {}; all.forEach(([, x]) => { const k = x.s + x.p; byPart[k] = (byPart[k] || 0) + 1 });
    const top = Object.entries(byPart).sort((a, b) => b[1] - a[1])[0];
    const when = x => { const d = x.due - DAY(); return d <= 0 ? T('to review today', 'bugun takrorlanadi') : d === 1 ? T('tomorrow', 'ertaga') : T(`in ${d} days`, `${d} kundan keyin`) };
    app.innerHTML = `<div class="uw"><div class="xhd"><span class="xhi">${I('notebook-pen')}</span><div><h1>${T('Mistake book', 'Xato daftari')}</h1><p class="note">${T('Every wrong answer from your tests, with the explanation in Uzbek. It comes back until you get it right three times.', 'Testlardagi har bir xatoingiz oʻzbekcha izohi bilan. Uch marta toʻgʻri javob bermaguningizcha qaytib keladi.')}</p></div></div>
      ${all.length ? `<div class="card" style="padding:16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div class="uring" style="--p:${Math.round((B.done || 0) / ((B.done || 0) + all.length) * 100)}"><b>${all.length}</b></div><div style="flex:1;min-width:200px"><b style="font-size:18px">${T(`${due.length} to review today`, `Bugun ${due.length} ta takrorlash`)}</b><p class="note" style="margin:4px 0 0">${T(`${B.done || 0} mistakes fixed so far.`, `Hozirgacha ${B.done || 0} ta xato tuzatildi.`)}${top ? ' ' + T(`Most mistakes: ${SKN[top[0][0]]} Part ${top[0].slice(1)}.`, `Eng koʻp xato: ${SKN[top[0][0]]} Part ${top[0].slice(1)}.`) : ''}</p></div>${due.length ? `<button class="pri big" data-go="mistakes" data-id="quiz">${I('circle-play')}${T('Review now', 'Hozir takrorlash')}</button>` : `<span class="note">${I('circle-check')} ${T('Nothing due today', 'Bugun takrorlash yoʻq')}</span>`}</div>
        <div class="uchips"><button data-go="mistakes" class="${flt ? '' : 'on'}">${T('All', 'Hammasi')} (${all.length})</button>${['r', 'l'].map(s => `<button data-go="mistakes" data-id="${s}" class="${flt === s ? 'on' : ''}">${SKN[s]} (${all.filter(([, x]) => x.s === s).length})</button>`).join('')}</div>
        <div style="display:grid;gap:10px">${L.slice(0, 60).map(([id, x]) => `<div class="card umi"><div class="uqh"><span class="utag" style="--c:${SKC[x.s]}">${SKN[x.s]} · Part ${x.p}</span><span>Test ${x.t} · ${T('Q', 'savol')} ${x.q}</span><span style="margin-left:auto">${when(x)}</span></div>
          ${x.x ? `<div class="x">${esc(clip(x.x, 220))}</div>` : ''}<div class="ya"><s>${esc(x.y)}</s>${I('arrow-right')}<b>${esc(x.ra)}</b></div>
          ${x.uz ? `<details><summary>${T('Why', 'Izoh')}</summary><p style="margin:6px 0 0;line-height:1.5">${esc(x.uz)}</p>${tip(x.s, x.p) ? `<p class="note" style="margin:6px 0 0">${I('lightbulb')} ${tip(x.s, x.p)}</p>` : ''}</details>` : ''}</div>`).join('')}</div>`
      : `<div class="card uempty"><span class="ubi">${I('notebook-pen')}</span><h2 style="margin:0 0 6px">${T('No mistakes saved yet', 'Hali xato yoʻq')}</h2><p class="note" style="margin:0 0 14px">${T('Take any Reading or Listening part: every wrong answer comes here with its explanation.', 'Istalgan Reading yoki Listening partini ishlang: har bir xato izohi bilan shu yerga tushadi.')}</p><button class="pri big" data-go="level">${I('flag')}${T('Start with the level test', 'Daraja testidan boshlash')}</button></div>`}
      <p class="note" style="margin-top:14px">${T('The mistake book is kept on this device.', 'Xato daftari shu qurilmada saqlanadi.')}</p></div>`;
  };

  /* =====================================================================
     5. today's 20 minutes
     ===================================================================== */
  async function words5() {
    const L = G('rdwords', []); if (!L.length) return [];
    const k = DAY() % Math.max(1, L.length); return L.concat(L).slice(k, k + Math.min(5, L.length));
  }
  RV.today = async function (arg) {
    if (arg === 'words') {
      const W = await words5();
      if (!W.length) { todayMark(2); return go('today') }
      let open = 0;
      app.innerHTML = `<div class="uw"><div class="row" style="justify-content:space-between"><button data-go="today">← ${T('Today', 'Bugun')}</button><span class="note">${W.length} ${T('words', 'soʻz')}</span></div><h1 style="margin:14px 0 4px">${T('5 words', '5 ta soʻz')}</h1><p class="note" style="margin:0 0 14px">${T('Say the meaning to yourself, then tap to check.', 'Maʼnosini ichingizda ayting, keyin bosib tekshiring.')}</p>
        <div class="uwc">${W.map((w, i) => `<div class="card" data-w="${i}" tabindex="0" role="button"><b>${esc(w.w)}</b><span>${T('tap', 'bosing')}</span></div>`).join('')}</div><button class="pri big ugo" id="wDone" disabled>${T('Done', 'Tayyor')} ${I('check')}</button></div>`;
      app.querySelectorAll('[data-w]').forEach(c => { const f = () => { if (c.classList.contains('op')) return; c.classList.add('op'); c.querySelector('span').textContent = W[+c.dataset.w].uz || ''; open++; if (open >= W.length) q$('#wDone').disabled = false }; c.onclick = f; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f() } } });
      q$('#wDone').onclick = () => { todayMark(2); if (window.exPts) exPts('words', 'today', 3); go('today') };
      return;
    }
    const x = todayState(), due = dueList().length, mbN = Object.keys(MB().items).length, w = weakest(), pick = w || firstPick(), Wn = G('rdwords', []).length;
    let prem = false; try { prem = !!(window.pmState && await Promise.race([pmState(), new Promise(r => setTimeout(() => r(false), 3000))])) } catch (e) { }
    if (cv() !== 'today') return;
    const n = x.s.filter(Boolean).length, cur = x.s.findIndex(v => !v);
    const item = (i, ic, b, sub, btn) => `<li class="${x.s[i] ? 'ok' : ''}${i === cur ? ' cur' : ''}"><span class="n">${x.s[i] ? I('check') : i + 1}</span><span><b>${b}</b><small>${sub}</small></span><span class="act">${x.s[i] ? `<span class="note">${T('Done', 'Bajarildi')}</span>` : btn}</span></li>`;
    const s1 = due ? item(0, 'notebook-pen', T(`${Math.min(5, due)} old mistakes`, `${Math.min(5, due)} ta eski xato`), T('From your mistake book · ~4 min', 'Xato daftaridan · ~4 daq'), `<button class="${cur === 0 ? 'pri' : ''}" data-go="mistakes" data-id="today">${T('Start', 'Boshlash')}</button>`)
      : item(0, 'notebook-pen', T('Old mistakes', 'Eski xatolar'), mbN ? T('Nothing due today. Well done!', 'Bugun takrorlash yoʻq. Barakalla!') : T('No mistakes saved yet: they appear after your tests.', 'Hali xato yoʻq: ular testlardan keyin paydo boʻladi.'), `<button id="tSkip0">${T('OK', 'Tushunarli')}</button>`);
    const s2 = item(1, SKI[pick.s], `${SKN[pick.s]} · Part ${pick.p}: ${esc(PN(pick.s, pick.p))}`, (w ? T(`Your weakest part · ~${MIN[pick.s][pick.p]} min`, `Eng zaif partingiz · ~${MIN[pick.s][pick.p]} daq`) : T(`A good first part · ~${MIN[pick.s][pick.p]} min`, `Boshlash uchun yaxshi part · ~${MIN[pick.s][pick.p]} daq`)), `<button class="${cur === 1 ? 'pri' : ''}" id="tPart">${T('Start', 'Boshlash')}</button>`);
    const s3 = prem ? item(2, 'layers', T('Word cards', 'Soʻz kartalari'), T('Your spaced-repetition cards · ~5 min', 'Takrorlash kartalaringiz · ~5 daq'), `<button class="${cur === 2 ? 'pri' : ''}" id="tCards">${T('Start', 'Boshlash')}</button>`)
      : item(2, 'layers', T('5 words', '5 ta soʻz'), Wn ? T('From the word lists you saved · ~3 min', 'Saqlagan soʻzlaringizdan · ~3 daq') : T('After a test, tap "Add to my word cards" to save words here.', 'Testdan keyin «Soʻz kartalarimga qoʻshish» tugmasini bossangiz, soʻzlar shu yerga tushadi.'), Wn ? `<button class="${cur === 2 ? 'pri' : ''}" data-go="today" data-id="words">${T('Start', 'Boshlash')}</button>` : `<button id="tSkip2">${T('OK', 'Tushunarli')}</button>`);
    app.innerHTML = `<div class="uw"><div class="xhd"><span class="xhi">${I('zap')}</span><div><h1>${T('Today\'s 20 minutes', 'Bugungi 20 daqiqa')}</h1><p class="note">${T('Three short steps. Do them in order; you can stop and come back.', 'Uchta qisqa qadam. Tartib bilan bajaring; toʻxtab, keyin qaytsangiz ham boʻladi.')}</p></div></div>
      <div class="card" style="padding:18px"><div class="row" style="gap:16px;align-items:center;margin-bottom:14px"><div class="uring" style="--p:${Math.round(n / 3 * 100)}"><b>${n}/3</b></div><div><b style="font-size:18px">${n === 3 ? T('All done for today!', 'Bugungi reja bajarildi!') : T('Today', 'Bugun')}</b><p class="note" style="margin:4px 0 0">${n === 3 ? T('Come back tomorrow: new mistakes and a new part are waiting.', 'Ertaga qayting: yangi xatolar va yangi part kutmoqda.') : window.prepStreak ? T(`Streak: ${prepStreak().n} days`, `Ketma-ket: ${prepStreak().n} kun`) : ''}</p></div></div>
        <ol class="usteps">${s1}${s2}${s3}</ol></div>
      ${n === 3 ? `<div class="row" style="margin-top:14px"><button class="pri big" data-go="map">${I('map')}${T('See my level map', 'Daraja xaritasini koʻrish')}</button><button class="big" data-go="tests">${T('More practice', 'Yana mashq')}</button></div>` : ''}
      ${!ME() ? `<p class="note" style="margin-top:14px">${T('Tip: sign up with your phone and connect Telegram; the bot reminds you at 19:00.', 'Maslahat: telefon bilan roʻyxatdan oʻting va Telegramni ulang, bot soat 19:00 da eslatadi.')} <a href="#" data-go="account">${T('Sign up', 'Roʻyxatdan oʻtish')}</a></p>` : ''}</div>`;
    const sk0 = q$('#tSkip0'); if (sk0) sk0.onclick = () => { todayMark(0); RV.today() };
    const sk2 = q$('#tSkip2'); if (sk2) sk2.onclick = () => { todayMark(2); RV.today() };
    const tp = q$('#tPart'); if (tp) tp.onclick = () => { tp.disabled = true; practisePart(pick.s, pick.p, 'today') };
    const tc = q$('#tCards'); if (tc) tc.onclick = () => { todayMark(2); go('cards') };
  };

  /* ---------- dashboard / tools helpers for prep.js ---------- */
  window.uxInfo = function () {
    const lv = G('lvl', null), w = weakest(), B = MB(), eR = est('r'), eL = est('l');
    const tried = attempts().length > 0 || Object.keys(G('rdbest', {})).length + Object.keys(G('lsbest', {})).length > 0;
    return { lv, w, eR, eL, tried, mb: Object.keys(B.items).length, due: dueList().length, fixed: B.done || 0, today: todayState(), onb: G('onb', null), wname: w ? `${SKN[w.s]} Part ${w.p} · ${PN(w.s, w.p)}` : '' };
  };

  /* ---------- profile (prep): level, mistakes, streak, points and the recent results ---------- */
  window.prepProfile = function (me, r) {
    const U = uxInfo(), st = window.prepStreak ? prepStreak().n : 0;
    const v = U.lv ? U.lv.v : null;
    const tl = (ic, b, sub, go) => `<button class="card stat" data-go="${go}" style="text-align:left"><div class="big2">${b}</div><div class="note">${I(ic)} ${sub}</div></button>`;
    const fmt = at => { const d = new Date(at); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') };
    const A = attempts().slice(-8).reverse();
    return `<div class="stats">${tl('graduation-cap', v != null ? v + '<small style="font-size:16px">/75</small>' : '—', v != null ? T('level test', 'daraja testi') + ' · ' + esc(lvOf(v)) : T('take the level test', 'daraja testini ishlang'), v != null ? 'map' : 'level')}${tl('notebook-pen', U.mb, T('in the mistake book', 'ta xato daftarda'), 'mistakes')}${tl('flame', st, T('days in a row', 'kun ketma-ket'), 'today')}${tl('trophy', r?.total ?? 0, T('points · leaderboard', 'ball · reyting'), 'leaders')}</div>
      ${A.length ? `<h2>${T('Recent results', 'Oxirgi natijalar')}</h2><div class="card" style="padding:6px 14px"><table class="tbl">${A.map(a => { const c = Object.values(a.P).reduce((x, y) => x + y[0], 0), n = Object.values(a.P).reduce((x, y) => x + y[1], 0); return `<tr><td class="note">${fmt(a.at)}</td><td>${SKN[a.s]} Test ${a.t} · ${a.m === 'mock' ? T('full mock', 'toʻliq mock') : 'Part ' + Object.keys(a.P)[0]}</td><td style="text-align:right"><b>${c}/${n}</b></td></tr>` }).join('')}</table></div>` : ''}`;
  };

  /* ---------- section pages: a "continue" card first, the plan / Premium card lower ---------- */
  function sectionTop(s) {
    const x = app.querySelector('.rstat'); if (!x || app.querySelector('.ucont')) return;
    const cur = G(s === 'r' ? 'rdcur' : 'lscur', null), R = stats(s);
    let worst = null; for (const p of PARTS[s]) { const y = R[p]; if (y && (!worst || y.lost > worst.lost)) worst = { p, ...y } }
    const notTried = PARTS[s].find(p => !R[p]);
    let html;
    if (cur && cur.k) { const [n, m, p] = cur.k.split(':');
      html = `<span class="ubi">${I('circle-play')}</span><span><b>${T('Unfinished test', 'Tugallanmagan test')}: ${SKN[s]} Test ${n}${m === 'part' ? ' · Part ' + p : ' · ' + T('full mock', 'toʻliq mock')}</b><small>${T('Your answers are saved.', 'Javoblaringiz saqlangan.')}</small></span><button class="pri" data-go="${s === 'r' ? 'rtest' : 'ltest'}" data-id="${n}|${m}${m === 'part' ? '|' + p : ''}">${T('Continue', 'Davom ettirish')} ${I('arrow-right')}</button>` }
    else { const p = worst && worst.lost ? worst.p : notTried || (worst ? worst.p : 1);
      const why = worst && worst.lost && p === worst.p ? T(`You get ${Math.round(worst.acc * 100)}% here: the biggest loss in ${SKN[s]}.`, `Bu yerda ${Math.round(worst.acc * 100)}% toʻgʻri: ${SKN[s]} dagi eng katta yoʻqotish.`) : T('You have not tried this part yet.', 'Bu partni hali ishlamagansiz.');
      html = `<span class="ubi">${I('target')}</span><span><b>${T('Next for you', 'Siz uchun keyingisi')}: Part ${p} · ${esc(PN(s, p))}</b><small>${why} ~${MIN[s][p]} ${T('min', 'daq')}</small></span><button class="pri" data-uxp="${s}|${p}">${T('Start', 'Boshlash')} ${I('arrow-right')}</button>` }
    const c = document.createElement('div'); c.className = 'card ubn ucont'; c.innerHTML = `<div class="ubr">${html}</div>`;
    x.parentNode.insertBefore(c, x);
    const b = c.querySelector('[data-uxp]'); if (b) b.onclick = () => { const [s2, p2] = b.dataset.uxp.split('|'); b.disabled = true; practisePart(s2, +p2) };
    const dl = [...app.querySelectorAll('h2')].find(h => /PDF|download|Yuklab/i.test(h.textContent)); if (dl) dl.parentNode.insertBefore(x, dl); else app.appendChild(x);
    x.style.marginBottom = '6px';
  }
  function wrapRV(name, s) { const o = RV[name]; if (typeof o !== 'function' || o.__ux) return; const f = async function () { const r = await o.apply(this, arguments); try { if (cv() === name) sectionTop(s) } catch (e) { console.warn('ux', e) } return r }; f.__ux = 1; RV[name] = f }

  function boot() { wrapResult('rdResult', 'r'); wrapResult('lsResult', 'l'); wrapRV('reading', 'r'); wrapRV('listening', 'l') }
  boot(); addEventListener('load', boot);
})();
