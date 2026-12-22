// Tema de temporada: el Duende Gruñón, dibujo propio. Se enciende solo del 1 de diciembre al 6 de enero y después no hace nada.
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
.nv-p .borla{transform-box:view-box;transform-origin:128px 14px;animation:nv-borla 2.6s ease-in-out infinite alternate}
@keyframes nv-borla{from{transform:rotate(-5deg)}to{transform:rotate(9deg)}}
.nv-p .parpado{transform-box:fill-box;transform-origin:50% 0;transform:scaleY(0);animation:nv-parpadea 5s infinite}
@keyframes nv-parpadea{0%,94%,100%{transform:scaleY(0)}97%{transform:scaleY(1)}}
.nv-p .pup{transition:transform .15s ease-out}.nv-p .ceja{transition:transform .2s}
/* ingreso */
#login .hojas.nv-cumbre{transform:translateY(-9px)}#login .hojas.nv-cumbre path{fill:#fff}
#login>.nv-nieve,#login>.nv-luces,.nv-panel>.nv-nieve{z-index:-1}
#login form{position:relative}
.nv-asoma{position:absolute;right:20px;bottom:100%;width:150px;height:130px;overflow:hidden;pointer-events:none}
.nv-asoma .nv-p{width:150px;animation:nv-sube .9s .35s cubic-bezier(.2,1.3,.4,1) backwards}
@keyframes nv-sube{from{transform:translateY(134px)}}
.nv-mano{position:absolute;bottom:calc(100% - 12px);width:36px;height:30px;pointer-events:none;z-index:2;transition:transform .28s cubic-bezier(.3,1.3,.5,1);animation:nv-aparece .3s 1s backwards}
.nv-rama{position:absolute;top:-34px;width:104px;height:60px;pointer-events:none;z-index:1}.nv-rama.i{left:-30px}.nv-rama.d{right:-34px;transform:scaleX(-1)}
.nv-caja{position:absolute;left:62px;bottom:calc(100% - 3px);width:50px;height:54px;pointer-events:none;transform-origin:50% 100%;animation:nv-caja 4s 2s infinite}
@keyframes nv-caja{0%,84%,100%{transform:none}87%,93%{transform:rotate(-6deg)}90%,96%{transform:rotate(6deg)}}
.nv-est{position:absolute;pointer-events:none;fill:#f7c948;animation:nv-est 2.8s ease-in-out infinite}
@keyframes nv-est{50%{transform:scale(.55);opacity:.5}}
.nv-frase{position:absolute;left:-12px;right:-12px;top:calc(100% + 16px);margin:0;padding:10px 22px;background:#c8281f;color:#fff;text-align:center;font:italic 700 17px/1.2 Archivo,system-ui,sans-serif;clip-path:polygon(0 0,100% 0,calc(100% - 12px) 50%,100% 100%,0 100%,12px 50%)}
@keyframes nv-aparece{from{opacity:0}}
.nv-mano.i{right:134px}.nv-mano.d{right:20px}
form.nv-tapa .nv-mano.i{transform:translate(41px,-63px)}form.nv-tapa .nv-mano.d{transform:translate(-41px,-63px)}
form.nv-tapa.nv-espia .nv-mano.d{transform:translate(-34px,-27px)}
form.nv-error .nv-asoma .nv-p{animation:nv-niega .5s}form.nv-error .ceja{transform:translateY(3px)}
@keyframes nv-niega{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
#login form{margin-top:84px}@media(max-width:900px){#login form{margin-top:104px}}
/* panel */
.nv-panel{position:relative;isolation:isolate;overflow:hidden;height:142px;margin-bottom:18px;border-radius:16px;background:#07432a;color:#fff}
.nv-panel .suelo{position:absolute;z-index:-1;left:0;bottom:0;width:100%;height:46px}
.nv-txt{position:absolute;left:22px;top:34px;max-width:46%}
.nv-txt b{display:block;font-size:20px;line-height:1.2;font-weight:800;letter-spacing:-.015em}
.nv-txt em{display:block;margin-top:4px;font-size:14px;font-style:normal;font-weight:700;color:#f7c948}
.nv-txt span{display:block;margin-top:4px;font-size:13px;line-height:1.35;color:#d5ecdf}
.nv-via{position:absolute;right:0;bottom:5px;width:50%;height:114px;pointer-events:none;animation:nv-va 22s linear infinite}
.nv-via button{position:absolute;right:14px;bottom:0;width:93px;min-height:0;height:114px;padding:0;border:0;background:none;box-shadow:none;pointer-events:auto;cursor:pointer;animation:nv-gira 22s linear infinite}
.nv-via button:focus-visible{outline:3px solid #f2b91d;outline-offset:-2px}
.nv-via .nv-p{position:absolute;left:0;bottom:0;height:114px;animation:nv-paso .5s ease-in-out infinite alternate;transform-origin:50% 100%}
.nv-panel:hover .nv-via,.nv-panel:hover .nv-via button,.nv-panel:hover .nv-via .nv-p{animation-play-state:paused}
@keyframes nv-va{0%,4%{transform:none}48%,54%{transform:translateX(calc(-100% + 120px))}98%,100%{transform:none}}
@keyframes nv-gira{0%,50%{transform:none}52%,98%{transform:scaleX(-1)}100%{transform:none}}
@keyframes nv-paso{from{transform:rotate(-3.5deg)}to{transform:rotate(3.5deg) translateY(-2px)}}
.nv-panel .nv-via.salta .nv-p{animation:nv-salta .6s}
@keyframes nv-salta{40%{transform:translateY(-16px) rotate(8deg)}}
.nv-regalo{position:absolute;bottom:8px;width:22px;height:22px;animation:nv-regalo .5s cubic-bezier(.3,1.5,.5,1) backwards}
@keyframes nv-regalo{from{transform:translateY(-60px) rotate(-60deg);opacity:0}}
@media(max-width:600px){.nv-panel{height:204px}.nv-txt{left:16px;right:16px;max-width:none}.nv-txt b{font-size:18px}.nv-via{width:100%;height:88px}.nv-via .nv-p,.nv-via button{height:88px}}
@media(prefers-reduced-motion:reduce){.nv-nieve i,.nv-luces g,.nv-p,.nv-p *,.nv-asoma .nv-p,.nv-mano,.nv-caja,.nv-est,.nv-via,.nv-via button,.nv-panel .nv-via .nv-p,.nv-regalo{animation:none!important;transition:none!important}.nv-nieve i{top:var(--y)}}
@media print{.nv-panel{display:none}}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));

  // Contorno peludo: un óvalo con mechones de largo irregular.
  const pelo = (cx, cy, rx, ry, n, largo, color) => {
    let d = '';
    for (let i = 0; i <= n; i++) {
      const a = i / n * 2 * Math.PI, m = a - Math.PI / n, k = 1 + (Math.sin(i * 7.3) + 1) * .3, f = v => v.toFixed(1);
      d += i ? `Q${f(cx + Math.cos(m) * (rx + largo * k * 1.6))} ${f(cy + Math.sin(m) * (ry + largo * k * 1.6))} ${f(cx + Math.cos(a) * rx)} ${f(cy + Math.sin(a) * ry)}` : `M${f(cx + rx)} ${f(cy)}`;
    }
    return `<path d="${d}Z" fill="${color}"/>`;
  };
  // Duende propio: orejas largas, nariz redonda y un solo diente.
  const personaje = entero => `<svg class="nv-p" viewBox="0 0 200 ${entero ? 246 : 190}" aria-hidden="true">
${entero ? `<path d="M128 128c36-14 66 14 66 52s-26 48-54 44-34-26-30-50 4-40 18-46z" fill="#8a5a2b"/><path d="M126 130l8-16 18 12z" fill="#6d4520"/><path d="M160 158l22 6M156 186l28 2" stroke="#6d4520" stroke-width="4" stroke-linecap="round"/>
<path d="M82 206v22M118 206v22" stroke="#3f8f22" stroke-width="15"/><path d="M58 244q0-17 18-17h15v17zM109 244v-17h15q18 0 18 17z" fill="#231c1a"/>
<path d="M64 136C52 168 50 194 56 212h88c6-18 4-44-8-76z" fill="#c8281f"/><path d="M53 182h94v11H53z" fill="#231c1a"/><path d="M89 179h22v17H89z" fill="#f2b91d"/><path d="M95 184h10v7H95z" fill="#231c1a"/>${pelo(100, 213, 46, 5, 26, 4, '#fff')}
<path d="M62 146C44 158 38 172 42 186M138 146c14 6 20 0 24-14" stroke="#a81f18" stroke-width="18" stroke-linecap="round" fill="none"/>${pelo(42, 190, 9, 5, 12, 3, '#fff')}${pelo(43, 201, 8, 8, 11, 3, '#4fa32b')}${pelo(163, 124, 8, 8, 11, 3, '#4fa32b')}`
    : '<path d="M14 192C16 156 50 138 100 138s84 18 86 54z" fill="#c8281f"/>'}
${pelo(100, 143, 42, 11, 26, 6, '#fff')}
<path d="M58 84C40 66 22 60 2 62c8 20 26 38 54 44zM142 84c18-18 36-24 56-22-8 20-26 38-54 44z" fill="#3f8f22"/><path d="M54 88C42 76 30 70 16 69c8 12 20 22 36 28zM146 88c12-12 24-18 38-19-8 12-20 22-36 28z" fill="#a5d85a"/>
${pelo(100, 96, 51, 42, 34, 7, '#3f8f22')}${pelo(100, 97, 46, 37, 30, 6, '#5fb332')}<path d="M100 84c26-14 42 4 38 24-4 18-20 25-38 25s-34-7-38-25c-4-20 12-38 38-24z" fill="#a5d85a"/>
<path d="M68 82q12-8 25 6 0 13-13 13T68 82zM132 82q-12-8-25 6 0 13 13 13t12-19z" fill="#fff8d6"/>
<g class="pup"><circle cx="82" cy="90" r="6" fill="#b8650a"/><circle cx="118" cy="90" r="6" fill="#b8650a"/><circle cx="82" cy="90" r="3.2" fill="#1c1a12"/><circle cx="118" cy="90" r="3.2" fill="#1c1a12"/></g>
<path class="parpado" d="M66 76h28v26H66zM106 76h28v26h-28z" fill="#5fb332" style="clip-path:path('M2 6q12-8 25 6 0 13-13 13T2 6zM66 6q-12-8-25 6 0 13 13 13t12-19z')"/>
<g class="ceja" fill="#24600f"><path d="M58 70l8 1-3-7 10 6 0-7 9 10 3-5 11 18C84 78 74 78 60 80l4-4z"/><path d="M142 70l-8 1 3-7-10 6 0-7-9 10-3-5-11 18c12-8 22-8 36-6l-4-4z"/></g>
<path d="M68 111c16 9 44 11 66-6-3 17-15 24-32 23-16 0-29-6-34-17z" fill="#3a1512"/><path d="M80 116.500l9 2-3 7z" fill="#fff"/><path d="M63 112q3-5 8-1M139 107q-1-5-7-3" stroke="#24600f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<ellipse cx="100" cy="103" rx="11" ry="9" fill="#3f8f22"/><ellipse cx="97" cy="99.5" rx="4" ry="2.5" fill="#a5d85a"/>
<path d="M50 60C54 22 88 0 126 10c16 6 24 28 24 50z" fill="#d8342b"/><path d="M58 52C64 28 84 14 104 12c-18 10-28 24-30 40z" fill="#ec5a4f"/>
<g class="borla"><path d="M112 9c36-10 62 18 68 58l-17 5c-5-26-18-42-41-46z" fill="#b3231c"/>${pelo(172, 76, 11, 11, 14, 4, '#fff')}</g>
${pelo(100, 60, 53, 9, 34, 6, '#dfe8ec')}${pelo(100, 58, 50, 7, 30, 5, '#fff')}</svg>`;

  const mano = lado => `<svg class="nv-mano ${lado}" viewBox="0 0 36 30" aria-hidden="true">${pelo(18, 13, 13, 9, 15, 3, '#3f8f22')}<path d="M9 14v9M18 14v11M27 14v9" stroke="#5fb332" stroke-width="9" stroke-linecap="round"/><path d="M13.5 16v8M22.5 16v8" stroke="#3f8f22" stroke-width="1.5"/></svg>`;
  const agujas = (x, y, a, largo) => {
    let d = '';
    for (let i = 0; i < largo; i += 3) for (const g of [-.75, .75]) {
      const px = x + Math.cos(a) * i, py = y + Math.sin(a) * i, l = 13 - i / largo * 6;
      d += `M${px.toFixed(1)} ${py.toFixed(1)}l${(Math.cos(a + g) * l).toFixed(1)} ${(Math.sin(a + g) * l).toFixed(1)}`;
    }
    return d;
  };
  const rama = lado => `<svg class="nv-rama ${lado}" viewBox="0 0 104 60" aria-hidden="true"><g fill="none" stroke-width="2.2" stroke-linecap="round"><path stroke="#0f5a2c" d="${agujas(34, 38, -2.5, 34)}${agujas(34, 38, 2.75, 28)}${agujas(34, 38, .12, 52)}"/><path stroke="#46a552" d="${agujas(34, 36, -1.7, 24)}${agujas(34, 36, -.35, 48)}${agujas(34, 36, 3.1, 26)}"/></g>
${[[30, 36, 6], [41, 40, 6.5], [38, 29, 5], [60, 33, 4.5], [18, 30, 4]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#c8281f"/><circle cx="${x - q * .3}" cy="${y - q * .35}" r="${q * .28}" fill="#ffb3a8"/>`).join('')}</svg>`;
  const caja = '<svg class="nv-caja" viewBox="0 0 50 54" aria-hidden="true"><path d="M5 24h40v30H5z" fill="#e3a816"/><path d="M2 16h46v10H2z" fill="#f7c948"/><path d="M20 16h10v38H20z" fill="#d8342b"/><path d="M25 16C12 16 9 4 16 3s9 13 9 13 2-12 9-13 4 13-9 13z" fill="none" stroke="#d8342b" stroke-width="3.5"/></svg>';
  const estrella = (x, y, t, k) => `<svg class="nv-est" style="${x};top:${y}px;width:${t}px;height:${t}px;animation-delay:-${k}s" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10z"/></svg>`;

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

  const lema = mes === 0 || dia > 25 ? '¡Feliz Año Nuevo y buena cosecha!' : '¡Feliz Navidad y buena cosecha!';

  /* ---- ingreso ---- */
  const login = document.getElementById('login'), form = document.getElementById('lf');
  if (login && form) {
    const hojas = login.querySelector('.hojas'), cumbre = hojas.cloneNode(true);
    cumbre.classList.add('nv-cumbre'); hojas.before(cumbre);
    login.insertAdjacentHTML('beforeend', nieve(innerWidth < 700 ? 16 : 34, '105vh') + luces(Math.max(screen.width, innerWidth)));
    form.insertAdjacentHTML('beforeend', `<div class="nv-asoma">${personaje(false)}</div>${caja}${rama('i')}${rama('d')}${mano('i')}${mano('d')}
${estrella('right:178px', -118, 20, 0)}${estrella('right:206px', -84, 11, 1.1)}${estrella('right:0px', -128, 14, 1.9)}${estrella('right:-22px', -84, 22, .6)}${estrella('left:22px', -76, 14, 1.5)}<p class="nv-frase">${lema}</p>`);
    const cara = form.querySelector('.nv-asoma'), pup = cara.querySelector('.pup'), lc = form.querySelector('#lc'), lp = form.querySelector('#lp'), err = form.querySelector('#lerr');
    const mira = (x, y) => {
      const r = cara.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 160);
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
  const FRASES = ['El Duende Gruñón se lleva los regalos, pero los racimos quedan contados.', '¿Villancicos? Primero las actividades del día.', 'Dice que no le gusta la Navidad. Nadie le cree.', 'Ya revisó la bodega: falta el pavo.', 'Está verde, pero de la envidia.', 'Hoy no se roba la Navidad: está en inventario.'];
  let frase = 0;
  const titulo = () => {
    if (mes === 0) return 'Que sea un año de buenos racimos';
    if (dia > 25) return dia === 31 ? '¡Hoy se despide el año!' : `Faltan ${32 - dia} días para el Año Nuevo`;
    const f = 25 - dia;
    return f === 0 ? '¡Hoy es Navidad!' : f === 1 ? '¡Hoy es Nochebuena!' : `Faltan ${f} días para Navidad`;
  };
  const regalo = (x, c) => `<svg class="nv-regalo" style="right:${x}%" viewBox="0 0 22 22" aria-hidden="true"><path fill="${c}" d="M2 8h18v13H2z"/><path fill="#fff" d="M9.5 8h3v13h-3zM1 6h20v4H1z"/><path d="M11 6C6 6 5 1 8 1s3 5 3 5 0-5 3-5 2 5-3 5z" fill="none" stroke="#fff" stroke-width="1.8"/></svg>`;
  window.NAVIDAD = {
    panel(m) {
      m.insertAdjacentHTML('afterbegin', `<section class="nv-panel" aria-label="Saludo navideño">
<svg class="suelo" viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22C160 2 300 4 470 20S820 34 1000 8v38H0z" fill="#1c8a52"/><path d="M0 34C200 18 380 24 560 32s300 4 440-8v22H0z" fill="#fff"/></svg>
${nieve(innerWidth < 700 ? 9 : 18, '210px')}${luces(Math.max(screen.width, innerWidth))}
<div class="nv-txt"><b>${lema}</b><em>${titulo()}</em><span aria-live="polite">${FRASES[frase]}</span></div>
<div class="nv-via"><button type="button" aria-label="Molestar al Duende Gruñón">${personaje(true)}</button></div></section>`);
      const p = m.querySelector('.nv-panel'), via = p.querySelector('.nv-via');
      via.querySelector('button').onclick = () => {
        frase = (frase + 1) % FRASES.length; p.querySelector('.nv-txt span').textContent = FRASES[frase];
        via.classList.remove('salta'); void via.offsetWidth; via.classList.add('salta'); setTimeout(() => via.classList.remove('salta'), 650);
        const ya = p.querySelectorAll('.nv-regalo'); if (ya.length > 5) ya[0].remove();
        via.insertAdjacentHTML('beforebegin', regalo((3 + Math.random() * 42).toFixed(1), ['#c8281f', '#e3a816', '#1c7a3e'][frase % 3]));
      };
    }
  };
})();
