/* CEFR ZONE — Podcasts section: BBC Learning English episodes (B1 Real Easy English, B2 6 Minute English,
   C1 News Review / Learning English from the News) embedded from BBC's own YouTube channel with English subtitles,
   plus CEFR ZONE's own word lists with Uzbek definitions, exercises and printable PDF worksheets.
   BBC audio, scripts and PDFs are NOT copied here: each episode links to BBC's own page for the transcript and download.
   Loaded after reading/reading.js (uses RD, rdState for the Premium flag); uses the main script's helpers at call time. */
const PC = { data: null, lv: null };
const PC_LV = {
  B1: { s: 'Real Easy English', uz: 'Oddiy, sekin suhbatlar. Kundalik mavzular.', en: 'Easy, slow conversations about everyday life.', c: 'var(--b1)' },
  B2: { s: '6 Minute English', uz: 'Qiziqarli mavzular, viktorina va 6 ta yangi soʻz.', en: 'Interesting topics, a quiz and six new words.', c: 'var(--b2)' },
  C1: { s: 'News Review · From the News', uz: 'Haqiqiy yangilik sarlavhalari va ularning tili.', en: 'Real news headlines and their language.', c: 'var(--c1)' },
};
const pcFree = 3; /* first 3 episodes of each level are free; video + BBC link are always open */
const pcLocked = e => e.n > pcFree && !RD.me?.premium;
const pcFmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const pcYT = id => `https://www.youtube-nocookie.com/embed/${id}?cc_load_policy=1&cc_lang_pref=en&hl=en&rel=0&modestbranding=1&playsinline=1`;
const pcNorm = s => String(s || '').toLowerCase().replace(/[‘’`]/g, "'").replace(/[.,!?;:"]/g, '').replace(/\s+/g, ' ').trim();
const pcDone = () => store.get('pcdone', {});

async function pcLoad() {
  if (PC.data) return PC.data;
  const r = await fetch('podcasts/podcasts.json?v=1', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const A = await r.json(); const k = {};
  A.forEach(e => { k[e.lv] = (k[e.lv] || 0) + 1; e.n = k[e.lv] });
  return PC.data = A;
}

(function () {
  const css = `
.pchero{background:linear-gradient(160deg,#5a1470 0%,var(--plum) 55%,#1c0022 100%)}
.pclv{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 6px}.pclv button{min-height:46px;padding:6px 18px;border-radius:14px;font-weight:800;font-size:17px}
.pclv button.on{background:var(--plum);color:#fff;border-color:var(--plum)}.pclv button small{display:block;font-weight:500;font-size:12px;opacity:.8}
.pcgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:14px}
.pcc.card{padding:0;}.pcc{display:flex;flex-direction:column;padding:0;overflow:hidden;border-radius:18px;text-align:left;cursor:pointer}
.pcc .th{display:block;width:100%;position:relative;aspect-ratio:16/9;background:#2e0836 center/cover no-repeat}
.pcc .th .du{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.75);color:#fff;font-size:12px;font-weight:700;padding:2px 7px;border-radius:6px}
.pcc .th .pl{position:absolute;inset:0;display:grid;place-items:center;font-size:42px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6)}
.pcc .bd{padding:12px 14px 14px;display:flex;flex-direction:column;gap:6px}.pcc .bd b{font-size:16.5px;line-height:1.3}
.pcc .tg{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.pcvid{position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#000;margin:14px 0 10px}.pcvid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.pcbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.pctabs{display:flex;gap:6px;flex-wrap:wrap;margin:18px 0 12px;position:sticky;top:0;z-index:3;background:var(--bg);padding:6px 0}.pctabs button{border-radius:12px}.pctabs button.on{background:var(--plum);color:#fff;border-color:var(--plum)}
.pcw{width:100%;border-collapse:collapse}.pcw td{padding:10px 8px;border-bottom:1px dashed var(--line);vertical-align:top}.pcw .w{font-weight:800;font-size:17px;white-space:nowrap}
.pcw .pos{color:var(--mut);font-size:13px;font-style:italic}.pcw .uz{font-weight:600}.pcw .ex{color:var(--mut);font-style:italic;font-size:14.5px}
.pcw .star{color:#d4a300}.pcsay{min-height:30px;padding:2px 8px;font-size:14px;border-radius:8px}
.pcq{padding:10px 0;border-bottom:1px dashed var(--line)}.pcq .s{font-weight:600;margin-bottom:6px}
.pcq input,.pcq select{max-width:100%}.pcq.ok input,.pcq.ok select{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 10%,var(--card))}
.pcq.no input,.pcq.no select{border-color:var(--bad,#d33);background:color-mix(in srgb,var(--bad,#d33) 8%,var(--card))}.pcq .fx{display:none;color:var(--ok);font-weight:700;margin-top:4px}.pcq.no .fx{display:block}
.pcbank{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.pcbank span{background:var(--soft);border-radius:10px;padding:3px 10px;font-weight:700;font-size:14.5px}
.pcopt{display:flex;gap:8px;flex-wrap:wrap}.pcopt label{display:flex;gap:6px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:6px 12px;cursor:pointer}
.pcopt label.ok{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 12%,var(--card))}.pcopt label.no{border-color:var(--bad,#d33)}
.pcq[data-k^=m]{display:grid;grid-template-columns:minmax(120px,220px) 1fr;gap:4px 12px;align-items:center}.pcq[data-k^=m] .s{margin:0}.pcq[data-k^=m] .fx{grid-column:2}
.pcnote textarea{width:100%;min-height:70px}
.pclock{text-align:center;padding:26px 18px}
`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();

/* ---------- hub ---------- */
RV.podcasts = async function (lv) {
  app.innerHTML = skel(2) + skel(3);
  let A; try { await rdState().catch(() => { }); A = await pcLoad() } catch (e) { app.innerHTML = `<div class="card"><p class="note">${esc(e.message)}</p></div>`; return }
  lv = PC_LV[lv] ? lv : (PC.lv || store.get('pclv', 'B1')); PC.lv = lv; store.set('pclv', lv);
  const D = pcDone(), prem = !!RD.me?.premium, L = A.filter(e => e.lv === lv);
  const card = e => `<button class="card pcc" data-go="pod" data-id="${e.id}"><span class="th" style="background-image:url(https://i.ytimg.com/vi/${e.yt}/mqdefault.jpg)"><span class="pl">▶</span>${e.len ? `<span class="du">${pcFmt(e.len)}</span>` : ''}</span>
    <span class="bd"><span class="tg"><span class="pill">${e.lv}</span>${e.n <= pcFree ? `<span class="pill rfree">${T('Free', 'Bepul')}</span>` : `<span class="pill rprem">${prem ? '⭐ Premium' : '🔒 Premium'}</span>`}${D[e.id] ? `<span class="pill" style="background:color-mix(in srgb,var(--ok) 18%,var(--card))">✅ ${D[e.id]}%</span>` : ''}</span>
    <b>${esc(e.t)}</b><span class="note">${esc(e.uz)}</span><span class="note" style="font-size:13px">BBC · ${esc(e.s)}</span></span></button>`;
  app.innerHTML = `<section class="rhero pchero"><div class="in"><h1>🎙️ <span>Podcasts</span> · BBC Learning English</h1>
   <p>${T('Watch real BBC Learning English episodes with English subtitles. For every episode you get a word list with Uzbek definitions, exercises and a printable worksheet.', 'BBC Learning English epizodlarini inglizcha subtitr bilan tomosha qiling. Har bir epizodga oʻzbekcha izohli soʻzlar roʻyxati, mashqlar va chop etiladigan PDF varaq bor.')}</p>
   <div class="facts"><div><b>${A.length}</b>${T('episodes', 'epizod')}</div><div><b>${A.reduce((a, e) => a + e.words.length, 0)}</b>${T('words with Uzbek', 'oʻzbekcha izohli soʻz')}</div><div><b>3</b>${T('levels', 'daraja')}</div><div><b>${Object.keys(D).length}</b>${T('done', 'ishlangan')}</div></div></div></section>
  <div class="pclv">${Object.keys(PC_LV).map(k => `<button class="${k === lv ? 'on' : ''}" data-go="podcasts" data-id="${k}">${k}<small>${esc(PC_LV[k].s)}</small></button>`).join('')}</div>
  <p class="note" style="margin:4px 0 16px">${esc(T(PC_LV[lv].en, PC_LV[lv].uz))} ${T(`Episodes 1–${pcFree} of each level are free; Premium opens the word lists, exercises and PDFs of all episodes. The videos are always free.`, `Har bir darajada 1–${pcFree}-epizodlar bepul; Premium barcha epizodlarning soʻzlari, mashqlari va PDF larini ochadi. Videolar har doim bepul.`)}</p>
  <div class="pcgrid">${L.map(card).join('')}</div>
  <p class="note" style="margin-top:22px;font-size:13px">${T('Videos, audio and transcripts © BBC Learning English, shown with BBC\'s own YouTube player. Word lists, Uzbek definitions and exercises © CEFRprep.', 'Videolar, audio va skriptlar © BBC Learning English, BBC ning oʻz YouTube pleeri orqali koʻrsatiladi. Soʻzlar roʻyxati, oʻzbekcha izohlar va mashqlar © CEFRprep.')} <a href="https://www.bbc.co.uk/learningenglish" target="_blank" rel="noopener">bbc.co.uk/learningenglish</a></p>`;
};

/* ---------- episode ---------- */
RV.pod = async function (id) {
  app.innerHTML = skel(3);
  let A; try { await rdState().catch(() => { }); A = await pcLoad() } catch (e) { app.innerHTML = `<div class="card"><p class="note">${esc(e.message)}</p></div>`; return }
  const e = A.find(x => x.id === id); if (!e) return go('podcasts');
  const lk = pcLocked(e), L = A.filter(x => x.lv === e.lv), i = L.indexOf(e), nx = L[i + 1], pv = L[i - 1];
  app.innerHTML = `<div style="max-width:980px;margin:0 auto"><div class="pcbar"><button data-go="podcasts" data-id="${e.lv}">← Podcasts ${e.lv}</button><span style="flex:1"></span>${pv ? `<button data-go="pod" data-id="${pv.id}">‹</button>` : ''}<span class="note">${e.n}/${L.length}</span>${nx ? `<button data-go="pod" data-id="${nx.id}">›</button>` : ''}</div>
  <h1 style="margin:14px 0 2px">${esc(e.t)}</h1><p class="note" style="margin:0;font-size:16px"><span class="pill">${e.lv}</span> BBC · ${esc(e.s)}${e.len ? ' · ' + pcFmt(e.len) : ''} — ${esc(e.uz)}</p>
  <div class="pcvid"><iframe src="${pcYT(e.yt)}" title="${esc(e.t)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
  <p style="margin:0 0 10px">${esc(e.d)}</p>
  <div class="pcbar"><a class="btn pri" href="${esc(e.bbc)}" target="_blank" rel="noopener">📄 ${T('Transcript & PDF on BBC', 'Skript va PDF — BBC sahifasida')}</a><a class="btn" href="https://www.youtube.com/watch?v=${e.yt}" target="_blank" rel="noopener">▶ YouTube</a><button id="pcPdf">⬇ ${T('Our worksheet (PDF)', 'Bizning varaq (PDF)')}</button></div>
  <p class="note" style="font-size:13.5px;margin-top:8px">💬 ${T('Subtitles: press CC in the player. The full script and audio download are on the BBC page.', 'Subtitr: pleerdagi CC tugmasini bosing. Toʻliq skript va audio yuklab olish BBC sahifasida.')}</p>
  <div class="pctabs"><button data-t="w" class="on">📚 ${T('Words', 'Soʻzlar')}</button><button data-t="x">✏️ ${T('Exercises', 'Mashqlar')}</button><button data-t="s">🗣️ ${T('Speaking', 'Gapirish')}</button></div>
  <div id="pcBody"></div></div>`;
  const body = $('#pcBody');
  const lock = () => `<div class="card pclock"><div style="font-size:40px">🔒</div><h3>${T('Premium episode', 'Premium epizod')}</h3><p class="note">${T('You can watch the video for free. The word list with Uzbek definitions, exercises and PDF are part of Premium.', 'Videoni bepul koʻrishingiz mumkin. Oʻzbekcha izohli soʻzlar, mashqlar va PDF — Premium tarkibida.')}</p><button class="pri" data-go="premium">⭐ ${T('Get Premium', 'Premium olish')}</button></div>`;
  const tabs = {
    w: () => lk ? lock() : `<div class="card">${e.k ? `<p class="note" style="margin-top:0"><span class="star">⭐</span> — ${T('key words taught in this BBC episode', 'shu BBC epizodida oʻrgatiladigan asosiy soʻzlar')}. ${T('The others are useful words for the topic.', 'Qolganlari mavzu boʻyicha foydali soʻzlar.')}</p>` : `<p class="note" style="margin-top:0">${T('Useful words for this topic: learn them before you watch.', 'Mavzu boʻyicha foydali soʻzlar: videodan oldin oʻrganib oling.')}</p>`}
      <table class="pcw">${e.words.map((w, j) => `<tr><td><span class="w">${j < e.k ? '<span class="star">⭐</span> ' : ''}${esc(w[0])}</span><br><span class="pos">${esc(w[1])}</span> <button class="pcsay" data-say="${esc(w[0])}" aria-label="Listen">🔊</button></td><td><span class="uz">${esc(w[3])}</span><br><span class="note" style="font-size:14px">${esc(w[2])}</span><br><span class="ex">“${esc(w[4])}”</span></td></tr>`).join('')}</table></div>`,
    x: () => {
      if (lk) return lock();
      const opts = [...e.words].map(w => w[3]).sort();
      const bank = e.gap.map(g => g[1]).sort(() => Math.random() - .5);
      return `<div class="card"><h3 style="margin-top:0">1. ${T('Match the words with the Uzbek meanings', 'Soʻzlarni oʻzbekcha maʼnosi bilan moslang')}</h3>
      ${e.words.map((w, j) => `<div class="pcq" data-k="m${j}"><div class="s">${esc(w[0])}</div><select><option value="">—</option>${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select><div class="fx">✔ ${esc(w[3])}</div></div>`).join('')}</div>
      <div class="card" style="margin-top:14px"><h3 style="margin-top:0">2. ${T('Complete the sentences', 'Gaplarni toʻldiring')}</h3><div class="pcbank">${bank.map(b => `<span>${esc(b)}</span>`).join('')}</div>
      ${e.gap.map((g, j) => `<div class="pcq" data-k="g${j}"><div class="s">${j + 1}. ${esc(g[0]).replace('___', '<input style="width:180px;display:inline-block" autocomplete="off" autocapitalize="off" spellcheck="false">')}</div><div class="fx">✔ ${esc(g[1])}</div></div>`).join('')}</div>
      ${(e.mcq || []).length ? `<div class="card" style="margin-top:14px"><h3 style="margin-top:0">3. ${T('Watch and choose the right answer', 'Tomosha qiling va toʻgʻri javobni tanlang')}</h3>${e.mcq.map((m, j) => `<div class="pcq" data-k="q${j}"><div class="s">${j + 1}. ${esc(m[0])}</div><div class="pcopt">${m[1].map((o, oi) => `<label><input type="radio" name="pq${j}" value="${oi}"> ${'abc'[oi]}) ${esc(o)}</label>`).join('')}</div></div>`).join('')}</div>` : ''}
      <div class="card" style="margin-top:14px"><h3 style="margin-top:0">${(e.mcq || []).length ? 4 : 3}. ${T('While you watch: take notes', 'Tomosha paytida: eslatma yozing')}</h3>${e.watch.map((q, j) => `<div class="pcq pcnote"><div class="s">${j + 1}. ${esc(q[0])}<br><span class="note" style="font-weight:500">${esc(q[1])}</span></div><textarea data-n="${j}" placeholder="${T('Your notes…', 'Eslatmalaringiz…')}"></textarea></div>`).join('')}</div>
      <div class="pcbar" style="margin-top:14px"><button class="pri big" id="pcChk">✔ ${T('Check answers', 'Javoblarni tekshirish')}</button><span id="pcRes" style="font-weight:800;font-size:18px"></span></div>`;
    },
    s: () => `<div class="card"><h3 style="margin-top:0">🗣️ ${T('Speak for 1–2 minutes', '1–2 daqiqa gapiring')}</h3><p class="note">${T('Answer out loud, like in the Multilevel Speaking test. Try to use at least five words from the list.', 'Multilevel Speaking imtihonidagidek ovoz chiqarib javob bering. Roʻyxatdagi kamida beshta soʻzni ishlating.')}</p><ol style="line-height:1.7;font-size:17px">${e.talk.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <h3>✍️ ${T('Writing', 'Yozish')}</h3><p class="note">${T('Write 120–150 words answering question 2. Underline the new words you used.', '2-savolga 120–150 soʻzli javob yozing. Ishlatgan yangi soʻzlaringizning tagiga chizing.')}</p></div>`,
  };
  const notesKey = 'pcnote_' + e.id;
  const show = t => {
    body.innerHTML = tabs[t](); app.querySelectorAll('.pctabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    body.querySelectorAll('[data-say]').forEach(b => b.onclick = () => { try { const u = new SpeechSynthesisUtterance(b.dataset.say); u.lang = 'en-GB'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u) } catch (_) { } });
    const N = store.get(notesKey, {}); body.querySelectorAll('textarea[data-n]').forEach(t => { t.value = N[t.dataset.n] || ''; t.oninput = () => { const M = store.get(notesKey, {}); M[t.dataset.n] = t.value; store.set(notesKey, M) } });
    const c = $('#pcChk'); if (c) c.onclick = () => {
      let ok = 0, n = 0;
      body.querySelectorAll('.pcq[data-k]').forEach(q => {
        const k = q.dataset.k, j = +k.slice(1); let good = false;
        if (k[0] === 'm') good = q.querySelector('select').value === e.words[j][3];
        else if (k[0] === 'g') { const v = pcNorm(q.querySelector('input').value), a = pcNorm(e.gap[j][1]); good = v === a || v === a.replace(/^(the|a|an) /, '') || (a.endsWith('s') ? false : v === a + 's') }
        else if (k[0] === 'q') { const r = q.querySelector('input:checked'); good = !!r && +r.value === e.mcq[j][2]; q.querySelectorAll('label').forEach((l, oi) => { l.classList.toggle('ok', oi === e.mcq[j][2]); l.classList.toggle('no', !!r && +r.value === oi && oi !== e.mcq[j][2]) }) }
        n++; if (good) ok++; q.classList.toggle('ok', good); q.classList.toggle('no', !good);
      });
      const p = Math.round(ok / n * 100); $('#pcRes').textContent = `${ok}/${n} · ${p}%`;
      const D = pcDone(); if (!D[e.id] || D[e.id] < p) { D[e.id] = p; store.set('pcdone', D) } if (window.exPts) exPts('podcast', e.id, Math.min(20, ok));
    };
  };
  app.querySelectorAll('.pctabs button').forEach(b => b.onclick = () => show(b.dataset.t));
  $('#pcPdf').onclick = () => lk ? go('premium') : pcPrint(e);
  show('w');
};

/* ---------- printable worksheet (open → "Save as PDF") ---------- */
function pcPrint(e) {
  const W = e.words, gaps = e.gap, mcq = e.mcq || [];
  const shuffled = W.map(w => w[3]).map((u, i) => [u, (i * 7 + 3) % W.length]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>CEFRprep Podcast ${e.lv} ${e.n} - ${esc(e.t)}</title><style>@page{size:A4;margin:14mm}body{font:12.5px/1.5 Onest,Arial,sans-serif;color:#0f2a4a}h1{font-size:21px;margin:0 0 4px;color:#0f2a4a}h2{font-size:16px;margin:16px 0 6px;color:#1b5fa8;border-bottom:2px solid #3ddc97;padding-bottom:3px;break-after:avoid}p{margin:0 0 7px}table{width:100%;border-collapse:collapse;margin:4px 0 10px}td,th{border:1px solid #d9c9e3;padding:4px 6px;text-align:left;vertical-align:top}.pb{break-before:page}.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #340040;padding-bottom:6px;margin-bottom:10px}.ln{border-bottom:1px solid #bbb;height:22px}.box{background:#f1e6f7;padding:6px 10px;border-radius:6px}.mut{color:#6b5a73}</style></head><body>
  <div class="hd"><div><h1>${esc(e.t)}</h1><div>${e.lv} · BBC Learning English — ${esc(e.s)}${e.len ? ' · ' + pcFmt(e.len) : ''}</div></div><div style="text-align:right"><b>CEFRprep</b><br><span style="font-size:9.5px;color:#5b6b80">by Xurshidbek Rasulov</span><br>Podcasts</div></div>
  <p class="box">▶ ${T('Watch', 'Tomosha')}: https://www.youtube.com/watch?v=${e.yt}<br>📄 ${T('Transcript and audio', 'Skript va audio')} (BBC): ${esc(e.bbc)}</p>
  <p>${esc(e.d)}</p>
  <h2>${T('Word list', 'Soʻzlar roʻyxati')}</h2><table><tr><th>${T('Word', 'Soʻz')}</th><th>${T('Meaning', 'Maʼnosi')}</th><th>Oʻzbekcha</th><th>${T('Example', 'Misol')}</th></tr>${W.map((w, j) => `<tr><td><b>${j < e.k ? '★ ' : ''}${esc(w[0])}</b><br><i>${esc(w[1])}</i></td><td>${esc(w[2])}</td><td><b>${esc(w[3])}</b></td><td><i>${esc(w[4])}</i></td></tr>`).join('')}</table>${e.k ? `<p class="mut">★ ${T('key words from the BBC episode', 'BBC epizodidagi asosiy soʻzlar')}</p>` : ''}
  <div class="pb"></div><h2>1. ${T('Match the words (1–10) with the meanings (a–j)', 'Soʻzlarni (1–10) maʼnolari (a–j) bilan moslang')}</h2><table><tr><td style="width:45%">${W.map((w, j) => `<p>${j + 1}. ${esc(w[0])} ____</p>`).join('')}</td><td>${shuffled.map((u, j) => `<p>${'abcdefghij'[j]}) ${esc(u)}</p>`).join('')}</td></tr></table>
  <h2>2. ${T('Complete the sentences', 'Gaplarni toʻldiring')}</h2><p class="box">${gaps.map(g => esc(g[1])).sort().join(' · ')}</p>${gaps.map((g, j) => `<p>${j + 1}. ${esc(g[0]).replace('___', '______________')}</p>`).join('')}
  ${mcq.length ? `<h2>3. ${T('Watch and choose', 'Tomosha qiling va tanlang')}</h2>${mcq.map((m, j) => `<p>${j + 1}. ${esc(m[0])}<br>${m[1].map((o, oi) => `${'abc'[oi]}) ${esc(o)}`).join(' &nbsp; ')}</p>`).join('')}` : ''}
  <h2>${mcq.length ? 4 : 3}. ${T('While you watch', 'Tomosha paytida')}</h2>${e.watch.map((q, j) => `<p>${j + 1}. ${esc(q[0])} <span class="mut">(${esc(q[1])})</span></p><div class="ln"></div><div class="ln"></div>`).join('')}
  <h2>${mcq.length ? 5 : 4}. ${T('Speaking and writing', 'Gapirish va yozish')}</h2>${e.talk.map((t, j) => `<p>${j + 1}. ${esc(t)}</p>`).join('')}
  <div class="pb"></div><h2>${T('Answer key', 'Javoblar')}</h2><p><b>1.</b> ${W.map((w, j) => `${j + 1}–${'abcdefghij'[shuffled.indexOf(w[3])]}`).join(', ')}</p><p><b>2.</b> ${gaps.map((g, j) => `${j + 1}) ${esc(g[1])}`).join('; ')}</p>${mcq.length ? `<p><b>3.</b> ${mcq.map((m, j) => `${j + 1}) ${'abc'[m[2]]}`).join('; ')}</p>` : ''}
  <p class="mut" style="margin-top:20px">${T('Video, audio and transcript © BBC Learning English. Word list, Uzbek definitions and exercises © CEFRprep.', 'Video, audio va skript © BBC Learning English. Soʻzlar, oʻzbekcha izohlar va mashqlar © CEFRprep.')}</p></body></html>`;
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(window.wmHTML ? wmHTML(html) : html); f.contentDocument.close();
  setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print() } catch (_) { const w = window.open('', '_blank'); if (w) { w.document.write(window.wmHTML ? wmHTML(html) : html); w.document.close() } } setTimeout(() => f.remove(), 60000) }, 600);
}
