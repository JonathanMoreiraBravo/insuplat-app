// Tema de temporada: el Plátano Gruñón, dibujo propio. Se enciende solo del 1 de diciembre al 6 de enero y después no hace nada.
// No toca el ingreso ni la sesión: solo escucha lo que pasa en pantalla. Para quitarlo del todo: borrar este archivo,
// su <script> en index.html, su línea en ARCHIVOS de sw.js y la llamada NAVIDAD en vInicio (app.js).
(() => {
  const hoy = new Date(), mes = hoy.getMonth(), dia = hoy.getDate();
  if (!(mes === 11 || (mes === 0 && dia <= 6))) return;

  const css = `
.nv-nieve{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.nv-nieve i{position:absolute;top:-12px;border-radius:50%;background:#fff;animation:nv-cae linear infinite}
@keyframes nv-cae{to{transform:translate3d(var(--dx),var(--alto),0)}}
.nv-luces{position:absolute;top:0;left:0;height:34px;pointer-events:none}
.nv-luces g{animation:nv-luz 2.4s ease-in-out infinite}.nv-luces g:nth-of-type(2){animation-delay:-.6s}.nv-luces g:nth-of-type(3){animation-delay:-1.2s}.nv-luces g:nth-of-type(4){animation-delay:-1.8s}
@keyframes nv-luz{50%{opacity:.35}}
.nv-p{display:block;overflow:visible}
.nv-p .borla{transform-box:view-box;transform-origin:62px 14px;animation:nv-borla 2.6s ease-in-out infinite alternate}
@keyframes nv-borla{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}
.nv-p .parpado{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0);animation:nv-parpadea 5s infinite}
@keyframes nv-parpadea{0%,94%,100%{transform:scaleY(0)}97%{transform:scaleY(1)}}
.nv-p .pup{transition:transform .15s ease-out}.nv-p .ceja{transition:transform .2s}
/* ingreso */
#login .hojas.nv-cumbre{transform:translateY(-9px)}#login .hojas.nv-cumbre path{fill:#fff}
#login>.nv-nieve,#login>.nv-luces,.nv-panel>.nv-nieve{z-index:-1}
#login form{position:relative}
.nv-asoma{position:absolute;right:26px;bottom:100%;width:104px;height:92px;overflow:hidden;pointer-events:none}
.nv-asoma .nv-p{width:104px;animation:nv-sube .9s .35s cubic-bezier(.2,1.3,.4,1) backwards}
@keyframes nv-sube{from{transform:translateY(96px)}}
.nv-mano{position:absolute;bottom:calc(100% - 9px);width:22px;height:18px;border-radius:11px 11px 9px 9px;background:#4f9a2e;box-shadow:inset 0 -5px 0 #3c7d21;pointer-events:none;z-index:1;transition:transform .28s cubic-bezier(.3,1.3,.5,1);animation:nv-aparece .3s 1s backwards}
@keyframes nv-aparece{from{opacity:0}}
.nv-mano.i{right:106px}.nv-mano.d{right:26px}
form.nv-tapa .nv-mano.i{transform:translate(24px,-44px) scale(1.15)}form.nv-tapa .nv-mano.d{transform:translate(-37px,-44px) scale(1.15)}
form.nv-tapa.nv-espia .nv-mano.d{transform:translate(-30px,-24px) scale(1.1)}
form.nv-error .nv-asoma .nv-p{animation:nv-niega .5s}form.nv-error .ceja{transform:translateY(3px)}
@keyframes nv-niega{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
@media(max-width:900px){#login form{margin-top:52px}}
/* panel */
.nv-panel{position:relative;isolation:isolate;overflow:hidden;height:132px;margin-bottom:18px;border-radius:16px;background:#07432a;color:#fff}
.nv-panel .suelo{position:absolute;z-index:-1;left:0;bottom:0;width:100%;height:46px}
.nv-txt{position:absolute;left:22px;top:36px;max-width:46%}
.nv-txt b{display:block;font-size:20px;line-height:1.2;font-weight:800;letter-spacing:-.015em}
.nv-txt span{display:block;margin-top:4px;font-size:13px;line-height:1.35;color:#d5ecdf}
.nv-via{position:absolute;right:0;bottom:5px;width:50%;height:104px;pointer-events:none;animation:nv-va 22s linear infinite}
.nv-via button{position:absolute;right:14px;bottom:0;width:92px;min-height:0;height:104px;padding:0;border:0;background:none;box-shadow:none;pointer-events:auto;cursor:pointer;animation:nv-gira 22s linear infinite}
.nv-via button:focus-visible{outline:3px solid #f2b91d;outline-offset:-2px}
.nv-via .nv-p{position:absolute;left:0;bottom:0;height:104px;animation:nv-paso .5s ease-in-out infinite alternate;transform-origin:50% 100%}
.nv-panel:hover .nv-via,.nv-panel:hover .nv-via button,.nv-panel:hover .nv-via .nv-p{animation-play-state:paused}
@keyframes nv-va{0%,4%{transform:none}48%,54%{transform:translateX(calc(-100% + 120px))}98%,100%{transform:none}}
@keyframes nv-gira{0%,50%{transform:none}52%,98%{transform:scaleX(-1)}100%{transform:none}}
@keyframes nv-paso{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg) translateY(-2px)}}
.nv-panel .nv-via.salta .nv-p{animation:nv-salta .6s}
@keyframes nv-salta{40%{transform:translateY(-16px) rotate(8deg)}}
.nv-regalo{position:absolute;bottom:8px;width:22px;height:22px;animation:nv-regalo .5s cubic-bezier(.3,1.5,.5,1) backwards}
@keyframes nv-regalo{from{transform:translateY(-60px) rotate(-60deg);opacity:0}}
@media(max-width:600px){.nv-panel{height:176px}.nv-txt{left:16px;right:16px;max-width:none}.nv-txt b{font-size:18px}.nv-via{width:100%;height:88px}.nv-via .nv-p,.nv-via button{height:88px}}
@media(prefers-reduced-motion:reduce){.nv-nieve i,.nv-luces g,.nv-p,.nv-p *,.nv-asoma .nv-p,.nv-mano,.nv-via,.nv-via button,.nv-panel .nv-via .nv-p,.nv-regalo{animation:none!important;transition:none!important}.nv-nieve i{top:var(--y)}}
@media print{.nv-panel{display:none}}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));

  const personaje = saco => `<svg class="nv-p" viewBox="0 0 120 136" aria-hidden="true">
${saco ? '<path d="M82 66c18-6 34 8 34 28s-14 27-28 25-20-14-18-28 4-22 12-25z" fill="#b5442c"/><path d="M80 67l6-9 8 7z" fill="#8f3220"/><path d="M96 84l14 5M92 100l17 1" stroke="#8f3220" stroke-width="2.5" stroke-linecap="round"/>' : ''}
<path d="M48 116l-3 13M68 117l3 12" stroke="#3c7d21" stroke-width="6" stroke-linecap="round"/><path d="M33 133q0-8 9-8h7v8zM66 133v-8h7q9 0 9 8z" fill="#2b2320"/>
<path d="M36 34C22 56 20 92 34 112c8 12 38 15 50 4 4-4 1-8-2-12-7-14-3-32-3-47 0-14-6-25-15-29-9-4-20-3-28 6z" fill="#5fae35"/>
<path d="M36 34C22 56 20 92 34 112c4 6 12 9 20 10C38 104 34 66 45 29c-3 1-6 3-9 5z" fill="#4a9029"/>
<path d="M68 30c9 22 4 52 3 66-1 10 0 18 5 23" fill="none" stroke="#83c653" stroke-width="3" stroke-linecap="round"/>
<path d="M78 120c7 0 11-6 6-13l6 4c3 4 0 10-5 11z" fill="#5a3d1e"/>
<path d="M29 83c14 9 36 9 52 0l1 9c-16 9-39 9-54 0z" fill="#d8342b"/><path d="M38 90l-3 20 11 2 1-20z" fill="#d8342b"/><path d="M36 104l11 2" stroke="#fff" stroke-width="3"/>
${saco ? '<path d="M30 98c-8 2-10 8-8 13M76 97c8-4 11-13 9-26" fill="none" stroke="#4a9029" stroke-width="7" stroke-linecap="round"/>' : ''}
<ellipse cx="43" cy="55" rx="9.5" ry="10" fill="#ffe45c"/><ellipse cx="65" cy="55" rx="9.5" ry="10" fill="#ffe45c"/>
<g class="pup"><circle cx="44" cy="57" r="3.8" fill="#1c1a12"/><circle cx="64" cy="57" r="3.8" fill="#1c1a12"/></g>
<path class="parpado" d="M33 44h20v21H33z" fill="#4a9029" style="clip-path:ellipse(9.8px 10.4px at 10px 11px)"/><path class="parpado" d="M55 44h20v21H55z" fill="#5fae35" style="clip-path:ellipse(9.8px 10.4px at 10px 11px)"/>
<path class="ceja" d="M31 43l20 7M77 43l-20 7" stroke="#24500f" stroke-width="5.5" stroke-linecap="round"/>
<path d="M34 70c10 7 26 8 42-3-3 11-13 15-22 14-9 0-16-4-20-11z" fill="#24500f"/><path d="M41 73.5c8 3 19 3 28-1l-2 4c-7 3-17 3-24 0z" fill="#fff"/><path d="M31 71q2-3 5-2M78 69q-2-4-5-3" stroke="#24500f" stroke-width="2.5" fill="none" stroke-linecap="round"/>
<path d="M32 36C34 16 48 6 62 12c10 4 14 14 14 24z" fill="#d8342b"/>
<g class="borla"><path d="M52 11c14-9 34-2 41 17l-9 4c-4-9-12-13-22-12z" fill="#b92a22"/><circle cx="89" cy="33" r="7.5" fill="#fff"/></g>
<rect x="26" y="31" width="56" height="12" rx="6" fill="#fff"/></svg>`;

  const nieve = (n, alto) => `<div class="nv-nieve" style="--alto:${alto}" aria-hidden="true">${Array.from({ length: n }, () => {
    const t = 3 + Math.random() * 5, s = 9 + Math.random() * 9;
    return `<i style="left:${(Math.random() * 100).toFixed(1)}%;width:${t.toFixed(1)}px;height:${t.toFixed(1)}px;opacity:${(.45 + Math.random() * .5).toFixed(2)};--dx:${(Math.random() * 80 - 40).toFixed(0)}px;--y:${(Math.random() * 95).toFixed(0)}%;animation-duration:${s.toFixed(1)}s;animation-delay:-${(Math.random() * s).toFixed(1)}s"></i>`;
  }).join('')}</div>`;

  // Guirnalda: un cable ondulado con focos cada 44 px; solo parpadean 4 grupos para que sea liviana.
  const luces = ancho => {
    const n = Math.ceil(ancho / 44), col = ['#ff5a4d', '#ffd23f', '#8ee05a', '#fff3d1'];
    let cable = 'M0 4';
    for (let i = 0; i < n; i++) cable += `q22 18 44 0`;
    return `<svg class="nv-luces" width="${n * 44}" height="34" aria-hidden="true"><path d="${cable}" fill="none" stroke="#032616" stroke-width="2"/>${col.map((c, k) =>
      `<g fill="${c}">${Array.from({ length: n }, (_, i) => i % 4 === k ? `<path d="M${i * 44 + 18} 13h8c4 7 1 14-4 15-5-1-8-8-4-15z"/>` : '').join('')}</g>`).join('')}</svg>`;
  };

  /* ---- ingreso ---- */
  const login = document.getElementById('login'), form = document.getElementById('lf');
  if (login && form) {
    const hojas = login.querySelector('.hojas'), cumbre = hojas.cloneNode(true);
    cumbre.classList.add('nv-cumbre'); hojas.before(cumbre);
    login.insertAdjacentHTML('beforeend', nieve(innerWidth < 700 ? 16 : 34, '105vh') + luces(Math.max(screen.width, innerWidth)));
    form.insertAdjacentHTML('beforeend', `<div class="nv-asoma">${personaje(false)}</div><i class="nv-mano i"></i><i class="nv-mano d"></i>`);
    const cara = form.querySelector('.nv-asoma'), pup = cara.querySelector('.pup'), lc = form.querySelector('#lc'), lp = form.querySelector('#lp'), err = form.querySelector('#lerr');
    const mira = (x, y) => {
      const r = cara.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 120);
      pup.style.transform = `translate(${(dx / d * 4.5 * f).toFixed(1)}px,${(dy / d * 4 * f).toFixed(1)}px)`;
    };
    login.addEventListener('pointermove', e => { if (document.activeElement !== lc) mira(e.clientX, e.clientY); });
    const sigue = () => { const r = lc.getBoundingClientRect(); mira(r.left + 16 + Math.min(lc.value.length * 9, r.width - 30), r.top + 20); };
    lc.addEventListener('focus', sigue); lc.addEventListener('input', sigue);
    // Con la clave se tapa los ojos; si la clave está a la vista, espía con uno.
    const tapa = () => {
      const clave = document.activeElement === lp;
      form.classList.toggle('nv-tapa', clave || (lp.type === 'text' && !!lp.value));
      form.classList.toggle('nv-espia', lp.type === 'text');
    };
    lp.addEventListener('focus', tapa); lp.addEventListener('blur', () => setTimeout(tapa));
    new MutationObserver(tapa).observe(lp, { attributes: true, attributeFilter: ['type'] });
    new MutationObserver(() => {
      if (err.textContent) { form.classList.add('nv-error'); setTimeout(() => form.classList.remove('nv-error'), 1600); }
    }).observe(err, { childList: true });
  }

  /* ---- panel de la asistente de producción ---- */
  const FRASES = ['El Plátano Gruñón se lleva los regalos… pero los racimos quedan contados.', '¿Villancicos? Primero las actividades del día.', 'Dice que no le gusta la Navidad. Nadie le cree.', 'Ya revisó la bodega: falta el pavo.', 'Está verde, pero de la envidia.', 'Hoy no se roba la Navidad: está en inventario.'];
  let frase = 0;
  const titulo = () => {
    if (mes === 0) return '¡Feliz Año Nuevo!';
    if (dia > 25) return dia === 31 ? '¡Hoy se despide el año!' : `Faltan ${32 - dia} días para el Año Nuevo`;
    const f = 25 - dia;
    return f === 0 ? '¡Feliz Navidad!' : f === 1 ? '¡Hoy es Nochebuena!' : `Faltan ${f} días para Navidad`;
  };
  const regalo = (x, c) => `<svg class="nv-regalo" style="right:${x}%" viewBox="0 0 22 22" aria-hidden="true"><path fill="${c}" d="M2 8h18v13H2z"/><path fill="#fff" d="M9.5 8h3v13h-3zM1 6h20v4H1z"/><path d="M11 6C6 6 5 1 8 1s3 5 3 5 0-5 3-5 2 5-3 5z" fill="none" stroke="#fff" stroke-width="1.8"/></svg>`;
  window.NAVIDAD = {
    panel(m) {
      m.insertAdjacentHTML('afterbegin', `<section class="nv-panel" aria-label="Saludo navideño">
<svg class="suelo" viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22C160 2 300 4 470 20S820 34 1000 8v38H0z" fill="#1c8a52"/><path d="M0 34C200 18 380 24 560 32s300 4 440-8v22H0z" fill="#fff"/></svg>
${nieve(innerWidth < 700 ? 9 : 18, '150px')}${luces(Math.max(screen.width, innerWidth))}
<div class="nv-txt"><b>${titulo()}</b><span aria-live="polite">${FRASES[frase]}</span></div>
<div class="nv-via"><button type="button" aria-label="Molestar al Plátano Gruñón">${personaje(true)}</button></div></section>`);
      const p = m.querySelector('.nv-panel'), via = p.querySelector('.nv-via');
      via.querySelector('button').onclick = () => {
        frase = (frase + 1) % FRASES.length; p.querySelector('.nv-txt span').textContent = FRASES[frase];
        via.classList.remove('salta'); void via.offsetWidth; via.classList.add('salta'); setTimeout(() => via.classList.remove('salta'), 650);
        const ya = p.querySelectorAll('.nv-regalo'); if (ya.length > 5) ya[0].remove();
        via.insertAdjacentHTML('beforebegin', regalo((3 + Math.random() * 42).toFixed(1), ['#d8342b', '#f2b91d', '#2f7fd1'][frase % 3]));
      };
    }
  };
})();
