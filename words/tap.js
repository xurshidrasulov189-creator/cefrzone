/* CEFRprep — tap-to-translate for Reading and Listening tests.
   Tap (click) any English word inside a test (.rx), an explanation (.rmod) or a part/result screen
   that is marked with [data-tw] and a small card shows its Uzbek meaning, like the Articles section.
   Works for every test, new ones included: the word is read from the screen when it is tapped, and
   looked up in words/uz.json (a general English → Uzbek dictionary, loaded on the first tap).
   The 🔤 button in the test's top bar turns it on/off (kept in localStorage 'tw_on'). */
(function () {
  const S = document.createElement('style');
  S.textContent = `
.twpop{position:fixed;z-index:60;max-width:min(320px,92vw);background:var(--plum,#3b1d4a);color:#fff;padding:10px 14px 10px;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.35);font-size:15px;line-height:1.4;animation:twIn .12s ease-out}
.twpop b{font-size:16px}.twpop .tws{opacity:.75;font-size:13px}.twpop .twu{display:block;margin-top:3px;font-size:16px}
.twpop .twb{display:flex;gap:8px;margin-top:8px}.twpop .twb button,.twpop .twb a{min-height:30px;padding:3px 10px;border-radius:999px;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:13px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer}
.twmark{background:color-mix(in srgb,var(--acc,#ffe866) 70%,transparent);border-radius:3px;color:inherit}
.tw-on .rx-pane,.tw-on .rmod{cursor:text}
#rxTr.off{opacity:.55;text-decoration:line-through}
@keyframes twIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}`;
  document.head.appendChild(S);

  const T2 = (en, uz) => (typeof T === 'function' ? T(en, uz) : uz);
  const on = () => { try { return localStorage.getItem('tw_on') !== '0' } catch (e) { return true } };
  const sync = () => document.body && document.body.classList.toggle('tw-on', on());

  /* ---------- dictionary ---------- */
  let D = null, F = null, loading = null;
  function load() {
    if (D) return Promise.resolve();
    if (!loading) loading = fetch('words/uz.json?v=2').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json() })
      .then(j => { D = j.d; F = j.f }).catch(e => { loading = null; throw e });
    return loading;
  }
  /* base-form candidates for an inflected word (regular English endings) */
  function cands(w) {
    const c = [w], add = x => { if (x && x.length > 1 && !c.includes(x)) c.push(x) };
    const dbl = x => x.length > 2 && x[x.length - 1] === x[x.length - 2] && !/[aeiouslz]/.test(x[x.length - 1]) ? x.slice(0, -1) : null;
    if (/ies$/.test(w)) add(w.slice(0, -3) + 'y');
    if (/ied$/.test(w)) add(w.slice(0, -3) + 'y');
    if (/i(er|est)$/.test(w)) add(w.replace(/i(er|est)$/, 'y'));
    if (/ily$/.test(w)) add(w.slice(0, -3) + 'y');
    if (/(s|x|z|ch|sh|o)es$/.test(w)) add(w.slice(0, -2));
    if (/s$/.test(w) && !/ss$/.test(w)) add(w.slice(0, -1));
    if (/ves$/.test(w)) { add(w.slice(0, -3) + 'f'); add(w.slice(0, -3) + 'fe') }
    for (const suf of ['ed', 'ing', 'er', 'est']) if (w.endsWith(suf) && w.length > suf.length + 2) { const b = w.slice(0, -suf.length); add(b); add(b + 'e'); add(dbl(b)) }
    if (/ly$/.test(w) && w.length > 4) { const b = w.slice(0, -2); add(b); add(b + 'e'); if (/bly$/.test(w)) add(w.slice(0, -1) + 'e'); if (/ally$/.test(w)) add(w.slice(0, -4)) }
    if (/'s$/.test(w)) add(w.slice(0, -2));
    return c;
  }
  const CONTR = { "can't": 'can', "won't": 'will', "shan't": 'shall', "ain't": 'be', "i'm": 'be' };
  /* returns [{w, uz}] — the word itself and, if different, its dictionary form */
  function lookup(raw) {
    let w = raw.toLowerCase().replace(/[’‘]/g, "'").replace(/^'+|'+$/g, '');
    const out = [], seen = new Set(), push = k => { if (k && D[k] != null && !seen.has(k)) { seen.add(k); out.push({ w: k, uz: D[k] }) } };
    if (CONTR[w]) { push(CONTR[w]); push('not'); return out }
    if (/n't$/.test(w)) { push(w.slice(0, -3)); push('not'); return out }
    const m = w.match(/^(.+)'(s|re|ve|ll|d|m)$/); if (m) { w = m[1]; if (m[2] !== 's') push({ re: 'be', ve: 'have', ll: 'will', d: 'would', m: 'be' }[m[2]]) }
    if (w.includes('-') && D[w] == null) { /* hyphenated: whole word first, else each part */
      w.split('-').filter(Boolean).forEach(p => { const r = lookup(p); r.forEach(x => { if (!seen.has(x.w)) { seen.add(x.w); out.push(x) } }) });
      return out;
    }
    push(w);
    if (F[w]) F[w].split(',').forEach(push);
    if (!out.length) for (const c of cands(w).slice(1)) { if (D[c] != null) { push(c); break } if (F[c]) { F[c].split(',').forEach(push); break } }
    return out;
  }

  /* ---------- find the word under the finger ---------- */
  const WCH = /[A-Za-z’'\-]/;
  function wordAt(x, y) {
    let node, off;
    if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset } }
    else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (r) { node = r.startContainer; off = r.startOffset } }
    if (!node || node.nodeType !== 3) return null;
    const s = node.nodeValue; let a = off, b = off;
    if (a > 0 && !WCH.test(s[a] || '') && WCH.test(s[a - 1])) a--, b--;
    while (a > 0 && WCH.test(s[a - 1])) a--;
    while (b < s.length && WCH.test(s[b])) b++;
    let w = s.slice(a, b);
    const lead = w.match(/^['’\-]+/), trail = w.match(/['’\-]+$/);
    if (lead) { a += lead[0].length; w = w.slice(lead[0].length) }
    if (trail) { b -= trail[0].length; w = w.slice(0, -trail[0].length) }
    if (!/[A-Za-z]{1,}/.test(w)) return null;
    const rg = document.createRange(); rg.setStart(node, a); rg.setEnd(node, b);
    const rc = rg.getBoundingClientRect();
    if (!(x >= rc.left - 4 && x <= rc.right + 4 && y >= rc.top - 4 && y <= rc.bottom + 4)) return null; /* tap was on empty space */
    return { w, rc };
  }

  /* ---------- popup ---------- */
  const close = () => { document.querySelectorAll('.twpop').forEach(p => p.remove()) };
  function say(w) {
    if (!('speechSynthesis' in window)) return; speechSynthesis.cancel();
    const vs = speechSynthesis.getVoices(), v = vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang));
    const u = new SpeechSynthesisUtterance(w); if (v) u.voice = v; u.lang = v?.lang || 'en-GB'; u.rate = .9; speechSynthesis.speak(u);
  }
  const e2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function show(hit) {
    close();
    const p = document.createElement('div'); p.className = 'twpop'; p.setAttribute('role', 'dialog');
    const place = () => {
      const r = hit.rc, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      p.style.left = Math.max(8, Math.min(r.left, vw - p.offsetWidth - 8)) + 'px';
      const below = r.bottom + 8, above = r.top - p.offsetHeight - 8;
      p.style.top = (below + p.offsetHeight < vh - 70 || above < 8 ? below : above) + 'px';
    };
    p.innerHTML = `<b>${e2(hit.w)}</b> <span class="tws">…</span>`;
    document.body.appendChild(p); place();
    load().then(() => {
      if (!p.isConnected) return;
      const r = lookup(hit.w), gt = 'https://translate.google.com/?sl=en&tl=uz&op=translate&text=' + encodeURIComponent(hit.w);
      const body = r.length
        ? r.map((x, i) => `${i || x.w !== hit.w.toLowerCase() ? `<span class="tws">${i ? '' : e2(hit.w) + ' → '}${e2(x.w)}</span>` : ''}<span class="twu">${e2(x.uz)}</span>`).join('')
        : `<span class="twu">${/^[A-Z]/.test(hit.w) ? T2('Probably a name (person or place).', 'Bu ism yoki joy nomi boʻlishi mumkin.') : T2('Not in the dictionary yet.', 'Bu soʻz lugʻatda hali yoʻq.')}</span>`;
      p.innerHTML = `<b>${e2(hit.w)}</b>${body}<div class="twb"><button type="button" data-say>🔊 ${T2('Listen', 'Tinglash')}</button>${r.length ? '' : `<a href="${gt}" target="_blank" rel="noopener">Google ${T2('Translate', 'Tarjimon')} ↗</a>`}</div>`;
      p.querySelector('[data-say]').onclick = ev => { ev.stopPropagation(); say(hit.w) };
      place();
    }).catch(() => { if (p.isConnected) { p.innerHTML = `<b>${e2(hit.w)}</b><span class="twu">${T2('Could not load the dictionary. Check the internet.', 'Lugʻat yuklanmadi. Internetni tekshiring.')}</span>`; place() } });
  }

  /* ---------- where it works ---------- */
  const AREA = '.rx-pane,.rmod,[data-tw]';
  const SKIP = 'input,select,option,textarea,button,a,.qn,.rx-nav,.rx-top,.twpop,audio,video,[data-notw]';
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('.twpop')) return;
    if (e.target.matches && e.target.matches('label input')) return; /* the click a label passes on to its radio button */
    close();
    if (!on() || e.button) return;
    const t = e.target; if (!t.closest || !t.closest(AREA) || t.closest(SKIP)) return;
    const sel = getSelection(); if (sel && !sel.isCollapsed && sel.toString().trim()) return; /* the student is selecting text to highlight */
    const hit = wordAt(e.clientX, e.clientY); if (!hit) return;
    show(hit);
  });
  ['scroll', 'resize'].forEach(ev => window.addEventListener(ev, close, { capture: true, passive: true }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close() });

  /* 🔤 on/off button, put into the top bar of every Reading/Listening test */
  function addBtn(bar) {
    if (!bar || bar.querySelector('#rxTr')) return;
    const b = document.createElement('button'); b.id = 'rxTr'; b.type = 'button';
    const lab = () => { b.className = on() ? '' : 'off'; b.textContent = '🔤 ' + T2('Translate', 'Tarjima'); b.title = on() ? T2('Tap a word to see its Uzbek meaning. Tap here to turn off.', 'Soʻzni bossangiz oʻzbekcha tarjimasi chiqadi. Oʻchirish uchun shu yerni bosing.') : T2('Word translation is off. Tap to turn on.', 'Soʻz tarjimasi oʻchiq. Yoqish uchun bosing.') };
    b.onclick = e => { e.stopPropagation(); try { localStorage.setItem('tw_on', on() ? '0' : '1') } catch (_) { } sync(); lab(); close(); if (on()) { load().catch(() => { }); if (typeof toast === 'function') toast(T2('Tap any word to see its meaning', 'Istalgan soʻzni bosing — tarjimasi chiqadi')) } };
    lab();
    const sp = bar.querySelector('.sp'); sp ? bar.insertBefore(b, sp.nextSibling) : bar.appendChild(b);
  }
  new MutationObserver(() => { const bar = document.querySelector('.rx .rx-top'); if (bar) { addBtn(bar); if (on()) load().catch(() => { }) } }).observe(document.documentElement, { childList: true, subtree: true });
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync);
  window.twLookup = (w) => load().then(() => lookup(w)); /* for tests and the console */
})();
