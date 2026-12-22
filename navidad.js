// Tema de temporada: letras con nieve y regalos (y un duendecito opcional), dibujos propios. Se enciende solo del 1 de diciembre al 6 de enero y después no hace nada.
// No toca el ingreso ni la sesión: solo escucha lo que pasa en pantalla. Para quitarlo del todo: borrar este archivo,
// su <script> en index.html, su línea en ARCHIVOS de sw.js y la llamada NAVIDAD en vInicio (app.js).
(() => {
  const hoy = new Date(), mes = hoy.getMonth(), dia = hoy.getDate();
  if (!(mes === 11 || (mes === 0 && dia <= 6))) return;

  const CON_DUENDE = false; // false: solo letras con nieve, acebo y copos

  const css = `
.nv-nieve{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.nv-nieve i{position:absolute;top:-12px;border-radius:50%;background:#fff;animation:nv-cae linear infinite}
@keyframes nv-cae{to{transform:translate3d(var(--dx),var(--alto),0)}}
.nv-luces{position:absolute;top:0;left:0;height:34px;pointer-events:none}
.nv-luces g{animation:nv-luz 2.4s ease-in-out infinite}.nv-luces g:nth-of-type(2){animation-delay:-.6s}.nv-luces g:nth-of-type(3){animation-delay:-1.2s}.nv-luces g:nth-of-type(4){animation-delay:-1.8s}
@keyframes nv-luz{50%{opacity:.35}}
/* calcomanía */
.nv-cal{display:block;width:100%;height:auto;overflow:visible}
.nv-cal .letra{animation:nv-letra 4.5s ease-in-out infinite}@keyframes nv-letra{0%,16%,100%{transform:none}8%{transform:translateY(-7px)}}
.nv-cal .copo{animation:nv-gira 16s linear infinite}@keyframes nv-gira{to{transform:rotate(360deg)}}
.duende .cabeza{transform-origin:200px 260px;animation:nv-cabeza 3.6s ease-in-out infinite alternate}@keyframes nv-cabeza{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
.duende .borla{transform-origin:320px 130px;animation:nv-borla 1.8s ease-in-out infinite alternate}@keyframes nv-borla{from{transform:rotate(4deg)}to{transform:rotate(-7deg)}}
.duende .cerrado{opacity:0;animation:nv-parpadea 5s infinite}@keyframes nv-parpadea{0%,94%,99%,100%{opacity:0}95%,98%{opacity:1}}
.duende .pup{transition:transform .15s ease-out}.duende .ceja{transition:transform .2s}
/* ingreso */
#login .hojas.nv-cumbre{transform:translateY(-9px)}#login .hojas.nv-cumbre path{fill:#fff}
#login>.nv-nieve,#login>.nv-luces,.nv-panel>.nv-nieve{z-index:-1}
.nv-arte{justify-self:center;width:100%;max-width:430px}
.nv-arte .nv-cal{animation:nv-entra .8s .15s cubic-bezier(.2,1.4,.4,1) backwards}@keyframes nv-entra{from{transform:translateY(40px);opacity:0}}
.nv-lema{width:max-content;margin:8px auto 0;padding:7px 26px;background:#fff;color:#a90f19;font:italic 700 17px/1.2 Archivo,system-ui,sans-serif;clip-path:polygon(0 0,100% 0,calc(100% - 11px) 50%,100% 100%,0 100%,11px 50%)}
.nv-monton{width:190px;margin:14px auto 0;pointer-events:none}.nv-monton svg{display:block;width:100%;height:auto;overflow:visible}
.brinca{transform-box:fill-box;transform-origin:50% 100%;animation:nv-brinca 5s ease-in-out infinite}@keyframes nv-brinca{0%,78%,100%{transform:none}82%,90%{transform:rotate(-5deg)}86%,94%{transform:rotate(5deg)}}
#login.nv-tapa .cerrado{opacity:1;animation:none}#login.nv-tapa.nv-espia .cerrado.d{opacity:0}
#login.nv-error .ceja{transform:translateY(5px)}#login.nv-error .nv-cal{animation:nv-niega .5s}
@keyframes nv-niega{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
#login{column-gap:clamp(28px,4vw,72px);grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) minmax(0,330px);padding-inline:clamp(28px,5vw,96px);padding-bottom:clamp(90px,14vh,170px)}
#login .marca h1{font-size:clamp(28px,2.7vw,46px)}#login .marca img{width:clamp(240px,23vw,380px)}
@media(max-width:1199px){#login{grid-template-columns:minmax(0,1fr) minmax(0,330px);row-gap:20px}#login .marca p{display:none}.nv-arte{grid-row:2;grid-column:1;max-width:300px}#login form{grid-row:1/3;grid-column:2}}
@media(max-width:900px){#login{grid-template-columns:minmax(0,340px);row-gap:14px;padding:40px 22px 120px}#login .marca img{width:170px;margin:0 auto}#login .marca h1{display:none}.nv-arte,#login form{grid-row:auto;grid-column:auto}.nv-arte{max-width:230px}.nv-lema{font-size:14px;padding:5px 22px}}
@media(max-width:900px){.nv-monton{position:absolute;left:0;right:0;bottom:10px;width:122px;margin:0 auto}}
@media(max-width:900px) and (max-height:700px){.nv-arte{max-width:150px}.nv-lema{display:none}}
/* panel */
.nv-panel{position:relative;isolation:isolate;overflow:hidden;height:150px;margin-bottom:18px;border-radius:16px;background:#07432a;color:#fff}
.nv-panel .suelo{position:absolute;left:0;bottom:0;width:100%;height:46px;pointer-events:none}.nv-panel .suelo.atras{z-index:-1}
.nv-txt{position:absolute;left:22px;top:30px;max-width:56%}
.nv-txt .nv-cal{width:330px;max-width:100%}
.nv-txt em{display:block;margin-top:4px;font-size:14px;font-style:normal;font-weight:700;color:#f7c948}
.nv-txt span{display:block;margin-top:4px;font-size:13px;line-height:1.35;color:#d5ecdf}
.nv-via{position:absolute;right:16px;bottom:14px;width:360px;height:128px;pointer-events:none;overflow:hidden}
.nv-via button{position:absolute;right:0;bottom:0;width:150px;height:124px;min-height:0;padding:0;border:0;background:none;box-shadow:none;pointer-events:auto;cursor:pointer}
.nv-via button.sube{animation:nv-asoma 20s cubic-bezier(.3,1.2,.5,1) infinite}
.nv-via button:focus-visible{outline:3px solid #f2b91d;outline-offset:-3px}
.nv-via .nv-p{position:absolute;left:0;bottom:0;width:150px;height:auto;display:block;overflow:visible}
@keyframes nv-asoma{0%,44%{transform:none}47%{transform:translateY(100%)}48%{transform:translate(-195px,100%)}51%,94%{transform:translateX(-195px)}97%{transform:translate(-195px,100%)}98%{transform:translateY(100%)}100%{transform:none}}
.nv-panel .nv-via.salta .nv-p{animation:nv-salta .6s}
@keyframes nv-salta{40%{transform:translateY(-16px) rotate(8deg)}}
.nv-regalo{position:absolute;bottom:20px;width:22px;height:22px;animation:nv-regalo .5s cubic-bezier(.3,1.5,.5,1) backwards}
@keyframes nv-regalo{from{transform:translateY(-60px) rotate(-60deg);opacity:0}}
@media(max-width:600px){.nv-panel{height:236px}.nv-txt{left:16px;right:16px;max-width:none}.nv-via{right:4px;width:345px;max-width:98%}.nv-via button:not(.sube),.nv-via button:not(.sube) .nv-p{width:116px;height:97px}}
@media(prefers-reduced-motion:reduce){.nv-nieve i,.nv-luces g,.nv-cal,.nv-cal *,.nv-arte,.duende *,.brinca,.nv-via button,.nv-panel .nv-via .nv-p,.nv-regalo{animation:none!important;transition:none!important}.nv-nieve i{top:var(--y)}}
@media print{.nv-panel{display:none}}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));

  // Letras gruesas con nieve encima, ya convertidas en trazos (tipografía Lilita One, licencia OFL): no dependen de internet.
  const LETRAS = {"FELIZ": {"w": 329, "l": [["M53.5 -1.2Q56 -1.3 56.7 11.8Q57.4 24.9 54.9 25L27.7 26.5L28.6 43.3L46.7 42.4Q49.2 42.3 49.8 53.8Q50.4 65.2 48.1 65.4L29.8 66.3L31.7 102Q31.8 104.1 26.3 105.1Q20.8 106 17.1 106.2L10.1 106.3Q2.8 105.8 2.7 103.7L-2.5 5.6Q-2.6 3.2 -1.7 2.4Q-0.7 1.7 1.2 1.6Z", "M-6 10Q-8 -4 2 -6Q10 -12 18 -6Q27 -9 36 -8Q44 -14 52 -8Q62 2 60 16C60 26 43 16 43 6C43 10 27 11 27 7C27 20 11 21 11 8C11 14 -6 16 -6 10Z"], ["M112.3 46Q115.1 46.1 114.8 56.5Q114.7 59.6 113.9 63.8Q113 68 111.3 68L92.4 67.3L91.9 82.1L119.2 83.1Q121.7 83.2 122.4 89.7Q122.7 92.6 122.6 95.7Q122.5 98.9 121.4 103.9Q120.4 109 118.3 108.9L67.6 107.1Q62 106.9 62.1 102.3L65.4 7Q65.6 3.1 69 3.2L122.1 5.1Q125.2 5.2 124.7 18.3Q124.3 31.5 121.2 31.3L93.7 30.4L93.2 45.4Z", "M62 22Q60 8 68 -4Q77 -10 86 -3Q94 -5 103 -2Q112 -8 120 -2Q130 4 128 18C128 22 111 16 111 12C111 25 94 24 94 11C94 17 78 16 78 10C78 20 62 32 62 22Z"], ["M130.5 94.2 127.3 2Q127.2 -1.1 142.2 -1.6Q157.3 -2.2 157.4 0.9L159.9 73.6L182.8 72.8Q185.4 72.7 186.7 79.6Q187.3 83 187.4 86.6Q187.5 90.1 187.2 93.9Q186.3 101 183.6 101.1L137.9 102.7Q134.7 102.8 132.7 100.2Q130.6 97.6 130.5 94.2Z", "M124 8Q122 -6 131 -8Q137 -14 142 -9Q148 -11 154 -8Q162 1 160 15C160 28 142 18 142 5C142 11 124 14 124 8Z"], ["M204.3 80.7 207 27.9 196.5 27.4Q194 27.3 193.3 20.8Q193 17.7 193.2 14.4Q193.4 11.2 194 8.1Q195.3 1.8 197.9 1.9L247.6 4.5Q250.2 4.6 250.7 11.1Q251.1 14.2 251 17.5Q250.8 20.7 250 23.8Q248.8 30.1 246.3 30L236.4 29.5L233.6 82.2L244 82.8Q246.5 82.9 247.2 89.3Q247.6 92.5 247.5 95.7Q247.3 99 246.5 102.1Q245.2 108.4 242.6 108.2L192.7 105.6Q190.2 105.5 189.6 99.1Q189.2 95.9 189.4 92.7Q189.6 89.4 190.3 86.3Q191.5 80 194.1 80.1Z", "M190 18Q188 4 197 -6Q205 -11 214 -4Q222 -6 230 -4Q239 -9 247 -2Q256 8 254 22C254 28 238 17 238 11C238 21 222 20 222 10C222 14 206 13 206 9C206 22 190 31 190 18Z"], ["M259.6 28Q257 28 255.8 21.3Q255.3 18.4 255.2 15Q255.1 11.6 255.8 7.9Q256.9 1 260 1L314.9 -0.5Q324 -0.7 327.1 15.7Q327.7 19.2 327.8 20.9L294.5 74.4L321.6 73.7Q321.7 73.7 321.9 73.7Q325.2 73.6 326.7 80.7Q327.4 84.1 327.5 87.8Q327.6 91.5 326.8 95.7Q325.3 103.1 321.9 103.2L264.2 104.7Q262.9 104.8 259.2 95.9Q255.5 87 255.4 84.8Q255.3 82.6 255.8 82L289.1 27.2Z", "M252 16Q250 2 259 -6Q267 -12 275 -6Q283 -8 291 -7Q299 -13 307 -7Q315 -10 324 -2Q332 11 330 25C330 35 315 16 315 6C315 10 299 11 299 7C299 20 283 20 283 8C283 14 268 14 268 8C268 18 252 26 252 16Z"]]}, "NAVIDAD": {"w": 609, "l": [["M83.8 98.5Q84 101.7 70 102.4Q56.1 103.1 54.8 101L27.6 56L30.1 102.1Q30.2 104.8 16.5 105.5Q2.8 106.2 2.6 103.5L-2.5 4.4Q-2.7 2.2 9 1.6Q13.6 1.3 19.8 1.8Q26 2.3 27.5 4.5L53.6 48.9L51.1 2.4Q51 -0.5 64.8 -1.2Q78.5 -1.9 78.7 0.9Z", "M-6 11Q-8 -3 1 -5Q9 -12 16 -6Q24 -6 32 4Q40 11 38 25C38 35 24 20 24 10C24 14 9 12 9 8C9 22 -6 24 -6 11ZM48 8Q46 -6 55 -7Q60 -14 65 -8Q70 -10 76 -8Q84 8 82 22C82 32 65 16 65 6C65 10 48 12 48 8Z"], ["M159.4 109.3Q146.5 108.8 145.6 104.6L141.4 85.3L117.8 84.5L112.8 102.7Q111.8 107.3 98.5 106.8Q91.3 106.6 88 105.7Q84.6 104.7 84.6 104.3L114.3 4.8Q114.4 3.6 134.7 4.3Q155 5 155 6.2L177.1 107.7Q177.1 108.7 170.2 109Q163.4 109.4 159.4 109.3ZM122.2 65.8 137.7 66.3 132.1 35.4 131.2 35.4Z", "M106 30Q104 16 112 2Q120 -9 126 -3Q134 -5 140 -2Q148 -8 154 -1Q164 16 162 30C162 34 148 16 148 12C148 25 134 24 134 11C134 17 120 17 120 11C120 21 106 40 106 30Z"], ["M182.2 1.8Q182.1 1 188.6 0.1Q195 -0.8 199.1 -0.9Q215.6 -1.5 216.5 2.8L231.5 67.6L241.3 1.9Q242 -2.4 259.5 -3Q263.8 -3.2 270.3 -2.8Q276.9 -2.4 276.9 -1.7L254.1 97.4Q253.6 99.8 245.4 100.8Q232.9 102.6 222.6 102.1Q212.2 101.7 211.6 99.6Z", "M179 8Q177 -6 186 -6Q193 -14 200 -8Q208 -10 215 -6Q224 8 222 22C222 34 208 19 208 6C208 12 193 12 193 6C193 16 179 18 179 8ZM236 21Q234 7 243 -8Q250 -16 258 -10Q265 -12 272 -10Q282 -9 280 5C280 18 265 16 265 4C265 10 250 10 250 4C250 14 236 31 236 21Z"], ["M296.9 80.7 299.6 27.9 289.1 27.4Q286.6 27.3 285.9 20.8Q285.6 17.7 285.8 14.4Q285.9 11.2 286.5 8.1Q287.9 1.8 290.4 1.9L340.2 4.5Q342.7 4.6 343.3 11.1Q343.7 14.2 343.5 17.5Q343.4 20.7 342.6 23.8Q341.4 30.1 338.9 30L329 29.5L326.2 82.2L336.6 82.8Q339.1 82.9 339.8 89.3Q340.2 92.5 340 95.7Q339.9 99 339.1 102.1Q337.7 108.4 335.2 108.2L285.3 105.6Q282.8 105.5 282.2 99.1Q281.8 95.9 282 92.7Q282.1 89.4 282.9 86.3Q284.1 80 286.6 80.1Z", "M282 18Q280 4 290 -5Q298 -11 306 -4Q314 -6 323 -4Q331 -9 340 -2Q348 6 346 20C346 26 330 17 330 11C330 21 314 20 314 10C314 14 298 13 298 9C298 22 282 32 282 18Z"], ["M348.3 98.2 346 9.2Q345.9 5.5 347.7 3.3Q349.5 1.1 352.5 1L377.2 0.4Q400.8 -0.2 413.4 11.3Q425.9 22.9 426.6 48.4Q428 102.9 381.4 104.2L356.1 104.8Q348.5 105 348.3 98.2ZM375 28.6 376.2 73Q376.2 76.1 376.7 76.9Q377.2 77.7 379.4 77.6Q387.6 77.4 391.6 71.2Q395.7 65.1 395.3 50.9Q395 36.7 390.5 32.5Q386 28.4 376.5 28.6Z", "M342 16Q340 2 350 -6Q358 -12 366 -6Q374 -8 382 -6Q391 -12 399 -4Q407 -2 416 6Q424 12 422 26C422 36 406 24 406 14C406 18 390 12 390 8C390 21 374 20 374 8C374 14 358 14 358 8C358 18 342 26 342 16Z"], ["M504.3 109.5Q491.4 108.9 490.5 104.7L486.5 85.4L462.9 84.4L457.8 102.6Q456.7 107.1 443.4 106.5Q436.2 106.2 432.9 105.3Q429.5 104.3 429.5 103.9L460.1 4.7Q460.2 3.5 480.5 4.4Q500.8 5.2 500.7 6.4L522 108Q522 109.1 515.1 109.4Q508.3 109.7 504.3 109.5ZM467.4 65.7 483 66.4 477.7 35.4 476.8 35.4Z", "M452 29Q450 15 458 2Q465 -10 472 -3Q479 -5 486 -2Q493 -8 500 -1Q509 14 507 28C507 32 493 16 493 12C493 25 479 24 479 11C479 17 465 16 465 10C465 20 452 39 452 29Z"], ["M531.6 98.2 527 9.3Q526.8 5.6 528.5 3.4Q530.3 1.1 533.2 1L558 -0.3Q581.5 -1.6 594.4 9.6Q607.2 20.8 608.6 46.3Q611.4 100.8 564.9 103.3L539.6 104.6Q532 105 531.6 98.2ZM556.5 28 558.8 72.3Q559 75.4 559.5 76.2Q560 77 562.2 76.8Q570.3 76.4 574.2 70.1Q578.1 63.8 577.4 49.7Q576.6 35.5 572.1 31.5Q567.5 27.4 558 27.9Z", "M524 15Q522 1 530 -6Q539 -12 547 -7Q556 -9 564 -8Q573 -12 581 -5Q590 -3 598 6Q607 12 605 26C605 39 589 26 589 12C589 18 572 14 572 8C572 18 556 17 556 7C556 11 540 12 540 8C540 20 524 28 524 15Z"]]}, "AÑO NUEVO": {"w": 752, "l": [["M77.6 102.7Q64.7 103.4 63.5 99.3L57.6 80.5L34 81.7L30.7 100.3Q30 104.9 16.7 105.6Q9.6 106 6.1 105.4Q2.7 104.7 2.7 104.3L23.6 2.6Q23.6 1.4 43.9 0.4Q64.2 -0.7 64.2 0.5L95.1 99.6Q95.2 100.6 88.4 101.6Q81.6 102.5 77.6 102.7ZM36.7 62.7 52.3 61.9 44 31.5 43.1 31.6Z", "M17 26Q15 12 24 -5Q31 -12 38 -6Q45 -9 52 -7Q59 -14 66 -1Q75 12 73 26C73 36 59 16 59 6C59 10 45 11 45 7C45 20 31 21 31 8C31 14 17 32 17 26Z"], ["M120.9 -4.4Q118.1 -5.2 115.8 -9.6Q113.5 -14 113.6 -15.3Q113.6 -16.6 114.1 -17.1Q123.7 -26.1 133.7 -25.7Q138.3 -25.6 143.9 -22.6Q149.6 -19.7 152.7 -19.6Q158.2 -19.5 163.2 -25Q163.5 -25.1 163.9 -25.1Q165.7 -25.1 168.7 -20.8Q171.6 -16.5 171.6 -15.1Q171.4 -10.8 164.3 -6.3Q159.4 -3.2 155.1 -3.3Q154.5 -3.3 154.1 -3.3Q148.5 -3.5 141.8 -6.7Q135 -9.9 133.5 -10Q131.9 -10.1 130.9 -9.8Q129.8 -9.5 129 -9.3Q128.2 -9.1 127 -8.4Q125.9 -7.7 125.3 -7.4Q124.7 -7 123.2 -5.9Q121.6 -4.8 120.9 -4.4ZM177.1 107.6Q177 110.7 163.4 110.2Q149.9 109.8 148.7 107.5L124.9 58.9L123.3 105.9Q123.2 108.5 109.5 108.1Q95.8 107.6 95.8 104.9L99.4 3.4Q99.5 1.1 110.9 1.5Q115.3 1.7 121.3 2.7Q127.3 3.7 128.5 6L151.4 54L153 6.6Q153.1 3.7 166.9 4.2Q180.7 4.7 180.6 7.5Z", "M110 -10Q108 -24 118 -27Q126 -38 134 -33Q142 -32 151 -27Q159 -34 168 -30Q176 -23 174 -9C174 -5 158 -10 158 -14C158 -2 142 -4 142 -16C142 -10 126 -12 126 -18C126 -8 110 0 110 -10Z"], ["M232.8 103.5Q212 104.2 198.4 91Q184.8 77.8 183.9 51.6Q183 25.5 195.8 11.5Q208.6 -2.4 229.6 -3.2Q250.6 -3.9 263.9 8.9Q277.3 21.7 278.2 48.7Q279.2 75.6 266.4 89.1Q253.7 102.7 232.8 103.5ZM230.2 25.3Q223.1 25.6 218.5 32.3Q213.9 38.9 214.3 50.7Q214.7 62.5 219.5 68.7Q224.4 74.8 231.8 74.5Q239.3 74.3 243.8 67.7Q248.2 61.2 247.8 49.3Q247.4 37.5 242.4 31.3Q237.3 25.1 230.2 25.3Z", "M189 22Q187 8 196 4Q205 -9 213 -8Q222 -12 231 -10Q239 -16 248 -8Q257 -6 266 4Q274 9 272 23C272 36 259 24 259 12C259 18 245 12 245 6C245 16 231 14 231 4C231 8 217 10 217 6C217 18 203 25 203 12C203 18 189 28 189 22Z"], ["M399.8 99.7Q399.9 102.8 385.9 103.1Q372 103.5 370.8 101.3L344.8 55.7L346 101.8Q346.1 104.5 332.3 104.8Q318.6 105.2 318.5 102.5L315.9 3.3Q315.9 1.1 327.6 0.8Q332.2 0.7 338.4 1.3Q344.6 2 345.9 4.2L370.9 49.2L369.7 2.6Q369.6 -0.2 383.4 -0.5Q397.2 -0.9 397.2 1.9Z", "M312 10Q310 -4 320 -6Q327 -12 334 -6Q342 -7 350 4Q358 11 356 25C356 35 342 19 342 9C342 13 327 12 327 8C327 20 312 23 312 10ZM366 9Q364 -5 374 -7Q378 -14 384 -8Q388 -10 394 -8Q402 4 400 18C400 28 384 16 384 6C384 10 366 13 366 9Z"], ["M457.1 7.6Q457.3 4.6 473.3 5.3Q489.4 6 489.3 9L486.3 77Q485.7 92.1 474.4 101.2Q463.2 110.3 444.2 109.5Q425.1 108.6 413.6 98.3Q402.1 87.9 402.8 71.1L405.7 5.5Q405.8 2.5 421.9 3.2Q438 3.9 437.9 6.9L434.9 73.7Q434.8 76.7 437.9 78.6Q441 80.5 444.6 80.7Q448.1 80.8 451.1 79.3Q454.1 77.8 454.2 74.6Z", "M402 29Q400 15 408 -4Q415 -10 421 -4Q427 -6 434 -3Q442 -1 440 13C440 17 428 14 428 10C428 24 414 23 414 10C414 16 402 35 402 29ZM454 20Q452 6 460 -2Q467 -8 473 -2Q479 -4 485 -0Q494 2 492 16C492 20 479 16 479 12C479 26 466 25 466 12C466 18 454 26 454 20Z"], ["M539.8 39.5Q542.7 39.3 543.2 49.7Q543.4 52.8 542.9 57.1Q542.5 61.3 540.7 61.4L521.9 62.4L522.7 77.2L549.9 75.8Q552.4 75.6 553.7 82.1Q554.3 84.9 554.4 88.1Q554.6 91.3 554 96.4Q553.3 101.4 551.3 101.6L500.6 104.2Q495 104.5 494.7 99.9L489.7 4.6Q489.5 0.8 492.9 0.6L546 -2.2Q549.1 -2.3 549.8 10.8Q550.5 23.9 547.4 24.1L520 25.5L520.7 40.5Z", "M486 10Q484 -4 494 -6Q502 -13 511 -8Q520 -10 528 -8Q537 -15 546 -10Q554 1 552 15C552 28 536 18 536 6C536 12 520 12 520 6C520 16 503 17 503 7C503 11 486 14 486 10Z"], ["M554.9 4.6Q554.9 3.9 561.3 2.9Q567.7 1.9 571.8 1.7Q588.3 0.8 589.2 5.1L605.4 69.6L614 3.8Q614.6 -0.6 632.1 -1.5Q636.4 -1.7 643 -1.5Q649.5 -1.2 649.6 -0.5L628.5 99Q628 101.4 619.9 102.5Q607.4 104.5 597 104.3Q586.7 104 586 101.9Z", "M552 12Q550 -2 558 -4Q566 -11 573 -6Q581 -8 588 -4Q597 10 595 24C595 30 580 14 580 8C580 18 566 19 566 9C566 13 552 16 552 12ZM608 24Q606 10 616 -6Q623 -14 630 -8Q638 -11 646 -8Q654 -8 652 6C652 12 638 11 638 5C638 15 623 16 623 6C623 10 608 28 608 24Z"], ["M702.5 109.4Q681.7 108.7 669 94.6Q656.4 80.5 657.3 54.4Q658.2 28.2 671.9 15.2Q685.7 2.1 706.7 2.9Q727.6 3.6 740.1 17.3Q752.5 31 751.6 57.9Q750.6 84.9 737 97.5Q723.3 110.2 702.5 109.4ZM705.3 31.3Q698.2 31.1 693.1 37.4Q688.1 43.8 687.7 55.6Q687.3 67.4 691.6 73.8Q696 80.3 703.5 80.5Q711 80.8 715.9 74.6Q720.8 68.4 721.2 56.5Q721.6 44.6 717 38.1Q712.4 31.6 705.3 31.3Z", "M662 29Q660 15 670 10Q678 -3 687 -2Q696 -6 704 -4Q713 -10 722 -2Q731 0 740 10Q748 15 746 29C746 39 732 28 732 18C732 22 718 16 718 12C718 24 704 22 704 10C704 16 690 18 690 12C690 22 676 28 676 18C676 22 662 33 662 29Z"]]}};
  const TINTA = '#17120f';
  let serie = 0;
  // Borde de nube o de piel: bultos redondos alrededor de un óvalo.
  const nube = (cx, cy, rx, ry, n) => {
    let d = '';
    for (let i = 0; i <= n; i++) {
      const a = i / n * 2 * Math.PI, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, r = Math.PI * (rx + ry) / n * (i % 2 ? .62 : .74);
      d += i ? `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d + 'Z';
  };
  const palabra = (w, x, y, k, colores) => {
    const id = 'nv' + (++serie), { l } = LETRAS[w];
    return `<g transform="translate(${x} ${y}) scale(${k})"><g fill="${TINTA}" stroke="${TINTA}" stroke-width="17" stroke-linejoin="round">${l.map(a => `<path d="${a[0]}"/>`).join('')}<path transform="translate(0 7)" d="${l.map(a => a[0]).join('')}"/></g>
${l.map((a, i) => { const [luz, base, sombra] = colores[i % colores.length]; return `<g class="letra" style="animation-delay:${i * .12}s"><clipPath id="${id}${i}"><path clip-rule="evenodd" d="${a[0]}"/></clipPath><g clip-path="url(#${id}${i})" fill-rule="evenodd"><path fill="${sombra}" d="${a[0]}"/><path fill="${luz}" transform="translate(3 0)" d="${a[0]}"/><path fill="${base}" d="${a[0]}"/><path d="${a[0]}" fill="none" stroke="${sombra}" stroke-width="13" transform="translate(-2 -3)"/><path d="${a[0]}" fill="none" stroke="${base}" stroke-width="15" transform="translate(4 4)"/><path d="${a[0]}" fill="none" stroke="${luz}" stroke-width="5" transform="translate(4.5 1)" opacity=".0"/></g>
<path d="${a[1]}" fill="#fff" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/><path d="${a[1]}" fill="#fff"/></g>`; }).join('')}</g>`;
  };
  const ROJO = ['#ff8d82', '#dc1f26', '#a90f19'], VERDE = ['#a6e06a', '#3f9a2f', '#256b1f'];
  const hoja = (x, y, giro, k) => `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${k})"><path d="M0 0Q9-5 9-19Q20-10 29-25Q36-12 51-22Q54-8 74 0Q54 8 51 22Q36 12 29 25Q20 10 9 19Q9 5 0 0Z" fill="#2c8a3a" stroke="${TINTA}" stroke-width="5" stroke-linejoin="round"/><path d="M4 1Q38 6 70 0Q54 8 50 19Q36 9 29 21Q20 8 11 15Q11 5 4 1Z" fill="#1c6a2c"/><path d="M4 0H62M20 0l8-12M36 0l9-11M22 1l7 11M38 1l8 10" stroke="${TINTA}" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
  const baya = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dc1f26" stroke="${TINTA}" stroke-width="4.5"/><path d="M${x - r * .5} ${y + r * .55}a${r * .75} ${r * .75} 0 0 0 ${r * 1.2}-${r * .6}" stroke="#a90f19" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x - r * .32}" cy="${y - r * .36}" r="${r * .27}" fill="#fff"/>`;
  const copo = (x, y, r, color, k) => `<g transform="translate(${x} ${y})"><path class="copo" style="animation-delay:-${k}s" d="${[0, 60, 120, 180, 240, 300].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), p = (u, v) => `${((u * c - v * s) * r).toFixed(1)} ${((u * s + v * c) * r).toFixed(1)}`; return `M0 0L${p(1, 0)}M${p(.88, .27)}L${p(.6, 0)}L${p(.88, -.27)}M${p(.52, .2)}L${p(.32, 0)}L${p(.52, -.2)}`; }).join('')}" fill="none" stroke="${color}" stroke-width="${(r * .15).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;

  // Duendecito propio, en una caja de 400 x 330: cara redonda, orejas largas, ojos grandes y sonrisa de lado.
  const CARA = 'M104 172C100 112 146 84 200 84s100 28 96 88c-4 54-44 88-96 88s-92-34-96-88Z';
  const OREJAS = ['M112 156C82 128 46 118 12 126c10 38 44 66 104 72Z', 'M288 156c30-28 66-38 100-30-10 38-44 66-104 72Z'];
  const GORRO = 'M106 116C108 48 162 8 224 14c66 6 116 62 122 138l-32 10c-4-30-16-46-34-52Z';
  const TRAJE = 'M66 366c0-60 50-96 134-96s134 36 134 96Z';
  const duende = () => {
    const id = 'nvd' + (++serie), t = `stroke="${TINTA}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
    return `<g class="duende"><path d="${TRAJE}" fill="#dc1f26" ${t}/><path d="M92 352c4-24 20-40 40-50M306 352c-2-20-10-34-24-46" stroke="#a90f19" stroke-width="8" fill="none" stroke-linecap="round"/>
<g class="cabeza">
<path d="${OREJAS.join('')}" fill="#8ed04b" ${t}/><path d="M106 164C82 146 58 136 34 138c12 22 38 38 74 44ZM294 164c24-18 48-28 72-26-12 22-38 38-74 44Z" fill="#f4a58c"/><path d="M106 164C82 146 58 136 34 138c26 4 50 14 74 36ZM294 164c24-18 48-28 72-26-26 4-50 14-74 36Z" fill="#d97f66"/>
<clipPath id="${id}"><path d="${CARA}"/></clipPath><path d="${CARA}" fill="#8ed04b" ${t}/><g clip-path="url(#${id})"><path d="M104 150c6 60 50 88 100 88s86-24 96-90v120H100Z" fill="#6fb436"/><path d="M96 90h208v44c-60-22-148-22-208 0Z" fill="#5c9d2b"/></g>
<ellipse cx="136" cy="208" rx="18" ry="11" fill="#f58f7c" opacity=".75"/><ellipse cx="264" cy="208" rx="18" ry="11" fill="#f58f7c" opacity=".75"/>
<path d="M126 202l3 4M137 200l2 4M147 203l2 4M253 203l-2 4M263 200l-2 4M274 202l-3 4" stroke="#c4584a" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="160" cy="170" rx="27" ry="30" fill="#fff" ${t}/><ellipse cx="240" cy="170" rx="27" ry="30" fill="#fff" ${t}/>
<g class="pup">${[165, 235].map(x => `<circle cx="${x}" cy="173" r="21" fill="#6b3410"/><path d="M${x - 17} 180a17 17 0 0 0 34 0Z" fill="#d18a2e"/><circle cx="${x}" cy="172" r="13" fill="${TINTA}"/><circle cx="${x - 7}" cy="163" r="7.5" fill="#fff"/><circle cx="${x + 8}" cy="181" r="3.6" fill="#fff"/>`).join('')}</g>
${[['i', 0], ['d', 80]].map(([l, x]) => `<g class="cerrado ${l}" transform="translate(${x} 0)"><path d="M133 170a27 30 0 0 1 54 0q0 30-27 30t-27-30Z" fill="#8ed04b" ${t}/><path d="M133 170a27 30 0 0 1 54 0q0 30-27 30t-27-30Z" fill="#8ed04b" stroke="#8ed04b" stroke-width="5"/><path d="M134 176q26 20 52 0" fill="none" ${t}/></g>`).join('')}
<path d="M130 164Q134 138 160 138 184 138 190 160M270 164Q266 138 240 138 216 138 210 160" fill="none" stroke="${TINTA}" stroke-width="11" stroke-linecap="round"/><path d="M131 158l-11-7M269 158l11-7" ${t} fill="none"/>
<g class="ceja"><path d="M130 130q28-12 54 6" stroke="#2f6b18" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M216 128q26-22 54-4" stroke="#2f6b18" stroke-width="11" stroke-linecap="round" fill="none"/></g>
<path d="M189 196q11-10 22 0 4 12-11 13-15-1-11-13Z" fill="#4f9226" stroke="${TINTA}" stroke-width="5" stroke-linejoin="round"/><path d="M195 199q4-4 8-2" stroke="#c9ef9d" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<path d="M152 218q50 18 100-10-4 40-46 43-42 1-54-33Z" fill="#7d1a1c" ${t}/><path d="M178 243q20-16 48-6-9 11-24 12-13 1-24-6Z" fill="#f27a72"/><path d="M160 222q42 12 84-6l-3 9q-38 14-76 4Z" fill="#fff"/><path d="M146 213q5 1 8 8M255 200q-5 3-4 10" fill="none" ${t}/>
<path d="M107 146Q110 104 150 96H262Q290 108 294 146 276 138 268 120 250 130 230 119 208 132 184 120 156 132 136 121 124 138 107 146Z" fill="#e8812b" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"/>
<g transform="translate(0 -26)"><path d="${GORRO}" fill="#dc1f26" ${t}/><path d="M256 24c48 18 82 66 87 126l-28 9c-4-30-16-46-34-52 6-28-4-60-25-83Z" fill="#a90f19"/><path d="M136 74c10-24 30-38 54-42" stroke="#ff8d82" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M280 110c8-26 0-58-22-82" fill="none" stroke="${TINTA}" stroke-width="5" stroke-linecap="round"/>
<g class="borla"><path d="${nube(334, 172, 24, 24, 9)}" fill="#fff" ${t}/><path d="M316 186q16 14 36-2" stroke="#c4d5de" stroke-width="7" fill="none" stroke-linecap="round"/></g>
<path d="${nube(198, 106, 104, 17, 18)}" fill="#fff" ${t}/><path d="M112 118q14 8 28 1M160 124q18 7 34 0M216 124q18 6 32-1M266 118q12 4 22-3" stroke="#c4d5de" stroke-width="7" fill="none" stroke-linecap="round"/></g></g>
<g transform="translate(0 18)"><path d="${nube(200, 268, 92, 15, 16)}" fill="#fff" ${t}/><path d="M130 280q14 7 26 1M178 286q20 6 40 0M244 281q14 5 26-3" stroke="#c4d5de" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M200 284v4" ${t}/><circle cx="200" cy="302" r="16" fill="#f7c02c" ${t}/><path d="M188 302h24M200 306v8" stroke="${TINTA}" stroke-width="4.5" stroke-linecap="round"/><path d="M191 294q3-4 8-4" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></g></g>`;
  };
  // Calcomanía completa: letras con nieve, acebo y copos, con el duende o sin él.
  const calcomania = (con, fila2) => {
    const k1 = con ? .92 : 1.12, w1 = LETRAS.FELIZ.w * k1, k2 = Math.min(con ? .8 : .84, 500 / LETRAS[fila2].w), w2 = LETRAS[fila2].w * k2;
    const y1 = con ? 336 : 112, y2 = y1 + 112 * k1 + 8, x1 = 280 - w1 / 2, x2 = 280 - w2 / 2, alto = Math.ceil(y2 + 112 * k2 + 22);
    const borde = (w, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${LETRAS[w].l.map(a => `<path d="${a[0]}${a[1]}"/>`).join('')}</g>`;
    return `<svg class="nv-cal" viewBox="0 ${con ? -36 : 0} 560 ${con ? alto + 36 : alto}" role="img" aria-label="Feliz ${fila2 === 'NAVIDAD' ? 'Navidad' : 'Año Nuevo'}">
${con ? copo(66, 250, 44, '#ff5d57', 0) + copo(88, 64, 28, '#fff', .8) + copo(38, 156, 19, '#b9e58b', 1.6) + copo(500, 74, 30, '#b9e58b', 2.2) + copo(528, 210, 22, '#ff5d57', .4) + copo(454, 28, 15, '#fff', 1.2) + copo(140, 22, 14, '#ff5d57', 2.6)
      : copo(60, 66, 34, '#ff5d57', 0) + copo(132, 32, 17, '#fff', .8) + copo(504, 60, 36, '#fff', 1.6) + copo(430, 30, 18, '#ff5d57', 2.2) + copo(24, 190, 18, '#b9e58b', .4) + copo(538, 176, 18, '#b9e58b', 1.2)}
<g fill="#fff" stroke="#fff" stroke-width="30" stroke-linejoin="round"><path d="M${x1 + 6} ${y1 + 10}H${554 - x1}V${y1 + 92 * k1}H${x1 + 6}ZM${x2 + 8} ${y2 + 10}H${552 - x2}V${y2 + 92 * k2}H${x2 + 8}Z"/>${borde('FELIZ', x1, y1, k1)}${borde(fila2, x2, y2, k2)}${con ? `<path transform="translate(80 0)" d="${TRAJE}${CARA}${OREJAS.join('')}"/><path transform="translate(80 -26)" d="${GORRO}${nube(334, 172, 24, 24, 9)}${nube(198, 106, 104, 17, 18)}"/>` : ''}</g>
${con ? `<g transform="translate(80 0)">${duende()}</g>` : ''}
<path fill="${TINTA}" d="M${x1 + 10} ${y1 + 16}H${550 - x1}V${y1 + 98 * k1}H${x1 + 10}ZM${x2 + 14} ${y2 + 14}H${546 - x2}V${y2 + 96 * k2}H${x2 + 14}Z"/>
${hoja(x1 - 4, y1 + 40, 205, .95)}${hoja(x1 - 2, y1 + 46, 140, .9)}${hoja(560 - x1 + 4, y1 + 40, -25, .95)}${hoja(560 - x1 + 2, y1 + 46, 40, .9)}
${con ? '' : hoja(262, 92, 200, 1.1) + hoja(298, 92, -20, 1.1) + hoja(280, 84, -90, .8)}
${palabra('FELIZ', x1, y1, k1, con ? [VERDE] : [ROJO])}${palabra(fila2, x2, y2, k2, con ? [ROJO] : [VERDE])}
${baya(x1 - 14, y1 + 34, 12)}${baya(x1 - 26, y1 + 52, 11)}${baya(x1 - 6, y1 + 54, 12)}${baya(574 - x1, y1 + 34, 12)}${baya(586 - x1, y1 + 52, 11)}${baya(566 - x1, y1 + 54, 12)}
${con ? '' : baya(268, 88, 14) + baya(293, 88, 14) + baya(281, 70, 13)}</svg>`;
  };

  // Franja del panel: el rótulo en una sola línea, el duende que se asoma y los regalos.
  const rotulo = fila2 => { const a = LETRAS.FELIZ.w; return `<svg class="nv-cal" viewBox="-10 -16 ${a + LETRAS[fila2].w + 60} 140" role="img" aria-label="Feliz ${fila2 === 'NAVIDAD' ? 'Navidad' : 'Año Nuevo'}"><g fill="#fff" stroke="#fff" stroke-width="32" stroke-linejoin="round">${LETRAS.FELIZ.l.map(a => `<path d="${a[0]}"/>`).join('')}<path transform="translate(${a + 38} 0)" d="${LETRAS[fila2].l.map(a => a[0]).join('')}"/></g>${palabra('FELIZ', 0, 0, 1, [VERDE])}${palabra(fila2, a + 38, 0, 1, [ROJO])}</svg>`; };
  const asomado = () => `<svg class="nv-p" viewBox="-6 -24 412 360" aria-hidden="true">${duende()}</svg>`;
  const caja = (x, y, k, color) => `<g transform="translate(${x} ${y}) scale(${k})" stroke="${TINTA}" stroke-width="6" stroke-linejoin="round"><g class="brinca" style="animation-delay:-${(x % 7) * .9}s"><path d="M8 44h104v76H8z" fill="${color}"/><path d="M48 44h24v76H48z" fill="#f7c02c"/><path d="M0 24h120v26H0z" fill="${color}"/><path d="M46 24h28v26H46z" fill="#f7c02c"/><path d="M60 24C28 24 20-2 38-4S60 24 60 24 64-6 82-4 92 24 60 24Z" fill="#f7c02c"/></g></g>`;
  const regalos = () => `<svg class="nv-p" viewBox="-10 -16 360 300" aria-hidden="true">${caja(10, 110, 1.4, '#dc1f26')}${caja(190, 140, 1.15, '#3f9a2f')}${caja(100, 6, .95, '#fff')}${hoja(180, 150, 200, 1)}${hoja(200, 150, -20, 1)}${baya(182, 150, 12)}${baya(202, 152, 12)}${baya(192, 134, 12)}</svg>`;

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

  const fila2 = mes === 0 || dia > 25 ? 'AÑO NUEVO' : 'NAVIDAD';

  /* ---- ingreso ---- */
  const login = document.getElementById('login'), form = document.getElementById('lf');
  if (login && form) {
    const hojas = login.querySelector('.hojas'), cumbre = hojas.cloneNode(true);
    cumbre.classList.add('nv-cumbre'); hojas.before(cumbre);
    login.insertAdjacentHTML('beforeend', nieve(innerWidth < 700 ? 16 : 34, '105vh') + luces(Math.max(screen.width, innerWidth)));
    form.insertAdjacentHTML('beforebegin', `<div class="nv-arte">${calcomania(CON_DUENDE, fila2)}<p class="nv-lema">¡y buena cosecha!</p>${CON_DUENDE ? '' : `<div class="nv-monton">${regalos()}</div>`}</div>`);
    const cara = login.querySelector('.cabeza') || login.querySelector('.nv-arte'), pup = login.querySelector('.pup'), lc = form.querySelector('#lc'), lp = form.querySelector('#lp'), err = form.querySelector('#lerr');
    const mira = (x, y) => {
      if (!pup) return;
      const r = cara.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 160);
      pup.style.transform = `translate(${(dx / d * 6 * f).toFixed(1)}px,${(dy / d * 6 * f).toFixed(1)}px)`;
    };
    login.addEventListener('pointermove', e => { if (document.activeElement !== lc) mira(e.clientX, e.clientY); });
    const sigue = () => { const r = lc.getBoundingClientRect(); mira(r.left + 16 + Math.min(lc.value.length * 9, r.width - 30), r.top + 20); };
    lc.addEventListener('focus', sigue); lc.addEventListener('input', sigue);
    // Con la clave cierra los ojos; si la clave está a la vista, espía con uno.
    const tapa = () => {
      const clave = document.activeElement === lp;
      login.classList.toggle('nv-tapa', clave || (lp.type === 'text' && !!lp.value));
      login.classList.toggle('nv-espia', lp.type === 'text');
    };
    lp.addEventListener('focus', tapa); lp.addEventListener('blur', () => setTimeout(tapa));
    new MutationObserver(tapa).observe(lp, { attributes: true, attributeFilter: ['type'] });
    new MutationObserver(() => {
      if (err.textContent) { login.classList.add('nv-error'); setTimeout(() => login.classList.remove('nv-error'), 1600); }
    }).observe(err, { childList: true });
  }

  /* ---- panel de la asistente de producción ---- */
  const FRASES = [...(CON_DUENDE ? ['El duende se lleva los regalos, pero los racimos quedan contados.', 'Dice que no le gusta la Navidad. Nadie le cree.', 'Está verde, pero de la envidia.'] : ['Que no falten buenos racimos en la mesa.', 'El mejor regalo: los racimos bien contados.']),
    '¿Villancicos? Primero las actividades del día.', 'Hoy no se roba la Navidad: está en inventario.'];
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
<svg class="suelo atras" viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22C160 2 300 4 470 20S820 34 1000 8v38H0z" fill="#1c8a52"/></svg>
${nieve(innerWidth < 700 ? 9 : 18, '210px')}${luces(Math.max(screen.width, innerWidth))}
<div class="nv-txt">${rotulo(fila2)}<em>${titulo()}</em><span aria-live="polite">${FRASES[frase]}</span></div>
<div class="nv-via"><button type="button" class="${CON_DUENDE ? 'sube' : ''}" aria-label="${CON_DUENDE ? 'Saludar al duende' : 'Abrir un regalo'}">${CON_DUENDE ? asomado() : regalos()}</button></div>
<svg class="suelo" viewBox="0 0 1000 46" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34C200 18 380 24 560 28s300 4 440-6v24H0z" fill="#fff"/></svg></section>`);
      const p = m.querySelector('.nv-panel'), via = p.querySelector('.nv-via');
      via.querySelector('button').onclick = () => {
        frase = (frase + 1) % FRASES.length; p.querySelector('.nv-txt span').textContent = FRASES[frase];
        via.classList.remove('salta'); void via.offsetWidth; via.classList.add('salta'); setTimeout(() => via.classList.remove('salta'), 650);
        const ya = p.querySelectorAll('.nv-regalo'); if (ya.length > 5) ya[0].remove();
        via.insertAdjacentHTML('beforebegin', regalo((3 + Math.random() * 38).toFixed(1), ['#c8281f', '#e3a816', '#1c7a3e'][frase % 3]));
      };
    }
  };
})();
