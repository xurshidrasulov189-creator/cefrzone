/* CEFRprep brand layer: logo and home page. Loaded only when window.SITE==='prep'.
   Uses the main script's helpers (T, esc, app, hubCards, ME) at call time. */
(function () {
  const bars = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="9" y="22" width="5.5" height="9" rx="1.6" fill="#3ddc97" opacity=".55"/><rect x="17.25" y="16" width="5.5" height="15" rx="1.6" fill="#3ddc97" opacity=".8"/><rect x="25.5" y="9" width="5.5" height="22" rx="1.6" fill="#3ddc97"/></g>`;
  const icon = sz => `<svg viewBox="0 0 40 40" width="${sz}" height="${sz}" aria-hidden="true" style="flex:none"><rect width="40" height="40" rx="11" fill="#0f2a4a"/>${bars(0, 0, 1)}</svg>`;
  window.prepMark = function (sz, full) {
    if (!full) return icon(sz);
    return `<span class="pw" role="img" aria-label="CEFRprep">${icon(sz)}<b style="font-size:${Math.round(sz * .58)}px">CEFR<i>prep</i></b></span>`;
  };
  const art = `<svg viewBox="0 0 440 440" aria-hidden="true">
   <defs><linearGradient id="pg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ddc97"/><stop offset="1" stop-color="#1fa873"/></linearGradient></defs>
   <circle cx="220" cy="220" r="200" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.08)"/>
   <circle cx="220" cy="220" r="140" fill="none" stroke="rgba(255,255,255,.07)" stroke-dasharray="4 8"/>
   <g>
    <rect x="110" y="250" width="56" height="90" rx="14" fill="url(#pg1)" opacity=".5"/><text x="138" y="372" text-anchor="middle" fill="#a9bcd1" font-size="18" font-weight="700" font-family="Plus Jakarta Sans,sans-serif">B1</text>
    <rect x="192" y="190" width="56" height="150" rx="14" fill="url(#pg1)" opacity=".78"/><text x="220" y="372" text-anchor="middle" fill="#a9bcd1" font-size="18" font-weight="700" font-family="Plus Jakarta Sans,sans-serif">B2</text>
    <rect x="274" y="110" width="56" height="230" rx="14" fill="url(#pg1)"/><text x="302" y="372" text-anchor="middle" fill="#fff" font-size="18" font-weight="800" font-family="Plus Jakarta Sans,sans-serif">C1</text>
    <path d="M120 230 L205 168 L290 92" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>
    <circle cx="290" cy="92" r="11" fill="#fff"/><circle cx="290" cy="92" r="5" fill="#0f2a4a"/>
   </g>
   <g font-family="Plus Jakarta Sans,sans-serif" font-weight="700" font-size="15">
    <rect x="26" y="96" width="128" height="40" rx="20" fill="#fff"/><text x="90" y="121" text-anchor="middle" fill="#0f2a4a">📖 Reading</text>
    <rect x="300" y="196" width="124" height="40" rx="20" fill="#fff"/><text x="362" y="221" text-anchor="middle" fill="#0f2a4a">🎧 Listening</text>
    <rect x="40" y="168" width="116" height="40" rx="20" fill="rgba(255,255,255,.12)"/><text x="98" y="193" text-anchor="middle" fill="#fff">✍️ Writing</text>
    <rect x="300" y="262" width="124" height="40" rx="20" fill="rgba(255,255,255,.12)"/><text x="362" y="287" text-anchor="middle" fill="#fff">🗣 Speaking</text>
   </g></svg>`;
  window.prepHome = function () {
    const me = window.ME && ME();
    const st = [['30', 'Reading'], ['30', 'Listening'], ['30', 'Writing'], ['30', T('Speaking topics', 'Speaking mavzu')]];
    app.innerHTML = `<section class="ph"><div class="in"><div>
      <span class="eyb"><i></i>${T('Multilevel / CEFR preparation', 'Multilevel / CEFR tayyorgarlik')}</span>
      <h1>${T('Prepare for every part.<br><span>Level up</span> every day.', 'Har bir qismga tayyorlaning.<br>Har kuni <span>darajangizni</span> oshiring.')}</h1>
      <p class="lead">${T('Reading, Listening, Writing and Speaking practice in one place: real exam format, explanations in Uzbek, feedback and a personal study plan.', 'Reading, Listening, Writing va Speaking mashqlari bir joyda: haqiqiy imtihon formati, oʻzbekcha izohlar, feedback va shaxsiy oʻquv reja.')}</p>
      <div class="cta"><button class="pri big" data-go="tests">${T('Start practising', 'Mashqni boshlash')} →</button><button class="big ghost" data-go="${me ? 'plan' : 'account'}">${me ? T('My study plan', 'Mening rejam') : T('Log in', 'Kirish')}</button></div>
      <div class="stats">${st.map(([n, l]) => `<div><b>${n}</b>${l}</div>`).join('')}</div>
     </div><div class="art">${art}</div></div></section>
     <div class="ph-why">
      <div class="card"><span class="ic">🎯</span><div><b>${T('Real exam format', 'Haqiqiy imtihon formati')}</b><span>${T('Every test follows the Multilevel parts, timing and question types.', 'Har bir test Multilevel qismlari, vaqti va savol turlariga mos.')}</span></div></div>
      <div class="card"><span class="ic">💬</span><div><b>${T('Explained in Uzbek', 'Oʻzbekcha izohlar')}</b><span>${T('See why each answer is right, with new words and translations.', 'Har bir javob nega toʻgʻri ekanini, yangi soʻzlar va tarjimalarni koʻring.')}</span></div></div>
      <div class="card"><span class="ic">📈</span><div><b>${T('Your own plan', 'Shaxsiy reja')}</b><span>${T('A monthly plan, daily tasks in Telegram and a progress chart.', 'Oylik reja, Telegramda kunlik vazifalar va progress grafigi.')}</span></div></div>
     </div>
     ${window.hubCards ? hubCards({}) : ''}`;
  };
})();
