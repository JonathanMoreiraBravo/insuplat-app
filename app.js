{
'use strict';
/* ============ utilidades ============ */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:0};
const r2=v=>Math.round(num(v)*100)/100;
const money=v=>'$ '+num(v).toLocaleString('es-EC',{minimumFractionDigits:2,maximumFractionDigits:2});
const precio4=v=>'$ '+num(v).toLocaleString('es-EC',{minimumFractionDigits:2,maximumFractionDigits:4}); // precios de centavos: corbatín $ 0,0145
const nf=(v,d=2)=>num(v).toLocaleString('es-EC',{maximumFractionDigits:d});
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const pd=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return y?new Date(y,m-1,d):null};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const isoWeek=s=>{const d=pd(s);if(!d)return '';const t=new Date(d);t.setDate(t.getDate()+3-((t.getDay()+6)%7));const w1=new Date(t.getFullYear(),0,4);return 1+Math.round(((t-w1)/864e5-3+((w1.getDay()+6)%7))/7)};
const mesDe=s=>{const d=pd(s);return d?MESES[d.getMonth()]:''};
const diaDe=s=>{const d=pd(s);return d?DIAS[d.getDay()]:''};
const fdate=s=>{const d=pd(s);return d?pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear():''};
const sum=(a,f)=>a.reduce((s,x)=>s+num(f(x)),0);
// Tipo de cada categoría de Plátano (pedido de Jonathan, 30/12/2026): distingue las que se llaman igual (3.3 y 7.2, 5.3 y 7.1).
// Solo se ve en pantalla, PDF y archivos exportados: en la base la actividad se guarda sin el tipo, porque cálculos, inventario y «Subir Excel» usan ese nombre.
const TIPO_ACT={'3.3. Control de maleza':'Jornales','5.3. Embarque':'Jornales','7.1. Embarque':'Materiales','7.2. Control de maleza':'Insumos','7.3. Control de sigatoka':'Insumos','7.4. Enfundando, encintado y protector':'Insumos','7.5. Corbatin':'Insumos','7.6. Deshoje por planta':'Insumos','7.7. Control de insectos':'Insumos'};
const nomAct=v=>{v=String(v??'');const t=TIPO_ACT[v.split(' · ')[0]];return t?v.replace(v.split(' · ')[0],x=>x+' ('+t+')'):v};
const sinTipo=v=>String(v??'').replace(/^(\d+\.\d+\..*?)\s*\((jornal(es)?|materiales?|insumos?)\)\s*$/i,'$1');
const uniq=a=>[...new Set(a.filter(x=>x!==''&&x!=null))];
// Con una ventana abierta el aviso quedaba detrás y no se podía leer: como «popover» sale siempre encima.
const toast=m=>{const t=$('#toast');t.textContent=m;if(t.showPopover){if(t.matches(':popover-open'))t.hidePopover();t.showPopover()}t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>{t.classList.remove('on');t._h=setTimeout(()=>t.hidePopover?.(),250)},Math.min(9000,Math.max(2600,m.length*70)))};
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const hashClave=(ced,cl)=>sha('insuplat|'+String(ced).trim()+'|'+cl);
function cedulaValida(c){c=String(c).trim();if(!/^\d{10}$/.test(c))return false;const p=+c.slice(0,2);if(p<1||(p>24&&p!==30))return false;let s=0;for(let i=0;i<9;i++){let v=+c[i]*(i%2?1:2);if(v>9)v-=9;s+=v}return (10-s%10)%10===+c[9]}

/* ============ catálogos base (tomados de los Excel) ============ */
const COMUN={formasPago:['Transferencia','Efectivo','Cheque','Depósito'],
 clasificaciones:['1. Costo Directo','2. Costo Indirecto'],
 tiposCosto:['1.1. Mano de obra','1.2. Insumos agrícolas','1.3. Materiales de producción','1.4. Maquinaria y equipos','1.5. Riego','1.6. Transporte','1.7. Servicios','2.1. Administración','2.2. Servicios básicos','2.3. Depreciación','2.4. Mantenimiento de infraestructura','2.5. Seguridad','2.6. Transporte interno','2.7. Otros gastos generales'],
 responsablesCosto:['Luis Zambrano','Pamela Torres','Jimena Burgos','Insuplat'],
 comprobantes:['Transferencia','Efectivo','Cheque','Recibo','Sin comprobante'],documentos:['Factura','Nota de venta','Boletos o tickets','Liquidación de compra','Sin comprobante'],
 medidas:['Gal','Gr','Kg','Lt','Sac','Fda','Unidad','Ninguno']};
const CAT0={
palma:{subfincas:['Finca Palma'],lotes:['1','2','3','4'],
 trabajadores:['Gema Bone','Milena Torres','Carolina Mullo','Segundo Pereira Arevalo','Joan Elizalde Pincay','Miguel Chila Marquinez','Josue Mendoza','Bryan Quiñonez','Dario Chavez','Jhon Cagua Manzaba','Luis Cagua','Vicente Elizalde','Oscar Mendoza','Jordy Janeta','Erwin Quezada','Jonny Elizalde Pincay','David Torres','Wilson Chávez','Bryan Elizalde Pincay','Todo el personal'],
 actividades:['Cosecha de palma','Cosecha de fruta (racimos)','Polinización','Fertilización','Poda de palma','Poda y eliminación de flores andrógenas','Control de maleza','Control de maleza (chapea)','Control de maleza (tanques)','Control de maleza (betillas)','Control de maleza (fumigación)','Cultivo de maíz','Otras labores'],
 rendimientos:['Racimos','Kg','Flores','Plantas','Has','Tanque','Unidad','Ninguno'],
 materiales:['Polvo Ana 6% (kg)','Calcimag Enmienda (sacos)','Melaza (L)','Agrotin Litro','Bombastik fda 500gr','Fijador (L)','Pyrinox (L)','Calcio Boro (L)','Benfurol (L)','Choca 500gr (fda)','Manna 800 (fda)','Fascinate (L)','Glamorate (L)','Boro (25kg)','Ninguno'],
 etapas:['1. Cosecha','2. Re Siembra','3. Mantenimiento','4. Polinización','5. Otros'],
 actPrincipales:['1. Cosecha','1.1. Limpieza de terreno','1.2. Preparación del suelo','1.3. Trazado del terreno','2.1. Ahoyado','2.2. Compra de semilla','2.3. Selección de semilla','2.4. Limpieza de semilla','2.5. Desinfección de hoyo','2.6. Fertilización de base','2.7. Siembra de semilla','3.1. Fertilización edáfica','3.2. Control de insectos','3.3. Control de maleza','3.4. Poda','3.5. Apuntalamiento','3.6. Aporque','3.8. Deshoje','4.1. Polinización de flores','4.2. Deschive','4.4. Fumigación','5.1. Corte','5.3. Traslado','7.1. Otros costos indirectos'],
 unidadesCosto:['Jornal','Racimo','Flores','Kg','Ton','Litro','Gal','Has','Hora','Metro','Planta','Rollo','Sacos','Tanques','Unidad','Viaje'],
 clientes:['COMPAÑIA CON ACEITES ECUADOR CONACEITES S.A.','OROJUEZ S.A.'],proveedores:['GRUPO-ZAMBRANO-BAZURTO S.A.S.'],calidades:[],cintas:[]},
platano:{subfincas:['Finca 2024','Finca 2025','Finca 2026'],lotes:['1.2024','2.2024','3.2024','4.2024','1.2025','2.2025','3.2025','4.2025','1.2026','2.2026','3.2026','4.2026'],
 trabajadores:['Adrian Guagua','Alexander Rodriguez','Bryan Elizalde Pincay','Bryan Quiñonez','Dario Chavez','Estenio Vera','Esther Ruano','Ilver Alvia','Grace Zambrano','Jhon Cagua Manzaba','Joan Elizalde Pincay','Jordy Janeta','Jose Hernandez','Josue Mendoza','Juliana Vera','Julissa Quiñonez','Luis Cagua','Miguel Chila Marquinez','Monica Litardo','Sebastian Rios Rodriguez','Segundo Pereira Arevalo','Soraida Litardo','Victor Vélez','Jenner Mendoza','Yaritza Mora','Susana Alcívar','Sara Ruano','Jaime Moreira','Steven Chavez','Luis Rengifo','Lider Guagua','Edu Chávez','Diego Quijije','Mayra Cevallos','Roxana Ayoví','Alexandra Váldez','Jorge Ortega','Fabricio Angulo','Jonny Elizalde Pincay','David Torres','Fernando Piloso','Daniel Piloso','Ramón Ramirez','Luis Piloso','Javier Mera','Francisco Piloso','Diego Vélez','Jefferson Díaz','Jesus Barre','Jose Rodrigez','Marlon Muñoz','Jair Vera','Andres Vera','Enrrique Ortiz','Enrrique Zambrano','Mateo Marcillo','Jose Cruz','Nicolas Moran','Vidal Peñarrieta','Roque Mazamba','Abel Zambrano','Fernando Estacio','Manuel Rodriguez','Moises Zambrano','Lino Loviston','Moneda Solorzano','Carita Solorzano','David Romero','Cuadrilla de Sarai','Luis Guagua','Todo el personal'],
 actividades:['1.1. Limpieza de terreno','1.2. Preparación del suelo','1.3. Trazado del terreno','1.4. Ahoyado','2.1. Compra de semilla','2.2. Selección de semilla','2.3. Limpieza de semilla','2.4. Desinfección de hoyo','2.5. Fertilización de base','2.6. Siembra de semilla','3.1. Fertilización','3.2. Control de insectos','3.3. Control de maleza','3.4. Control de sigatoka','3.5. Apuntalamiento','3.6. Aporque','3.7. Deshije','3.8. Deshoje','3.9. Abastecer cujes','3.10. Otras labores','3.11. Eliminación de plantas','3.12. Descargar cujes','3.13. Corona','3.14. Deschante','4.1. Enfundando, encintado y protector','4.2. Deschive','4.3. Corbatin','4.4. Fumigación','5.1. Corte','5.2. Selección inicial','5.3. Embarque','5.4. Traslado','5.5. Destalle','6.1. Recepción','6.2. Selección','6.3. Lavado','6.4. Empaque','6.5. Despacho','6.6. Visita','7.1. Embarque','7.2. Control de maleza','7.3. Control de sigatoka','7.4. Enfundando, encintado y protector','7.5. Corbatin','7.6. Deshoje por planta','7.7. Control de insectos'],
 rendimientos:['Cajas','Racimos','Plantas','Has','Unidad','Sacos','Colines','Gavetas','Tanque','Ninguno'],
 materiales:['Azufrin Kg (fda)','Benfurol L (insecticida)','Cal','Cinta amarilla','Cinta blanca','Cinta lila','Cinta negra','Cinta roja','Cinta verde','Cinta azul','Cinta café','Fundas azul','Sin funda','Corbatin','Yaramila complex','Yaramila rafos','Yara abotex','QT Amonio L','Tilt L (fungicida)','Azucop L (fungicida bactericida)','Caltrac L (fertilizante foliar)','Bombastik (fda)','Agrotin (L)','Arpon (L)','Qbac Calcio Flow 25kg','Rooter L','Fijador (L)','Finder (L)','Thiopron (L)','Ametryn (L)','Coadyuvante (L)','Axil (L)','Ninguno'],
 etapas:['1. Preparación','2. Siembra','3. Desarrollo','4. Manejo del racimo','5. Cosecha','6. Postcosecha','7. Otros'],
 actPrincipales:['1.1. Limpieza de terreno','1.2. Preparación del suelo','1.3. Trazado del terreno','2.1. Ahoyado','2.2. Compra de semilla','2.3. Selección de semilla','2.4. Limpieza de semilla','2.5. Desinfección de hoyo','2.6. Fertilización de base','2.7. Siembra de semilla','3.1. Fertilización edáfica','3.2. Control de insectos','3.3. Control de maleza','3.4. Control de sigatoka y fertilización foliar (coctel)','3.5. Apuntalamiento','3.6. Aporque','3.7. Deshije','3.8. Deshoje','3.9. Desinfección de plantas después deshoje','3.10. Selección de hijos de sucesión','4.1. Enfundando, encintado y protector','4.2. Deschive','4.3. Corbatin','4.4. Fumigación','5.1. Corte','5.2. Selección inicial','5.3. Traslado','5.4. Destalle','6.1. Recepción','6.2. Selección','6.3. Lavado','6.4. Empaque','6.5. Despacho','7.1. Otros costos indirectos'],
 unidadesCosto:['Jornal','Cajas','Racimo','Kg','Litro','Gal','m³','Has','Hora','Metro','Planta','Rollo','Sacos','Tanques','Ton','Unidad','Viaje'],
 clientes:[],proveedores:[],calidades:['Exportación','Segunda','J. Grande','J. Pequeña'],cintas:['Amarilla','Azul','Blanca','Café','Lila','Negra','Ploma','Roja','Verde']},
general:{categorias:['Insumos','Materiales','Herramientas','Equipos','Repuestos'],unidades:['unidad','caneca','funda','gr','kg','lt','rollo','saco','sobres','tanque'],
 bodegas:['Bodega general','Bodega Golondrinas','Bodega Quinindé'],
 motivosIngreso:['Compra','Ajuste de inventario','Devolución de área','Devolución de proveedor','Donación','Producción','Reingreso','Reposición','Sobrante de inventario','Transferencia interna','Otros'],
 motivosEgreso:['Consumo interno','Entrega a finca','Producción','Transferencia','Devolución','Venta','Baja','Consumo en actividades','Ajuste de inventario','Otros']}};
const FINCAS={palma:{n:'Palma',lugar:'Las Golondrinas',bodega:'Bodega Golondrinas',cls:'t-palma',dot:'dp'},platano:{n:'Plátano',lugar:'Quinindé',bodega:'Bodega Quinindé',cls:'t-platano',dot:'dy'}};
const MODS={act:'Control de actividades diarias',pagos:'Pagos Actividades Palma',jenf:'Control de jornales de enfunde',jres:'Resumen de jornales enfunde',prod:'Producción y ventas',polin:'Control de Polinización',costos:'Matriz de costo de producción',ctrl:'Techo y control de costos',compras:'Compras',inv:'Inventario',bodega:'Bodega'};

/* ============ roles y permisos ============ */
const ROLES={asistente:'Asistente de producción (acceso total)',resp_palma:'Responsable de cultivo · Palma',resp_platano:'Responsable de cultivo · Plátano',gerente:'Gerente',contadora:'Contadora',admin_platano:'Administrador finca Plátano',presidenta:'Presidenta'};
// Supuesto v1 (por confirmar): gerente y presidenta consultan todo; contadora consulta todo y registra compras, costos y caja chica; administrador de plátano maneja toda la finca de plátano.
function can(mod,finca,w){const r=ME?.rol;if(!r)return false;
 if(r==='asistente')return true;
 if(r==='resp_palma')return ['act','ctrl'].includes(mod)&&finca==='palma';
 if(r==='resp_platano')return ['act','ctrl'].includes(mod)&&finca==='platano';
 if(r==='gerente'||r==='presidenta')return !w;
 if(r==='contadora')return !w||['compras','costos','caja'].includes(mod);
 if(r==='admin_platano')return finca==='platano';
 return false}
const esAsis=()=>ME?.rol==='asistente';

/* ============ capa de datos ============ */
const CFG=window.INSUPLAT_CONFIG||{modo:'local'};
const TABLAS=['usuarios','catalogos','actividades','jornales_enf','prod_palma','polinizacion','cosecha','cintas','ventas_pl','caja','costos','lotes','compras','productos','movs','bancos'];
const S={};let ME=null;
const LS={get(k){try{return JSON.parse(localStorage.getItem('insuplat_v1_'+k))}catch(e){return null}},set(k,v){try{localStorage.setItem('insuplat_v1_'+k,JSON.stringify(v));return true}catch(e){toast('No se pudo guardar en este navegador');return false}}};
const errRed=()=>Object.assign(new Error('Sin internet: no hubo respuesta del sistema.'),{red:true});
const errSes=()=>Object.assign(new Error('Su sesión venció.'),{ses:true});
const SB={tok:null,curso:0,fin:0,
 h(){return {apikey:CFG.supabaseKey,Authorization:'Bearer '+CFG.supabaseKey,'x-insuplat-token':this.tok||'','Content-Type':'application/json','Accept-Profile':CFG.esquema,'Content-Profile':CFG.esquema,Prefer:'return=representation'}},
 // Un error con .red es «no hubo respuesta del servidor» (sin internet, señal muy débil o servicio caído); con .ses, «la sesión venció».
 async q(path,{ms=60000,...opt}={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);let r,tx;this.curso++;
  try{r=await fetch(CFG.supabaseUrl+'/rest/v1/'+path,{...opt,headers:this.h(),signal:c.signal});tx=await r.text()}catch(e){throw errRed()}finally{clearTimeout(t);this.curso--;this.fin=Date.now()}
  if([408,429,502,503,504].includes(r.status)||r.status>=520)throw errRed();
  if(!r.ok)throw Object.assign(new Error(tx),{status:r.status});
  if(!tx)return null;try{return JSON.parse(tx)}catch(e){throw errRed()}}, // una red wifi con página de ingreso responde HTML
 async rpc(f,args,ms){return this.q('rpc/'+f,{method:'POST',body:JSON.stringify(args||{}),ms})},
 async login(ced,cl){this.tok=null;const j=await this.rpc('login',{p_cedula:ced,p_clave:cl});
  this.aviso=j?.error==='bloqueado'?`Demasiados intentos fallidos. Espere ${j.minutos} ${j.minutos===1?'minuto':'minutos'} e intente de nuevo, o pida a la asistente de producción una clave nueva.`:'Usuario o clave incorrecta.'+(j?.quedan<=2?` Le ${j.quedan===1?'queda 1 intento':'quedan '+j.quedan+' intentos'} antes de bloquearse 15 minutos.`:'');
  if(!j||!j.token)return false;this.tok=j.token;this.cambiar=!!j.cambiar;SES.set({t:j.token,ced});return true}};
const SES={k:'insuplat_sesion',get(){try{return JSON.parse(localStorage.getItem(this.k))}catch(e){return null}},set(o){try{localStorage.setItem(this.k,JSON.stringify(o))}catch(e){}},del(){try{localStorage.removeItem(this.k)}catch(e){}document.documentElement.classList.remove('ses')}};
/* ============ guardar sin internet ============
   Solo las actividades diarias. Si no hay respuesta del servidor, el registro queda en COLA (localStorage de este equipo)
   y sincronizar() lo envía cuando vuelve la señal. FOTO es la última copia de los datos, para abrir la app sin señal.
   No se duplica: cada registro viaja con su mismo id, y el stock lo descuenta la base una sola vez por id. */
const RED={off:false,vencida:false,soloAct:false,enviando:false,repintar:false};
const TAB_FOTO=['catalogos','actividades','productos','lotes','movs','control_prod'];
const COLA={k:'insuplat_cola',txt:null,mem:[],
 todo(){let t=null;try{t=localStorage.getItem(this.k)}catch(e){}if(t!==this.txt){this.txt=t;try{this.mem=JSON.parse(t)||[]}catch(e){this.mem=[]}}return this.mem},
 mia(){return ME?this.todo().filter(e=>e.uid===ME.id):[]},
 de(id){return this.mia().find(e=>e.id===id)},
 escribe(L){try{if(L.length)localStorage.setItem(this.k,JSON.stringify(L));else localStorage.removeItem(this.k)}catch(e){throw new Error('Este equipo no tiene espacio para guardar el registro sin internet. No se guardó.')}},
 pon(e){const L=[...this.todo()],i=L.findIndex(x=>x.uid===e.uid&&x.id===e.id);if(i<0)L.push(e);else L[i]=e;this.escribe(L)},
 quita(e){this.escribe(this.todo().filter(x=>!(x.uid===e.uid&&x.id===e.id)))},
 // op: add | upd | del. d = el registro completo; prev = cómo estaba en la base antes de tocarlo sin internet;
 // v = versión de lo escrito; v1 = primera versión que se intentó enviar (pudo haber llegado aunque se perdiera la respuesta).
 encola(op,id,d,prev){const y=this.de(id);if(!y)navigator.storage?.persist?.().catch(()=>{});
  if(y&&op==='del'&&y.op==='add'&&!y.v1){this.quita(y);pintaRed();return}
  this.pon({uid:ME.id,nom:ME.nombre,op:op==='upd'&&y?.op==='add'?'add':op,id,d,prev:y?y.prev:prev||null,v1:y?.v1,v:uid(),en:y?.en||new Date().toISOString()});pintaRed();setTimeout(sincronizar,1500)}};
const FOTO={t:0,
 bd(){return new Promise((ok,no)=>{const r=indexedDB.open('insuplat',1);r.onupgradeneeded=()=>r.result.createObjectStore('foto');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
 async op(modo,f){const b=await this.bd();try{return await new Promise((ok,no)=>{const x=b.transaction('foto',modo),q=f(x.objectStore('foto'));x.oncomplete=()=>ok(q.result);x.onerror=x.onabort=()=>no(x.error)})}finally{b.close()}},
 async lee(ced){try{const f=await this.op('readonly',o=>o.get('ultima'));return f&&f.ced===ced?f:null}catch(e){return null}},
 borra(){clearTimeout(this.t);return this.op('readwrite',o=>o.delete('ultima')).catch(()=>{})},
 // Solo para quien registra actividades, y solo lo que esa pantalla necesita.
 guarda(){clearTimeout(this.t);this.t=setTimeout(()=>{if(CFG.modo!=='supabase'||!ME)return;const fs=Object.keys(FINCAS).filter(f=>can('act',f,true));if(!fs.length)return void this.borra();
  const T={};TAB_FOTO.forEach(t=>T[t]=S[t]||[]);T.actividades=T.actividades.filter(a=>fs.includes(a.finca));
  this.op('readwrite',o=>o.put({ced:ME.cedula,yo:ME,en:new Date().toISOString(),T},'ultima')).catch(e=>console.error(e))},800)}};
// Lo que falta enviar se ve encima de lo que trae la base (también su descuento de stock).
function superponer(){COLA.mia().forEach(e=>{S.actividades=(S.actividades||[]).filter(x=>x.id!==e.id);if(e.op!=='del')S.actividades.push({...e.d,id:e.id});stockLocal('actividades',e.id,e.op==='del'?null:{...e.d,id:e.id})})}
const pasajero=e=>!!(e&&(e.red||e.ses));
// Un rechazo de permisos puede ser solo la sesión vencida: se pregunta a la base quién soy.
async function clasifica(e){if(e.red)RED.off=true;else if(e.status===401||e.status===403||/42501/.test(e.message||'')){try{if(!await SB.rpc('mi_rol',{},12000)){RED.vencida=true;e=errSes()}}catch(x){if(x.red){RED.off=true;e=x}}}pintaRed();return e}
// PATCH y DELETE con la sesión vencida no dan error: responden una lista vacía.
async function conFilas(r,vacio){if(Array.isArray(r)&&!r.length){if(!await SB.rpc('mi_rol',{},12000)){RED.vencida=true;throw errSes()}if(vacio)throw new Error(vacio)}return r}
const ES_ACT=t=>t==='actividades'&&CFG.modo==='supabase';
// Intenta enviar una actividad; true = quedó en la base, false = quedó guardada en este equipo.
async function enviaOEncola(op,id,d,prev,f){if(!RED.off&&!RED.vencida&&!COLA.de(id)){try{await f();return true}catch(e0){const e=await clasifica(e0);if(!pasajero(e))throw e;COLA.encola(op,id,d,prev);const y=COLA.de(id);if(y)COLA.pon({...y,v1:y.v});return false}}
 COLA.encola(op,id,d,prev);return false}
const DB={
 async load(t,ms){if(CFG.modo==='supabase'){if(RED.off&&ME&&!RED.enviando)throw errRed();const vistos=new Set(),out=[];const N=1000;
   try{for(let from=0;;from+=N){const p=await SB.q(t+'?select=id,d&order=id&limit='+N+'&offset='+from,{ms});let nuevos=0;for(const x of p)if(!vistos.has(x.id)){vistos.add(x.id);out.push({...x.d,id:x.id});nuevos++}if(p.length<N||!nuevos)break}
    if(!out.length&&S[t]?.length&&ME)await conFilas([])}catch(e){throw ME?await clasifica(e):e}
   S[t]=out;if(ME&&(t==='actividades'||t==='movs'))superponer();if(ME&&TAB_FOTO.includes(t))FOTO.guarda()}else S[t]=LS.get(t)||[];return S[t]},
 async add(t,row){row.id=row.id||uid();row.creadoEn=row.creadoEn||new Date().toISOString();row.creadoPor=row.creadoPor||ME?.nombre||'';const{id,...d}=row;let env=true;
  const f=()=>SB.q(t,{method:'POST',body:JSON.stringify({id,d}),ms:ES_ACT(t)?20000:undefined});
  if(ES_ACT(t))env=await enviaOEncola('add',id,d,null,f);else if(CFG.modo==='supabase')try{await f()}catch(e){throw await clasifica(e)}
  S[t]=(S[t]||[]).filter(x=>x.id!==id);S[t].push(row);if(CFG.modo!=='supabase')LS.set(t,S[t]);if(CFG.modo!=='supabase'||!env)stockLocal(t,id,row);if(ES_ACT(t))FOTO.guarda();return row},
 async addMany(t,rows){rows.forEach(r=>{r.id=r.id||uid();r.creadoEn=r.creadoEn||new Date().toISOString();r.creadoPor=r.creadoPor||ME?.nombre||''});
  if(CFG.modo==='supabase')try{for(let i=0;i<rows.length;i+=500)await SB.q(t,{method:'POST',body:JSON.stringify(rows.slice(i,i+500).map(({id,...d})=>({id,d})))})}catch(e){throw await clasifica(e)}
  (S[t]=S[t]||[]).push(...rows);if(CFG.modo!=='supabase'){LS.set(t,S[t]);rows.forEach(r=>stockLocal(t,r.id,r))}},
 async upd(t,id,patch){const r=S[t].find(x=>x.id===id);if(!r)throw new Error('Ese registro ya no existe. Recargue la página.');
  const n={...r,...patch,editadoEn:new Date().toISOString(),editadoPor:ME?.nombre||''},{id:_,...d}=n;let env=true;
  const f=async()=>conFilas(await SB.q(t+'?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({d}),ms:ES_ACT(t)?20000:undefined}),'El registro ya no existe o no tiene permiso para cambiarlo.');
  if(ES_ACT(t))env=await enviaOEncola('upd',id,d,{...r},f);else if(CFG.modo==='supabase')try{await f()}catch(e){throw await clasifica(e)}
  Object.assign(r,n);if(CFG.modo!=='supabase')LS.set(t,S[t]);if(CFG.modo!=='supabase'||!env)stockLocal(t,id,r);if(ES_ACT(t))FOTO.guarda();return r},
 async del(t,id){let env=true;const f=async()=>conFilas(await SB.q(t+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',ms:ES_ACT(t)?20000:undefined}));
  if(ES_ACT(t)){const{id:_,...d}=S[t].find(x=>x.id===id)||{};env=await enviaOEncola('del',id,d,{...d,id},f)}else if(CFG.modo==='supabase')try{await f()}catch(e){throw await clasifica(e)}
  S[t]=S[t].filter(x=>x.id!==id);if(CFG.modo!=='supabase')LS.set(t,S[t]);if(CFG.modo!=='supabase'||!env)stockLocal(t,id,null);if(ES_ACT(t))FOTO.guarda()}};

/* --- envío de lo pendiente --- */
const orden=v=>Array.isArray(v)?v.map(orden):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,orden(v[k])])):v;
const mismo=(a,b,ks)=>{const f=x=>{const o={...x};delete o.id;delete o.enviadoEn;return JSON.stringify(orden(ks?Object.fromEntries(ks.map(k=>[k,o[k]??''])):o))};return f(a)===f(b)};
const choque=(m,forzable,srv)=>Object.assign(new Error(m),{choque:true,forzable,con:srv?.id||''});
const puedeSobre=a=>esAsis()||ME.rol==='admin_platano'||(a.creadoPor===ME.nombre&&a.estado!=='Revisado');
async function enviarUno(e){const url='actividades?id=eq.'+encodeURIComponent(e.id),ms=20000;const trae=async()=>{const r=await SB.q(url+'&select=id,d',{ms});return r?.[0]?{...r[0].d,id:r[0].id}:null};
 const ya=new Date().toISOString(),d=e.op==='add'?{...e.d,enviadoEn:ya}:e.d;const mete=()=>SB.q('actividades',{method:'POST',body:JSON.stringify({id:e.id,d}),ms});
 const cambia=async(id,x)=>conFilas(await SB.q('actividades?id=eq.'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({d:x}),ms}),'No tiene permiso para cambiar este registro.');
 if(e.op==='add'){d.consumos=conConsumo(d,d).consumos; // con el inventario al día, por si el producto se creó mientras tanto
  if(e.forzar&&e.forzar!==e.id){await DB.load('actividades',ms*2);const g=S.actividades.find(a=>a.id===e.forzar);if(g){if(!puedeSobre(g))throw choque('El registro que ya existe fue revisado o es de otra persona.',false,g);const{id,...x}=g;await cambia(id,{...x,...d,creadoPor:x.creadoPor,creadoEn:x.creadoEn,editadoEn:ya,editadoPor:ME.nombre});return}}
  try{await mete();return}catch(x){if(!esDupl(x))throw x}
  const y=await trae();
  if(!y)throw new Error('La base no aceptó el registro.');
  if(e.v1===e.v||mismo(y,d,Object.keys(d).filter(k=>k!=='consumos'&&k!=='enviadoEn')))return; // el envío anterior sí llegó, solo se perdió la respuesta
  if(!e.forzar&&y.editadoPor&&y.editadoPor!==ME.nombre)throw choque(`${y.editadoPor} cambió este registro mientras usted no tenía internet.`,puedeSobre(y),y);
  await cambia(e.id,d);return}
 const y=await trae();
 if(e.op==='del'){if(!y)return;if(!e.forzar&&y.editadoEn!==e.prev?.editadoEn&&y.editadoPor!==ME.nombre)throw choque(`${y.editadoPor||'Otra persona'} cambió este registro mientras usted no tenía internet; no se eliminó.`,puedeSobre(y),y);
  await conFilas(await SB.q(url,{method:'DELETE',ms}),'No tiene permiso para eliminar este registro.');return}
 if(!y){if(e.forzar){await mete();return}throw choque('Este registro fue eliminado por otra persona mientras usted no tenía internet.',true,null)}
 if(mismo(y,d))return;
 if(!e.forzar&&y.editadoEn!==e.prev?.editadoEn&&y.editadoPor!==ME.nombre)throw choque(`${y.editadoPor||'Otra persona'} cambió este registro mientras usted no tenía internet.`,puedeSobre(y),y);
 await cambia(e.id,e.forzar?{...y,...d,id:undefined}:d)}
async function sincronizar(){if(CFG.modo!=='supabase'||!ME||RED.enviando||navigator.onLine===false)return;const por=()=>COLA.mia().filter(e=>!e.err);
 if(RED.repintar)repinta();if(!RED.off&&(RED.vencida||!por().length))return;
 const corre=async()=>{RED.enviando=true;pintaRed();let n=0,malos=0;const yo=ME.id;
  try{const rol=await SB.rpc('mi_rol',{},12000);RED.vencida=!rol;if(!rol){RED.off=false;return}
   if(por().length)await DB.load('productos');
   for(const e of por()){if(ME?.id!==yo)return;COLA.pon({...COLA.de(e.id),v1:e.v1||e.v});
    try{await enviarUno(e);n++;const y=COLA.de(e.id);if(y){if(y.v===e.v)COLA.quita(y);else COLA.pon({...y,op:y.op==='add'?'upd':y.op,prev:{...e.d,id:e.id}})}}
    catch(x0){const x=await clasifica(x0);if(pasajero(x))throw x;console.error(x);malos++;const y=COLA.de(e.id);if(y&&y.v===e.v)COLA.pon({...y,err:x.choque?x.message:esDupl(x)?'Ya existe otro registro igual (misma fecha, lote, actividad y trabajador).':'El sistema no lo aceptó: '+x.message.slice(0,160),forzable:!!x.forzable,con:x.con||''})}
    pintaRed()}
   await refrescar();RED.off=false;
   if(n)toast(n===1?'Se envió 1 registro que estaba guardado en este equipo':`Se enviaron ${n} registros que estaban guardados en este equipo`);if(malos)toast(malos+' registro(s) necesitan su decisión: pulse «Ver»')}
  catch(e){if(e.red)RED.off=true;else if(!e.ses)console.error(e)}finally{RED.enviando=false;pintaRed()}};
 if(navigator.locks)await navigator.locks.request('insuplat_envio',{ifAvailable:true},l=>l&&corre());else await corre()}
// Trae todo de nuevo después de una desconexión y repinta sin interrumpir a quien está escribiendo.
async function refrescar(){const id=ME.id;await cargarTodo();if(ME?.id!==id)return;const u=S.usuarios.find(x=>x.id===id);if(u)ME=u;RED.soloAct=false;FOTO.guarda();repinta()}
function repinta(){const a=document.activeElement;if(!ME)return;if($('#dlg').open||(a&&a.closest('#main')&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))){RED.repintar=true;return}RED.repintar=false;const y=scrollY;go();scrollTo(0,y)}
const plural=(n,a,b)=>n+' '+(n===1?a:b);
function pintaRed(){const b=$('#red');if(!b)return;const L=COLA.mia(),mal=L.filter(e=>e.err).length,n=L.length-mal;let t='',bt='',c='';
 const reg=plural(n,'registro','registros'),pend=n?`${reg} ${n===1?'guardado':'guardados'} en este equipo`:'';
 if(!ME)t='';
 else if(RED.vencida){c='mal';t=`<b>Su sesión venció.</b> ${n?`${pend}: escriba su clave para ${n===1?'enviarlo':'enviarlos'}.`:'Escriba su clave para continuar.'}`;bt='<button class="sm" data-red="clave">Escribir clave</button>'}
 else if(RED.enviando&&n&&!RED.off)t=`Enviando ${reg}…`;
 else if(RED.off){const act=Object.keys(FINCAS).some(f=>can('act',f,true));t=`<b>Sin internet.</b> ${n?`${pend}. ${n===1?'Se enviará solo':'Se enviarán solos'} cuando vuelva la señal.`:act?'Puede seguir registrando actividades: quedan en este equipo y se envían solas cuando vuelva la señal.':'Lo que ve es lo último que se cargó.'}`}
 else if(n)t=`${pend}, por enviar.`;
 if(mal){c='mal';t+=`${t?'<br>':''}<b>${plural(mal,'registro necesita','registros necesitan')} su decisión.</b>`}
 if(L.length)bt+='<button class="sm" data-red="ver">Ver</button>';
 b.hidden=!t;b.className=c;const h=`<span>${t}</span>${bt}`;if(b._h!==h){b._h=h;b.innerHTML=h;b.querySelectorAll('[data-red]').forEach(x=>x.onclick=()=>x.dataset.red==='ver'?verPendientes():pideClave())}}
function verPendientes(){const L=COLA.mia();const OPN={add:'Nuevo',upd:'Corrección',del:'Eliminación'};
 modal('Registros sin enviar',L.length?`<p class="note">Están guardados solo en este equipo y navegador. No borre los datos del navegador hasta que se envíen.</p>${L.map(e=>`<div class="card pen"><b>${esc(e.d.trabajador)}</b> · ${esc(nomAct(e.d.actividad))}<div class="small mute">${fdate(e.d.fecha)} · Finca ${esc(FINCAS[e.d.finca]?.n)} · Lote ${esc(e.d.lote||'-')} · ${OPN[e.op]} guardado ${new Date(e.en).toLocaleString('es-EC',{dateStyle:'short',timeStyle:'short'})}</div>${e.err?`<p class="perr">${esc(e.err)}</p><div class="row">${e.forzable?`<button class="sm pri" data-fz="${esc(e.id)}">Dejar el mío</button>`:''}${e.con||e.forzable?'':`<button class="sm ghost" data-rt="${esc(e.id)}">Volver a intentar</button>`}<button class="sm del" data-ds="${esc(e.id)}">${e.con?'Dejar el que está en el sistema':'Descartar el mío'}</button></div>`:''}</div>`).join('')}`:'<p>No hay nada pendiente: todo está enviado.</p>',L.some(e=>!e.err)?[{l:'Enviar ahora',c:'pri',f:async()=>{if(navigator.onLine===false){toast('Todavía no hay internet');return false}await sincronizar();if(COLA.mia().some(e=>!e.err)){toast(RED.vencida?'Escriba su clave para enviar':'Todavía no hay internet');return RED.vencida}verPendientes();return false}}]:[]);
 const de=a=>dlg.querySelectorAll(`[data-${a}]`).forEach(b=>b.onclick=()=>{const e=COLA.de(b.dataset[a]);if(!e)return verPendientes();
  if(a==='ds'){if(b.dataset.si!=='1'){b.dataset.si='1';b.textContent='Pulse otra vez para descartar el suyo';return}
   COLA.quita(e);S.actividades=S.actividades.filter(x=>x.id!==e.id);if(e.prev)S.actividades.push({...e.prev,id:e.id});stockLocal('actividades',e.id,e.prev?{...e.prev,id:e.id}:null);
   if(!RED.off)cargarTodo().then(()=>repinta()).catch(()=>{});RED.repintar=true;pintaRed();verPendientes()}
  else{const{err,forzable,con,...y}=e;COLA.pon({...y,...(a==='fz'?{forzar:con||e.id}:{})});pintaRed();dlg.close();sincronizar()}});['ds','fz','rt'].forEach(de)}
function pideClave(){modal('Su sesión venció',`<p>Escriba su clave para seguir. Lo que guardó en este equipo no se pierde.</p><label>Clave de ${esc(ME.nombre)}<input type="password" id="rcl" autocomplete="current-password"></label><p id="rce" class="perr" role="alert"></p>`,[{l:'Continuar',c:'pri',f:async()=>{const t=SB.tok,cl=$('#rcl').value;let ok=false;try{ok=await SB.login(ME.cedula,cl)}catch(e){SB.tok=t;throw e}if(!ok){SB.tok=t;$('#rce').textContent=SB.aviso;return false}
 if(SB.cambiar&&!await claveObligatoria(cl)){SB.tok=t;pintaRed();return}RED.vencida=false;RED.off=true;pintaRed();setTimeout(sincronizar)}}]);$('#rcl').focus()}
// En la pantalla de ingreso: avisa si en este equipo quedaron registros de alguien.
function avisoIngreso(){const L=COLA.todo(),g=new Map();L.forEach(e=>g.set(e.nom,(g.get(e.nom)||0)+1));const p=$('#lpen');p.hidden=!L.length;p.textContent=L.length?'En este equipo hay registros sin enviar de '+[...g].map(([n,c])=>`${n} (${c})`).join(', ')+'. Se envían cuando esa persona ingrese con su usuario.':''}
addEventListener('online',()=>sincronizar());addEventListener('offline',()=>{if(CFG.modo==='supabase'){RED.off=true;pintaRed()}});
addEventListener('storage',e=>{if(e.key===COLA.k)pintaRed()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)sincronizar()});
setInterval(sincronizar,30000);$('#dlg').addEventListener('close',()=>setTimeout(()=>{if(RED.repintar)repinta()}));

const CAT=f=>{const c=(S.catalogos||[]).find(x=>x.id===f);return {...COMUN,...CAT0[f],...(c||{})}};

/* ============ stock automático ============
   En Supabase lo hacen los disparadores stock_compra y stock_actividad, en la misma transacción que guarda el registro.
   stockLocal repite lo mismo solo en modo local (versión de prueba). */
const MOT_CONS='Consumo en actividades',MOT_AJU='Ajuste de inventario';
const normM=v=>normA(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const aliasDe=p=>String(p.alias||'').split(',').map(normM).filter(Boolean);
// El maestro del Excel trae códigos repetidos: se toma una sola ficha por código para no contar el stock dos veces.
const prods=()=>{const v=new Set();return (S.productos||[]).filter(p=>!v.has(p.codigo)&&v.add(p.codigo))};
const prodPorNombre=n=>{const k=normM(n);if(!k)return null;const P=prods().filter(p=>p.estado!=='Inactivo');return P.find(p=>normM(prodLbl(p))===k)||P.find(p=>normM(p.descripcion)===k)||P.find(p=>aliasDe(p).includes(k))||null};
const sinMaterial=m=>['','ninguno','sin funda'].includes(normM(m));
// Cantidad escrita en la actividad llevada a la unidad del inventario; null = no se puede convertir.
const UNI={sac:'saco',fda:'funda',unidad:'unidad',ninguno:'','':'',gal:'gal'},ENVASE=['funda','sobres','rollo','saco','caneca','tanque'];
function aUnidad(q,med,uni){const a=UNI[normM(med)]??normM(med),b=normM(uni);const f=!a||!b||a===b?1:a==='gr'&&b==='kg'?.001:a==='kg'&&b==='gr'?1000:a==='gal'&&b==='lt'?3.785:
 (a==='unidad'&&ENVASE.includes(b))||(b==='unidad'&&ENVASE.includes(a))||(a==='funda'&&b==='sobres')?1:null;return f===null?null:Math.round(num(q)*f*1e4)/1e4}
const matsDe=a=>[{material:a.material,cantMat:a.cantMat,medida:a.medida},...(a.otrosMat||[])].filter(x=>!sinMaterial(x.material));
// Qué descuenta una actividad. Si el material no cambió, conserva el producto con que ya se había descontado.
function consumosDe(a,prev){const out=[],sin=[],mal=[];matsDe(a).filter(x=>num(x.cantMat)>0).forEach(x=>{
  const c=(prev?.consumos||[]).find(y=>normM(y.material)===normM(x.material));const p=(c&&prods().find(y=>y.codigo===c.codigo))||prodPorNombre(x.material);
  if(!p){sin.push(x);return}const q=aUnidad(x.cantMat,x.medida,p.unidad);if(q===null){mal.push({...x,p});return}
  out.push({codigo:p.codigo,producto:p.descripcion,unidad:p.unidad,cant:q,material:x.material})});return {out,sin,mal}}
const conConsumo=(a,prev)=>({...a,consumos:prev?.creadoPor==='Histórico Excel'?[]:consumosDe(a,prev).out});
async function traerStock(...t){if(CFG.modo==='supabase'&&!RED.off&&!RED.vencida)try{await Promise.all(['movs',...t].map(x=>DB.load(x)))}catch(e){if(pasajero(e))return;console.error(e);toast('Guardado, pero no se pudo traer el stock actualizado. Recargue la página.')}}
function stockLocal(t,id,r){if(t!=='actividades'&&t!=='compras')return;const k=t==='compras'?'compraId':'actId';
 S.movs=(S.movs||[]).filter(x=>x[k]!==id);const com=r&&{fecha:r.fecha,finca:r.finca,[k]:id,grupo:id,responsable:r.creadoPor,creadoPor:r.creadoPor,creadoEn:new Date().toISOString()};
 if(r&&t==='actividades'&&r.creadoPor!=='Histórico Excel'){const m=new Map();(r.consumos||[]).forEach(c=>m.set(c.codigo,{...c,cant:num(c.cant)+num(m.get(c.codigo)?.cant)}));
  m.forEach(c=>{if(c.cant>0)S.movs.push({...com,id:'act-'+id+'-'+c.codigo,tipo:'Egreso',codigo:c.codigo,producto:c.producto,unidad:c.unidad,cant:c.cant,bodega:FINCAS[r.finca].bodega,ndoc:'',nEgreso:'',tercero:r.lote?'Lote '+r.lote:'',motivo:MOT_CONS,obs:r.actividad+' · '+r.trabajador})})}
 if(r&&t==='compras'&&r.stockAuto&&r.ingresado)r.items.forEach((i,n)=>{if(!i.codigo){let p=prodPorNombre(i.producto);if(!p){p={id:uid(),codigo:sigCodigo(),categoria:i.categoria||'Materiales',producto:i.producto,descripcion:i.producto,unidad:i.u||'unidad',minimo:0,estado:'Activo'};S.productos.push(p);LS.set('productos',S.productos)}i.codigo=p.codigo;i.u=p.unidad;i.p=prodLbl(p)}
  S.movs.push({...com,id:'cmp-'+id+'-'+(n+1),tipo:'Ingreso',codigo:i.codigo,producto:i.producto,unidad:i.u,cant:i.q,bodega:r.bodega,ndoc:r.nDoc,nEgreso:'',tercero:r.proveedor,motivo:'Compra',obs:'Compra '+r.tipoDoc+' '+r.nDoc})});
 if(CFG.modo==='supabase')return;if(t==='compras')LS.set('compras',S.compras);LS.set('movs',S.movs)}

/* ============ datos iniciales ============ */
// Usuarios de la versión de prueba (modo 'local'): solo existen en ese navegador. Los reales y sus claves están en la base.
const USU0=[['Asistente de prueba','Asistente de producción','asistente'],['Responsable palma','Responsable de cultivo y producción de palma','resp_palma'],['Responsable plátano','Responsable de cultivo y producción de plátano','resp_platano'],['Gerente de prueba','Gerente','gerente'],['Contadora de prueba','Contadora','contadora'],['Administrador plátano','Administrador finca de plátano','admin_platano'],['Presidenta de prueba','Presidenta','presidenta']];
const CLAVE0='prueba-local';
async function sembrar(){
 if((LS.get('usuarios')||[]).length)return;
 const us=[];for(let i=0;i<USU0.length;i++){const ced='000000000'+(i+1);us.push({id:uid(),cedula:ced,nombre:USU0[i][0],cargo:USU0[i][1],rol:USU0[i][2],activo:true,clave:await hashClave(ced,CLAVE0),cambiarClave:true,creadoEn:new Date().toISOString(),creadoPor:'Sistema'})}
 LS.set('usuarios',us);
 let d=null;try{const r=await fetch('seed.json');if(r.ok)d=await r.json()}catch(e){}
 if(!d){TABLAS.forEach(t=>t!=='usuarios'&&LS.set(t,[]));return}
 const H={creadoPor:'Histórico Excel',creadoEn:'2026-12-10T00:00:00Z'};
 const act=(f,a)=>({id:uid(),finca:f,fecha:a[0],sub:a[1],lote:a[2],trabajador:a[3],actividad:a[4],jornal:a[5],precio:a[6],bono:a[7],total:r2(a[5]*a[6]+a[7]),cant:a[8],rend:a[9],cantMat:a[10],medida:a[11],material:a[12],obs:a[13],estado:'Revisado',...H});
 LS.set('actividades',[...d.act_palma.map(a=>act('palma',a)),...d.act_platano.map(a=>act('platano',a))]);
 LS.set('prod_palma',d.prod_palma.map(a=>({id:uid(),fecha:a[0],lote:a[1],kg:a[2],racimos:a[3],precio:a[4],responsable:a[5],fechaVenta:a[6],factura:a[7],cliente:a[8],tonVenta:a[9],precioVenta:a[10],fechaPago:a[11]||'',...H})));
 LS.set('caja',d.caja_palma.map(a=>({id:uid(),finca:'palma',fecha:a[0],comprobante:a[1],nComp:a[2],proveedor:a[3],detalle:a[4],documento:a[5],ingreso:a[6],egreso:a[7],obs:a[8],...H})));
 LS.set('costos',d.costo_palma.map(a=>({id:uid(),finca:'palma',fecha:a[0],sub:a[1],lote:a[2],etapa:a[3],actPrincipal:a[4],clasif:a[5],tipo:a[6],detalle:a[7],cant:a[8],unidad:a[9],valor:a[10],total:r2(a[8]*a[10]),responsable:a[11],formaPago:a[12],proveedor:a[13],comprobante:a[14],...H})));
 LS.set('lotes',[...['1','2','3','4'].map(l=>({id:uid(),finca:'palma',sub:'Finca Palma',lote:l,plantas:0,has:0})),...d.lotes_platano.map(a=>({id:uid(),finca:'platano',sub:a[0],lote:a[1],plantas:a[2],has:a[3]}))]);
 LS.set('productos',d.maestro.map(p=>({id:uid(),codigo:p.c,categoria:p.cat,producto:p.p,descripcion:p.d,unidad:p.u,minimo:0,estado:'Activo'})));
 LS.set('movs',d.ingresos.map(m=>({id:uid(),tipo:'Ingreso',fecha:m.f,codigo:m.c,producto:m.p,bodega:m.ub,ndoc:m.doc,tercero:m.prov,cant:m.q,unidad:m.u,responsable:m.resp,motivo:m.mot,obs:m.obs,...H})));
 ['cosecha','cintas','ventas_pl','compras','catalogos','jornales_enf','polinizacion'].forEach(t=>LS.set(t,[]));
}

/* ============ UI genérica ============ */
const dlg=$('#dlg');
function modal(title,body,btns=[]){dlg.innerHTML=`<div class="dh"><h2 style="margin:0">${esc(title)}</h2><button class="ghost sm" data-x>Cerrar</button></div><div class="db">${body}</div><div class="df">${btns.map((b,i)=>`<button class="${b.c||''}" data-b="${i}">${esc(b.l)}</button>`).join('')}</div>`;
 dlg.querySelector('[data-x]').onclick=()=>dlg.close();let ocupado=false;btns.forEach((b,i)=>{const el=dlg.querySelector(`[data-b="${i}"]`);el.onclick=async()=>{if(ocupado)return;ocupado=true;const bs=[...dlg.querySelectorAll('.df button')];bs.forEach(x=>x.disabled=true);const txt=el.textContent;el.textContent='Guardando…';
  let cerrar=false;try{cerrar=await b.f()!==false}catch(e){console.error(e);toast(/23505|duplicate key/i.test(e.message||'')?'No se guardó: la base dice que ese registro ya existe. Recargue la página y revise.':e.red?'Sin internet: no se pudo confirmar. Cuando vuelva la señal, revise si quedó guardado antes de repetir.':e.ses?'Su sesión venció. Cierre esta ventana y pulse «Escribir clave».':'Error: '+e.message)}finally{ocupado=false;if(el.isConnected){el.textContent=txt;bs.forEach(x=>x.disabled=false)}}if(cerrar&&dlg.querySelector('.df')?.contains(el))dlg.close()}});
 if(!dlg.open)dlg.showModal();return dlg}
function confirmar(msg,fn){modal('Confirmar',`<p>${esc(msg)}</p>`,[{l:'Cancelar',c:'ghost',f:()=>{}},{l:'Sí, continuar',c:'pri',f:fn}])}
const opts=(a,v,nom)=>a.map(o=>`<option ${nom?`value="${esc(o)}" `:''}${String(o)===String(v??'')?'selected':''}>${esc(nom?nom(o):o)}</option>`).join('');
function F(d,v){const id='f_'+d.k,c=d.w?` class="${d.w}"`:'';
 if(d.t==='sel')return `<label${c}>${esc(d.l)}<select name="${d.k}" id="${id}">${d.blank!==false?'<option value=""></option>':''}${opts(d.o,v)}</select></label>`;
 if(d.t==='dl')return `<label${c}>${esc(d.l)}<input name="${d.k}" id="${id}" list="${id}_l" value="${esc(d.nom?d.nom(v):v)}" ${d.ph?`placeholder="${esc(d.ph)}"`:''} onfocus="this.select()" autocomplete="off"><datalist id="${id}_l">${opts(d.nom?d.o.map(d.nom):d.o)}</datalist></label>`;
 if(d.t==='area')return `<label${c}>${esc(d.l)}<textarea name="${d.k}" id="${id}">${esc(v)}</textarea></label>`;
 if(d.t==='calc')return `<label${c}>${esc(d.l)}<input id="${id}" readonly tabindex="-1" style="background:var(--bg);font-weight:700"></label>`;
 return `<label${c}>${esc(d.l)}<input name="${d.k}" id="${id}" type="${d.t==='num'?'number':d.t||'text'}" ${d.t==='num'?'step="any" inputmode="decimal"':''} value="${esc(v??(d.t==='num'?'':''))}" ${d.req?'required':''}></label>`}
function leer(root,defs){const o={};defs.forEach(d=>{if(d.t==='calc')return;const e=root.querySelector(`[name="${d.k}"]`);if(!e)return;o[d.k]=d.t==='num'?num(e.value):d.nom?sinTipo(e.value.trim()):e.value.trim()});return o}
// tabla
let TODO_PG=false; // al leer una tabla para el PDF se dibujan todas las filas, sin páginas
function tabla(cols,rows,{click,foot=true,page=0,per=100,stack=true,rowCls}={}){if(TODO_PG){page=0;per=Infinity}
 if(!rows.length)return '<div class="empty card">Sin registros para los filtros elegidos.</div>';
 const pg=rows.slice(page*per,(page+1)*per);
 const th=cols.map(c=>`<th class="${c.n?'n':''}">${esc(c.l)}</th>`).join('');
 const td=r=>cols.map(c=>{const v=c.v?c.v(r):r[c.k];const h=c.h?c.h(r):esc(c.f?c.f(v,r):(c.n?nf(v):v));return `<td class="${c.n?'n':''}">${h}</td>`}).join('');
 const ft=foot&&cols.some(c=>c.s)?`<tfoot><tr>${cols.map((c,i)=>`<td class="${c.n?'n':''}">${c.s?esc((c.f||nf)(sum(rows,r=>c.v?c.v(r):r[c.k]))):(i===0?'Total ('+rows.length+')':'')}</td>`).join('')}</tr></tfoot>`:'';
 const pages=Math.ceil(rows.length/per);
 return `<div class="tw"><table class="${stack?'stack':''}"><thead><tr>${th}</tr></thead><tbody>${pg.map((r,i)=>{const k=[click?'clk':'',rowCls?rowCls(r,pg[i-1]):''].join(' ').trim();return `<tr ${k?`class="${k}"`:''} ${click?`data-id="${esc(r.id)}"`:''}>${td(r)}</tr>`}).join('')}</tbody>${ft}</table></div>${pages>1?`<div class="pager"><button class="sm ghost" data-pg="${page-1}" ${page?'':'disabled'}>Anterior</button><span>Página ${page+1} de ${pages}</span><button class="sm ghost" data-pg="${page+1}" ${page+1<pages?'':'disabled'}>Siguiente</button></div>`:''}`}
function bindTabla(root,click,onPage){root.querySelectorAll('tr.clk').forEach(tr=>tr.onclick=()=>click(tr.dataset.id));root.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>onPage(+b.dataset.pg))}
function pivot(rows,key,vals){const m=new Map();rows.forEach(r=>{const k=key(r);if(!m.has(k))m.set(k,{k,n:0,...Object.fromEntries(Object.keys(vals).map(x=>[x,0]))});const o=m.get(k);o.n++;for(const x in vals)o[x]+=num(vals[x](r))});return [...m.values()]}
function columnas(serie,cur){const mx=Math.max(...serie.map(x=>x.v),1);return `<div class="cols" role="img" aria-label="Mano de obra por mes">${serie.map(x=>`<div class="col ${x.k===cur?'on':''}" title="${MESES[+x.k.slice(5)-1]} ${x.k.slice(0,4)}: ${money(x.v)}"><span class="cv">${x.v?nf(x.v/1000,1)+' k':''}</span><i style="height:${Math.max(2,x.v/mx*100)}%"></i><span class="cl">${MESES[+x.k.slice(5)-1].slice(0,3)}</span></div>`).join('')}</div>`}
function barras(list,cls=''){const mx=Math.max(...list.map(x=>x.v),1);return list.map(x=>`<div class="bar ${cls}"><span class="lb" title="${esc(x.l)}">${esc(x.l)}</span><span class="trk"><i style="width:${Math.max(2,x.v/mx*100)}%"></i></span><span class="v">${esc(x.f?x.f(x.v):nf(x.v))}</span></div>`).join('')||'<p class="mute small">Sin datos.</p>'}
function exportar(cols,rows,nombre){const line=a=>a.map(v=>{v=String(v??'');return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(';');
 const csv='﻿'+[line(cols.map(c=>c.l)),...rows.map(r=>line(cols.map(c=>{const v=c.v?c.v(r):r[c.k];return c.n&&v!==''?String(c.exacto?num(v):r2(v)).replace('.',','):v})))].join('\n');
 const tsv=[cols.map(c=>c.l).join('\t'),...rows.map(r=>cols.map(c=>{const v=c.v?c.v(r):r[c.k];return c.n&&v!==''?String(c.exacto?num(v):r2(v)).replace('.',','):String(v??'').replace(/\s+/g,' ')}).join('\t'))].join('\n');
 modal('Exportar '+nombre,`<p>${rows.length} filas. Descargue el archivo CSV (se abre en Excel) o copie la tabla y péguela directamente en una hoja de Excel.</p>`,[{l:'Copiar para Excel',c:'ghost',f:async()=>{try{await navigator.clipboard.writeText(tsv);toast('Copiado. Pegue en Excel con Ctrl+V')}catch(e){toast('El navegador no permitió copiar')}}},{l:'Descargar CSV',c:'pri',f:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=nombre.replace(/\W+/g,'_')+'.csv';document.body.appendChild(a);a.click();a.remove()}}])}
// filtros de fecha comunes
const FIL={};
function filtroHTML(key,extra=[]){const f=FIL[key]||(FIL[key]={desde:'',hasta:'',q:''});
 return `<div class="filters noprint"><label>Desde<input type="date" data-f="desde" value="${esc(f.desde)}"></label><label>Hasta<input type="date" data-f="hasta" value="${esc(f.hasta)}"></label>${extra.map(e=>`<label>${esc(e.l)}<select data-f="${e.k}"><option value="">Todos</option>${opts(e.o,f[e.k],e.k==='actividad'?nomAct:null)}</select></label>`).join('')}<label style="flex:2 1 180px;max-width:320px">Buscar<input data-f="q" value="${esc(f.q)}" placeholder="Texto…"></label></div>`}
function bindFiltro(root,key,re){root.querySelectorAll('[data-f]').forEach(e=>e.onchange=()=>{FIL[key][e.dataset.f]=e.value;FIL[key].page=0;re()})}
function aplicaFiltro(rows,key,campos=[]){const f=FIL[key]||{};const q=(f.q||'').toLowerCase();
 return rows.filter(r=>(!f.desde||r.fecha>=f.desde)&&(!f.hasta||r.fecha<=f.hasta)&&campos.every(c=>!f[c]||String(r[c])===f[c])&&(!q||JSON.stringify(r).toLowerCase().includes(q))).sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||'')||(b.creadoEn||'').localeCompare(a.creadoEn||''))}
function tabs(list,cur,cb){return `<div class="tabs noprint">${list.map(([k,l])=>`<button data-tab="${k}" class="${k===cur?'on':''}">${esc(l)}</button>`).join('')}</div>`}
function bindTabs(root,cb){root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>cb(b.dataset.tab))}
const TAB={};
const modNom=(f,m)=>m==='pagos'?'Pagos Actividades '+FINCAS[f].n:f==='palma'&&m==='prod'?'Reporte de producción y venta Palma':m==='ctrl'&&ME?.rol.startsWith('resp_')?'Pedidos y dosis':MODS[m];
function cab(finca,mod,botones=''){const F_=FINCAS[finca];return `<div class="head"><div><span class="tag ${F_.cls}"><span class="dot ${F_.dot}"></span>Finca ${esc(F_.n)} · ${esc(F_.lugar)}</span><h1>${esc(modNom(finca,mod))}</h1></div><div class="row noprint">${botones}</div></div>`}

/* ============ navegación ============ */
function rutas(){const r=[];if(!ME)return r;
 if(RED.soloAct)return Object.keys(FINCAS).filter(f=>can('act',f,true)).map(f=>[f+'-act',modNom(f,'act'),f]); // abierta sin internet: solo lo que se puede registrar
 if(typeof tienePanel==='function'&&tienePanel())r.push(['panel',panelNombre(ME.rol)]); // paneles por rol (paneles.js)
 if(!ME.rol.startsWith('resp_'))r.push(['inicio','Panel general'],['estadisticas','Estadísticas']);
 if(esAsis())r.push(['revision','Revisión de actividades'],['bancos','Bancos']);
 if(cpVe())r.push(['proyecciones','Proyecciones']);
 for(const f of ['palma','platano'])for(const m in MODS){if(m==='pagos'){if(can(m,f,false))r.push([f+'-'+m,modNom(f,m),f]);continue}if(m==='polin'){if(f==='palma'&&can(m,f,false))r.push([f+'-'+m,MODS[m],f]);continue}if(JENF_MODS.includes(m)){if(f==='platano'&&esAsis())r.push([f+'-'+m,MODS[m],f]);continue}if(m==='prod'&&f==='platano')continue; // cosecha, cintas y ventas de plátano viven ahora en su Matriz de costo de producción
 if(can(m,f,false))r.push([f+'-'+m,modNom(f,m),f])}
 if(esAsis())r.push(['usuarios','Usuarios'],['catalogos','Catálogos']);return r}
const ICO={bancos:'<path d="M3 10l9-6 9 6z"/><path d="M5 10v8M10 10v8M14 10v8M19 10v8M3 21h18"/>',estadisticas:'<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 6-7"/>',inicio:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',revision:'<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>',act:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',pagos:'<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M16 15h2"/>',jenf:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M9 15l2 2 4-4"/>',jres:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',prod:'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',polin:'<circle cx="12" cy="12" r="3"/><path d="M12 2a4 4 0 0 1 0 7M12 15a4 4 0 0 1 0 7M2 12a4 4 0 0 1 7 0M15 12a4 4 0 0 1 7 0"/>',costos:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h2M12 11h2M16 11v6M8 15h2M12 15h2M8 19h6"/>',compras:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11.5l2-8H6"/>',inv:'<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',bodega:'<path d="M3 21V9l9-6 9 6v12"/><path d="M7 21v-8h10v8M7 17h10"/>',usuarios:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a6 6 0 0 0-4-5.6"/>',catalogos:'<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'};
const ico=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k]||ICO.act}</svg>`;
/* Menú lateral: una lista clara, sin recuadros. Las secciones (Palma, Plátano, Administración) se despliegan
   de a una y por dentro van en grupos cortos. Se puede contraer a íconos. */
const MENU={min:LS.get('menu_min')===true,abierta:''};
const ICM={izq:'<path d="M15 6l-6 6 6 6"/>',abajo:'<path d="M6 9l6 6 6-6"/>',salir:'<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M15 8l4 4-4 4M19 12H10"/>',clave:'<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',exp:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
 palma:'<path d="M12 22V10"/><path d="M12 10C9 5 5 5 3 8c4-1 7 0 9 2zM12 10c3-5 7-5 9-2-4-1-7 0-9 2zM12 10c-1-4 0-7 3-8 1 3 0 6-3 8zM12 10c-4 0-7 2-7 6 3 0 6-2 7-6zM12 10c4 0 7 2 7 6-3 0-6-2-7-6z"/>',platano:'<path d="M5 4c0 9 5 15 15 15-3 3-9 3-13-1C3 14 3 8 5 4z"/><path d="M5 4l-1-2"/>',admin:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'};
const icm=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICM[k]}</svg>`;
const sinTilde=v=>String(v??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const MGRUPOS=[['Trabajo diario',['act','pagos','polin','jenf','jres']],['Producción y costos',['prod','costos','ctrl']],['Compras y bodega',['compras','inv','bodega']]];
function menu(cur){const rs=rutas(),sd=$('#side');const clave=JSON.stringify([ME.id,ME.nombre,ME.rol,rs]);
 if(sd.dataset.k!==clave){sd.dataset.k=clave;pintaMenu(sd,rs)}
 sd.querySelectorAll('a[data-r]').forEach(a=>{const on=a.dataset.r===cur;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 sd.querySelectorAll('.sec').forEach(x=>x.classList.toggle('aqui',!!x.querySelector('a.on')));
 const on=sd.querySelector('a.on'),sec=on?.closest('.sec');if(sec)abreSeccion(sec.dataset.s);
 on?.scrollIntoView({block:'nearest'})}
function pintaMenu(sd,rs){
 const item=([k,l])=>`<a href="#${k}" data-r="${k}" data-t="${esc(l)}">${ico(k.split('-').pop())}<span class="tx">${esc(l)}</span>${k==='revision'?'<em class="bdg" hidden></em>':''}</a>`;
 const seccion=(s,tit,sub,cont)=>`<div class="sec cer" data-s="${s}"><button type="button" class="cab" aria-expanded="false" data-t="${esc(tit)}"><span class="ci">${icm(s)}</span><span class="tx">${esc(tit)}${sub?`<small>${esc(sub)}</small>`:''}</span><span class="fl">${icm('abajo')}</span></button><div class="sub">${cont}</div></div>`;
 const adm=x=>x[0]==='usuarios'||x[0]==='catalogos';
 let h=rs.filter(x=>!x[2]&&!adm(x)).map(item).join('');
 for(const f in FINCAS){const R=rs.filter(x=>x[2]===f);if(!R.length)continue;const mod=x=>x[0].split('-')[1];
  const G=MGRUPOS.map(([t,ms])=>[t,R.filter(x=>ms.includes(mod(x)))]).filter(g=>g[1].length);const otros=R.filter(x=>!MGRUPOS.some(g=>g[1].includes(mod(x))));if(otros.length)G.push(['Otros',otros]);
  h+=seccion(f,'Finca '+FINCAS[f].n,FINCAS[f].lugar,G.map(([t,xs])=>(G.length>1?`<p class="gt">${t}</p>`:'')+xs.map(item).join('')).join(''))}
 const A=rs.filter(adm);if(A.length)h+=seccion('admin','Administración','',A.map(item).join(''));
 sd.innerHTML=`<div class="brand"><span class="logo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V11"/><path d="M12 13c-5 0-8-3-8-8 5 0 8 3 8 8zM12 11c0-4 3-7 8-7 0 5-3 7-8 7z"/></svg></span><span class="tx">Insuplat</span><button type="button" id="mcol">${icm('izq')}</button></div>
 <div class="nv">${h}</div>
 <div class="me"><div class="mop" hidden><button type="button" id="bclave">${icm('clave')}Cambiar clave</button><button type="button" data-inst hidden>${icm('exp')}Instalar la app</button><button type="button" id="bsalir">${icm('salir')}Salir</button></div>
 <button type="button" class="yo" aria-expanded="false" data-t="${esc(ME.nombre)}"><span class="avatar">${esc(ME.nombre.split(' ').slice(0,2).map(x=>x[0]).join(''))}</span><span class="tx quien"><b>${esc(ME.nombre)}</b><small>${esc(ROLES[ME.rol].replace(/ \(.*/,''))}</small></span><span class="fl">${icm('abajo')}</span></button>${CFG.modo!=='supabase'?'<p class="small tx">Versión de prueba: los datos se guardan solo en este navegador.</p>':''}</div>`;
 $('#bsalir').onclick=salir;$('#bclave').onclick=()=>{opcionesUsuario(false);cambiarClave(false)};botonInstalar();
 sd.querySelector('.yo').onclick=()=>opcionesUsuario(sd.querySelector('.mop').hidden);
 sd.querySelectorAll('.cab').forEach(b=>b.onclick=()=>{const x=b.parentElement;if(sd.classList.contains('min')&&!matchMedia('(max-width:900px)').matches){contraer(false);abreSeccion(x.dataset.s)}else abreSeccion(x.classList.contains('cer')?x.dataset.s:'');
  if(!x.classList.contains('cer'))x.scrollIntoView({block:'nearest'})});
 MENU.abierta='';const secs=sd.querySelectorAll('.sec');if(secs.length===1)abreSeccion(secs[0].dataset.s);
 $('#mcol').onclick=()=>contraer(!MENU.min);contraer(MENU.min,true);
 // contraído, el nombre de cada opción sale al pasar el mouse o enfocar con el teclado
 const tip=$('#mtip'),ver=e=>{const t=e.target.closest('[data-t]');if(!t||!sd.classList.contains('min')||matchMedia('(max-width:900px)').matches){tip.classList.remove('on');return}
  const r=t.getBoundingClientRect();tip.textContent=t.dataset.t;tip.style.left=sd.getBoundingClientRect().right+8+'px';tip.style.top=r.top+r.height/2+'px';tip.classList.add('on')};
 const quita=()=>tip.classList.remove('on');sd.onpointerover=ver;sd.onpointerleave=quita;sd.querySelectorAll('[data-t]').forEach(x=>{x.onfocus=e=>{if(x.matches(':focus-visible'))ver(e)};x.onblur=quita})}
// una sola sección abierta a la vez, para que la lista siempre sea corta
function abreSeccion(s){MENU.abierta=s;$('#side').querySelectorAll('.sec').forEach(x=>{const si=x.dataset.s===s;x.classList.toggle('cer',!si);x.querySelector('.cab').setAttribute('aria-expanded',si)})}
function opcionesUsuario(v){const m=$('#side').querySelector('.mop');if(!m)return;m.hidden=!v;$('#side').querySelector('.yo').setAttribute('aria-expanded',v)}
addEventListener('pointerdown',e=>{if(!e.target.closest('#side .me'))opcionesUsuario(false)});
addEventListener('keydown',e=>{if(e.key==='Escape')opcionesUsuario(false)});
function contraer(v,inicio){const sd=$('#side');MENU.min=v;sd.classList.toggle('min',v);const b=$('#mcol');b.dataset.t=v?'Abrir menú':'Contraer menú';b.title=v?'':'Contraer menú';b.setAttribute('aria-label',b.dataset.t);b.setAttribute('aria-expanded',!v);$('#mtip').classList.remove('on');
 if(inicio)return;LS.set('menu_min',v);setTimeout(()=>dispatchEvent(new Event('resize')),260)} // los gráficos se ajustan al nuevo ancho
// pendientes por revisar, siempre al día
function alDia(){const b=$('#side').querySelector('.bdg');if(!ME||!b)return;const n=(S.actividades||[]).filter(a=>a.estado==='Pendiente').length;b.textContent=n>99?'99+':n;b.title=n+' pendientes de revisar';b.hidden=!n}
new MutationObserver(()=>{clearTimeout(window._md);window._md=setTimeout(alDia,60)}).observe($('#main'),{childList:true,subtree:true});
function go(){const rs=rutas();let h=location.hash.slice(1);if(!rs.find(r=>r[0]===h))h=rs[0]?.[0];if(!h)return;menu(h);$('#side').classList.remove('open');
 const m=$('#main');m.dataset.mod=(h.split('-')[1]||'');m.dataset.finca=h.startsWith('platano')?'platano':h.startsWith('palma')?'palma':'';window.scrollTo(0,0);
 if(h==='panel')return vPanel(m);if(h==='inicio')return vInicio(m);if(h==='estadisticas')return vEst(m);if(h==='revision')return vRevision(m);if(h==='bancos')return vBancos(m);if(h==='proyecciones')return vProy(m);if(h==='usuarios')return vUsuarios(m);if(h==='catalogos')return vCatalogos(m);
 const [f,mod]=h.split('-');({act:vAct,pagos:vPagos,polin:vPolin,jenf:vJEnf,jres:vJRes,prod:vProdPalma,costos:vCostos,ctrl:vCtrl,compras:vCompras,inv:vInv,bodega:vBodega})[mod](m,f)}
addEventListener('hashchange',go);$('#mb').onclick=()=>{$('#side').classList.toggle('open')};
$('#main').addEventListener('click',()=>$('#side').classList.remove('open')); // en el celular, tocar fuera cierra el menú

/* ============ Subir Excel · Control de actividades diarias ============
   La asistente sube el Excel de la finca (es acumulado: siempre trae todo desde el principio), se compara con lo que ya hay
   en el sistema y solo entra lo que falta. Reglas:
   - Una fila que ya está no se vuelve a guardar, así que no se duplica ni descuenta el inventario otra vez.
   - Lo corregido en el sistema no se pisa: cada registro recuerda en «xl» lo que decía el Excel la última vez, y solo se propone
     un cambio si el Excel cambió desde entonces. Una celda vacía o en 0 nunca borra un dato del sistema.
   - Nada se borra. Todo se muestra antes de guardar con «Actualizar». */
const XL_INICIO='2026-11-30'; // lo anterior se vació del sistema al arrancar: no se vuelve a cargar
const XL_ENFUNDE=0.17;        // pago por cinta colocada; el Excel trae el enfunde sin pago
const XL_ORIGEN={palma:'Excel Golondrinas',platano:'Excel Quinindé'};
const xr=(v,n=4)=>{const p=10**n;return Math.round((typeof v==='number'?v:num(v))*p+1e-7)/p};
const xErr=m=>Object.assign(new Error(m),{xl:true});

/* --- lectura del archivo .xlsx (un zip con hojas XML) --- */
async function xlZip(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;
 for(let i=buf.byteLength-22;i>=0&&i>buf.byteLength-66000;i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw xErr('Ese archivo no es un Excel .xlsx. Ábralo en Excel y use «Guardar como» › «Libro de Excel (.xlsx)».');
 if(typeof DecompressionStream==='undefined')throw xErr('Este navegador es muy antiguo para leer el Excel. Actualícelo o use Chrome.');
 const dir=new Map(),td=new TextDecoder();let p=dv.getUint32(e+16,true);
 for(let n=dv.getUint16(e+10,true);n>0;n--){const nl=dv.getUint16(p+28,true);dir.set(td.decode(u8.subarray(p+46,p+46+nl)),{m:dv.getUint16(p+10,true),c:dv.getUint32(p+20,true),o:dv.getUint32(p+42,true)});p+=46+nl+dv.getUint16(p+30,true)+dv.getUint16(p+32,true)}
 return async n=>{const f=dir.get(n);if(!f)return null;const i=f.o+30+dv.getUint16(f.o+26,true)+dv.getUint16(f.o+28,true),b=u8.subarray(i,i+f.c);
  const t=f.m===0?td.decode(b):await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();return new DOMParser().parseFromString(t,'application/xml')}}
const xT=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
const xCol=r=>[...r.replace(/\d+/g,'')].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0);
const xTexto=n=>xT(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
const xFecha=v=>{if(typeof v==='number')return v>30000&&v<80000?new Date(Math.round((Math.floor(v)-25569)*864e5)).toISOString().slice(0,10):'';
 const m=/^\s*(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(v||'')||null;if(m&&+m[2]<=12&&+m[1]<=31)return m[3]+'-'+pad(m[2])+'-'+pad(m[1]);return /^\d{4}-\d\d-\d\d/.test(v||'')?v.slice(0,10):''};
// Devuelve las filas de la hoja de actividades: [{fila, fecha, sub, lote, …}] con los valores tal como están escritos.
async function xlLee(buf,f){const z=await xlZip(buf),wb=await z('xl/workbook.xml');if(!wb)throw xErr('Ese archivo no es un Excel de actividades (.xlsx).');
 const rel=new Map(xT(await z('xl/_rels/workbook.xml.rels'),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
 const ss=await z('xl/sharedStrings.xml'),S_=ss?xT(ss,'si').map(xTexto):[];const cual={palma:/golondrin|palma/i,platano:/quinind|pl[aá]tano/i};let otra='';
 for(const h of xT(wb,'sheet')){const id=[...h.attributes].find(a=>a.localName==='id'&&a.name!=='id')?.value,t=rel.get(id)||'';const x=await z(t[0]==='/'?t.slice(1):'xl/'+t);if(!x)continue;
  let H=null,tit=h.getAttribute('name')||'',ant=0;const out=[];
  for(const r of xT(x,'row')){const n=+r.getAttribute('r')||ant+1;ant=n;if(!H&&n>15)break;const v={};let k=0;
   for(const c of xT(r,'c')){const a=c.getAttribute('r');k=a?xCol(a):k+1;const ty=c.getAttribute('t'),w=xT(c,'v')[0]?.textContent;
    const val=ty==='inlineStr'?xTexto(c):w==null?null:ty==='s'?S_[+w]:ty==='str'||ty==='e'?w:ty==='b'?+w:+w;if(val!=null&&val!=='')v[k]=val}
   if(!H){const L=Object.entries(v).map(([k,t])=>[+k,normM(t)]),g=(q,i=0)=>L.filter(([,t])=>q.test(t))[i]?.[0];
    const c={fecha:g(/^fecha/),sub:g(/^finca/),lote:g(/^lote/),trabajador:g(/trabajador/),actividad:g(/^actividad/),jornal:g(/^jornal/),precio:g(/^precio/),bono:g(/^bono/),cant:g(/^cant/),rend:g(/^rendimiento/),cantMat:g(/^cant/,1),medida:g(/^medida/),material:g(/^material/),obs:g(/^observ/)};
    if(c.fecha&&c.trabajador&&c.actividad&&c.jornal&&c.precio&&c.material)H=c;else tit+=' '+Object.values(v).join(' ');continue}
   const o={fila:n};for(const q in H)if(H[q]!=null&&v[H[q]]!==undefined)o[q]=v[H[q]];out.push(o)}
  if(!H)continue;
  if(cual[f].test(tit))return out;otra=Object.keys(cual).find(q=>cual[q].test(tit))||otra||'?'}
 throw xErr(FINCAS[otra]?`Este Excel es de Finca ${FINCAS[otra].n}. Súbalo en el menú de Finca ${FINCAS[otra].n}.`:`No encontré la hoja «${f==='palma'?'GOLONDRINAS':'QUININDE'}» con las columnas Fecha, Lote, Nombre trabajador, Actividad, Jornal y Precio. Revise que sea el Excel de control de actividades.`)}

/* --- de fila del Excel a registro del sistema --- */
const xNada=v=>['','ninguno','s/n','sn'].includes(normM(v));
const xTxt=v=>String(v??'').replace(/\s+/g,' ').trim();
const xMedidaDe=m=>/\(kg\)/i.test(m)?'Kg':/\b(fda|funda)\b/i.test(m)?'Fda':/\(l\)|\blitro\b|\bl\b/i.test(m)?'Lt':/sacos?\b|25 ?kg/i.test(m)?'Sac':'Ninguno';
const xCorb=u=>/^(7\.5|4\.3)\./.test(u.actividad||'');
// En Plátano las cuadrillas repiten filas iguales y las cintas del embarque son un conteo: eso se guarda sin mover inventario.
const xDescuenta=(f,u)=>f==='palma'||esEnfunde(u)||xCorb(u)||(!/^(7\.1|5\.3)\./.test(u.actividad)&&matsDe(u).some(x=>num(x.cantMat)>0));
function xlUnidades(f,filas){const c=CAT(f),A=(S.actividades||[]).filter(a=>a.finca===f),av={incompletas:[],fechas:[],pago:[],nuevos:new Set(),lotes:[],kg:[],viejas:0};
 const canon=(...ls)=>{const m=new Map();ls.flat().forEach(x=>{const k=normM(x);if(k&&!m.has(k))m.set(k,x)});return v=>{v=xTxt(v);return m.get(normM(v))||v}};
 const cT=canon(c.trabajadores,A.map(a=>a.trabajador)),cA=canon(c.actividades,A.map(a=>a.actividad)),cM=canon(c.materiales),cR=canon(c.rendimientos),cMe=canon(c.medidas),cS=canon(c.subfincas);
 const conocidos=new Set([...c.trabajadores,...A.map(a=>a.trabajador)].map(normM)),hoy=today(),U=[];let ultima='';
 for(const r of filas){const t=xTxt(r.trabajador),ac=xTxt(r.actividad),algo=t||ac||num(r.jornal)||num(r.cant)||num(r.cantMat)||!xNada(r.obs)||!xNada(r.material);if(!algo||/^(sub)?total$/i.test(t||ac)||(!r.fecha&&/total/i.test(t+ac)))continue;const fecha=xFecha(r.fecha);
  if(!fecha){av.incompletas.push([r.fila,'sin fecha válida',xTxt([t,ac].join(' '))]);continue}
  if(fecha<XL_INICIO){if(ultima)av.fechas.push([r.fila,fecha,'es anterior a la de las filas de arriba']);else av.viejas++;continue}
  ultima=fecha;if(fecha>hoy){av.fechas.push([r.fila,fecha,'todavía no llega']);continue}
  if(!t||!ac){av.incompletas.push([r.fila,!t&&!ac?'sin trabajador ni actividad':!t?'sin trabajador':'sin actividad',fdate(fecha)+' '+xTxt([t,ac,xNada(r.obs)?'':r.obs].join(' '))]);continue}
  const u={fila:r.fila,filas:[r.fila],fecha,lote:xTxt(r.lote),trabajador:cT(t),actividad:cA(sinTipo(ac)),jornal:xr(r.jornal),precio:xr(r.precio,5),bono:xr(r.bono,2),cant:xr(r.cant),rend:xNada(r.rend)?'Ninguno':cR(r.rend),cantMat:xr(r.cantMat),
   material:xNada(r.material)?'Ninguno':cM(r.material),medida:'Ninguno',otrosMat:[],obs:xNada(r.obs)?'':xTxt(r.obs),notas:[]};
  const lm=/^(\d+)[ ,]?(20\d\d)$/.exec(u.lote);if(f==='platano'&&lm){u.lote=lm[1]+'.'+lm[2];u.notas.push('Lote corregido: el Excel decía '+xTxt(r.lote))}
  if(u.lote&&!c.lotes.includes(u.lote))av.lotes.push([r.fila,'Fila '+r.fila+': '+u.lote]);
  u.sub=xNada(r.sub)?(f==='palma'?c.subfincas[0]:c.subfincas.find(s=>s.endsWith(u.lote.slice(-4)))||'Finca 2025'):cS(r.sub);
  if(f==='palma'){if(sinMaterial(u.material))u.cantMat=0;else u.medida=xMedidaDe(u.material)}
  else{const me=normM(r.medida);if(/^(cc|ml|c\.c\.?)$/.test(me)||/\d\s*(cc|ml)\b/i.test(r.cantMat)){u.notas.push(nf(u.cantMat)+' CC del Excel pasado a litros');u.cantMat=xr(u.cantMat/1000);u.medida='Lt'}else u.medida=xNada(me)?'Ninguno':cMe(r.medida);
   if(u.medida==='Lt'&&u.cantMat>=100){u.notas.push('El Excel decía '+nf(u.cantMat)+' Lt; se tomó como CC y se pasó a litros');u.cantMat=xr(u.cantMat/1000)}
   if(/^4\.1\./.test(u.actividad)&&/^cinta/i.test(u.material)){u.notas.push('El Excel tenía la actividad 4.1');u.actividad=c.actividades.find(x=>/^7\.4\./.test(x))||u.actividad}
   if(/^7\.1\./.test(u.actividad)&&!u.cant&&u.cantMat){u.cant=u.cantMat;u.rend='Racimos';u.notas.push('Racimos tomados de la cantidad de cinta')}
   if(sinMaterial(u.material)&&!/^7\.1\./.test(u.actividad)){u.cantMat=0;u.medida='Ninguno'}}
  if(esTodo(u.trabajador)&&(u.jornal*u.precio||u.bono))av.pago.push(r.fila);
  if(f==='palma'&&/^cosecha/i.test(u.actividad)&&u.rend==='Kg'&&u.cant&&Math.abs(u.jornal*1000-u.cant)>1)av.kg.push([r.fila,`Fila ${r.fila}: dice ${nf(u.cant)} kg, pero se paga ${nf(u.jornal)} toneladas`]);
  if(!conocidos.has(normM(u.trabajador)))av.nuevos.add(u.trabajador);
  U.push(u)}
 // Filas iguales (misma fecha, lote, actividad y trabajador) que descuentan inventario se unen en un solo registro, con todos sus materiales.
 // Si en el sistema ese trabajo ya está ingresado varias veces (una por persona), no se unen: cada fila se compara con su registro.
 const m=new Map(),out=[],van=new Map();A.forEach(a=>{if(a.creadoPor!=='Histórico Excel'){const k=claveAct(a);van.set(k,(van.get(k)||0)+1)}});
 for(const u of U){let q=u;if(f==='platano'&&/^4\.1\./.test(u.actividad)&&/corbat/i.test(u.material))q={...u,actividad:c.actividades.find(x=>/^7\.4\./.test(x))||u.actividad};
  const k=claveAct({...q,finca:f}),d=xDescuenta(f,u)&&!(van.get(k)>1),y=d&&m.get(k);
  if(!y){out.push(u);if(d)m.set(k,u);continue}
  const tot=y.jornal*y.precio+u.jornal*u.precio;if(u.jornal&&u.precio!==y.precio&&y.jornal+u.jornal)y.precio=xr(tot/(y.jornal+u.jornal),5);
  y.jornal=xr(y.jornal+u.jornal);y.bono=xr(y.bono+u.bono,2);if(u.cant&&(!y.cant||y.rend===u.rend)){y.cant=xr(y.cant+u.cant);y.rend=u.rend}
  if(!sinMaterial(u.material)){if(sinMaterial(y.material))Object.assign(y,{material:u.material,cantMat:u.cantMat,medida:u.medida});else{const w=[y,...y.otrosMat].find(x=>normM(x.material)===normM(u.material)&&x.medida===u.medida);if(w)w.cantMat=xr(w.cantMat+u.cantMat);else y.otrosMat.push({material:u.material,cantMat:u.cantMat,medida:u.medida})}}
  if(u.obs&&!y.obs.includes(u.obs))y.obs=[y.obs,u.obs].filter(Boolean).join(' + ');y.notas.push(...u.notas);y.filas.push(u.fila)}
 out.forEach(u=>{u.notas=uniq(u.notas);u.xl=xVal(u)});return {U:out,av}}

/* --- comparación con el sistema --- */
const XC={fecha:'Fecha',lote:'Lote',trabajador:'Trabajador',actividad:'Actividad',jornal:'Jornal',precio:'Precio',bono:'Bono',cant:'Cantidad',mat:'Material',obs:'Observaciones'};
const xMed=m=>{const k=normM(m);return ['','ninguno','unidad','fda','funda'].includes(k)?'':k};
const xVal=a=>({fecha:a.fecha||'',lote:String(a.lote||''),trabajador:normM(a.trabajador),actividad:normM(a.actividad),jornal:xr(a.jornal),precio:xr(a.precio,5),bono:xr(a.bono,2),cant:num(a.cant)?xr(a.cant)+' '+(xNada(a.rend)?'':normM(a.rend)):'',
 mat:matsDe(a).filter(x=>num(x.cantMat)).map(x=>normM(x.material)+' '+xr(x.cantMat,2)+xMed(x.medida)).sort().join(' + '),obs:xNada(a.obs)?'':normM(a.obs)});
const xIgual=(k,a,b)=>k==='cant'?a===b||(!!a&&!!b&&parseFloat(a)===parseFloat(b)&&(a.endsWith(' ')||b.endsWith(' '))):k==='precio'?Math.abs(a-b)<.0006:k==='jornal'||k==='bono'?Math.abs(a-b)<.006:a===b;
const xMismo=(a,b)=>Object.keys(XC).every(k=>xIgual(k,a[k]??'',b[k]??''));
// Qué cambió en el Excel respecto a lo guardado. v: valores del registro; b: lo que decía el Excel la última vez (si se sabe).
function xDif(u,r){const v=xVal(r),b=r.xl,d=[];let auto=true;for(const k in XC){const n=u.xl[k];if(xIgual(k,n,v[k]))continue;if(b){if(xIgual(k,n,b[k]))continue;if(!xIgual(k,v[k],b[k])&&v[k])auto=false}else{if(!n)continue;if(v[k]||['cant','mat'].includes(k))auto=false}d.push(k)}
 return {k:d,auto:auto&&d.length>0}}
const xFilaDe=(f,r)=>{const n=parseInt(r.filaExcel);return n?n+(f==='palma'?4:0):0}; // en Palma se guardó el N° de la primera columna (fila − 4)
function xlCompara(f,U){const R=(S.actividades||[]).filter(a=>a.finca===f&&a.fecha>=XL_INICIO).map(r=>({r,v:xVal(r),u:null})),pares=new Map();
 const une=(u,x)=>{x.u=u;pares.set(u,x.r)},libres=()=>U.filter(u=>!pares.has(u)),K=v=>[v.fecha,v.lote,v.actividad,v.trabajador].join('|');
 const paso=(clU,clR,ok)=>{const m=new Map();R.forEach(x=>{if(x.u)return;const k=clR(x);if(k){if(!m.has(k))m.set(k,[]);m.get(k).push(x)}});
  libres().sort((a,b)=>xDescuenta(f,b)-xDescuenta(f,a)).forEach(u=>{const L=(m.get(clU(u))||[]).filter(x=>!x.u&&(!ok||ok(u,x)));if(!L.length)return;
   const pt=x=>xDif(u,x.r).k.length*2+(xDescuenta(f,u)===(x.r.creadoPor==='Histórico Excel')?1:0)+(xFilaDe(f,x.r)===u.fila?0:.5);une(u,L.map(x=>[pt(x),x]).sort((a,b)=>a[0]-b[0])[0][1])})};
 paso(u=>K(u.xl),x=>x.r.xl&&K(x.r.xl),(u,x)=>xMismo(u.xl,x.r.xl));                   // el Excel dice lo mismo que la última vez
 paso(u=>K(u.xl),x=>K(x.v),(u,x)=>!xDif(u,x.r).k.length);                           // el registro es igual a la fila
 paso(u=>K(u.xl),x=>K(x.v));                                                        // misma fecha, lote, actividad y trabajador
 paso(u=>K(u.xl),x=>x.r.xl&&K(x.r.xl));                                             // lo mismo, si en el sistema se cambió uno de esos datos
 paso(u=>u.fila,x=>xFilaDe(f,x.r),(u,x)=>{const a=u.xl,b=x.v,t=a.trabajador===b.trabajador,c=a.actividad===b.actividad;return a.fecha===b.fecha?t||c:t&&c&&a.jornal===b.jornal&&a.cant===b.cant}); // misma fila del Excel con un dato corregido
 paso(u=>[u.fecha,u.xl.trabajador,u.xl.actividad].join('|'),x=>[x.v.fecha,x.v.trabajador,x.v.actividad].join('|'),(u,x)=>!!((u.xl.cant&&u.xl.cant===x.v.cant)||(u.xl.mat&&u.xl.mat===x.v.mat))); // cambió el lote
 const nuevos=libres(),cambios=[],iguales=[];pares.forEach((r,u)=>{const d=xDif(u,r);d.k.length?cambios.push({u,r,...d}):iguales.push(u)});
 const fs=new Set(nuevos.map(u=>u.fecha)),sueltos=R.filter(x=>!x.u&&fs.has(x.r.fecha)).map(x=>x.r);
 const ult=xUltima(f);nuevos.sort((a,b)=>(b.fecha>ult)-(a.fecha>ult)||a.fecha.localeCompare(b.fecha)||a.fila-b.fila); // primero lo posterior a la última fecha ingresada
 return {nuevos,cambios,iguales,sueltos}}
// Registro que se guarda a partir de una fila nueva.
function xlRegistro(f,u,pEnf,arch){const n=[...u.notas];let {jornal,precio}=u;const cintas=sum(cintasDe(u),x=>x.cantMat);
 if(xEnfSinPago(f,u)&&pEnf>0){jornal=cintas;precio=pEnf;n.push('Enfunde sin pago en el Excel: se puso $ '+String(pEnf).replace('.',',')+' por cinta')}
 const total=r2(jornal*precio+u.bono),falta=!esTodo(u.trabajador)&&!total&&!xCorb(u);if(falta)n.push(XL_FALTA);
 const o={finca:f,fecha:u.fecha,sub:u.sub,lote:u.lote,trabajador:u.trabajador,actividad:u.actividad,jornal,precio,bono:u.bono,total,cant:u.cant,rend:u.rend,cantMat:u.cantMat,medida:u.medida,material:u.material,otrosMat:u.otrosMat,obs:u.obs,
  estado:falta?'Observado':'Revisado',nota:n.join('. '),filaExcel:u.filas.map(x=>f==='palma'?x-4:x).join(','),creadoPor:xDescuenta(f,u)?XL_ORIGEN[f]:'Histórico Excel',subidoPor:ME.nombre,archivo:arch,xl:u.xl};
 return conConsumo(o,o.creadoPor==='Histórico Excel'?o:undefined)}
const XL_FALTA='Falta el pago en el Excel';
const xEnfSinPago=(f,u)=>f==='platano'&&esEnfunde(u)&&!esTodo(u.trabajador)&&!(u.jornal*u.precio)&&!u.bono&&sum(cintasDe(u),x=>x.cantMat)>0;
// Cambio aceptado sobre un registro que ya existe: solo los datos que cambiaron en el Excel.
function xlParche(u,r,ks){const p={xl:u.xl};ks.forEach(k=>{if(k==='cant')Object.assign(p,{cant:u.cant,rend:u.rend});else if(k==='mat')Object.assign(p,{material:u.material,cantMat:u.cantMat,medida:u.medida,otrosMat:u.otrosMat});else p[k]=u[k]});
 const n={...r,...p};p.total=r2(num(n.jornal)*num(n.precio)+num(n.bono));if(p.total&&String(r.nota||'').includes(XL_FALTA)){p.nota=r.nota.replace(XL_FALTA,'').replace(/(^|\. )$/,'').trim();if(r.estado==='Observado')p.estado='Revisado'}
 return {...p,consumos:conConsumo(n,r).consumos}}
const xVer=(o,k)=>k==='fecha'?fdate(o.fecha):k==='cant'?(num(o.cant)?nf(o.cant)+' '+(xNada(o.rend)?'':o.rend):'vacío'):k==='mat'?matTxt(o)||'ninguno':k==='precio'||k==='bono'?precio4(o[k]):k==='jornal'?nf(o[k],4):k==='actividad'?nomAct(o[k]):String(o[k]||'vacío');

/* --- fechas: lo último ingresado, hasta dónde llega el Excel y hoy --- */
const xUltima=f=>(S.actividades||[]).reduce((m,a)=>a.finca===f&&a.fecha>m&&a.fecha<=today()?a.fecha:m,'');
const xMas=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const xDia=s=>diaDe(s)+' '+fdate(s);
// Días de trabajo (sin domingos) desde la última fecha ingresada hasta ayer que el Excel no trae.
function xFaltan(ult,U){const hay=new Set(U.map(u=>u.fecha)),o=[];if(ult)for(let d=xMas(ult,1);d<today()&&o.length<60;d=xMas(d,1))if(pd(d).getDay()&&!hay.has(d))o.push(d);return o}
function xFechas(ult,exc,U){const F=xFaltan(ult,U);return `<div class="xl-fe"><span>Última fecha ingresada en el sistema<b>${ult?xDia(ult):'ninguna'}</b></span><span>El Excel llega hasta<b>${exc?xDia(exc):'—'}</b></span><span>Hoy es<b>${xDia(today())}</b></span></div>${exc&&ult&&exc<=ult?'<p class="note">Este Excel no trae días posteriores a la última fecha ingresada. Revise si es el más reciente.</p>':''}${F.length?`<p class="note">El Excel no trae actividades de: <b>${F.map(xDia).join(', ')}</b>. Si esos días se trabajó, complételos en el Excel y vuelva a subirlo.</p>`:''}`}

/* --- ventana --- */
function subirExcel(f,re){const ult=xUltima(f);
 modal('Subir Excel · '+FINCAS[f].n,`<p class="note">Suba el Excel de control de actividades de <b>Finca ${esc(FINCAS[f].n)}</b> completo, como lo lleva siempre. El sistema lo compara con lo que ya tiene y le muestra lo que falta. Nada se guarda hasta que pulse <b>Actualizar</b>.</p>${ult?`<p>Última fecha ingresada: <b>${xDia(ult)}</b>. Hoy es ${xDia(today())}.</p>`:''}
 <label class="xl-f">Archivo de Excel (.xlsx)<input type="file" id="xf" accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><div id="xo" aria-live="polite"></div>`,[]);
 $('#xf').onchange=async e=>{const a=e.target.files[0],o=$('#xo');if(!a)return;e.target.disabled=true;o.innerHTML='<p class="mute">Leyendo el Excel y comparando con el sistema…</p>';
  try{const filas=await xlLee(await a.arrayBuffer(),f);await xlTrae();if(o.isConnected)xlMuestra(f,re,filas,a.name)}
  catch(x){console.error(x);if(o.isConnected){o.innerHTML=`<p class="err" role="alert">${esc(x.xl?x.message:x.red?'Sin internet. Para subir el Excel hace falta conexión.':x.ses?'Su sesión venció. Cierre esta ventana y pulse «Escribir clave».':'No se pudo leer el Excel: '+x.message)}</p>`;e.target.disabled=false;e.target.value=''}}}}
// Siempre se compara con lo último de la base: si no se pudo traer, no se sigue.
async function xlTrae(){if(CFG.modo!=='supabase')return;if(RED.vencida)throw errSes();if(COLA.mia().length)throw xErr('En este equipo hay registros sin enviar. Espere a que se envíen y vuelva a subir el Excel.');RED.off=false;await Promise.all(['actividades','productos','movs','catalogos'].map(t=>DB.load(t,30000)))}
const xFirma=c=>JSON.stringify([c.nuevos.map(u=>u.fila),c.cambios.map(x=>[x.u.fila,x.r.id,x.k])]);
function xlMuestra(f,re,filas,arch,aviso=''){const {U,av}=xlUnidades(f,filas),C=xlCompara(f,U),{nuevos,cambios,iguales,sueltos}=C,enf=nuevos.filter(u=>xEnfSinPago(f,u));
 const en=new Set([...nuevos,...cambios.map(x=>x.u)].flatMap(u=>u.filas)),de=L=>L.filter(x=>en.has(x[0])).map(x=>x[1]),pag=av.pago.filter(n=>en.has(n)),kgs=de(av.kg),lot=de(av.lotes); // solo se avisa de lo que se va a cargar o cambiar
 const lee=()=>num($('#xp')?.value||XL_ENFUNDE),fr=u=>'fila '+u.filas.join(', '),lista=(t,L,ab)=>L.length?`<details class="xl-d" ${ab?'open':''}><summary>${t}</summary><ul>${L.map(x=>`<li>${x}</li>`).join('')}</ul></details>`:'';
 const exc=U.reduce((m,u)=>u.fecha>m?u.fecha:m,''),ult=xUltima(f),kp=(n,t,c='')=>`<div class="card kpi ${c}"><b>${nf(n,0)}</b><span>${t}</span></div>`;
 const body=`${aviso?`<p class="note">${esc(aviso)}</p>`:''}<p class="mute" style="margin-top:0">${esc(arch)}</p>${xFechas(ult,exc,U)}
 <div class="grid xl-k">${kp(nuevos.length,nuevos.length===1?'registro nuevo':'registros nuevos')}${kp(iguales.length,'ya estaban, no se tocan')}${kp(cambios.length,cambios.length===1?'es distinto':'son distintos')}</div>
 ${enf.length?`<label class="xl-p">Pago del enfunde por cinta ($)<input id="xp" type="number" step="0.01" min="0" value="${XL_ENFUNDE}"></label><p class="small mute">El Excel trae ${plural(enf.length,'enfunde','enfundes')} sin pago; se paga este valor por cada cinta colocada.</p>`:''}
 ${nuevos.length?`<h3>Registros nuevos</h3><p class="small mute">Se guardan los marcados. Quite la marca de los que no quiera cargar.</p><div class="tw xl-t"><table><thead><tr><th><input type="checkbox" id="xall" checked aria-label="Marcar todos"></th><th>Fila</th><th>Fecha</th><th>Lote</th><th>Trabajador</th><th>Actividad</th><th class="n">Jornal</th><th class="n">Precio</th><th class="n">Total</th><th>Cantidad</th><th>Material</th><th>Observaciones</th></tr></thead><tbody id="xn"></tbody><tfoot id="xt"></tfoot></table></div>`:''}
 ${cambios.length?`<h3>El Excel y el sistema dicen algo distinto</h3><p class="small mute">Marque los que deben quedar como en el Excel. Los que deje sin marcar se quedan como están en el sistema y no se le vuelve a preguntar.</p><div class="xl-c">${cambios.map((x,i)=>`<label><input type="checkbox" data-c="${i}" ${x.auto?'checked':''}><span><b>${fdate(x.r.fecha)} · ${esc(x.r.trabajador)}</b> · ${esc(nomAct(x.r.actividad))}${x.r.lote?' · Lote '+esc(x.r.lote):''} <span class="small mute">(${fr(x.u)})</span>${x.k.map(k=>`<br>${XC[k]}: en el sistema <b>${esc(xVer(x.r,k))}</b>, en el Excel <b>${esc(xVer(x.u,k))}</b>`).join('')}${x.r.nota?`<br><span class="small mute">Nota: ${esc(x.r.nota)}</span>`:''}${x.r.costoId&&x.k.some(k=>['jornal','precio','bono'].includes(k))?'<br><span class="small neg">Este pago ya pasó a la Matriz de costo: si lo cambia, corríjalo también allí.</span>':''}</span></label>`).join('')}</div>`:''}
 ${nuevos.length||cambios.length?'':'<p class="note">El sistema ya tiene todo lo que trae este Excel. No hay nada que actualizar.</p>'}
 <div id="xs" class="stk"></div>
 ${lista('Revise: ya hay registros de esos días que no están en el Excel ('+sueltos.length+')',sueltos.map(r=>`${fdate(r.fecha)} · ${esc(r.trabajador)} · ${esc(nomAct(r.actividad))}${r.lote?' · Lote '+esc(r.lote):''} · ${money(r.total)} (registró ${esc(r.creadoPor||'')})`),true)}
 ${lista('Nombres que el sistema no conoce ('+av.nuevos.size+'): revise que estén bien escritos',[...av.nuevos].map(esc),true)}
 ${lista('Lotes que no están en la lista ('+lot.length+')',lot.map(esc),true)}
 ${lista('Cosechas donde los kilos no calzan con el pago ('+kgs.length+')',kgs.map(esc),true)}
 ${lista('Filas de «Todo el personal» con pago ('+pag.length+')',pag.map(n=>'Fila '+n),true)}
 ${lista('Fechas que no se cargan ('+av.fechas.length+')',av.fechas.map(([n,d,t])=>`Fila ${n}: ${fdate(d)} ${t}`),true)}
 ${lista('Filas incompletas, no se cargan ('+av.incompletas.length+')',av.incompletas.map(([n,t,d])=>`Fila ${n}: ${t}${d?' · '+esc(d):''}`))}`;
 const quita=new Set();const marcados=()=>nuevos.filter(u=>!quita.has(u));
 const B=[{l:'Elegir otro archivo',c:'ghost',f:()=>{subirExcel(f,re);return false}}];
 if(nuevos.length||cambios.length)B.push({l:'Actualizar',c:f==='palma'?'pri':'pl',f:async()=>{const p=lee(),sel=new Set($$('[data-c]:checked').map(e=>+e.dataset.c)),N=marcados();
  try{await xlTrae()}catch(x){if(x.xl){toast(x.message);return false}throw x}
  const C2=xlCompara(f,xlUnidades(f,filas).U);if(xFirma(C2)!==xFirma(C)){xlMuestra(f,re,filas,arch,'Alguien registró actividades mientras usted revisaba. Esta es la comparación al día: revise y pulse Actualizar otra vez.');return false}
  const ya=new Set(S.actividades.map(a=>a.id)),ids=await xlIds(f,N,ya),rows=N.map((u,i)=>({...xlRegistro(f,u,p,arch),id:ids[i]}));
  if(rows.length)await DB.addMany('actividades',rows);let n=0;
  for(const [i,x] of cambios.entries()){const r=S.actividades.find(a=>a.id===x.r.id);if(!r)continue;await DB.upd('actividades',r.id,sel.has(i)?xlParche(x.u,r,x.k):{xl:x.u.xl});if(sel.has(i))n++}
  await traerStock();re();toast([rows.length?plural(rows.length,'registro nuevo','registros nuevos'):'',n?plural(n,'registro corregido','registros corregidos'):''].filter(Boolean).join(' · ')||'Listo, sin cambios en los registros')}});
 modal('Subir Excel · '+FINCAS[f].n,body,B);
 if(nuevos.length){const p0=()=>{const p=lee();$('#xn').innerHTML=nuevos.map((u,i)=>{const r=xlRegistro(f,u,p,arch),g=u.fecha>ult,cab=!i||g!==(nuevos[i-1].fecha>ult)?`<tr class="xl-g"><td colspan="12">${g?(ult?'Días nuevos, después del '+fdate(ult):'Todos los días'):'Faltaban en días ya ingresados, hasta el '+fdate(ult)}: ${nuevos.filter(x=>(x.fecha>ult)===g).length}</td></tr>`:'';return cab+`<tr class="${quita.has(u)?'xl-no':''}"><td><input type="checkbox" data-n="${i}" ${quita.has(u)?'':'checked'} aria-label="Cargar fila ${u.fila}"></td><td>${u.filas.join(', ')}</td><td>${fdate(u.fecha)}</td><td>${esc(u.lote)}</td><td>${esc(u.trabajador)}</td><td>${esc(nomAct(u.actividad))}</td><td class="n">${nf(r.jornal)}</td><td class="n">${precio4(r.precio)}</td><td class="n">${money(r.total)}</td><td>${num(u.cant)?nf(u.cant)+' '+esc(xNada(u.rend)?'':u.rend):''}</td><td>${esc(matTxt(u))}</td><td>${esc(u.obs)}${r.nota?`<div class="small mute">${esc(r.nota)}</div>`:''}</td></tr>`}).join('');pie()};
  const pie=()=>{const p=lee(),R=marcados().map(u=>xlRegistro(f,u,p,arch));$('#xt').innerHTML=`<tr><td></td><td colspan="7">${plural(R.length,'registro','registros')} por guardar</td><td class="n">${money(sum(R,r=>r.total))}</td><td colspan="3"></td></tr>`;const a=$('#xall');a.checked=!quita.size;a.indeterminate=!!quita.size&&quita.size<nuevos.length;
   $('#xs').innerHTML=avisoStock(f,R.filter(r=>r.creadoPor!=='Histórico Excel'))};
  $('#xn').onchange=e=>{const i=e.target.dataset.n;if(i===undefined)return;const u=nuevos[i];e.target.checked?quita.delete(u):quita.add(u);e.target.closest('tr').classList.toggle('xl-no',!e.target.checked);pie()};
  $('#xall').onchange=e=>{const v=e.target.checked;nuevos.forEach(u=>v?quita.delete(u):quita.add(u));p0()};if($('#xp'))$('#xp').oninput=p0;p0()}}
// El id sale del contenido de la fila: si dos equipos suben lo mismo a la vez, la base rechaza el segundo envío en vez de duplicar.
async function xlIds(f,N,ya){const v=new Map(),out=[];for(const u of N){const k=JSON.stringify(u.xl),h=(await sha(f+k)).slice(0,24);let n=v.get(h)||0,id;do id='xl-'+f+'-'+h+(n?'-'+n:'');while(ya.has(id)&&++n);v.set(h,n+1);out.push(id)}return out}

/* ============ sesión ============ */
let ENTRANDO=false;
async function entrar(e){e.preventDefault();if(ENTRANDO)return;const ced=$('#lc').value.trim(),cl=$('#lp').value;$('#lerr').textContent='';
 const lb=$('#lbtn');ENTRANDO=true;lb.disabled=true;lb.textContent='Ingresando…';
 try{if(CFG.modo==='supabase'){if(!await SB.login(ced,cl)){$('#lerr').textContent=SB.aviso;return}
   if(SB.cambiar&&!await claveObligatoria(cl)){SB.rpc('salir').catch(()=>{});SES.del();SB.tok=null;$('#lerr').textContent='Para entrar debe crear su clave personal.';return}
   await cargarTodo();ME=S.usuarios.find(u=>u.cedula===ced)}
 else{await cargarTodo();const u=S.usuarios.find(u=>u.cedula===ced);if(!u||u.clave!==await hashClave(ced,cl)){$('#lerr').textContent='Usuario o clave incorrecta.';return}ME=u}
 if(!ME||ME.activo===false){$('#lerr').textContent='Usuario inactivo. Consulte con la asistente de producción.';ME=null;return}
 if(CFG.modo!=='supabase')SES.set({id:ME.id});iniciar()}catch(err){console.error(err);$('#lerr').textContent=err.red?'Sin internet no se puede comprobar la clave.'+(await FOTO.lee(SES.get()?.ced)?' Si ya había ingresado en este equipo, recargue la página para seguir registrando.':' Intente de nuevo cuando tenga señal.'):'No se pudo conectar: '+err.message}
 finally{ENTRANDO=false;lb.disabled=false;lb.textContent='Ingresar'}}
async function cargarTodo(ms){await Promise.all([...TABLAS.map(t=>DB.load(t,ms)),cargaCP(ms)])} // todas las tablas a la vez (antes una tras otra)
function iniciar(){Object.assign(RED,{off:false,vencida:false,soloAct:false,repintar:false});listo();$('#login').hidden=true;$('#app').hidden=false;$('#lp').value='';verClave(false);if(ME.cambiarClave)cambiarClave(true);go()}
function listo(){if(CFG.modo==='supabase'){superponer();FOTO.guarda()}pintaRed();setTimeout(sincronizar)}
function verClave(v){$('#lp').type=v?'text':'password';const b=$('#lver');b.setAttribute('aria-pressed',v);b.querySelector('span').textContent=v?'Ocultar contraseña':'Ver contraseña'}
function salir(){const n=COLA.mia().length;if(!n&&!RED.off)return cierraSesion();
 confirmar((n?`Tiene ${plural(n,'registro','registros')} sin enviar. No se pierden: quedan en este equipo y se envían cuando usted vuelva a ingresar aquí con internet. `:'')+(RED.off?'Ahora no hay internet: si sale, no podrá volver a ingresar hasta que haya señal. ':'')+'¿Salir de todos modos?',cierraSesion)}
function cierraSesion(){if(CFG.modo==='supabase'&&SB.tok)SB.rpc('salir').catch(()=>{});SES.del();ME=null;SB.tok=null;FOTO.borra();pintaRed();avisoIngreso();verClave(false);$('#side').dataset.k='';$('#app').hidden=true;$('#login').hidden=false;history.replaceState(null,'',location.pathname)}
// Con clave temporal la base no entrega datos: primero hay que crear la clave personal. Devuelve false si la persona cierra la ventana.
function claveObligatoria(temporal){return new Promise(fin=>{let hecho=false;
 modal('Cree su clave personal','<p class="note">Ingresó con una clave temporal. Cree una clave que solo usted conozca, de al menos 6 caracteres, para poder entrar.</p><div class="fgrid"><label>Nueva clave<input type="password" id="c1" autocomplete="new-password"></label><label>Repetir clave<input type="password" id="c2" autocomplete="new-password"></label></div>',[{l:'Guardar clave',c:'pri',f:async()=>{const a=$('#c1').value,b=$('#c2').value;
  if(a.length<6||a!==b||a===temporal){toast(a!==b?'Las claves no coinciden':a===temporal?'Debe ser distinta de la clave temporal':'Mínimo 6 caracteres');return false}
  if(await SB.rpc('cambiar_clave',{p_actual:temporal,p_nueva:a})!==true){toast('No se pudo cambiar la clave');return false}hecho=true;toast('Clave creada')}}]);
 dlg.addEventListener('close',()=>fin(hecho),{once:true});$('#c1').focus()})}
function cambiarClave(oblig){modal(oblig?'Cree su clave personal':'Cambiar clave',`${oblig?'<p class="note">Es su primer ingreso con la clave temporal. Cree una clave personal de al menos 6 caracteres.</p>':''}<div class="fgrid">${CFG.modo==='supabase'?`<label class="wf">Clave actual${oblig?' (la temporal)':''}<input type="password" id="c0" autocomplete="current-password"></label>`:''}<label>Nueva clave<input type="password" id="c1" autocomplete="new-password"></label><label>Repetir clave<input type="password" id="c2" autocomplete="new-password"></label></div>`,[{l:'Guardar clave',c:'pri',f:async()=>{const a=$('#c1').value,b=$('#c2').value;if(a.length<6||a!==b){toast(a!==b?'Las claves no coinciden':'Mínimo 6 caracteres');return false}
 if(CFG.modo==='supabase'){let ok=false;try{ok=await SB.rpc('cambiar_clave',{p_actual:$('#c0').value,p_nueva:a})}catch(e){}if(ok!==true){toast('Clave actual incorrecta o no se pudo cambiar');return false}ME.cambiarClave=false}
 else await DB.upd('usuarios',ME.id,{clave:await hashClave(ME.cedula,a),cambiarClave:false});toast('Clave actualizada')}}])}

/* ============ PANEL GENERAL ============ */
const PAN={mes:today().slice(0,7)};
function vInicio(m){ORIG=[];const mes=PAN.mes;const meses=uniq([today().slice(0,7),...S.actividades.map(a=>a.fecha?.slice(0,7)),...S.prod_palma.map(a=>a.fecha?.slice(0,7))]).sort().reverse();
 const enMes=r=>(r.fecha||'').startsWith(mes);
 const per=mesLargo(mes);
 const card=(f)=>{const A=S.actividades.filter(a=>a.finca===f&&enMes(a)),C=S.costos.filter(c=>c.finca===f&&enMes(c));const Fn=FINCAS[f].n;
  let prod='',vent=0;if(f==='palma'){const P=S.prod_palma.filter(enMes),V=S.prod_palma.filter(p=>(p.fechaVenta||'').startsWith(mes)).map(p=>({...p,cobrar:pp(p).cobrar}));
   prod=kpiO('prod',nf(sum(P,p=>p.kg)/1000)+' t',`Fruta producida · ${nf(sum(P,p=>p.racimos),0)} racimos`,()=>({mod:'Reporte de producción y venta Palma',ruta:'palma-prod',per,calc:'Suma de Kg ÷ 1000 y suma de racimos de los registros con fecha de producción en el mes.',cols:OC.prod,rows:[...P].sort(porFecha)}));vent=sum(V,p=>p.cobrar);
   var ventO=()=>({mod:'Reporte de producción y venta Palma › Resumen venta',ruta:'palma-prod',antes:()=>{TAB.prodpalma='rv'},per,calc:'Suma del neto a cobrar (toneladas × precio menos 1 % de retención) de las facturas con fecha de venta en el mes.',cols:OC.vent,rows:[...V].sort((a,b)=>(a.fechaVenta||'').localeCompare(b.fechaVenta||''))})}
  else{const P=S.cosecha.filter(enMes),V=S.ventas_pl.filter(enMes);prod=kpiO('jenf',nf(sum(P,cosTot('cajas')),0),`Cajas cosechadas · ${nf(sum(P,cosTot('rac')),0)} racimos`,()=>({mod:'Matriz de costo de producción Plátano › Cosecha',ruta:'platano-costos',per,calc:'Suma de cajas y racimos de los registros de cosecha del mes.',cols:[{k:'fecha',l:'Fecha',f:fdate},{k:'lote',l:'Lote'},{k:'racimos',l:'Racimos',n:1,s:1,f:v=>nf(v,0)},{k:'cajas',l:'Cajas',n:1,s:1,f:v=>nf(v,0)}],rows:[...P].sort(porFecha)}));vent=sum(V,v=>ventaTot(v));
   var ventO=()=>({mod:'Matriz de costo de producción Plátano › Ventas',ruta:'platano-costos',per,calc:'Suma del total neto (cajas × precio menos retención y gastos) de las ventas del mes.',cols:[{k:'fecha',l:'Fecha',f:fdate},{k:'cliente',l:'Cliente'},{k:'cajas',l:'Cajas',n:1,s:1,f:v=>nf(v,0)},{k:'precio',l:'Precio',n:1,f:money},{l:'Neto',n:1,s:1,v:r=>ventaTot(r),f:money}],rows:[...V].sort(porFecha)})}
  const pend=S.actividades.filter(a=>a.finca===f&&a.estado==='Pendiente').length;
  const top=pivot(A.filter(a=>a.total>0),a=>a.actividad,{t:a=>a.total}).sort((a,b)=>b.t-a.t).slice(0,6).map(x=>({l:nomAct(x.k),v:x.t,f:money}));
  const k6=[];{let [y,mm]=mes.split('-').map(Number);for(let i=0;i<6;i++){k6.unshift(y+'-'+String(mm).padStart(2,'0'));if(--mm<1){mm=12;y--}}}
  const serie=k6.map(k=>({k,v:sum(S.actividades.filter(a=>a.finca===f&&(a.fecha||'').startsWith(k)),a=>a.total)}));
  return `<div class="card fcard f-${f}"><div class="row" style="justify-content:space-between"><span class="tag ${FINCAS[f].cls}"><span class="dot ${FINCAS[f].dot}"></span>Finca ${FINCAS[f].n} · ${FINCAS[f].lugar}</span>${pend&&esAsis()?`<a href="#revision" class="st s-Pendiente">${pend} actividades por revisar</a>`:''}</div>
  <div class="grid g4 kpis" style="margin:14px 0">${kpiO('pagos',money(sum(A,a=>a.total)),`Mano de obra · ${nf(sum(A,a=>a.jornal))} jornales`,()=>({mod:'Control de actividades diarias',ruta:f+'-act',per,calc:`Suma de las columnas Total y Jornal de las actividades de ${Fn} con fecha en el mes.`,cols:OC.act,rows:[...A].sort(porFecha)}))}${prod}${kpiO('jres',money(vent),'Ventas netas del mes',ventO)}${kpiO('costos',money(sum(C,c=>c.total)),'Costos registrados',()=>({mod:'Matriz de costo de producción '+Fn,ruta:f+'-costos',per,calc:`Suma de la columna Total de los costos de ${Fn} con fecha en el mes.`,cols:OC.cost,rows:[...C].sort(porFecha)}))}</div>
  <div class="dash2"><div><h3>Mano de obra por actividad</h3>${barras(top,f==='platano'?'y':'')}</div><div><h3>Mano de obra · últimos 6 meses</h3>${columnas(serie,mes)}</div></div></div>`};
 m.innerHTML=`<div class="head"><div><h1>Panel general</h1><p class="mute" style="margin:0">Bienvenido(a), ${esc(ME.nombre.split(' ')[0])}. Resumen del mes por finca.</p></div><label style="width:200px">Mes<select id="pmes">${meses.map(x=>`<option value="${x}" ${x===mes?'selected':''}>${MESES[+x.slice(5)-1]} ${x.slice(0,4)}</option>`).join('')}</select></label></div>
 ${CFG.modo!=='supabase'?'<div class="note">Versión de prueba: lo que se registre aquí queda guardado solo en este navegador. Al conectar la base de datos compartida, todos los usuarios verán la misma información.</div>':''}
 <div class="grid">${['palma','platano'].filter(f=>can('act',f,false)||can('prod',f,false)).map(card).join('')}</div>
 ${esAsis()?`<div class="card" style="margin-top:12px"><h2>Últimos registros de los responsables de campo</h2><div id="ult"></div></div>`:''}`;
 if(esAsis()&&window.NAVIDAD)NAVIDAD.panel(m); // tema de temporada (navidad.js)
 $('#pmes').onchange=e=>{PAN.mes=e.target.value;vInicio(m)};bindOrig(m);
 if(esAsis()){const U=S.actividades.filter(a=>a.creadoPor!=='Histórico Excel').sort((a,b)=>(b.creadoEn||'').localeCompare(a.creadoEn||'')).slice(0,12);
  $('#ult').innerHTML=U.length?tabla(colsAct(true),U,{foot:false,click:1}):'<p class="mute">Aún no hay registros nuevos. Aquí aparecerán las actividades que ingresen Ramiro Sánchez y Leonardo Freire.</p>';bindTabla($('#ult'),id=>formAct(S.actividades.find(a=>a.id===id).finca,id,()=>vInicio(m)),()=>{})}}

/* ============ ESTADÍSTICAS (gráficos propios en SVG, sin librerías) ============ */
const EST={tab:'',sem:12,meses:12,plazo:+(localStorage.getItem('insuplat_plazo')||8),fin:'ambas',desde:'',hasta:'',med:'total'};
const lnum=l=>String(l||'').replace(/^Lote\s*/i,'').trim();
const niceStep=v=>{if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p};
const fAx=v=>Math.abs(v)>=10000?nf(v/1000,0)+' k':nf(v,Math.abs(v)<10&&v%1?1:0);
const fdm=s=>{const d=pd(s);return d?pad(d.getDate())+'/'+pad(d.getMonth()+1):''};
const mesLbl=k=>MESES[+k.slice(5)-1].slice(0,3)+' '+k.slice(2,4);
const mesLargo=k=>MESES[+k.slice(5)-1]+' '+k.slice(0,4);
const diasEntre=(a,b)=>{const x=pd(a),y=pd(b);return x&&y?Math.round((y-x)/864e5):0};
const ultMeses=(n,hasta=today().slice(0,7))=>{const o=[];let [y,m]=hasta.split('-').map(Number);for(let i=0;i<n;i++){o.unshift(y+'-'+pad(m));if(--m<1){m=12;y--}}return o};

/* --- tooltip único --- */
function vtip(){let t=$('#vtip');if(!t){t=document.createElement('div');t.id='vtip';t.setAttribute('role','tooltip');document.body.append(t)}return t}
function bindTips(root){const t=vtip();root.querySelectorAll('[data-tip]').forEach(h=>{
 const show=e=>{t.innerHTML=h.dataset.tip;t.classList.add('on');const r=t.getBoundingClientRect();let x=(e.clientX??h.getBoundingClientRect().left)+14,y=(e.clientY??h.getBoundingClientRect().top)+14;if(x+r.width>innerWidth-8)x-=r.width+28;if(y+r.height>innerHeight-8)y-=r.height+28;t.style.left=Math.max(8,x)+'px';t.style.top=Math.max(8,y)+'px';
  root.querySelectorAll('.band.on').forEach(b=>b.classList.remove('on'));h.classList.add('on')};
 h.onmousemove=show;h.onclick=show;h.onmouseleave=()=>{t.classList.remove('on');h.classList.remove('on')}})}
addEventListener('scroll',()=>$('#vtip')?.classList.remove('on'),{passive:true});

/* --- gráfico de columnas (agrupadas o apiladas) con línea y referencia opcionales ---
 o={cats:[{l:'S50',t:'Semana 50 · 14/12–20/12'}],series:[{n,c,v:[]}],stack,line:{n,v},ref:{n,v},fmt,ax,h,label:'last'} */
function grafico(o){return `<div class="gfx" data-g="${GFX.push(o)-1}"></div>`}
let GFX=[];
function pintaGraficos(root){root.querySelectorAll('.gfx').forEach(el=>{const o=GFX[+el.dataset.g];if(o)dibuja(el,o)});bindTips(root)}
function dibuja(el,o){const W=Math.max(280,el.clientWidth||600),H=o.h||230,ml=50,mr=o.ref?14:10,mt=o.label?22:12,mb=28;const pw=W-ml-mr,ph=H-mt-mb,n=o.cats.length;
 const fmt=o.fmt||(v=>nf(v)),ax=o.ax||fAx;
 const tops=o.cats.map((_,i)=>o.stack?o.series.reduce((s,x)=>s+Math.max(0,num(x.v[i])),0):Math.max(0,...o.series.map(x=>num(x.v[i]))));
 const mx=Math.max(...tops,...(o.line?o.line.v.map(num):[0]),o.ref?num(o.ref.v)*1.08:0,0)||1;const step=niceStep(mx/4),top=step*Math.ceil(mx/step-1e-9);
 const Y=v=>mt+ph-(num(v)/top)*ph,bw=pw/n,ns=o.stack?1:o.series.length,gw=Math.max(3,Math.min(24,(bw*.72-(ns-1)*2)/ns)),grpW=ns*gw+(ns-1)*2;
 const rb=(x,y0,w,h,round=true)=>{if(h<=.5)return '';const r=round?Math.min(4,h,w/2):0;return `M${x},${y0+h}V${y0+r}Q${x},${y0} ${x+r},${y0}H${x+w-r}Q${x+w},${y0} ${x+w},${y0+r}V${y0+h}Z`};
 let s=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.aria||'Gráfico')}">`;
 for(let t=0;t<=top+1e-9;t+=step)s+=`<line x1="${ml}" x2="${W-mr}" y1="${Y(t)}" y2="${Y(t)}" class="gl"/><text x="${ml-8}" y="${Y(t)+4}" class="ax" text-anchor="end">${esc(ax(t))}</text>`;
 const every=Math.ceil(44/bw);
 o.cats.forEach((c,i)=>{const cx=ml+bw*i+bw/2;s+=`<rect class="band" x="${ml+bw*i}" y="${mt}" width="${bw}" height="${ph}" data-tip="${esc(tipHTML(o,i))}"/>`;
  if(o.stack){let cum=0;o.series.forEach((x,j)=>{const v=Math.max(0,num(x.v[i]));if(!v)return;const y1=Y(cum+v),y0=Y(cum);const last=!o.series.slice(j+1).some(z=>num(z.v[i])>0);const gap=cum>0?2:0;s+=`<path d="${rb(cx-gw/2,y1,gw,y0-y1-gap,last)}" fill="${x.c}" pointer-events="none"/>`;cum+=v})}
  else o.series.forEach((x,j)=>{const v=num(x.v[i]);const x0=cx-grpW/2+j*(gw+2);s+=`<path d="${rb(x0,Y(v),gw,Y(0)-Y(v))}" fill="${x.c}" pointer-events="none" ${o.hi!=null&&o.hi!==i&&!x.fijo?'opacity=".45"':''}/>`});
  if(i%every===0||i===n-1&&n-1-(Math.floor((n-1)/every)*every)>=every/2)s+=`<text x="${cx}" y="${H-8}" class="ax" text-anchor="middle">${esc(c.l)}</text>`});
 if(o.ref){const y=Y(o.ref.v);s+=`<line x1="${ml}" x2="${W-mr}" y1="${y}" y2="${y}" class="ref" pointer-events="none"/><text x="${W-mr}" y="${y-6}" class="refl" text-anchor="end">${esc(o.ref.n)}: ${esc(fmt(o.ref.v))}</text>`}
 if(o.line){const pts=o.line.v.map((v,i)=>v==null?null:[ml+bw*i+bw/2,Y(v)]).filter(Boolean);if(pts.length>1){s+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" class="tline" pointer-events="none"/>`;const p=pts[pts.length-1];s+=`<circle cx="${p[0]}" cy="${p[1]}" r="4" class="tdot" pointer-events="none"/>`}}
 if(o.label){const i=o.label==='last'?n-1:o.label;const cx=ml+bw*i+bw/2;const v=o.stack?tops[i]:num(o.series[0].v[i]);if(v)s+=`<text x="${cx}" y="${Y(v)-7}" class="vl" text-anchor="middle">${esc((o.fmtCorto||ax)(v))}</text>`}
 el.innerHTML=s+'</svg>'+(o.series.length+(o.line?1:0)>1?leyenda(o):'')}
function leyenda(o){return `<div class="leg">${o.series.map(x=>`<span><i style="background:${x.c}"></i>${esc(x.n)}</span>`).join('')}${o.line?`<span><i class="ln"></i>${esc(o.line.n)}</span>`:''}${o.ref?`<span><i class="rf"></i>${esc(o.ref.n)}</span>`:''}</div>`}
function tipHTML(o,i){const f=o.fmt||(v=>nf(v));const c=o.cats[i];let h=`<b>${esc(c.t||c.l)}</b>`;o.series.forEach(x=>h+=`<div><i style="background:${x.c}"></i>${esc(x.n)}<span>${esc(f(num(x.v[i])))}</span></div>`);
 if(o.stack&&o.series.length>1)h+=`<div class="tt"><i></i>Total<span>${esc(f(o.series.reduce((s,x)=>s+num(x.v[i]),0)))}</span></div>`;
 if(o.line&&o.line.v[i]!=null)h+=`<div><i class="ln"></i>${esc(o.line.n)}<span>${esc(f(o.line.v[i]))}</span></div>`;if(c.x)h+=`<div class="small">${esc(c.x)}</div>`;return h}
function tablaDe(o,cab='Período'){const f=o.fmt||(v=>nf(v));const cols=[{l:cab,v:r=>r.t},...o.series.map((x,j)=>({l:x.n,n:1,s:!o.noSum,v:r=>r.v[j],f})),...(o.line?[{l:o.line.n,n:1,v:r=>r.ln,f:v=>v==null||v===''?'':f(v)}]:[])];
 const rows=o.cats.map((c,i)=>({t:c.t||c.l,v:o.series.map(x=>num(x.v[i])),ln:o.line?o.line.v[i]:null}));return `<details class="tv noprint"><summary>Ver tabla de datos</summary>${tabla(cols,rows,{stack:false})}</details>`}

/* --- «¿De dónde sale?»: el origen se calcula recién al pulsar, con los datos ya cargados --- */
let ORIG=[];
const kpiO=(ic,val,lab,orig,extra='')=>`<div class="kpi"><span class="kic">${ico(ic)}</span><b>${val}</b><span>${lab}${extra} ${orig?`<button class="orig" data-o="${ORIG.push(orig)-1}" title="¿De dónde sale?" aria-label="¿De dónde sale esta cifra?">?</button>`:''}</span></div>`;
function bindOrig(root){root.querySelectorAll('[data-o]').forEach(b=>b.onclick=e=>{e.stopPropagation();const o=ORIG[+b.dataset.o]();verOrigen(o)})}
function verOrigen(o){const rows=o.rows||[];
 modal('¿De dónde sale esta cifra?',`<div class="orig-h"><div><span class="mute small">Módulo</span><br><b>${esc(o.mod)}</b></div><div><span class="mute small">Período</span><br><b>${esc(o.per||'Todo')}</b></div><div><span class="mute small">Registros usados</span><br><b>${nf(rows.length,0)}</b></div></div>
 <p class="note">${esc(o.calc)}</p>${rows.length?tabla(o.cols,rows,{stack:false,per:50}):'<p class="mute">No hay registros para este cálculo.</p>'}`,
 [...(o.ruta?[{l:'Abrir '+o.mod.split(' › ')[0],c:'ghost',f:()=>{if(o.antes)o.antes();location.hash=o.ruta}}]:[]),{l:'Listo',c:'pri',f:()=>{}}]);
 const db=dlg.querySelector('.db');bindTabla(db,()=>{},()=>{})}
const OC={ // columnas de origen por tipo de registro
 prod:[{k:'fecha',l:'Fecha prod.',f:fdate},{k:'lote',l:'Lote'},{k:'kg',l:'Kg',n:1,s:1,f:v=>nf(v,0)},{k:'racimos',l:'Racimos',n:1,s:1,f:v=>nf(v,0)},{k:'factura',l:'Factura',f:v=>v?String(v).slice(-3):''}],
 vent:[{k:'factura',l:'Factura',f:v=>v?String(v).slice(-3):''},{k:'fechaVenta',l:'Fecha venta',f:fdate},{k:'lote',l:'Lote'},{k:'tonVenta',l:'Ton',n:1,f:v=>nf(v,3)},{k:'precioVenta',l:'$/t',n:1,f:money},{k:'cobrar',l:'Neto a cobrar',n:1,s:1,f:money},{k:'fechaPago',l:'Fecha pago',f:v=>v?fdate(v):'Pendiente'}],
 cost:[{k:'fecha',l:'Fecha',f:fdate},{l:'Lote',v:r=>r.lote?'Lote '+lnum(r.lote):'General'},{k:'tipo',l:'Tipo de costo'},{k:'detalle',l:'Detalle'},{k:'total',l:'Total',n:1,s:1,f:money}],
 pol:[{k:'n',l:'N°'},{k:'fecha',l:'Fecha',f:fdate},{k:'lote',l:'Lote'},{k:'flores',l:'Flores',n:1,s:1,f:v=>nf(v,0)},{k:'fCorte',l:'Fecha de corte',f:fdate},{k:'tot',l:'Racimos cortados',n:1,s:1,f:v=>nf(v,0)}],
 act:[{k:'fecha',l:'Fecha',f:fdate},{k:'finca',l:'Finca',f:v=>FINCAS[v]?.n},{k:'lote',l:'Lote'},{k:'trabajador',l:'Trabajador'},{k:'actividad',l:'Actividad',v:r=>nomAct(r.actividad)},{k:'jornal',l:'Jornal',n:1,s:1},{k:'total',l:'Total',n:1,s:1,f:money}]};
const nDias=R=>new Set(R.map(a=>a.fecha)).size; // días del calendario con trabajo (las jornadas cuentan cada trabajador por separado)
const porFecha=(a,b)=>(a.fecha||'').localeCompare(b.fecha||'');

/* --- vista --- */
function vEst(m){const re=()=>vEst(m);GFX=[];ORIG=[];
 const T=[];if(can('prod','palma',false)){T.push(['prod','Producción Palma'],['vent','Ventas y cobros']);}if(can('costos','palma',false))T.push(['cost','Costos por lote']);if(can('polin','palma',false))T.push(['pol','Polinización']);if(can('act','palma',false)||can('act','platano',false))T.push(['jor','Jornales']);
 if(!T.find(t=>t[0]===EST.tab))EST.tab=T[0]?.[0];
 m.innerHTML=`<div class="head"><div><h1>Estadísticas</h1><p class="mute" style="margin:0">Gráficos calculados con los datos ya registrados. Toque una barra para ver el detalle y el botón <span class="orig ej">?</span> para saber de dónde sale cada cifra.</p></div></div>`+tabs(T,EST.tab)+'<div id="est"></div>';
 bindTabs(m,t=>{EST.tab=t;re()});const out=$('#est');
 ({prod:estProd,vent:estVent,cost:estCost,pol:estPol,jor:estJor})[EST.tab]?.(out,re);
 pintaGraficos(out);bindOrig(out)}
addEventListener('resize',()=>{clearTimeout(window._rz);window._rz=setTimeout(()=>{const e=$('#est');if(e&&GFX.length)pintaGraficos(e)},150)});
const C1='var(--s1)',C2='var(--s2)',C3='var(--s3)';
const selHTML=(id,l,ops,v)=>`<label>${esc(l)}<select id="${id}">${ops.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const delta=(a,b,inv)=>{if(!b)return '';const p=(a-b)/b*100;const up=p>=0;return ` <em class="dl ${(up!==!!inv)?'up':'dn'}">${up?'▲':'▼'} ${nf(Math.abs(p),1)} %</em>`};

/* 1. Producción Palma por semana */
function semanasPalma(P,N){if(!P.length)return [];let last=P.reduce((m,r)=>r.fecha>m?r.fecha:m,'');if(today()>last&&diasEntre(last,today())<7)last=today();const d=pd(last);{const k0=skXL(last);for(let i=0;i<7;i++){const n=new Date(d);n.setDate(n.getDate()+1);const sn=n.getFullYear()+'-'+pad(n.getMonth()+1)+'-'+pad(n.getDate());if(skXL(sn)!==k0)break;d.setTime(n.getTime())}}const out=[],idx=new Map();
 for(let g=0;out.length<=N+3&&g<800;g++){const s=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());const k=skXL(s);if(!idx.has(k)){idx.set(k,{k,sem:semXL(s),y:d.getFullYear(),ini:s,fin:s});out.unshift(idx.get(k))}else idx.get(k).ini=s;d.setDate(d.getDate()-1)}
 out.forEach(w=>{w.rows=P.filter(r=>r.sk===w.k);w.kg=sum(w.rows,r=>r.kg);w.rac=sum(w.rows,r=>r.racimos);w.prom=w.rac?w.kg/w.rac:0});
 out.forEach((w,i)=>{const prev=out.slice(Math.max(0,i-3),i+1);w.tend=i>=3?sum(prev,x=>x.kg)/prev.length:null});return out.slice(-N)}
function estProd(out,re){const P=filasPV();const W=semanasPalma(P,EST.sem);
 if(!W.length){out.innerHTML='<div class="empty card">Aún no hay registros de producción.</div>';return}
 const cats=W.map(w=>({l:'S'+w.sem,t:`Semana ${w.sem} · ${fdm(w.ini)} al ${fdm(w.fin)}/${w.y}`,x:`${w.rows.length} registros · ${nf(w.prom,1)} kg por racimo`}));
 const u=W[W.length-1],enCurso=today()>=u.ini&&today()<=u.fin&&W.length>2;const a=enCurso?W[W.length-2]:u,b=W[W.indexOf(a)-1]||{kg:0,rac:0,prom:0,rows:[]};
 const og=(w,campo)=>()=>({mod:'Reporte de producción y venta Palma › Resumen producción',ruta:'palma-prod',antes:()=>{TAB.prodpalma='rp'},per:`Semana ${w.sem} (${fdm(w.ini)} al ${fdm(w.fin)})`,calc:campo,cols:OC.prod,rows:[...w.rows].sort(porFecha)});
 const lotes=pivot(W.flatMap(w=>w.rows),r=>r.lote||'Sin lote',{kg:r=>r.kg,rac:r=>r.racimos}).sort((x,y)=>lnum(x.k).localeCompare(lnum(y.k)));
 const gKg={aria:'Kg de fruta por semana',cats,series:[{n:'Kg producidos',c:C1,v:W.map(w=>w.kg)}],line:{n:'Tendencia (promedio 4 semanas)',v:W.map(w=>w.tend==null?null:Math.round(w.tend))},fmt:v=>nf(v,0)+' kg',label:'last',h:250};
 const gRac={aria:'Racimos por semana',cats,series:[{n:'Racimos',c:C1,v:W.map(w=>w.rac)}],fmt:v=>nf(v,0)+' racimos',label:'last',h:250};
 out.innerHTML=`<div class="filters est-f">${selHTML('esem','Semanas a mostrar',[[8,'Últimas 8'],[12,'Últimas 12'],[26,'Últimas 26'],[52,'Último año']],EST.sem)}</div>
 <div class="card"><h2 style="margin:0 0 4px">Semana ${a.sem} contra semana ${b.sem||'—'}</h2><p class="mute small" style="margin:0 0 12px">${fdm(a.ini)} al ${fdm(a.fin)} · última semana completa${enCurso?`. La semana ${u.sem} está en curso: ${nf(u.kg,0)} kg y ${nf(u.rac,0)} racimos hasta hoy.`:''}</p>
 <div class="grid g4 kpis">${kpiO('prod',nf(a.kg,0)+' kg','Kg producidos'+delta(a.kg,b.kg),og(a,`Suma de la columna Kg de los registros de producción de la semana ${a.sem}. Semana ${b.sem}: ${nf(b.kg,0)} kg.`))}${kpiO('jres',nf(a.rac,0),'Racimos'+delta(a.rac,b.rac),og(a,`Suma de la columna Racimos de la semana ${a.sem}. Semana ${b.sem}: ${nf(b.rac,0)} racimos.`))}${kpiO('polin',nf(a.prom,1)+' kg','Peso promedio por racimo'+delta(a.prom,b.prom),og(a,`Kg de la semana (${nf(a.kg,0)}) ÷ racimos de la semana (${nf(a.rac,0)}). Semana ${b.sem}: ${nf(b.prom,1)} kg por racimo.`))}${kpiO('pagos',nf(a.kg/1000,2)+' t','Toneladas'+delta(a.kg,b.kg),og(a,`Kg de la semana ÷ 1000. Semana ${b.sem}: ${nf(b.kg/1000,2)} t.`))}</div></div>
 <div class="dash2 est2"><div class="card"><h3>Kg producidos por semana</h3><p class="mute small">La línea muestra el promedio de las últimas 4 semanas para ver si la producción sube o baja.</p>${grafico(gKg)}${tablaDe(gKg,'Semana')}</div>
 <div class="card"><h3>Producción por lote · últimas ${W.length} semanas</h3>${barras(lotes.map(x=>({l:x.k,v:x.kg,f:v=>nf(v,0)+' kg'})))}<p class="mute small" style="margin-top:10px">${lotes.map(x=>`${esc(x.k)}: ${nf(x.rac,0)} racimos · ${nf(x.rac?x.kg/x.rac:0,1)} kg/racimo`).join('<br>')}</p></div></div>
 <div class="card" style="margin-top:12px"><h3>Racimos cosechados por semana</h3>${grafico(gRac)}${tablaDe(gRac,'Semana')}</div>`;
 $('#esem').onchange=e=>{EST.sem=+e.target.value;re()}}

/* 2. Ventas contra cuentas por cobrar, con alerta de vencidas */
function estVent(out,re){const P=filasPV().filter(r=>r.factura);const hoy=today();const pl=EST.plazo;
 const pri=P.reduce((m,r)=>r.fechaVenta&&r.fechaVenta<m?r.fechaVenta:m,'9999').slice(0,7);const M=ultMeses(EST.meses,(P.reduce((m,r)=>(r.fechaVenta||'')>m?r.fechaVenta:m,hoy.slice(0,7))||hoy).slice(0,7)).filter(k=>k>=pri);
 const deM=k=>P.filter(r=>(r.fechaVenta||'').startsWith(k));
 const pend=P.filter(r=>!r.fechaPago).map(r=>({...r,dias:diasEntre(r.fechaVenta||r.fecha,hoy)})).sort((a,b)=>b.dias-a.dias);const venc=pend.filter(r=>r.dias>pl);
 const pag=P.filter(r=>r.fechaPago&&r.fechaVenta);const dprom=pag.length?sum(pag,r=>Math.max(0,diasEntre(r.fechaVenta,r.fechaPago)))/pag.length:0;
 const mesAct=hoy.slice(0,7),VM=deM(mesAct);
 const g={aria:'Ventas netas y saldo por cobrar por mes',cats:M.map(k=>({l:mesLbl(k),t:mesLargo(k),x:`${deM(k).length} facturas`})),series:[{n:'Ventas netas',c:C1,v:M.map(k=>sum(deM(k),r=>r.cobrar))},{n:'Por cobrar',c:C2,v:M.map(k=>sum(deM(k).filter(r=>!r.fechaPago),r=>r.cobrar))}],fmt:money,h:250};
 const ogP=(rows,calc,per)=>()=>({mod:'Reporte de producción y venta Palma › Resumen de cuentas x cobrar',ruta:'palma-prod',antes:()=>{TAB.prodpalma='cxc'},per,calc,cols:OC.vent,rows});
 out.innerHTML=`<div class="filters est-f">${selHTML('emes','Meses a mostrar',[[6,'Últimos 6'],[12,'Últimos 12']],EST.meses)}<label>Plazo de cobro (días)<input type="number" min="0" id="eplazo" value="${pl}" style="width:110px"></label></div>
 ${venc.length?`<div class="alerta" role="alert"><span class="ai">!</span><div><b>${venc.length} ${venc.length===1?'factura vencida':'facturas vencidas'} por ${money(sum(venc,r=>r.cobrar))}</b><br><span class="small">Llevan más de ${pl} días sin cobrarse. La más antigua es la ${esc(String(venc[0].factura).slice(-3))} (${venc[0].dias} días).</span></div></div>`:`<div class="alerta okk" role="status"><span class="ai">✓</span><div><b>Sin facturas vencidas</b><br><span class="small">Ninguna factura pendiente pasa de ${pl} días.</span></div></div>`}
 <div class="grid g4 kpis" style="margin:12px 0">${kpiO('pagos',money(sum(pend,r=>r.cobrar)),`Por cobrar · ${pend.length} facturas`,ogP(pend,'Suma del neto a cobrar (99 % del valor, descontada la retención del 1 %) de las facturas sin fecha de pago.','Facturas pendientes a hoy'))}
 ${kpiO('revision',money(sum(venc,r=>r.cobrar)),`Vencidas · más de ${pl} días`,ogP(venc,`Facturas pendientes cuya fecha de venta tiene más de ${pl} días (plazo elegido arriba).`,'A hoy'))}
 ${kpiO('jenf',nf(dprom,1)+' días','Días promedio de cobro',ogP(pag,'Promedio de los días entre la fecha de venta y la fecha de pago de las facturas ya cobradas.','Todas las facturas cobradas'))}
 ${kpiO('jres',money(sum(VM,r=>r.cobrar)),`Ventas netas de ${MESES[+mesAct.slice(5)-1]}`,ogP(VM,'Suma del neto a cobrar de las facturas con fecha de venta en el mes actual.',mesLargo(mesAct)))}</div>
 <div class="card"><h3>Ventas netas contra saldo por cobrar, por mes</h3><p class="mute small">Ventas netas = toneladas × precio menos la retención del 1 %. Por cobrar = parte de esas ventas que aún no tiene fecha de pago.</p>${grafico(g)}${tablaDe(g,'Mes')}</div>
 <div class="card" style="margin-top:12px"><h3>Facturas pendientes de cobro</h3>${pend.length?tabla([...OC.vent.slice(0,6),{l:'Días',n:1,v:r=>r.dias,f:v=>nf(v,0)},{l:'Estado',h:r=>r.dias>pl?`<span class="st s-Observado">Vencida</span>`:`<span class="st s-Pendiente">Al día</span>`}],pend,{stack:true}):'<p class="mute">No hay facturas pendientes.</p>'}</div>`;
 $('#emes').onchange=e=>{EST.meses=+e.target.value;re()};$('#eplazo').onchange=e=>{EST.plazo=Math.max(0,Math.round(num(e.target.value)));try{localStorage.setItem('insuplat_plazo',EST.plazo)}catch(_){}re()}}

/* 3. Costo por tonelada y por lote (Palma) */
function estCost(out,re){const C=S.costos.filter(c=>c.finca==='palma'),P=filasPV();
 const meses=uniq([...C.map(c=>(c.fecha||'').slice(0,7)),...P.map(p=>(p.fecha||'').slice(0,7))]).sort();
 if(!meses.length){out.innerHTML='<div class="empty card">Aún no hay costos registrados.</div>';return}
 const mc=uniq(C.map(c=>(c.fecha||'').slice(0,7))).sort();const d=EST.desde&&meses.includes(EST.desde)?EST.desde:(mc[0]||meses[0]),h=EST.hasta&&meses.includes(EST.hasta)?EST.hasta:(mc[mc.length-1]||meses[meses.length-1]);
 const en=r=>{const k=(r.fecha||'').slice(0,7);return k>=d&&k<=h};const Cs=C.filter(en),Ps=P.filter(en);const per=d===h?mesLargo(d):`${mesLargo(d)} a ${mesLargo(h)}`;
 const lotes=uniq([...CAT('palma').lotes,...Cs.map(c=>lnum(c.lote)),...Ps.map(p=>lnum(p.lote))]).sort();
 const tipos=uniq(Cs.map(c=>c.tipo||'Sin tipo')).sort();const cols3=[C1,C2,C3,'var(--s4)','var(--s5)'];
 const L=lotes.map(l=>{const cs=Cs.filter(c=>lnum(c.lote)===l),ps=Ps.filter(p=>lnum(p.lote)===l);const cost=sum(cs,c=>c.total),t=sum(ps,p=>p.kg)/1000;return {l,cs,ps,cost,t,ct:t?cost/t:0}});
 const gen=Cs.filter(c=>!lnum(c.lote));const costT=sum(Cs,c=>c.total),tonT=sum(Ps,p=>p.kg)/1000,precio=tonT?sum(Ps,p=>num(p.kg)/1000*num(p.precio))/tonT:0;
 const ogC=(cs,ps,calc)=>()=>({mod:'Matriz de costo de producción Palma',ruta:'palma-costos',per,calc,cols:OC.cost,rows:[...cs].sort(porFecha)});
 const ogT=(ps,calc)=>()=>({mod:'Reporte de producción y venta Palma',ruta:'palma-prod',per,calc,cols:OC.prod,rows:[...ps].sort(porFecha)});
 const gCT={aria:'Costo por tonelada por lote',cats:L.map(x=>({l:'Lote '+x.l,x:`Costo ${money(x.cost)} ÷ ${nf(x.t,2)} t`})),series:[{n:'Costo por tonelada',c:C1,v:L.map(x=>r2(x.ct))}],ref:precio?{n:'Precio de venta promedio',v:r2(precio)}:null,fmt:money,ax:v=>'$'+fAx(v),h:240,noSum:1};
 const gTip={aria:'Costo por lote según tipo',cats:L.map(x=>({l:'Lote '+x.l})),series:tipos.map((t,i)=>({n:t.replace(/^\d+\.\d+\.\s*/,''),c:cols3[i]||'var(--mute)',v:L.map(x=>sum(x.cs.filter(c=>(c.tipo||'Sin tipo')===t),c=>c.total))})),stack:1,fmt:money,ax:v=>'$'+fAx(v),h:240};
 const MM=meses.filter(k=>k>=d&&k<=h);const gM={aria:'Costo por tonelada por mes',cats:MM.map(k=>{const c=sum(Cs.filter(x=>(x.fecha||'').startsWith(k)),x=>x.total),t=sum(Ps.filter(x=>(x.fecha||'').startsWith(k)),x=>x.kg)/1000;return {l:mesLbl(k),t:mesLargo(k),x:`Costo ${money(c)} · ${nf(t,2)} t`}}),
  series:[{n:'Costo por tonelada',c:C1,v:MM.map(k=>{const c=sum(Cs.filter(x=>(x.fecha||'').startsWith(k)),x=>x.total),t=sum(Ps.filter(x=>(x.fecha||'').startsWith(k)),x=>x.kg)/1000;return t?r2(c/t):0})}],ref:precio?{n:'Precio de venta promedio',v:r2(precio)}:null,fmt:money,ax:v=>'$'+fAx(v),h:230,noSum:1};
 out.innerHTML=`<div class="filters est-f">${selHTML('ed','Desde',meses.map(k=>[k,mesLargo(k)]),d)}${selHTML('eh','Hasta',meses.map(k=>[k,mesLargo(k)]),h)}</div>
 <p class="mute small" style="margin:-4px 0 12px">Por defecto se toman los meses que tienen costos registrados (${esc(mc.length?mesLargo(mc[0])+' a '+mesLargo(mc[mc.length-1]):'—')}), para comparar costos y toneladas del mismo período.</p><div class="grid g4 kpis" style="margin-bottom:12px">${kpiO('costos',money(costT),'Costo total de Palma',ogC(Cs,Ps,'Suma de la columna Total de la Matriz de costo de producción Palma en el período.'))}${kpiO('prod',nf(tonT,2)+' t','Toneladas producidas',ogT(Ps,'Suma de Kg ÷ 1000 de los registros de producción del período.'))}
 ${kpiO('pagos',money(tonT?costT/tonT:0),'Costo por tonelada',ogC(Cs,Ps,`Costo total (${money(costT)}) ÷ toneladas producidas (${nf(tonT,2)} t) del mismo período.`))}${kpiO('jres',money(precio-(tonT?costT/tonT:0)),`Margen por tonelada · precio ${money(precio)}`,ogT(Ps,`Precio de venta promedio ponderado (${money(precio)}/t: suma de toneladas × precio ÷ toneladas) menos el costo por tonelada (${money(tonT?costT/tonT:0)}).`))}</div>
 <div class="dash2 est2"><div class="card"><h3>Costo por tonelada en cada lote</h3><p class="mute small">Costo del lote ÷ toneladas del lote. Si la barra pasa la línea punteada, ese lote cuesta más de lo que se vende.</p>${grafico(gCT)}${tablaDe(gCT,'Lote')}</div>
 <div class="card"><h3>Costo de cada lote según tipo</h3>${grafico(gTip)}${tablaDe(gTip,'Lote')}</div></div>
 <div class="card" style="margin-top:12px"><h3>Costo por tonelada, mes a mes</h3>${grafico(gM)}${tablaDe(gM,'Mes')}${gen.length?`<p class="mute small">${gen.length} costos sin lote (${money(sum(gen,c=>c.total))}) entran en el total pero no en el gráfico por lote.</p>`:''}</div>
 <div class="card" style="margin-top:12px"><h3>Detalle por lote</h3>${tabla([{l:'Lote',v:r=>'Lote '+r.l},{l:'Costo',n:1,s:1,v:r=>r.cost,f:money},{l:'Toneladas',n:1,s:1,v:r=>r.t,f:v=>nf(v,2)},{l:'Costo por tonelada',n:1,v:r=>r.ct,f:money},{l:'Origen',h:r=>`<button class="orig" data-o="${ORIG.push(ogC(r.cs,r.ps,`Costos del lote ${r.l} en el período (${money(r.cost)}) ÷ ${nf(r.t,2)} t producidas en el lote.`))-1}" aria-label="¿De dónde sale?">?</button>`}],L,{stack:true})}</div>`;
 $('#ed').onchange=e=>{EST.desde=e.target.value;re()};$('#eh').onchange=e=>{EST.hasta=e.target.value;re()}}

/* 4. Polinización: flores contra racimos cortados por lote */
function estPol(out,re){const P=filasPol();const hoy=today();
 if(!P.length){out.innerHTML='<div class="empty card">Aún no hay registros de polinización.</div>';return}
 const lotes=uniq(P.map(r=>r.lote||'Sin lote')).sort((a,b)=>(a==='Sin lote')-(b==='Sin lote')||a.localeCompare(b));
 const L=lotes.map(l=>{const rs=P.filter(r=>(r.lote||'Sin lote')===l),madu=rs.filter(r=>r.fCorte&&r.fCorte<=hoy);return {l,rs,madu,fl:sum(rs,r=>r.flores),flm:sum(madu,r=>r.flores),cor:sum(rs,r=>r.tot)}});
 const madu=P.filter(r=>r.fCorte&&r.fCorte<=hoy),flm=sum(madu,r=>r.flores),cor=sum(P,r=>r.tot);
 const ogP=(rows,calc)=>()=>({mod:'Control de Polinización',ruta:'palma-polin',per:'Todos los registros',calc,cols:OC.pol,rows:rows.map(r=>r)});
 const g={aria:'Flores en edad de corte y racimos cortados por lote',cats:L.map(x=>({l:x.l,x:`${x.flm?nf(x.cor/x.flm*100,1):0} % de las flores en edad de corte ya se cortó`})),series:[{n:'Flores en edad de corte',c:C1,v:L.map(x=>x.flm)},{n:'Racimos cortados',c:C2,v:L.map(x=>x.cor)}],fmt:v=>nf(v,0),h:250};
 const M=ultMeses(12,P.reduce((m,r)=>(r.fecha||'')>m?r.fecha:m,'').slice(0,7)||hoy.slice(0,7));const gM={aria:'Flores polinizadas por mes',cats:M.map(k=>({l:mesLbl(k),t:mesLargo(k)})),series:[{n:'Flores polinizadas',c:C1,v:M.map(k=>sum(P.filter(r=>(r.fecha||'').startsWith(k)),r=>r.flores))}],fmt:v=>nf(v,0)+' flores',label:'last',h:230};
 out.innerHTML=`<div class="grid g4 kpis" style="margin-bottom:12px">${kpiO('polin',nf(sum(P,r=>r.flores),0),'Flores polinizadas (total)',ogP(P,'Suma de la columna Flores polinizadas de todos los registros.'))}${kpiO('revision',nf(flm,0),'Flores en edad de corte',ogP(madu,'Flores de los registros cuya fecha de corte (fecha de polinización + 6 meses) ya llegó.'))}
 ${kpiO('prod',nf(cor,0),'Racimos cortados',ogP(P.filter(r=>r.tot),'Suma de los cortes 1 a 8 de todos los registros.'))}${kpiO('jres',nf(flm?cor/flm*100:0,1)+' %','Aprovechamiento',ogP(madu,`Racimos cortados (${nf(cor,0)}) ÷ flores en edad de corte (${nf(flm,0)}).`))}</div>
 <div class="dash2 est2"><div class="card"><h3>Flores contra racimos cortados, por lote</h3><p class="mute small">Solo se comparan las flores que ya cumplieron los 6 meses para el corte.</p>${grafico(g)}${tablaDe(g,'Lote')}</div>
 <div class="card"><h3>Aprovechamiento por lote</h3>${barras(L.filter(x=>x.flm).map(x=>({l:x.l,v:x.cor/x.flm*100,f:v=>nf(v,1)+' %'})))}<p class="mute small" style="margin-top:10px">Racimos cortados ÷ flores en edad de corte.</p></div></div>
 <div class="card" style="margin-top:12px"><h3>Flores polinizadas por mes</h3>${grafico(gM)}${tablaDe(gM,'Mes')}</div>`}

/* 5. Jornales y mano de obra por actividad y trabajador */
function estJor(out,re){const fins=['palma','platano'].filter(f=>can('act',f,false));const A0=S.actividades.filter(a=>fins.includes(a.finca)&&a.trabajador!=='Todo el personal');
 const meses=uniq(A0.map(a=>(a.fecha||'').slice(0,7))).sort();if(!meses.length){out.innerHTML='<div class="empty card">Aún no hay actividades.</div>';return}
 const h=EST.jh&&meses.includes(EST.jh)?EST.jh:meses[meses.length-1],d=EST.jd&&meses.includes(EST.jd)&&EST.jd<=h?EST.jd:(meses[meses.indexOf(h)-2]||meses[0]);
 if(fins.length<2)EST.fin=fins[0];const sel=EST.fin==='ambas'?fins:[EST.fin];const med=EST.med,fm=v=>med==='dias'?nf(v,0)+' jornadas':money(v);const mide=R=>med==='dias'?new Set(R.map(a=>a.fecha+'|'+a.trabajador)).size:sum(R,a=>a.total);const agrupa=(R,key)=>{const g=new Map();R.forEach(a=>{const k=key(a);if(!g.has(k))g.set(k,[]);g.get(k).push(a)});return [...g].map(([k,rs])=>({k,n:rs.length,v:mide(rs)})).sort((a,b)=>b.v-a.v)};
 const A=A0.filter(a=>sel.includes(a.finca)&&(a.fecha||'').slice(0,7)>=d&&(a.fecha||'').slice(0,7)<=h);const per=d===h?mesLargo(d):`${mesLargo(d)} a ${mesLargo(h)}`;
 const ogA=(rows,calc)=>()=>({mod:'Control de actividades diarias',ruta:(sel.length===1?sel[0]:'palma')+'-act',per,calc,cols:OC.act,rows:[...rows].sort(porFecha)});
 const M=meses.filter(k=>k>=d&&k<=h);const gM={aria:'Mano de obra por mes y finca',cats:M.map(k=>({l:mesLbl(k),t:mesLargo(k)})),series:sel.map(f=>({n:'Finca '+FINCAS[f].n,c:f==='palma'?C1:C2,v:M.map(k=>mide(A.filter(a=>a.finca===f&&(a.fecha||'').startsWith(k))))})),fmt:fm,ax:med==='dias'?fAx:v=>'$'+fAx(v),h:230};
 const bloque=f=>{const R=A.filter(a=>a.finca===f);const act=agrupa(R,a=>a.actividad),tr=agrupa(R,a=>a.trabajador);const y=f==='platano'?'y':'';
  return `<div class="card fcard f-${f}"><span class="tag ${FINCAS[f].cls}"><span class="dot ${FINCAS[f].dot}"></span>Finca ${FINCAS[f].n} · ${FINCAS[f].lugar}</span>
  <div class="grid g2 kpis" style="margin:12px 0">${kpiO('pagos',nf(new Set(R.map(a=>a.fecha+'|'+a.trabajador)).size,0),'Jornadas de trabajadores',ogA(R,`Cada trabajador suma una jornada por cada fecha en que trabajó: si 5 personas trabajan el mismo día, cuentan 5 jornadas. Hubo trabajo en ${nDias(R)} ${nDias(R)===1?'día':'días'} del calendario (actividades de ${FINCAS[f].n} en el período, sin las filas «Todo el personal»). Una cuadrilla cuenta como un solo trabajador. No se usa la columna Jornal porque en las labores pagadas por unidad guarda la cantidad (plantas, flores, etc.).`),` · en ${nDias(R)} ${nDias(R)===1?'día':'días'}`)}${kpiO('jres',money(sum(R,a=>a.total)),`Mano de obra · ${uniq(R.map(a=>a.trabajador)).length} trabajadores`,ogA(R,`Suma de la columna Total (jornal × precio + bono) de las actividades de ${FINCAS[f].n} en el período.`))}</div>
  <h3>Por actividad</h3>${barras(act.slice(0,10).map(x=>({l:nomAct(x.k),v:x.v,f:fm})),y)}${act.length>10?`<p class="mute small">y ${act.length-10} ${act.length-10===1?'actividad':'actividades'} más (ver tabla).</p>`:''}
  <h3 style="margin-top:18px">Por trabajador</h3>${barras(tr.slice(0,12).map(x=>({l:x.k,v:x.v,f:fm})),y)}${tr.length>12?`<p class="mute small">y ${tr.length-12} ${tr.length-12===1?'trabajador':'trabajadores'} más (ver tabla).</p>`:''}
  <details class="tv noprint"><summary>Ver tabla de datos</summary>${tabla([{k:'k',l:'Trabajador'},{k:'n',l:'Registros',n:1,s:1},{k:'v',l:med==='dias'?'Jornadas':'Valor pagado',n:1,s:1,f:fm}],tr,{stack:false})}${tabla([{k:'k',l:'Actividad',v:r=>nomAct(r.k)},{k:'n',l:'Registros',n:1,s:1},{k:'v',l:med==='dias'?'Jornadas':'Valor pagado',n:1,s:1,f:fm}],act,{stack:false})}</details></div>`};
 out.innerHTML=`<div class="filters est-f">${fins.length>1?selHTML('efin','Finca',[['ambas','Ambas fincas'],['palma','Palma'],['platano','Plátano']],EST.fin):''}${selHTML('ed','Desde',meses.map(k=>[k,mesLargo(k)]),d)}${selHTML('eh','Hasta',meses.map(k=>[k,mesLargo(k)]),h)}${selHTML('emed','Medir en',[['total','Valor pagado ($)'],['dias','Jornadas de trabajadores']],med)}</div>
 <div class="card" style="margin-bottom:12px"><h3>${med==='dias'?'Jornadas de trabajadores':'Mano de obra pagada'} por mes${sel.length>1?', Palma contra Plátano':''}</h3>${grafico(gM)}${tablaDe(gM,'Mes')}</div>
 <div class="grid ${sel.length>1?'g2':''} est-j">${sel.map(bloque).join('')}</div>`;
 $('#efin')&&($('#efin').onchange=e=>{EST.fin=e.target.value;re()});$('#ed').onchange=e=>{EST.jd=e.target.value;re()};$('#eh').onchange=e=>{EST.jh=e.target.value;re()};$('#emed').onchange=e=>{EST.med=e.target.value;re()}}

/* ============ ACTIVIDADES ============ */
const estado=e=>`<span class="st s-${esc(e||'Pendiente')}">${esc(e||'Pendiente')}</span>`;
const esEnfunde=r=>/^7\.4\./.test(r.actividad||'');
const fCosecha=r=>{const d=pd(r.fecha);if(!d)return '';d.setDate(d.getDate()+56);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const cintasDe=r=>[r,...(r.otrosMat||[])].filter(x=>/^cinta/i.test(x.material||''));
const cintaDe=r=>cintasDe(r)[0]?.material||'';
const racimosDe=r=>sum(cintasDe(r),x=>x.cantMat)||num(r.cant);
const colsEnfunde=[{l:'Cajas/racimos',n:1,s:1,v:r=>esEnfunde(r)?racimosDe(r)/2:'',f:(v,r)=>r&&!esEnfunde(r)?'':nf(v)},
 {l:'Semana/racimos (cosecha)',v:r=>esEnfunde(r)?fdate(fCosecha(r))+' · Sem '+isoWeek(fCosecha(r))+(cintaDe(r)?' · '+cintaDe(r):''):'',h:r=>esEnfunde(r)?`${fdate(fCosecha(r))}<div class="small mute">Sem ${isoWeek(fCosecha(r))} · ${nf(racimosDe(r),0)} racimos${cintaDe(r)?' · '+esc(cintaDe(r)):''}</div>`:''}];
const matTxt=r=>matsDe(r).map(x=>(num(x.cantMat)?nf(x.cantMat)+' ':'')+(x.medida&&x.medida!=='Ninguno'?x.medida+' ':'')+x.material).join(' + ');
function colsAct(conFinca,finca){return [{k:'fecha',l:'Fecha',f:fdate},...(conFinca?[{k:'finca',l:'Finca',f:v=>FINCAS[v]?.n}]:[]),{l:'Sem',v:r=>isoWeek(r.fecha)},{k:'lote',l:'Lote'},{k:'trabajador',l:'Trabajador'},{k:'actividad',l:'Actividad',v:r=>nomAct(r.actividad)},{k:'jornal',l:'Jornal',n:1,s:1},{k:'precio',l:'Precio',n:1,f:money},{k:'bono',l:'Bono',n:1,s:1,f:money},{k:'total',l:'Total',n:1,s:1,f:money},{k:'cant',l:'Cant.',n:1},{k:'rend',l:'Rendimiento'},{l:'Material',v:matTxt},{k:'obs',l:'Observaciones'},{l:'Estado',h:r=>(COLA.de(r.id)?'<span class="st s-Local">Sin enviar</span> ':'')+estado(r.estado)+(r.nota?`<div class="small mute">${esc(r.nota)}</div>`:'')},{k:'creadoPor',l:'Registró'},...(finca!=='palma'?colsEnfunde:[])]}
function formAct(f,id,re,pre){FIN_ACT=f;const c0=CAT(f),listaMat=uniq([...c0.materiales,...prods().filter(p=>p.estado!=='Inactivo'&&['Insumos','Materiales'].includes(p.categoria)&&p.descripcion&&!c0.materiales.some(m=>prodPorNombre(m)?.codigo===p.codigo)).map(p=>p.descripcion)]);const ids={};const c=CAT(f),r=id?S.actividades.find(a=>a.id===id):{fecha:today(),sub:c.subfincas[0],jornal:1,bono:0,rend:'Ninguno',medida:'Ninguno',material:'',cantMat:0,cant:0,...(pre||{})};
 const mio=!id||r.creadoPor===ME.nombre;const puede=can('act',f,true)&&(esAsis()||ME.rol==='admin_platano'||(mio&&r.estado!=='Revisado'));
 const defs=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'sub',l:'Finca / sector',t:'sel',o:c.subfincas,blank:false},{k:'lote',l:'Lote',t:'sel',o:c.lotes},{k:'actividad',l:'Actividad',t:'dl',o:c.actividades,nom:nomAct,w:'w2'},
  ...(id?[{k:'trabajador',l:'Trabajador',t:'sel',o:trabajadoresEd(f,r.trabajador),w:'w2',blank:false}]:[]),{k:'jornal',l:'Jornal (días)',t:'num'},{k:'precio',l:'Precio ($ por jornal)',t:'num'},{k:'bono',l:'Bono ($)',t:'num'},{k:'_total',l:'Total $',t:'calc'},
  {k:'cant',l:'Cantidad (rendimiento)',t:'num'},{k:'rend',l:'Unidad de rendimiento',t:'sel',o:c.rendimientos},{k:'cantMat',l:'Cantidad de material',t:'num'},{k:'medida',l:'Medida',t:'sel',o:c.medidas},{k:'material',l:'Material usado (escriba o elija)',t:'dl',o:listaMat,w:'w2',ph:'Escriba o elija el material'},{k:'obs',l:'Observaciones',t:'area',w:'wf'}];
 const C2=f==='palma'?{a:'Cosecha de fruta (racimos)',r:'Racimos'}:{a:'7.1. Embarque',r:'Racimos'};
 const defs2=[{k:'t_actividad',l:'Actividad',t:'dl',o:c.actividades,nom:nomAct,w:'w2',ph:'ej. '+C2.a},{k:'t_cant',l:'Cantidad (rendimiento)',t:'num'},{k:'t_rend',l:'Unidad de rendimiento',t:'sel',o:c.rendimientos},
  {k:'t_cantMat',l:'Cantidad de material',t:'num'},{k:'t_medida',l:'Medida',t:'sel',o:c.medidas},{k:'t_material',l:'Material usado (escriba o elija)',t:'dl',o:listaMat,w:'w2',ph:'Escriba el material'},{k:'t_obs',l:'Observaciones',t:'area',w:'wf'}];
 const r2v={t_rend:'Ninguno',t_medida:'Ninguno',t_cant:0,t_cantMat:0};
 const chips=id?'':`${otrosMatHTML([])}<div style="margin-top:14px"><div class="row" style="justify-content:space-between"><b>Trabajadores de la casilla 1</b><span class="row wqr"><input id="wq" placeholder="Filtrar nombres…" aria-label="Filtrar nombres" style="max-width:220px">${esAsis()?'<button type="button" class="sm" id="nwb" aria-expanded="false" aria-controls="nw">+ Agregar nuevo</button>':''}</span></div>${esAsis()?nuevoTrabHTML(f):''}<p class="small mute" style="margin:2px 0 6px">Marque uno o varios: se crea un registro por cada trabajador con los mismos datos.</p><div class="chips" id="wch">${trabajadoresDe(f).map(t=>chipTrab(t)).join('')}</div></div><div id="polv" class="polv" hidden><h3>Cálculo de polvo Ana por flor</h3><p class="small mute" style="margin:0 0 8px">Escriba los kilos y las flores del día, y las flores que polinizó cada trabajador marcado. La app calcula los kilos de cada uno y los pone en «Cantidad de material».</p>
  <div class="fgrid"><label>Kilos utilizados en el día<input id="p_kg" type="number" step="any" inputmode="decimal"></label><label>Flores totales en el día<input id="p_fl" type="number" step="any" inputmode="decimal"></label><label>Kilos por flor<input id="p_kpf" readonly tabindex="-1" style="background:var(--bg);font-weight:700"></label></div>
  <div id="p_ws" style="margin-top:10px"></div></div></div>
  <div id="lab" class="lab" hidden></div>
  <div class="casilla c2"><h3>Casilla 2 · Todo el personal <span class="small mute">(sin pago · misma fecha, finca y lote)</span></h3><p class="small mute" style="margin:0 0 8px">Ej.: Cosecha de fruta (racimos) · 1313 Racimos. Si no aplica, deje la actividad vacía y solo se guarda la casilla 1.</p><div class="fgrid">${defs2.map(d=>F(d,r2v[d.k])).join('')}</div></div><div id="stk" class="stk" aria-live="polite"></div>`;
 const rev=id&&esAsis()?`<div class="card" style="margin-top:14px;background:var(--bg)"><b>Revisión</b> ${estado(r.estado)}<label style="margin-top:8px">Nota para el responsable<input id="rnota" value="${esc(r.nota||'')}"></label><p class="small mute" style="margin:6px 0 0">Registrado por ${esc(r.creadoPor)} ${r.creadoEn?'el '+new Date(r.creadoEn).toLocaleString('es-EC'):''}${r.enviadoEn?' sin internet, llegó al sistema el '+new Date(r.enviadoEn).toLocaleString('es-EC'):''}${r.editadoPor?' · editado por '+esc(r.editadoPor):''}</p></div>`:'';
 // Lo que se guardará: en registros nuevos, uno por trabajador marcado más el de «Todo el personal».
 let LAB=null;const conLab=o=>{const l=LAB?.leer();return l&&laborDe(f,o.actividad)===LAB.tipo()?{...o,lab:l}:l===null?{...o,lab:null}:o}; // datos de la labor (plantas, hectáreas…), los mismos para todos los trabajadores marcados
 const datos=()=>conLab({...calcAct(leer(dlg,defs)),otrosMat:leerOtrosMat()});
 const filas=()=>{const o=datos();if(id)return [o];const ws=$$('#wch input:checked').map(x=>x.value),P=polvoAna(),t=leer(dlg,defs2);
  return [...(o.actividad?ws:[]).map(w=>P?{...o,cantMat:r2(P.kpf*(P.flw[w]||0)),trabajador:w}:{...o,trabajador:w}),...(t.t_actividad?[{material:t.t_material,cantMat:t.t_cantMat,medida:t.t_medida,trabajador:TODO_P}]:[])]};
 const medidaMala=()=>{for(const x of filas()){const m=consumosDe(x,r).mal[0];if(m){toast(`«${m.material}» se lleva en ${m.p.unidad} en el inventario: escriba la cantidad en ${m.p.unidad} (medida que corresponda o «Ninguno»)`);return true}}return false};
 const faltaNuevo=()=>{const w=$('#nw'),x=$('#nwn')?.value.trim();if(!w||w.hidden||!x)return false;$('#nwe').textContent='Falta agregar a «'+x+'»: pulse Agregar, o Cancelar si no va.';w.scrollIntoView({block:'center'});$('#nwn').focus();return true};
 const B=[];
 if(id&&puede)B.push({l:'Eliminar',c:'del',f:()=>{confirmar('¿Eliminar este registro de actividad?'+((r.consumos||[]).length?' El material que se había descontado vuelve al inventario.':''),async()=>{await DB.del('actividades',id);await traerStock();toast('Eliminado');re()});return false}});
 if(id&&esAsis()){B.push({l:'Marcar observado',c:'ghost',f:async()=>{if(faltaNuevo()||medidaMala())return false;await DB.upd('actividades',id,{...conConsumo(datos(),r),estado:'Observado',nota:$('#rnota').value});await traerStock();toast('Marcado como observado');re()}});B.push({l:'Guardar y marcar revisado',c:'pri',f:async()=>{if(faltaNuevo()||medidaMala())return false;await DB.upd('actividades',id,{...conConsumo(datos(),r),estado:'Revisado',nota:$('#rnota').value,revisadoPor:ME.nombre});await traerStock();toast('Revisado');re()}})}
 else if(puede)B.push({l:id?'Guardar cambios':'Guardar registro',c:f==='palma'?'pri':'pl',f:async()=>{const o=datos();if(!o.fecha){toast('La fecha es obligatoria');return false}if(faltaNuevo()||medidaMala())return false;if(id&&!o.actividad){toast('La actividad es obligatoria');return false}
  if(id){await DB.upd('actividades',id,{...conConsumo(o,r),estado:esAsis()?r.estado:'Pendiente'});await traerStock();toast(COLA.de(id)?'Cambios guardados en este equipo, por enviar':'Cambios guardados')}
  else{const ws=$$('#wch input:checked').map(x=>x.value),t=leer(dlg,defs2),hay2=!!t.t_actividad;
   if(ws.length&&!o.actividad){toast('Escriba la actividad de la casilla 1');return false}
   if(o.actividad&&!ws.length){toast('Marque al menos un trabajador en la casilla 1');return false}
   if(!ws.length&&!hay2){toast('Llene la casilla 1 (trabajadores) o la casilla 2 (Todo el personal)');return false}
   const P=polvoAna();if(P){if(!(P.kg>0&&P.fl>0)){toast('Escriba los kilos y las flores totales del día');return false}
    const falta=ws.filter(w=>!(P.flw[w]>0));if(falta.length){toast('Escriba las flores polinizadas de: '+falta.join(', '));return false}}
   const msg=[];if(ws.length){if(P){const res=[];for(const w of ws)res.push(await guardarActs(f,{...o,cant:P.flw[w],rend:'Flores',cantMat:r2(P.kpf*P.flw[w]),medida:o.medida&&o.medida!=='Ninguno'?o.medida:'Kg',material:o.material&&o.material!=='Ninguno'?o.material:(c.materiales.find(m=>/polvo ana/i.test(m))||'Polvo Ana'),kgDia:P.kg,floresDia:P.fl,kgPorFlor:P.kpf},[w],ids));msg.push('Casilla 1: '+ws.length+' trabajador(es) con su polvo Ana')}
    else msg.push('Casilla 1: '+await guardarActs(f,o,ws,ids))}
   if(hay2){const o2=conLab(calcAct({fecha:o.fecha,sub:o.sub,lote:o.lote,actividad:t.t_actividad,jornal:0,precio:0,bono:0,cant:t.t_cant,rend:t.t_rend||'Ninguno',cantMat:t.t_cantMat,medida:t.t_medida||'Ninguno',material:t.t_material,obs:t.t_obs}));
    msg.push('Casilla 2: '+await guardarActs(f,o2,[TODO_P],ids))}
   await traerStock();toast(msg.join(' · '))}re()}});
 modal((id?'Actividad':'Nueva actividad')+' · '+FINCAS[f].n,`${!puede&&id?'<p class="note">Solo lectura: este registro ya fue revisado o pertenece a otro usuario.</p>':''}${id?`<div class="fgrid">${defs.map(d=>F(d,r[d.k])+(d.k==='trabajador'&&esAsis()?`<div class="wf"><button type="button" class="sm" id="nwb" aria-expanded="false" aria-controls="nw">+ Agregar nuevo trabajador o cuadrilla</button>${nuevoTrabHTML(f)}</div>`:'')).join('')}</div>${otrosMatHTML(r.otrosMat||[])}<div id="lab" class="lab" hidden></div><div id="stk" class="stk" aria-live="polite"></div>`:`<div class="fgrid">${defs.slice(0,3).map(d=>F(d,r[d.k])).join('')}</div><div class="casilla c1"><h3>Casilla 1 · Trabajadores <span class="small mute">(con pago)</span></h3><div class="fgrid">${defs.slice(3).map(d=>F(d,r[d.k])).join('')}</div>`}${chips}${rev}`,B);
 const upd=()=>{const o=leer(dlg,defs);$('#f__total').value=money(o.jornal*o.precio+o.bono)};dlg.querySelectorAll('input,select').forEach(e=>e.addEventListener('input',upd));upd();
 LAB=labForm(f,r,id,filas);const vis=()=>{const e=$('#stk');if(e)e.innerHTML=avisoStock(f,filas(),r);LAB.pinta()};bindOtrosMat(c.medidas,vis);
 const cuerpo=dlg.querySelector('.db');cuerpo.addEventListener('input',()=>setTimeout(vis));cuerpo.addEventListener('change',()=>setTimeout(vis));vis();
 if(CFG.modo==='supabase')Promise.all([DB.load('movs'),DB.load('productos')]).then(()=>{if(cuerpo.isConnected)vis()}).catch(()=>{});
 if(id&&$('#nw'))bindNuevoTrab(f);
 if(!id){$('[name=t_actividad]').oninput=e=>{const u=$('[name=t_rend]');if(/racimo|cosecha|embarque|enfund/i.test(e.target.value)&&u.value==='Ninguno')u.value='Racimos'};$('#wq').oninput=e=>{const q=e.target.value.toLowerCase();$$('#wch label').forEach(l=>l.hidden=!l.textContent.toLowerCase().includes(q))};
  const flw={};
  const pinta=()=>{const on=/poliniz/i.test($('[name=actividad]').value);$('#polv').hidden=!on;if(!on){llenaMat(null,[]);return}
   $$('#p_ws input').forEach(x=>flw[x.dataset.w]=x.value);const P=polvoAna(),ws=$$('#wch input:checked').map(x=>x.value);
   $('#p_kpf').value=P&&P.kpf?String(+P.kpf.toFixed(6)).replace('.',','):'';
   $('#p_ws').innerHTML=ws.length?`<table class="ptab"><thead><tr><th>Trabajador</th><th>Flores polinizadas</th><th>Kilos utilizados</th></tr></thead><tbody>${ws.map(w=>`<tr><td>${esc(w)}</td><td><input type="number" step="any" inputmode="decimal" data-w="${esc(w)}" value="${esc(flw[w]||'')}"></td><td class="n" data-k="${esc(w)}"></td></tr>`).join('')}</tbody></table>`:'<p class="small mute">Marque los trabajadores para escribir sus flores.</p>';
   const calc=()=>{const P=polvoAna();$$('#p_ws [data-k]').forEach(td=>{const v=P&&P.kpf&&P.flw[td.dataset.k]?r2(P.kpf*P.flw[td.dataset.k]):'';td.textContent=v===''?'':nf(v)+' kg'});llenaMat(P,ws)};
   $$('#p_ws input').forEach(x=>x.oninput=()=>{flw[x.dataset.w]=x.value;calc()});calc()};
  ['[name=actividad]','#p_kg','#p_fl'].forEach(q=>$(q).addEventListener('input',pinta));$('#wch').addEventListener('change',pinta);if($('#nw'))bindNuevoTrab(f);pinta()}}
/* --- trabajador, personal o cuadrilla nueva, sin salir del registro (solo la asistente, igual que Catálogos) --- */
// La lista de la finca más los nombres con actividades de los últimos 60 días que aún no estén en ella (por ejemplo, los cargados desde el Excel).
function trabajadoresDe(f){const d=pd(today());d.setDate(d.getDate()-60);const lim=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),v=new Set();
 return [...CAT(f).trabajadores,...(S.actividades||[]).filter(a=>a.finca===f&&a.fecha>=lim).map(a=>String(a.trabajador||'').trim())].filter(t=>t&&!esTodo(t)&&!v.has(normM(t))&&v.add(normM(t)))}
// Al corregir un registro: el nombre que tiene, todos los de la finca en orden alfabético y «Todo el personal».
const trabajadoresEd=(f,t)=>[...trabajadoresDe(f).filter(x=>normM(x)!==normM(t)),...(t&&!esTodo(t)?[t]:[])].sort((a,b)=>a.localeCompare(b,'es')).concat(esTodo(t)?t:TODO_P);
const chipTrab=(t,on)=>`<label><input type="checkbox" value="${esc(t)}" ${on?'checked':''}>${esc(t)}</label>`;
const nuevoTrabHTML=f=>`<div id="nw" class="nw" hidden><div class="fgrid"><label>Qué va a agregar<select id="nwt"><option value="t">Trabajador o personal</option><option value="c">Cuadrilla</option></select></label><label class="w2"><span id="nwl">Nombre y apellido</span><input id="nwn" autocomplete="off" maxlength="60"></label></div><p class="small mute" style="margin:8px 0">Queda guardado en la lista de Finca ${esc(FINCAS[f].n)} para los próximos registros.</p><p id="nwe" class="perr" role="alert"></p><div class="row"><button type="button" class="sm pri" id="nwo">Agregar</button><button type="button" class="sm ghost" id="nwx">Cancelar</button></div></div>`;
async function guardaTrab(f,n){if(CFG.modo==='supabase')await DB.load('catalogos'); // la lista al día, para no borrar lo que se agregó desde otro equipo
 const L=CAT(f).trabajadores;if(L.some(t=>normM(t)===normM(n)))return;
 const T=[...L.filter(t=>!esTodo(t)),n,...L.filter(esTodo)];
 if(S.catalogos.some(x=>x.id===f))await DB.upd('catalogos',f,{trabajadores:T});else await DB.add('catalogos',{id:f,trabajadores:T})}
// Sirve en «Nueva actividad» (marca la casilla) y al corregir un registro (lo elige en la lista «Trabajador»).
function bindNuevoTrab(f){const sel=$('select[name=trabajador]'),nw=$('#nw'),b=$('#nwb'),q=$('#wq'),n=$('#nwn'),t=$('#nwt'),er=$('#nwe'),ok=$('#nwo');
 const abre=v=>{nw.hidden=!v;b.setAttribute('aria-expanded',v);er.textContent='';if(v){if(!n.value&&q)n.value=q.value.trim();n.focus()}else n.value=''};
 b.onclick=()=>abre(nw.hidden);$('#nwx').onclick=()=>{abre(false);b.focus()};
 t.onchange=()=>{$('#nwl').textContent=t.value==='c'?'Nombre de la cuadrilla (ej. Embarque)':'Nombre y apellido'};
 n.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok.click()}};
 ok.onclick=async()=>{let x=n.value.trim().replace(/\s+/g,' ');er.textContent='';
  if(t.value==='c'&&x&&!/^cuadrilla\b/i.test(x))x='Cuadrilla de '+x.replace(/^de\s+/i,'');
  if(!/\p{L}{2}/u.test(x)||/^cuadrilla(\s+de)?$/i.test(x)){er.textContent='Escriba el nombre.';n.focus();return}
  if(esTodo(x)){er.textContent=(sel?'«Todo el personal» ya está al final de la lista.':'«Todo el personal» se registra en la casilla 2.');return}
  const busca=()=>(sel?[...sel.options]:$$('#wch input')).find(i=>normM(i.value)===normM(x));let i=busca();const ya=!!i;
  if(!ya){ok.disabled=true;ok.textContent='Guardando…';
   try{await guardaTrab(f,x)}catch(e){console.error(e);if(nw.isConnected)er.textContent=e.red?'Sin internet no se puede agregar a la lista. Intente cuando vuelva la señal.':'No se pudo guardar: '+e.message;return}
   finally{ok.disabled=false;ok.textContent='Agregar'}
   toast('Se agregó a la lista: '+x);if(!nw.isConnected)return; // cerró la ventana mientras se guardaba
   if(sel)sel.add(new Option(x),0);else $('#wch').insertAdjacentHTML('afterbegin',chipTrab(x));i=busca()}
  if(sel){sel.value=i.value;abre(false);sel.dispatchEvent(new Event('change',{bubbles:true}));sel.focus();if(ya)toast(i.value+' ya estaba en la lista: quedó elegido');return}
  q.value='';$$('#wch label').forEach(l=>l.hidden=false);i.checked=true;abre(false);i.dispatchEvent(new Event('change',{bubbles:true}));
  i.closest('label').scrollIntoView({block:'nearest'});i.focus({preventScroll:true});if(ya)toast(i.value+' ya estaba en la lista: quedó marcado')}}
// Más de un material en la misma actividad (ej. enfunde: cinta + funda + corbatín). Usa la lista del campo «Material usado».
const otroMatFila=(x,meds)=>`<div class="omat"><input list="f_material_l" data-m="material" aria-label="Material" placeholder="Material" value="${esc(x.material||'')}" autocomplete="off"><input type="number" step="any" inputmode="decimal" data-m="cantMat" aria-label="Cantidad" placeholder="Cantidad" value="${esc(x.cantMat||'')}"><select data-m="medida" aria-label="Medida">${opts(meds,x.medida||'Ninguno')}</select><button type="button" class="sm del" data-rmm aria-label="Quitar material">✕</button></div>`;
const otrosMatHTML=L=>`<div class="omats"><b>Otros materiales usados</b> <span class="small mute">(ej. además de la cinta: fundas, corbatines, protectores)</span><div id="oml">${L.map(x=>otroMatFila(x,CAT(FIN_ACT).medidas)).join('')}</div><button type="button" class="sm ghost" id="omadd">+ Agregar otro material</button></div>`;
const leerOtrosMat=()=>$$('#oml .omat').map(d=>{const g=k=>d.querySelector(`[data-m=${k}]`).value;return {material:g('material').trim(),cantMat:num(g('cantMat')),medida:g('medida')}}).filter(x=>x.material);
function bindOtrosMat(meds,vis){const L=$('#oml');if(!L)return;$('#omadd').onclick=()=>{L.insertAdjacentHTML('beforeend',otroMatFila({},meds));L.lastElementChild.querySelector('input').focus()};
 L.onclick=e=>{const b=e.target.closest('[data-rmm]');if(b){b.closest('.omat').remove();vis()}}}
// Aviso en vivo: qué se va a descontar, cuánto hay y cuánto queda.
function avisoStock(f,filas,prev){const B=FINCAS[f].bodega;if(prev?.creadoPor==='Histórico Excel')return matsDe(prev).length?'<p class="small mute">Registro histórico del Excel: no mueve el inventario.</p>':'';
 const T=new Map(),sin=new Set(),mal=new Map(),quien=new Map();
 filas.forEach(a=>{const c=consumosDe(a,prev);c.sin.forEach(x=>sin.add(x.material));c.mal.forEach(x=>mal.set(x.material,x.p.unidad));c.out.forEach(x=>{T.set(x.codigo,{...x,cant:num(T.get(x.codigo)?.cant)+x.cant,n:(T.get(x.codigo)?.n||0)+1});const q=quien.get(x.codigo)||new Set();q.add(esTodo(a.trabajador)?2:1);quien.set(x.codigo,q)})});
 if(!T.size&&!sin.size&&!mal.size)return '';let h=`<h3>Descuento del inventario · ${esc(B)}</h3>`;
 T.forEach(x=>{const ya=sum((prev?.consumos||[]).filter(c=>c.codigo===x.codigo),c=>c.cant),hay=r4(stock(x.codigo,B)+ya),q=r4(hay-x.cant);
  h+=`<p class="${q<0?'neg':''}"><b>${esc(x.producto)}</b>: hay ${nf(hay)}, se descuentan <b>${nf(x.cant)}</b>${x.n>1?` (suma de ${x.n} registros)`:''}, quedan <b>${nf(q)} ${esc(x.unidad)}</b>${q<0?'<br>El stock no alcanza. Puede guardar, pero falta registrar la compra o el conteo de bodega.':''}${quien.get(x.codigo).size>1?'<br>Este material está en las dos casillas y se descuenta en ambas. Si es el mismo material, déjelo solo en una.':''}</p>`});
 mal.forEach((u,m)=>h+=`<p class="neg"><b>${esc(m)}</b>: el inventario lo lleva en ${esc(u)}. Escriba la cantidad en ${esc(u)}.</p>`);
 sin.forEach(m=>h+=`<p class="neg"><b>${esc(m)}</b>: todavía no está en el inventario, no se descontará.</p>`);return h}
function llenaMat(P,ws){const cm=$('[name=cantMat]'),ca=$('[name=cant]'),lb=cm.parentElement.firstChild;
 if(!P){if(cm.readOnly){cm.readOnly=ca.readOnly=false;cm.style.background=ca.style.background='';lb.textContent='Cantidad de material'}return}
 cm.readOnly=ca.readOnly=true;cm.style.background=ca.style.background='#fffbe6';
 const kg=w=>P.kpf&&P.flw[w]?r2(P.kpf*P.flw[w]):0;
 cm.value=ws.length?r2(ws.reduce((t,w)=>t+kg(w),0)):0;ca.value=ws.reduce((t,w)=>t+(P.flw[w]||0),0);
 lb.textContent=ws.length>1?'Cantidad de material (suma de '+ws.length+' trabajadores)':'Cantidad de material';
 const rd=$('[name=rend]');if([...rd.options].some(o=>o.value==='Flores'))rd.value='Flores';
 const md=$('[name=medida]');if(md.value==='Ninguno'||!md.value)md.value='Kg';
 const mt=$('[name=material]');if(!mt.value||mt.value==='Ninguno')mt.value=CAT(FIN_ACT).materiales.find(m=>/polvo ana/i.test(m))||'Polvo Ana'}
// Polvo Ana: kilos por flor = kilos del día ÷ flores totales; kilos del trabajador = kilos por flor × sus flores.
function polvoAna(){const b=$('#polv');if(!b||b.hidden)return null;const kg=num($('#p_kg').value),fl=num($('#p_fl').value),flw={};
 $$('#p_ws input').forEach(x=>flw[x.dataset.w]=num(x.value));return {kg,fl,kpf:kg>0&&fl>0?kg/fl:0,flw}}
let FIN_ACT='palma';const TODO_P='Todo el personal',esTodo=t=>normA(t)===normA(TODO_P);
const grupoAct=a=>[a.fecha,a.finca,a.lote||''].join('|');
const enPares=R=>[...R].sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||'')||(a.finca||'').localeCompare(b.finca||'')||String(a.lote||'').localeCompare(String(b.lote||''),'es',{numeric:true})||(esTodo(a.trabajador)-esTodo(b.trabajador))||(b.creadoEn||'').localeCompare(a.creadoEn||''));
const clsPar=(r,prev)=>[prev&&grupoAct(prev)!==grupoAct(r)?'gtop':'',esTodo(r.trabajador)?'c2row':''].join(' ').trim();
// Dos registros con la misma clave (finca, fecha, lote, actividad y trabajador) son «iguales»; puede haber varios.
const normA=v=>String(v??'').trim().toLowerCase();
const claveAct=a=>[a.finca,a.fecha,a.lote||'',normA(a.actividad),normA(a.trabajador)].join('|');
// Las cuadrillas repiten la misma labor varias veces en un día (una por persona): cada ingreso es un registro aparte, aunque sea igual a otro.
// Lo único que evita copias por accidente (doble clic, reintento, envío sin internet) es el id con que nace cada registro.
const cuantosIguales=o=>S.actividades.filter(a=>claveAct(a)===claveAct(o)).length;
const puedeAct=a=>esAsis()||ME.rol==='admin_platano'||(a.creadoPor===ME.nombre&&a.estado!=='Revisado');
const esDupl=e=>/23505|duplicate key|unique/i.test(e?.message||'');
async function guardarActs(f,o,ws,ids){
 if(CFG.modo==='supabase')try{await DB.load('actividades',15000)}catch(e){if(!pasajero(e))throw e} // lo último de la base; sin internet, lo que hay en el equipo
 let nuevos=0,act=0,omit=0;const add=[];
 for(const w of ws){const fila={...o,finca:f,trabajador:w},ex=ids[w]&&S.actividades.find(a=>a.id===ids[w]); // solo si esta misma ventana ya lo había guardado
  if(ex){if(!puedeAct(ex)){omit++;continue}
   await DB.upd('actividades',ex.id,{...conConsumo({otrosMat:[],...fila},ex),estado:esAsis()?ex.estado:'Pendiente'});act++}
  else{ids[w]=ids[w]||uid();add.push({...conConsumo(fila),id:ids[w],estado:esAsis()?'Revisado':'Pendiente'})}}
 for(const row of add){try{await DB.add('actividades',row);nuevos++}
  catch(e){if(!esDupl(e))throw e;
   await DB.load('actividades');if(!S.actividades.some(a=>a.id===row.id))throw e; // el envío anterior sí llegó: se actualiza ese mismo registro
   const{id:_,...resto}=row;await DB.upd('actividades',row.id,resto);act++}}
 const van=Math.max(0,...add.map(cuantosIguales));
 if(CFG.modo==='supabase'&&(RED.off||RED.vencida)&&(nuevos||act))return plural(nuevos+act,'registro guardado','registros guardados')+' en este equipo, por enviar'+(omit?' · '+omit+' no se cambiaron porque ya fueron revisados o son de otro usuario':'');
 return [nuevos?nuevos+' registro(s) nuevo(s)'+(van>1?` (con este ya van ${van} iguales ese día)`:''):'',act?act+' registro(s) ya existía(n) y se actualizaron':'',omit?omit+' no se cambiaron porque ya fueron revisados o son de otro usuario':''].filter(Boolean).join(' · ')||'Sin cambios'}
// «Actualizar»: elegir un registro ya guardado y corregirlo (modifica el mismo registro, no crea otro).
async function elegirActualizar(f,re){
 if(CFG.modo==='supabase'){try{await DB.load('actividades',15000)}catch(e){toast(pasajero(e)?'Sin internet: se muestra lo que hay en este equipo':'No se pudo traer lo último de la base')}}
 const editable=a=>a.finca===f&&(esAsis()||ME.rol==='admin_platano'||(a.creadoPor===ME.nombre&&a.estado!=='Revisado'));
 const E=S.actividades.filter(editable);const mias=E.filter(a=>a.creadoPor!=='Histórico Excel');
 const fechas=uniq((mias.length?mias:E).map(a=>a.fecha)).sort().reverse();
 re();
 if(!fechas.length){toast('No tiene registros que pueda actualizar');return}
 const pinta=fe=>{const L=E.filter(a=>a.fecha===fe).sort((a,b)=>(a.trabajador||'').localeCompare(b.trabajador||''));
  $('#alist').innerHTML=L.length?L.map(a=>`<button class="ghost" data-id="${esc(a.id)}" style="display:block;width:100%;text-align:left;margin:4px 0"><b>${esc(a.trabajador)}</b> · ${esc(nomAct(a.actividad))} · Lote ${esc(a.lote||'-')} · ${nf(a.jornal)} jornal · ${money(a.total)} ${estado(a.estado)}</button>`).join(''):'<p class="mute">No hay registros en esa fecha.</p>';
  $$('#alist [data-id]').forEach(b=>b.onclick=()=>formAct(f,b.dataset.id,re))};
 modal('Actualizar actividad · '+FINCAS[f].n,`<p class="note">Elija el registro que quiere corregir. Los cambios se guardan sobre el mismo registro, sin duplicarlo.</p><label>Fecha<input type="date" id="afe" value="${fechas[0]}"></label><div id="alist" style="margin-top:10px"></div>`,[]);
 $('#afe').onchange=e=>pinta(e.target.value);pinta(fechas[0])}
const calcAct=o=>({...o,...('material' in o?{material:o.material||'Ninguno'}:{}),total:r2(o.jornal*o.precio+o.bono)});
function vAct(m,f){const k='act'+f;TAB[k]=TAB[k]||'reg';
 // El Reporte General vive en Pagos; al responsable de Plátano, que no ve pagos, se le deja aquí, sin valores.
 const verGen=f==='platano'&&!can('pagos',f,false);if(TAB[k]==='gen'&&!verGen)TAB[k]='reg';const c=CAT(f);
 const re=()=>vAct(m,f);const A=S.actividades.filter(a=>a.finca===f);
 const resp=ME.rol.startsWith('resp_');
 m.innerHTML=cab(f,'act',`${can('act',f,true)?`<button class="${f==='palma'?'pri':'pl'}" id="nuevo">+ Nueva actividad</button><button class="ghost" id="actu">Actualizar</button>${esAsis()?'<button class="ghost" id="subx">Subir Excel</button>':''}`:''}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+
 (resp?`<p class="mute" style="margin-top:-6px">Lo que registre aquí lo revisa la asistente de producción. Puede corregir sus registros mientras estén pendientes u observados.</p>`:'')+
 tabs([['reg','Registro diario'],['trab','Resumen por trabajador'],['actv','Resumen por actividad'],['mat','Rendimiento y materiales'],...(verGen?[['gen','Reporte General']]:[])],TAB[k])+filtroHTML(k,[{k:'lote',l:'Lote',o:c.lotes},{k:'trabajador',l:'Trabajador',o:uniq(A.map(a=>a.trabajador)).sort()},{k:'actividad',l:'Actividad',o:uniq(A.map(a=>a.actividad)).sort()},{k:'estado',l:'Estado',o:['Pendiente','Observado','Revisado']},...(resp?[{k:'creadoPor',l:'Registrado por',o:uniq(A.map(a=>a.creadoPor))}]:[])])+'<div id="kp"></div><div id="out"></div>';
 const R=aplicaFiltro(A,k,['lote','trabajador','actividad','estado','creadoPor']);const out=$('#out');let cols=colsAct(false,f),rows=R,arma;
 if(TAB[k]==='gen'){}
 else if(TAB[k]==='reg'){const fl=FIL[k];out.innerHTML=`${esAsis()&&R.some(a=>a.estado!=='Revisado')?`<div class="row" style="margin-bottom:8px"><button class="sm ghost" id="revall">Marcar como revisados los ${R.filter(a=>a.estado!=='Revisado').length} registros filtrados</button></div>`:''}`+tabla(cols,enPares(R),{click:1,page:fl.page||0,rowCls:clsPar});bindTabla(out,id=>formAct(f,id,re),p=>{fl.page=p;re()});
  const ra=$('#revall');if(ra)ra.onclick=()=>confirmar('¿Marcar como revisados todos los registros filtrados?',async()=>{for(const a of R.filter(a=>a.estado!=='Revisado'))await DB.upd('actividades',a.id,{estado:'Revisado',revisadoPor:ME.nombre});toast('Listo');re()})}
 else if(TAB[k]==='trab'){const P=R=>pivot(R,a=>a.trabajador,{dias:a=>a.jornal,bono:a=>a.bono,total:a=>a.total}).sort((a,b)=>b.total-a.total);rows=P(R);arma=L=>[{cols,rows:P(L)}];cols=[{k:'k',l:'Trabajador'},{k:'n',l:'Registros',n:1,s:1},{k:'dias',l:'Jornales',n:1,s:1},{k:'bono',l:'Bonos',n:1,s:1,f:money},{k:'total',l:'Total a pagar',n:1,s:1,f:money}];out.innerHTML=tabla(cols,rows)}
 else if(TAB[k]==='actv'){const P=R=>pivot(R,a=>a.actividad,{dias:a=>a.jornal,total:a=>a.total,cant:a=>a.cant}).sort((a,b)=>b.total-a.total);rows=P(R);arma=L=>[{cols,rows:P(L)}];cols=[{k:'k',l:'Actividad',v:r=>nomAct(r.k)},{k:'n',l:'Registros',n:1,s:1},{k:'dias',l:'Jornales',n:1,s:1},{k:'cant',l:'Cantidad (rend.)',n:1},{k:'total',l:'Total',n:1,s:1,f:money}];out.innerHTML=`<div class="grid g2"><div>${tabla(cols,rows)}</div><div class="card">${barras(rows.slice(0,12).map(x=>({l:nomAct(x.k),v:x.total,f:money})),f==='platano'?'y':'')}</div></div>`}
 else{const pR=R=>pivot(R.filter(a=>a.cant>0),a=>a.actividad+' · '+a.rend,{cant:a=>a.cant}),pM=R=>pivot(R.flatMap(matsDe).filter(a=>a.cantMat>0),a=>a.material+(a.medida&&a.medida!=='Ninguno'?' ('+a.medida+')':''),{cant:a=>a.cantMat}),r1=pR(R),r2_=pM(R);
  arma=L=>[{titulo:'Rendimiento por actividad',cols:[{k:'k',l:'Actividad · unidad',v:r=>nomAct(r.k)},{k:'n',l:'Registros',n:1},{k:'cant',l:'Cantidad',n:1}],rows:pR(L).sort((a,b)=>b.cant-a.cant)},{titulo:'Materiales usados',cols,rows:pM(L).sort((a,b)=>b.cant-a.cant)}];
  rows=r2_;cols=[{k:'k',l:'Material'},{k:'n',l:'Registros',n:1},{k:'cant',l:'Cantidad usada',n:1}];
  out.innerHTML=`<div class="grid g2"><div><h3>Rendimiento por actividad</h3>${tabla([{k:'k',l:'Actividad · unidad',v:r=>nomAct(r.k)},{k:'n',l:'Registros',n:1},{k:'cant',l:'Cantidad',n:1}],r1.sort((a,b)=>b.cant-a.cant),{foot:false})}</div><div><h3>Materiales usados</h3>${tabla(cols,r2_.sort((a,b)=>b.cant-a.cant),{foot:false})}</div></div>`}
 bindTabs(m,t=>{TAB[k]=t;re()});bindFiltro(m,k,re);const n=$('#nuevo');if(n)n.onclick=()=>formAct(f,null,re);const sx=$('#subx');if(sx)sx.onclick=()=>subirExcel(f,re);const ac=$('#actu');if(ac)ac.onclick=async()=>{ac.disabled=true;ac.textContent='Cargando…';try{await elegirActualizar(f,re)}finally{ac.disabled=false;ac.textContent='Actualizar'}};$('#exp').onclick=()=>exportar(cols,rows,'Actividades '+FINCAS[f].n);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'act'),cols,base:porDia(enPares(R)),arma,firmas:1});
 if(TAB[k]==='gen'){const fl=FIL[k],H=R.filter(a=>a.fecha),sm=uniq(H.map(a=>lunes(a.fecha))).sort(),corta=!fl.desde&&!fl.hasta&&sm.length>2; // sin fechas elegidas: las dos últimas semanas
  rgPinta(f,corta?H.filter(a=>lunes(a.fecha)>=sm[sm.length-2]):H);
  $('#kp').insertAdjacentHTML('afterbegin',`<p class="mute">Qué hizo cada trabajador, día por día, con sus días laborados. «Todo el personal» va al inicio de cada semana y no suma días; sus insumos se reparten entre quienes fumigaron, según los tanques de cada uno.${corta?' Se muestran las dos últimas semanas; para ver otras, elija Desde y Hasta.':''}</p>`)}}
const porDia=R=>[...R].sort(porFecha); // en papel, del día más antiguo al más nuevo

function vRevision(m){const k='rev';FIL[k]=FIL[k]||{desde:'',hasta:'',q:'',estado:'Pendiente'};const re=()=>vRevision(m);
 const A=S.actividades;const R=enPares(aplicaFiltro(A,k,['finca','estado','creadoPor']));const pend=f=>A.filter(a=>a.finca===f&&a.estado==='Pendiente').length;
 m.innerHTML=`<div class="head"><div><h1>Revisión de actividades</h1><p class="mute" style="margin:0">Registros que ingresan los responsables de cada finca. Ábralos para revisar, corregir o dejar una observación.</p></div><button class="ghost noprint" id="pdf">Descargar PDF</button></div>
 <div class="grid g4" style="margin-bottom:14px">${['palma','platano'].map(f=>`<div class="card kpi ci f-${f}"><span class="kic">${ico('act')}</span><b>${pend(f)}</b><span>Pendientes · Finca ${FINCAS[f].n}</span></div>`).join('')}<div class="card kpi ci f-obs"><span class="kic">${ico('revision')}</span><b>${A.filter(a=>a.estado==='Observado').length}</b><span>Con observación</span></div></div>`
 +filtroHTML(k,[{k:'finca',l:'Finca',o:['palma','platano']},{k:'estado',l:'Estado',o:['Pendiente','Observado','Revisado']},{k:'creadoPor',l:'Registrado por',o:uniq(A.map(a=>a.creadoPor))}])+`<div id="out"></div>`;
 const out=$('#out');out.innerHTML=(R.some(a=>a.estado==='Pendiente')?`<div class="row" style="margin-bottom:8px"><button class="sm ghost" id="revall">Marcar ${R.filter(a=>a.estado==='Pendiente').length} pendientes filtrados como revisados</button></div>`:'')+tabla(colsAct(true),R,{click:1,page:FIL[k].page||0,rowCls:clsPar});
 bindTabla(out,id=>formAct(A.find(a=>a.id===id).finca,id,re),p=>{FIL[k].page=p;re()});bindFiltro(m,k,re);$('#pdf').onclick=()=>pdfAbre({titulo:'Revisión de actividades',cols:colsAct(true),base:porDia(R),firmas:1});
 const ra=$('#revall');if(ra)ra.onclick=()=>confirmar('¿Marcar como revisados los pendientes filtrados?',async()=>{for(const a of R.filter(a=>a.estado==='Pendiente'))await DB.upd('actividades',a.id,{estado:'Revisado',revisadoPor:ME.nombre});toast('Listo');re()})}

/* ============ PAGOS ACTIVIDADES (PALMA Y PLÁTANO) ============ */
// Igual que la hoja «ACTIVIDADES» del Excel (tablas dinámicas sobre GOLONDRINAS): sale de Control de actividades
// diarias de Palma, sin las filas «Todo el personal». Suma de jornal, promedio de precio, suma de bono y de total.
/* --- Reporte General: como el «Registro semanal» del Excel --- */
// Una tabla por semana: trabajadores en filas, lunes a domingo en columnas y, en cada casilla, actividad, lote, detalle e insumos.
// Días laborados = fechas distintas con algún registro a su nombre: dos actividades el mismo día cuentan un solo día.
// Las filas «Todo el personal» van al inicio, porque ahí se anotan insumos y cosecha de la cuadrilla, y no suman días.
const RG_COL=[[/deshoje/,'vd'],[/deshije/,'nj'],[/apuntal|cujes/,'am'],[/enfund|corbat/,'yl'],[/fertiliz/,'ow'],[/maleza \(fumig|fumig|insectos|sigatoka/,'az'],[/maleza|chapea|limpieza de terreno/,'gr'],[/poliniz/,'rs'],[/cosecha|corte|embarque/,'vc'],[/poda|deschante/,'tl'],[/semilla|siembra/,'sm']];
const rgCol=a=>(RG_COL.find(([x])=>x.test(normM(a)))||[,'ot'])[1];
// Embarque (7.1): la cinta dice de qué color eran los racimos, no es un insumo gastado.
const rgDet=r=>r.det||(/^7\.1\./.test(r.actividad)&&r.finca==='platano'?[[num(r.cant)?nf(r.cant)+(r.rend&&r.rend!=='Ninguno'?' '+r.rend:''):num(r.cantMat)?nf(r.cantMat)+' Racimos':'',['','ninguno'].includes(normM(r.material))?'':'('+r.material.toLowerCase()+')',r.obs&&normM(r.obs)!=='s/n'?r.obs:''].filter(Boolean).join(' ')].filter(Boolean):[num(r.cant)?nf(r.cant)+(r.rend&&r.rend!=='Ninguno'?' '+r.rend:''):'',matTxt(r)?'Insumos: '+matTxt(r):'',r.rep?`Insumos por ${nf(r.cant)} de ${nf(r.rep.tanques)} tanques: `+r.rep.mats.map(x=>nf(x.cantMat,3)+' '+(x.medida&&x.medida!=='Ninguno'?x.medida+' ':'')+x.material).join(' + '):'',r.repA?`Repartido por tanque (${nf(r.repA.tanques)}) entre ${r.repA.quien.join(' y ')}`:'',r.obs&&normM(r.obs)!=='s/n'?r.obs:''].filter(Boolean));
const rgTit=r=>nomAct(r.actividad)+' · '+loteTxt(r.lote)+(r.veces>1?' (×'+r.veces+')':'');
// Las cuadrillas repiten el mismo registro varias veces en un día: se muestra uno solo con (×veces).
const rgJunta=X=>{const m=new Map();X.forEach(r=>{const k=normM(JSON.stringify([rgTit(r),rgDet(r)]));if(m.has(k))m.get(k).veces++;else m.set(k,{...r,veces:1})});let V=[...m.values()];
 // «Todo el personal» suele traer muchas líneas de la misma labor y lote (cajas, sacos, racimos por cinta): van en un solo recuadro.
 if(V.length>1&&esTodo(V[0].trabajador)){const g=new Map();V.forEach(r=>{const k=r.actividad+'|'+r.lote,d=rgDet(r).map((x,i)=>i||r.veces<2?x:x+' (×'+r.veces+')');if(g.has(k))g.get(k).det.push(...d);else g.set(k,{...r,veces:1,det:[...d]})});V=[...g.values()]}
 return V.sort((a,b)=>rgTit(a).localeCompare(rgTit(b),'es',{numeric:true}))};
const diasLab=L=>new Set(L.map(r=>r.fecha)).size;
// Lo que se cobra (solo en Pagos). No cuenta «Todo el personal». v: jornales y labores por cantidad, e: enfunde de Plátano (fundas × precio), t: total a pagar.
// Los corbatines (co) solo se cuentan: no tienen precio.
const corbDe=r=>{const M=matsDe(r).filter(x=>/corbat/.test(normM(x.material)));return M.length?sum(M,x=>x.cantMat):/^7\.5\./.test(r.actividad||'')?num(r.cant):0};
// Labores que se pagan por cantidad (Palma: cosecha por tonelada, chapea por hectárea, poda por planta): ahí el campo Jornal trae la cantidad,
// no días de trabajo, así que no suma en Jornales. Se reconoce porque es igual al rendimiento (en Kg, dividido para 1.000).
const rgUni=r=>{const j=num(r.jornal),c=num(r.cant),n=normM(r.rend||''),ig=x=>Math.abs(c-j*x)<=.01*x;return !j||!c?'':/^kg/.test(n)?(ig(1000)?'t':''):j!==1&&ig(1)?(/^(has|hect)/.test(n)?'ha':/^planta/.test(n)?'plantas':/^racimo/.test(n)?'racimos':''):''};
const rgPago=L0=>{const L=L0.filter(r=>!esTodo(r.trabajador)),N=L.filter(r=>!enfAparte(r)),E=L.filter(enfAparte),fd=r=>racimosDe(r)||num(r.jornal),J=N.filter(r=>num(r.jornal)&&num(r.total)),pr=(X,g)=>[...new Set(X.map(g))].filter(x=>x>0).sort((a,b)=>a-b),v=sum(N,r=>r.total),e=sum(E,r=>r.total);
 return {j:sum(N.filter(r=>!rgUni(r)),r=>r.jornal),vu:sum(N.filter(rgUni),r=>r.total),b:sum(N,r=>r.bono),v,e,t:v+e,pj:['',...uniq(J.map(rgUni)).sort()].flatMap(u=>{const X=J.filter(r=>rgUni(r)===u);return pr(X,r=>r2(r.precio)).map(p=>[sum(X.filter(r=>r2(r.precio)===p),r=>r.jornal),p,u])}),fu:sum(E,fd),pf:pr(E,r=>r2(num(r.precio)||(fd(r)?num(r.total)/fd(r):0))),co:sum(L,corbDe)}};
// Columnas del final de cada semana: días laborados y, con pago, jornales, su valor, enfunde (si hubo: fundas × precio = valor y corbatines) y total a pagar.
// En Exportar (plano) cada dato va en su columna, para que Excel pueda sumar. x.total: fila de totales, sin precios.
const rgPre=L=>L.map(money).join(' y ');
const rgEnf=p=>[...(p.fu||p.e?[nf(p.fu,0)+' fundas',...(p.pf.length?['× '+rgPre(p.pf)]:[]),'= '+money(p.e)]:[]),...(p.co?[nf(p.co,0)+' corbatines']:[])].join('\n')||'–';
const rgLin=p=>[...p.pj.map(([n,c,u])=>nf(n)+(u?' '+u:'')+' × '+money(c)),...(p.b?['bono '+money(p.b)]:[])];
const rgJor=x=>{const p=x.pg;return !p.v?'–':x.total||!p.pj.length?money(p.v):[...rgLin(p),'= '+money(p.v)].join('\n')};
const rgHayE=p=>p.e||p.fu||p.co;
const rgCols=(pago,hayE,plano)=>[{l:'Días laborados',w:pago?92:96,v:x=>x.dias,f:String},...(!pago?[]:[{l:'Jornales',w:78,v:x=>x.pg.j,f:v=>v?nf(v):'–'},
 ...(plano?[{l:pago==='palma'?'Detalle del pago':'Pago por jornal',v:x=>x.total||!x.pg.pj.length?'':rgLin(x.pg).length>1||x.pg.pj[0][2]?rgLin(x.pg).join(' + '):x.pg.pj[0][1]},...(pago==='palma'?[]:[{l:'Valor por jornales',v:x=>x.pg.v}]),
   ...(hayE?[{l:'Fundas',v:x=>x.pg.fu},{l:'Precio por funda',v:x=>x.total||!x.pg.pf.length?'':x.pg.pf.length>1?rgPre(x.pg.pf):x.pg.pf[0]},{l:'Valor del enfunde',v:x=>x.pg.e},{l:'Corbatines (sin precio)',v:x=>x.pg.co}]:[])]
  :[{l:pago==='palma'?'Detalle del pago':'Valor por jornales',w:pago==='palma'?124:104,v:x=>x,f:rgJor,m:1},...(hayE?[{l:'Enfunde (ya sumado en el total)',w:112,v:x=>x.pg,f:rgEnf,m:1}]:[])]),
 {l:'Total a pagar',w:96,v:x=>x.pg.t,f:v=>v?money(v):'–',m:1}])];
const jornadasDe=L=>new Set(L.filter(r=>!esTodo(r.trabajador)).map(r=>r.fecha+'|'+r.trabajador)).size;
function rgDatos(R){
 const orden=(a,b)=>esTodo(b)-esTodo(a)||a.localeCompare(b,'es',{numeric:true});
 const nombres=L=>uniq(L.map(r=>r.trabajador)).sort(orden),propios=L=>nombres(L).filter(t=>!esTodo(t));
 const sems=uniq(R.map(r=>lunes(r.fecha))).sort().map(l=>{const L=R.filter(r=>lunes(r.fecha)===l),d0=pd(l);
  const dias=[...Array(7)].map((_,i)=>{const d=new Date(d0);d.setDate(d.getDate()+i);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())});
  return {l,L,dias,tit:`Semana ${isoWeek(l)} (${rangoSem(l)})`,filas:nombres(L).map(t=>{const X=L.filter(r=>r.trabajador===t);return {t,todo:esTodo(t),dias:diasLab(X),pg:rgPago(X),c:dias.map(f=>rgJunta(X.filter(r=>r.fecha===f)))}}),
   porDia:dias.map(f=>propios(L.filter(r=>r.fecha===f)).length),jor:jornadasDe(L),pg:rgPago(L)}});
 return {sems,res:propios(R).map(t=>{const X=R.filter(r=>r.trabajador===t);return {t,s:sems.map(s=>diasLab(X.filter(r=>lunes(r.fecha)===s.l))),n:diasLab(X),dias:diasLab(X),pg:rgPago(X)}}),tot:jornadasDe(R),pg:rgPago(R)}}
const rgDia=f=>{const d=diaDe(f);return d[0].toUpperCase()+d.slice(1)};
const rgBr=t=>esc(t).replace(/\n/g,'<br>');
function rgHTML(R,pago){if(!R.length)return '<div class="empty card">Sin registros para los filtros elegidos.</div>';const D=rgDatos(R);
 const cR=rgCols(pago,rgHayE(D.pg)).slice(1),tR={dias:D.tot,pg:D.pg,total:1};
 const res=D.sems.length>1&&D.res.length?`<h3>${pago?'Días, jornales y total a pagar por trabajador':'Días laborados por trabajador'}</h3><div class="tw"><table><thead><tr><th>Trabajador</th>${D.sems.map(s=>`<th class="n">Semana ${isoWeek(s.l)}</th>`).join('')}<th class="n">Total de días</th>${cR.map(c=>`<th class="n">${c.l}</th>`).join('')}</tr></thead><tbody>${D.res.map(x=>`<tr><td>${esc(x.t)}</td>${x.s.map(n=>`<td class="n">${n||'–'}</td>`).join('')}<td class="n"><b>${x.n}</b></td>${cR.map(c=>`<td class="n"><b>${rgBr(c.f(c.v(x)))}</b></td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><td>Total de jornadas</td>${D.sems.map(s=>`<td class="n">${s.jor}</td>`).join('')}<td class="n">${D.tot}</td>${cR.map(c=>`<td class="n">${rgBr(c.f(c.v(tR)))}</td>`).join('')}</tr></tfoot></table></div>`:'';
 const cel=L=>L.length?`<td>${L.map(r=>`<div class="rg-a rg-${rgCol(r.actividad)}"><b>${esc(rgTit(r))}</b>${rgDet(r).map(x=>`<span>${esc(x)}</span>`).join('')}</div>`).join('')}</td>`:'<td class="rg-0"></td>';
 return res+D.sems.map(s=>{const C=rgCols(pago,rgHayE(s.pg)),fijo=i=>pago?` style="width:${C[i].w}px;right:${sum(C.slice(i+1),c=>c.w)}px"`:'',tot={dias:s.jor,pg:s.pg,total:1};
  return `<h3 style="margin-top:18px">${esc(s.tit)}</h3><div class="tw rg${pago?' rg-pago':''}"><table${pago?` style="min-width:${860+sum(C,c=>c.w)}px"`:''}><thead><tr><th>Trabajador</th>${s.dias.map(f=>`<th>${rgDia(f)}<br>${fdate(f)}</th>`).join('')}${C.map((c,i)=>`<th class="n rg-f"${fijo(i)}>${c.l}</th>`).join('')}</tr></thead><tbody>${s.filas.map(x=>`<tr><th scope="row">${esc(x.t)}</th>${x.c.map(cel).join('')}${C.map((c,i)=>`<td class="n rg-n rg-f${c.m?' rg-m':''}"${fijo(i)}>${x.todo?'':rgBr(c.f(c.v(x)))}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><td>${pago?'Trabajadores por día y totales':'Trabajadores por día'}</td>${s.porDia.map(n=>`<td>${n||'–'}</td>`).join('')}${C.map((c,i)=>`<td class="n rg-f"${fijo(i)}>${rgBr(c.f(c.v(tot)))}</td>`).join('')}</tr></tfoot></table></div>`}).join('')}
// Tablas ya listas para el PDF y para Exportar (cada semana tiene sus propias fechas en el encabezado).
// Para Exportar, los valores van como número (plano) y así Excel los puede sumar.
function rgTablas(R,pago,plano){const D=rgDatos(R),val=(c,x)=>plano?(v=>typeof v==='string'?v:String(r2(v)).replace('.',','))(c.v(x)):pdfTxt(c.f(c.v(x))).replace('–','-'),cR=rgCols(pago,rgHayE(D.pg),plano).slice(1),tR={dias:D.tot,pg:D.pg,total:1},cel=L=>L.map(r=>[rgTit(r).toUpperCase(),...rgDet(r)].join('\n')).join('\n\n');
 const res=D.sems.length>1&&D.res.length?[{titulo:pago?'Días, jornales y total a pagar por trabajador':'Días laborados por trabajador',head:['Trabajador',...D.sems.map(s=>'Semana '+isoWeek(s.l)),'Total de días',...cR.map(c=>c.l)],n:[false,...D.sems.map(()=>true),true,...cR.map(()=>true)],body:D.res.map(x=>[x.t,...x.s.map(n=>String(n||'-')),String(x.n),...cR.map(c=>val(c,x))]),foot:['Total de jornadas',...D.sems.map(s=>String(s.jor)),String(D.tot),...cR.map(c=>val(c,tR))]}]:[];
 return [...res,...D.sems.map(s=>{const C=rgCols(pago,rgHayE(s.pg),plano),tot={dias:s.jor,pg:s.pg,total:1};
  return {titulo:s.tit,hoja:s.filas.length>3,head:['Trabajador',...s.dias.map(f=>rgDia(f)+'\n'+fdate(f)),...C.map(c=>c.l)],n:[...Array(8).fill(false),...C.map(()=>true)],body:s.filas.map(x=>[x.t,...x.c.map(cel),...C.map(c=>x.todo?'':val(c,x))]),foot:[pago?'Trabajadores por día y totales':'Trabajadores por día',...s.porDia.map(n=>String(n||'-')),...C.map(c=>val(c,tot))]}})]}
// Plátano: los insumos de «Todo el personal» (ej. 7.2 Control de maleza) se reparten entre quienes hicieron esa misma labor
// (3.3 Control de maleza) ese día y en ese lote, según los tanques de cada uno. Solo se muestra: no toca registros ni inventario.
// Se calcula con todos los registros de la finca, no con los filtrados, para que un filtro no cambie lo que le toca a cada uno.
function rgReparto(f,G){if(f!=='platano')return G;
 const cl=a=>[a.fecha,a.lote,normM(a.actividad).replace(/^[\d.\s]+/,'')].join('|'),A=S.actividades.filter(a=>a.finca===f&&a.fecha&&a.lote),T=new Map(),I=new Map(),mete=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 A.forEach(a=>{if(esTodo(a.trabajador)){if(matsDe(a).some(x=>num(x.cantMat)>0))mete(I,cl(a),a)}else if(/^tanque/.test(normM(a.rend))&&num(a.cant)>0)mete(T,cl(a),a)});
 const datos=k=>{const t=T.get(k),i=I.get(k);if(!t||!i)return null;const m=new Map();i.flatMap(matsDe).filter(x=>num(x.cantMat)>0).forEach(x=>{const q=x.material+'|'+(x.medida||'');m.set(q,{...x,cantMat:(m.get(q)?.cantMat||0)+num(x.cantMat)})});return {tanques:sum(t,a=>a.cant),quien:uniq(t.map(a=>a.trabajador)),mats:[...m.values()],t,i}};
 return G.map(r=>{const D=r.lote?datos(cl(r)):null;if(!D)return r;
  if(D.i.some(a=>a.id===r.id))return {...r,repA:D};
  return D.t.some(a=>a.id===r.id)?{...r,rep:{tanques:D.tanques,mats:D.mats.map(x=>({...x,cantMat:x.cantMat*num(r.cant)/D.tanques}))}}:r})}
// Dibuja el reporte en #kp y #out y deja listos Exportar y Descargar PDF. Lo usan Pagos (las dos fincas) y Control de actividades (responsable de Plátano).
// pago: agrega jornales, enfunde, corbatines y total a pagar. Quien no ve Pagos (responsable de Plátano) lo abre sin valores.
function rgPinta(f,G0,pago){const G=rgReparto(f,G0),R=G.filter(r=>!esTodo(r.trabajador)),P=rgPago(R),kp=(v,l)=>`<div class="card kpi"><b>${typeof v==='string'?v:nf(v,0)}</b><span>${l}</span></div>`;
 $('#kp').innerHTML=`<div class="grid g4" style="margin-bottom:12px">${pago?kp(money(P.t),'Total a pagar (filtrado)')+kp(money(P.v-P.vu),`Por jornales (${nf(P.j)} jornales)`)+(P.vu?kp(money(P.vu),'Por cantidad (toneladas, hectáreas o plantas)'):'')+(P.e?kp(money(P.e),`Enfunde: ${nf(P.fu,0)} fundas${P.pf.length?' × '+rgPre(P.pf):''}`):'')+(P.co?kp(nf(P.co,0),'Corbatines (sin precio)'):''):''}${kp(uniq(R.map(r=>r.trabajador)).length,'Trabajadores')}${kp(jornadasDe(R),'Jornadas de trabajadores (suma de días laborados)')}${kp(diasLab(R),'Días con trabajo registrado')}${kp(uniq(G.map(r=>r.actividad)).length,'Actividades distintas')}</div>`;
 $('#out').innerHTML=rgHTML(G,pago);
 $('#exp').onclick=()=>{const X=rgTablas(G,pago,1);if(!X.length)return toast('No hay registros para exportar');const W=Math.max(...X.map(t=>t.head.length));exportar([...Array(W)].map((_,i)=>({l:i?'':'Reporte General',v:x=>x[i]??''})),X.flatMap(t=>[[t.titulo],t.head.map(h=>h.replace('\n',' ')),...t.body,t.foot,[]]),'Reporte General trabajadores '+FINCAS[f].n)};
 $('#pdf').onclick=()=>pdfAbre({finca:f,titulo:'Reporte General de trabajadores',tab:'',base:G,firmas:1,arma:L=>rgTablas(L,pago).map(t=>({...t,titulo:pdfTxt(t.titulo),head:t.head.map(pdfTxt),body:t.body.map(b=>b.map(pdfTxt)),foot:t.foot.map(pdfTxt)}))})}
const isoAnio=s=>{const d=pd(s);if(!d)return 0;const t=new Date(d);t.setDate(t.getDate()+3-((t.getDay()+6)%7));return t.getFullYear()};
// En Plátano, el enfunde con pago (7.4) va en una tabla aparte y no entra en el total: se paga en Control de jornales de enfunde.
const enfAparte=a=>a.finca==='platano'&&esEnfunde(a)&&a.creadoPor!=='Histórico Excel'&&!!num(a.total)&&!esTodo(a.trabajador);
function vPagos(m,f){const k='pagos_'+f,Fn=FINCAS[f].n,plat=f==='platano';const re=()=>vPagos(m,f);
 const T0=S.actividades.filter(a=>a.finca===f&&a.fecha).map(a=>{const w=isoWeek(a.fecha);return {...a,sem:String(w),sk:isoAnio(a.fecha)*100+w,mes:mesDe(a.fecha),dia:diaDe(a.fecha),loteT:a.lote?String(a.lote):'(sin lote)'}});const T=T0.filter(a=>!esTodo(a.trabajador));
 const SK=[...new Map(T.map(r=>[r.sk,r.sem])).entries()].sort((a,b)=>a[0]-b[0]);
 const F_=FIL[k]||(FIL[k]={desde:'',hasta:'',q:'',vista:'trab'}),gen=F_.vista==='gen';
 if(F_.sd===undefined){F_.sd=String(SK.length>1?SK[SK.length-2][0]:SK[0]?.[0]||'');F_.sh=String(SK[SK.length-1]?.[0]||'')}
 const optSem=v=>`<option value="">Todas</option>`+SK.map(([x,w])=>`<option value="${x}"${String(x)===v?' selected':''}>${w}${String(x).slice(0,4)!==String(SK[SK.length-1][0]).slice(0,4)?' ('+String(x).slice(0,4)+')':''}</option>`).join('');
 m.innerHTML=cab(f,'pagos',`<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+
  `<p class="mute" style="margin-top:-6px">${gen?`Qué hizo cada trabajador, día por día: actividad, lote e insumos, con sus días laborados, jornales y total a pagar. Sale solo de Control de actividades diarias de ${Fn}. Las filas «Todo el personal» van al inicio de cada semana y no suman días.${plat?' Los insumos de fumigación se reparten según los tanques de cada uno. El total a pagar suma los jornales y el enfunde (fundas × precio); los corbatines solo se cuentan. <b>El enfunde ya está sumado aquí: no lo pague otra vez en Control de jornales de enfunde.</b>':' La cosecha, la chapea y la poda se pagan por cantidad (toneladas, hectáreas o plantas): esa cantidad sale en el detalle del pago y no se cuenta como jornales.'}`:`Resumen de pagos de las actividades registradas en Control de actividades diarias de ${Fn} (no incluye las filas «Todo el personal»). Elija las semanas a pagar.${plat?' El enfunde va aparte, abajo, porque se paga en Control de jornales de enfunde.':''}`}</p>`+
  `<div class="filters noprint"><label>Semana desde<select data-f="sd">${optSem(F_.sd)}</select></label><label>Semana hasta<select data-f="sh">${optSem(F_.sh)}</select></label>`+
  [{k:'mes',l:'Mes',o:mesesDe(T)},{k:'fecha',l:'Fecha',o:uniq(T.map(r=>r.fecha)).sort().reverse()},{k:'trabajador',l:'Trabajador',o:uniq(T.map(r=>r.trabajador)).sort()},{k:'loteT',l:'Lote',o:uniq(T.map(r=>r.loteT)).sort((a,b)=>a.localeCompare(b,'es',{numeric:true}))},{k:'actividad',l:'Actividad',o:uniq(T.map(r=>r.actividad)).sort()}]
   .map(e=>`<label>${esc(e.l)}<select data-f="${e.k}"><option value="">Todos</option>${opts(e.o,F_[e.k],e.k==='actividad'?nomAct:null)}</select></label>`).join('')+`</div>`+
  tabs([['trab','Por semana y trabajador'],['lote','Por semana y lote'],['dia','Por semana, día y actividad'],['gen','Reporte General']],F_.vista)+'<div id="kp"></div><div id="out"></div>';
 m.querySelectorAll('[data-f="fecha"] option').forEach(o=>{if(o.value)o.textContent=fdate(o.value)});
 const pasa=r=>(!F_.sd||r.sk>=+F_.sd)&&(!F_.sh||r.sk<=+F_.sh)&&['mes','fecha','trabajador','loteT','actividad'].every(c=>!F_[c]||String(r[c])===F_[c]);const R=T.filter(a=>pasa(a)&&!enfAparte(a)),E=T.filter(a=>pasa(a)&&enfAparte(a));
 // En Plátano hay labores anotadas sin jornal ni pago (ej. 7.5 Corbatin): no cuentan para el promedio de precio.
 const V=L=>{const C=plat?L.filter(r=>num(r.jornal)||num(r.total)):L;return {jornal:sum(L,r=>r.jornal),precio:C.length?sum(C,r=>r.precio)/C.length:0,bono:sum(L,r=>r.bono),total:sum(L,r=>r.total)}};
 const ord=(a,b)=>String(a).localeCompare(String(b),'es',{numeric:true});
 const grupo=(rows,keys,lv,out)=>{const g=new Map();rows.forEach(r=>{const x=keys[0](r);if(!g.has(x))g.set(x,[]);g.get(x).push(r)});
  [...g.keys()].sort(keys[0].ord||ord).forEach(x=>{const L=g.get(x);out.push({lv,lbl:keys[0].lbl?keys[0].lbl(x,L):x,hoja:keys.length===1,...V(L)});if(keys.length>1)grupo(L,keys.slice(1),lv+1,out)});return out};
 const kS=r=>r.sk;kS.ord=(a,b)=>a-b;kS.lbl=(x,L)=>'Semana '+L[0].sem;
 const kA=r=>r.actividad;kA.lbl=nomAct;const kD=r=>r.fecha;kD.lbl=(x,L)=>L[0].dia+' '+fdate(x);
 const keys={trab:[kS,r=>r.trabajador],lote:[kS,r=>r.sub||'Finca '+Fn,r=>r.loteT],dia:[kS,kD,kA]}[F_.vista]||[kS,r=>r.trabajador];
 m.querySelectorAll('.filters [data-f]').forEach(e=>e.onchange=()=>{F_[e.dataset.f]=e.value;re()});
 bindTabs(m,v=>{F_.vista=v;re()});
 if(gen){rgPinta(f,T0.filter(pasa),f);return}
 const A=grupo(R,keys,0,[]);const tg=V(R);
 $('#kp').innerHTML=`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${money(tg.total)}</b><span>Total a pagar (filtrado)</span></div><div class="card kpi"><b>${nf(tg.jornal)}</b><span>Suma de jornal</span></div><div class="card kpi"><b>${money(tg.bono)}</b><span>Bonos</span></div><div class="card kpi"><b>${uniq(R.filter(r=>num(r.total)).map(r=>r.trabajador)).length}</b><span>Trabajadores con pago</span></div>${E.length?`<div class="card kpi"><b>${money(sum(E,r=>r.total))}</b><span>Enfunde, aparte (no está en el total a pagar)</span></div>`:''}</div>`;
 // enfunde: una fila por semana y trabajador, con sus cintas
 const VE=L=>({cant:sum(L,r=>racimosDe(r)||num(r.jornal)),total:sum(L,r=>r.total)}),filasE=L=>[...new Set(L.map(r=>r.sk))].sort((a,b)=>a-b).flatMap(sk=>{const X=L.filter(r=>r.sk===sk);return uniq(X.map(r=>r.trabajador)).sort(ord).map(t=>({sem:'Semana '+X[0].sem,t,...VE(X.filter(r=>r.trabajador===t))}))});
 const colE=[{k:'sem',l:'Semana'},{k:'t',l:'Trabajador'},{k:'cant',l:'Cintas colocadas',n:1,s:1,f:v=>nf(v,0)},{k:'total',l:'Total',n:1,s:1,f:money}],titE='Enfunde (se paga en Control de jornales de enfunde)';
 const t3=E.length?`<h3 style="margin-top:18px">${titE}</h3>${tabla(colE,filasE(E))}`:'';
 const fila=(x)=>`<tr class="${x.lv===0?'pv0':x.hoja?'':'pv1'}"><td style="padding-left:${8+x.lv*16}px">${esc(x.lbl)}</td><td class="n">${nf(x.jornal)}</td><td class="n">${money(x.precio)}</td><td class="n">${money(x.bono)}</td><td class="n">${money(x.total)}</td></tr>`;
 const head=`<tr><th>Detalle</th><th class="n">Suma de jornal</th><th class="n">Promedio de precio</th><th class="n">Suma de bono</th><th class="n">Suma de total</th></tr>`;
 const foot=`<tfoot><tr><td>Total general</td><td class="n">${nf(tg.jornal)}</td><td class="n">${money(tg.precio)}</td><td class="n">${money(tg.bono)}</td><td class="n">${money(tg.total)}</td></tr></tfoot>`;
 const t1=A.length?`<div class="tw"><table><thead>${head}</thead><tbody>${A.map(fila).join('')}</tbody>${foot}</table></div>`:'<div class="empty card">Sin registros para los filtros elegidos.</div>';
 let t2='';
 if(F_.vista==='trab'||!F_.vista){ // trabajador × semana, como la segunda tabla dinámica del Excel
  const sems=[...new Map(R.map(r=>[r.sk,r.sem])).entries()].sort((a,b)=>a[0]-b[0]);const trab=uniq(R.map(r=>r.trabajador)).sort(ord);
  const met=[['jornal','Suma de jornal',v=>nf(v)],['precio','Promedio de precio',money],['bono','Suma de bono',money],['total','Suma de total',money]];
  const celda=(L,mk,fm)=>L.length?fm(V(L)[mk]):'';
  const filaT=(lbl,L,cls='')=>`<tr class="${cls}"><td>${esc(lbl)}</td>${met.map(([mk,,fm])=>sems.map(([sk])=>`<td class="n">${celda(L.filter(r=>r.sk===sk),mk,fm)}</td>`).join('')).join('')}${met.map(([mk,,fm])=>`<td class="n"><b>${celda(L,mk,fm)}</b></td>`).join('')}</tr>`;
  if(R.length)t2=`<h3 style="margin-top:18px">Trabajador por semana</h3><div class="tw jtab"><table><thead><tr><th rowspan="2">Detalle</th>${met.map(([,l])=>`<th class="n" colspan="${sems.length}">${l}</th>`).join('')}${met.map(([,l])=>`<th class="n" rowspan="2">Total ${l.toLowerCase()}</th>`).join('')}</tr><tr>${met.map(()=>sems.map(([,w])=>`<th class="n">${w}</th>`).join('')).join('')}</tr></thead><tbody>${trab.map(t=>filaT(t,R.filter(r=>r.trabajador===t))).join('')}</tbody><tfoot>${filaT('Total general',R).replace('<tr class="">','<tr>')}</tfoot></table></div>`}
 const tit={trab:'Por semana y trabajador',lote:'Por semana, finca y lote',dia:'Por semana, día y actividad'}[F_.vista]||'Por semana y trabajador';
 $('#out').innerHTML=`<h3>${tit}</h3>${t1}${t2}${t3}`;
 $('#exp').onclick=()=>exportar([{l:'Detalle',v:x=>' '.repeat(x.lv*2)+x.lbl},{k:'jornal',l:'Suma de jornal',n:1},{k:'precio',l:'Promedio de precio',n:1},{k:'bono',l:'Suma de bono',n:1},{k:'total',l:'Suma de total',n:1}],[...A,{lv:0,lbl:'Total general',...tg},...(E.length?[{lv:0,lbl:titE+': cintas y total',jornal:'',precio:'',bono:'',total:''},...filasE(E).map(x=>({lv:1,lbl:x.sem+' · '+x.t,jornal:x.cant,precio:'',bono:'',total:x.total}))]:[])],'Pagos actividades '+Fn+' '+tit);
 $('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'pagos'),base:[...R,...E],firmas:1,arma:L0=>{const L=L0.filter(a=>!enfAparte(a));return [{cols:[{k:'lbl',l:'Detalle'},{k:'jornal',l:'Suma de jornal',n:1},{k:'precio',l:'Promedio de precio',n:1,f:money},{k:'bono',l:'Suma de bono',n:1,f:money},{k:'total',l:'Suma de total',n:1,f:money}],rows:grupo(L,keys,0,[]),pie:{lbl:'Total general',...V(L)}},...(E.length?[{titulo:titE,cols:colE,rows:filasE(L0.filter(enfAparte))}]:[])]}})}

/* ============ JORNALES DE ENFUNDE (Finca Plátano) ============ */
// Lo histórico viene de la hoja «JORNALES ENFUNDE» del Excel (tabla jornales_enf). Los registros nuevos de la
// actividad 7.4 (Enfundando) que traen pago se suman solos, salvo que ya exista uno igual ingresado aquí.
const JENF_MODS=['jenf','jres'];
const JENF_DET=['Enfunde de plátano y corbatines','Enfunde de plátano, corbatines y protectores','Anticipo'];
const colorDe=a=>{const c=cintaDe(a).replace(/^cinta\s*/i,'').trim();return c?c[0].toUpperCase()+c.slice(1).toLowerCase():'Ninguno'};
const claveJE=r=>[r.fecha,r.lote,normA(r.trabajador||''),normA(r.color||'')].join('|');
function jornalesEnf(){
 const J=(S.jornales_enf||[]).map(r=>({...r,origen:r.creadoPor==='Histórico Excel'?'Excel':'Manual'}));const ya=new Set(J.map(claveJE));
 const A=S.actividades.filter(a=>a.finca==='platano'&&esEnfunde(a)&&a.creadoPor!=='Histórico Excel'&&num(a.total)&&!esTodo(a.trabajador)).map(a=>{const cant=racimosDe(a)||num(a.jornal);
  return {id:'act:'+a.id,actId:a.id,origen:'Actividades',fecha:a.fecha,sub:a.sub,lote:a.lote,trabajador:a.trabajador,tipo:'Ingresos',detalle:'Enfunde de plátano, corbatines y protectores',color:colorDe(a),cant,precio:cant?Math.round(num(a.total)/cant*1e4)/1e4:num(a.precio),total:num(a.total),estado:a.estado,creadoPor:a.creadoPor,creadoEn:a.creadoEn}}).filter(r=>!ya.has(claveJE(r)));
 return [...J,...A].map(r=>({...r,mes:mesDe(r.fecha),sem:String(isoWeek(r.fecha))}))}
const mesesDe=R=>uniq(R.map(r=>r.mes)).sort((a,b)=>MESES.indexOf(a)-MESES.indexOf(b));
const semanasDe=R=>uniq(R.map(r=>r.sem)).sort((a,b)=>a-b);
function vJEnf(m,f){const k='jenf';const c=CAT(f);const re=()=>vJEnf(m,f);const w=can('jenf',f,true);
 const T=jornalesEnf();
 const defs=[{k:'n',l:'N°',t:'num'},{k:'fecha',l:'Fecha',t:'date',req:1},{k:'sub',l:'Finca',t:'sel',o:c.subfincas,blank:false},{k:'lote',l:'Lote',t:'sel',o:c.lotes,req:1},{k:'trabajador',l:'Nombre trabajador',t:'dl',o:uniq([...T.map(r=>r.trabajador),...c.trabajadores.filter(t=>!esTodo(t))]),w:'w2',req:1},
  {k:'tipo',l:'Tipo',t:'sel',o:['Ingresos','Descuentos'],blank:false},{k:'detalle',l:'Detalle',t:'dl',o:uniq([...JENF_DET,...T.map(r=>r.detalle)]),w:'w2'},{k:'color',l:'Color cinta',t:'sel',o:[...c.cintas,'Ninguno'],blank:false},
  {k:'cant',l:'Cantidad',t:'num'},{k:'precio',l:'Precio ($)',t:'num'},{k:'_t',l:'Total $',t:'calc',fmt:o=>money(o.total)}];
 const calc=o=>{if(o.tipo==='Descuentos'){o.cant=-Math.abs(o.cant||1);o.precio=Math.abs(o.precio)}o.total=r2(o.cant*o.precio);o.semana=isoWeek(o.fecha);return o};
 const ult=(S.jornales_enf||[]).slice().sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''))[0]||{};
 const open=crud({tabla:'jornales_enf',finca:f,mod:'jenf',titulo:'Jornal de enfunde',defs,re,calc,nuevo:{sub:ult.sub||c.subfincas[0],tipo:'Ingresos',detalle:ult.detalle||JENF_DET[1],precio:ult.precio||'',color:'Ninguno',n:Math.max(0,...(S.jornales_enf||[]).map(r=>num(r.n)))+1}});
 const abrir=id=>{const r=T.find(x=>x.id===id);if(r&&r.actId)return formAct(f,r.actId,re);open(id)};
 m.innerHTML=cab(f,'jenf',`${w?'<button class="pl" id="nuevo">+ Nuevo registro</button>':''}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+
  `<p class="mute" style="margin-top:-6px">Pago por enfunde (cantidad × precio). Los anticipos van como «Descuentos»: ponga en Precio el valor del anticipo. Los registros nuevos de la actividad 7.4 (Enfundando) que traen pago aparecen aquí solos, marcados «Actividades»; se corrigen en Control de actividades diarias.</p>`+
  filtroHTML(k,[{k:'mes',l:'Mes',o:mesesDe(T)},{k:'sem',l:'Semana',o:semanasDe(T)},{k:'sub',l:'Finca',o:c.subfincas},{k:'lote',l:'Lote',o:uniq(T.map(r=>r.lote)).sort()},{k:'trabajador',l:'Trabajador',o:uniq(T.map(r=>r.trabajador)).sort()},{k:'tipo',l:'Tipo',o:['Ingresos','Descuentos']},{k:'color',l:'Color cinta',o:uniq(T.map(r=>r.color)).sort()},{k:'origen',l:'Origen',o:['Excel','Manual','Actividades']}])+'<div id="kp"></div><div id="out"></div>';
 const R=aplicaFiltro(T,k,['mes','sem','sub','lote','trabajador','tipo','color','origen']);
 const ing=sum(R.filter(r=>r.tipo!=='Descuentos'),r=>r.total),des=sum(R.filter(r=>r.tipo==='Descuentos'),r=>r.total);
 $('#kp').innerHTML=`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${nf(sum(R.filter(r=>r.tipo!=='Descuentos'),r=>r.cant),0)}</b><span>Cantidad enfundada</span></div><div class="card kpi"><b>${money(ing)}</b><span>Ingresos</span></div><div class="card kpi"><b>${money(des)}</b><span>Descuentos (anticipos)</span></div><div class="card kpi"><b>${money(ing+des)}</b><span>Subtotal a pagar (filtrado)</span></div></div>`;
 const cols=[{l:'N°',v:r=>r.n||'',f:v=>v||'–'},{k:'fecha',l:'Fecha',f:fdate},{k:'mes',l:'Mes'},{k:'sem',l:'Semana'},{k:'sub',l:'Finca'},{k:'lote',l:'Lote'},{k:'trabajador',l:'Nombre trabajador'},{k:'tipo',l:'Tipo'},{k:'detalle',l:'Detalle'},{k:'color',l:'Color cinta'},
  {k:'cant',l:'Cantidad',n:1,s:1,f:v=>nf(v,0)},{k:'precio',l:'Precio',n:1,f:v=>'$ '+nf(v,4)},{k:'total',l:'Total',n:1,s:1,f:money},{l:'Origen',v:r=>r.origen,h:r=>r.origen==='Actividades'?`Actividades<div class="small mute">${esc(r.creadoPor||'')} · ${esc(r.estado||'Pendiente')}</div>`:esc(r.origen)}];
 const out=$('#out');out.className='jtab';out.innerHTML=tabla(cols,R,{click:1,page:FIL[k].page||0,rowCls:r=>r.tipo==='Descuentos'?'jdesc':r.origen==='Actividades'?'jact':''});
 bindTabla(out,abrir,p=>{FIL[k].page=p;re()});bindFiltro(m,k,re);
 const n=$('#nuevo');if(n)n.onclick=()=>open();
 $('#exp').onclick=()=>exportar(cols.map(c=>c.l==='Origen'?{l:'Origen',k:'origen'}:c),R,'Jornales de enfunde');$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'jenf'),cols:cols.filter(c=>c.k!=='mes'),base:porDia(R),firmas:1})}
// Resumen como la tabla dinámica del Excel: Tipo › Trabajador › Detalle › Fecha, y Finca › Lote › Color.
function vJRes(m,f){const k='jres';FIL[k]=FIL[k]||{desde:'',hasta:'',q:''};const re=()=>vJRes(m,f);const T=jornalesEnf();
 m.innerHTML=cab(f,'jres',`<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+
  filtroHTML(k,[{k:'mes',l:'Mes',o:mesesDe(T)},{k:'sem',l:'Semana',o:semanasDe(T)},{k:'fecha',l:'Fecha',o:uniq(T.map(r=>r.fecha)).sort().reverse()},{k:'trabajador',l:'Trabajador',o:uniq(T.map(r=>r.trabajador)).sort()},{k:'tipo',l:'Tipo',o:['Ingresos','Descuentos']}])+'<div id="out"></div>';
 m.querySelectorAll('[data-f="fecha"] option').forEach(o=>{if(o.value)o.textContent=fdate(o.value)});
 const R=aplicaFiltro(T,k,['mes','sem','fecha','trabajador','tipo']);
 const ord=(a,b)=>String(a).localeCompare(String(b),'es',{numeric:true});
 const grupo=(rows,keys,lv,vals,out)=>{const g=new Map();rows.forEach(r=>{const x=keys[0](r);if(!g.has(x))g.set(x,[]);g.get(x).push(r)});
  [...g.keys()].sort(keys[0].ord||ord).forEach(x=>{const L=g.get(x);out.push({lv,lbl:keys[0].lbl?keys[0].lbl(x):x,hoja:keys.length===1,...vals(L)});if(keys.length>1)grupo(L,keys.slice(1),lv+1,vals,out)});return out};
 const fF=r=>r.fecha;fF.lbl=fdate;const fT=r=>r.tipo;fT.ord=(a,b)=>(a==='Descuentos')-(b==='Descuentos');
 const v1=L=>({cant:sum(L,r=>r.cant),prom:L.length?sum(L,r=>r.precio)/L.length:0,total:sum(L,r=>r.total)});
 const A=grupo(R,[fT,r=>r.trabajador,r=>r.detalle,fF],0,v1,[]);
 const I=R.filter(r=>r.tipo!=='Descuentos');const B=grupo(I,[r=>r.sub,r=>r.lote,r=>r.color],0,L=>({cant:sum(L,r=>r.cant)}),[]);
 const fila=(x,celdas)=>`<tr class="${x.lv===0?'pv0':x.hoja?'':'pv1'}"><td style="padding-left:${8+x.lv*16}px">${esc(x.lbl)}</td>${celdas}</tr>`;
 const tg=v1(R),tb=sum(I,r=>r.cant);
 const t1=A.length?`<div class="tw"><table><thead><tr><th>Detalle</th><th class="n">Suma de cantidad</th><th class="n">Promedio de precio</th><th class="n">Suma de total</th></tr></thead><tbody>${A.map(x=>fila(x,`<td class="n">${nf(x.cant,0)}</td><td class="n">$ ${nf(x.prom,2)}</td><td class="n">${money(x.total)}</td>`)).join('')}</tbody><tfoot><tr><td>Total general</td><td class="n">${nf(tg.cant,0)}</td><td class="n">$ ${nf(tg.prom,2)}</td><td class="n">${money(tg.total)}</td></tr></tfoot></table></div>`:'<div class="empty card">Sin registros para los filtros elegidos.</div>';
 const t2=B.length?`<div class="tw"><table><thead><tr><th>Finca · lote · color</th><th class="n">Suma de cantidad</th></tr></thead><tbody>${B.map(x=>fila(x,`<td class="n">${nf(x.cant,0)}</td>`)).join('')}</tbody><tfoot><tr><td>Total general</td><td class="n">${nf(tb,0)}</td></tr></tfoot></table></div>`:'';
 $('#out').innerHTML=`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));align-items:start"><div><h3>Jornales por trabajador</h3>${t1}</div><div><h3>Cantidad enfundada por finca, lote y color</h3>${t2}</div></div>`;
 bindFiltro(m,k,re);
 $('#exp').onclick=()=>exportar([{l:'Detalle',v:x=>' '.repeat(x.lv*2)+x.lbl},{k:'cant',l:'Suma de cantidad',n:1},{k:'prom',l:'Promedio de precio',n:1},{k:'total',l:'Suma de total',n:1}],A,'Resumen jornales enfunde');
 $('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'jres'),base:R,firmas:1,arma:L=>{const Y=L.filter(r=>r.tipo!=='Descuentos');return [{titulo:'Jornales por trabajador',cols:[{k:'lbl',l:'Detalle'},{k:'cant',l:'Suma de cantidad',n:1,f:v=>nf(v,0)},{k:'prom',l:'Promedio de precio',n:1,f:money},{k:'total',l:'Suma de total',n:1,f:money}],rows:grupo(L,[fT,r=>r.trabajador,r=>r.detalle,fF],0,v1,[]),pie:{lbl:'Total general',...v1(L)}},
  {titulo:'Cantidad enfundada por finca, lote y color',cols:[{k:'lbl',l:'Finca · lote · color'},{k:'cant',l:'Suma de cantidad',n:1,f:v=>nf(v,0)}],rows:grupo(Y,[r=>r.sub,r=>r.lote,r=>r.color],0,L=>({cant:sum(L,r=>r.cant)}),[]),pie:{lbl:'Total general',cant:sum(Y,r=>r.cant)}}]}})}

/* ============ CRUD genérico ============ */
function crud({tabla:t,finca,mod,titulo,defs,cols,calc=o=>o,nuevo={},re,wmod}){
 return id=>{const r=id?S[t].find(x=>x.id===id):{fecha:today(),...nuevo};const w=can(wmod||mod,finca,true);
  const B=[];if(id&&w)B.push({l:'Eliminar',c:'del',f:()=>{confirmar('¿Eliminar este registro?',async()=>{await DB.del(t,id);toast('Eliminado');re()});return false}});
  if(w)B.push({l:'Guardar',c:finca==='platano'?'pl':'pri',f:async()=>{const o=calc(leer(dlg,defs));if(defs.some(d=>d.req&&!o[d.k])){toast('Complete los campos obligatorios');return false}
   if(id)await DB.upd(t,id,o);else await DB.add(t,{...o,finca});toast('Guardado');re()}});
  modal((id?'':'Nuevo · ')+titulo,`${w?'':'<p class="note">Solo lectura para su usuario.</p>'}<div class="fgrid">${defs.map(d=>F(d,r[d.k])).join('')}</div>`,B);
  const calcs=defs.filter(d=>d.t==='calc');const up=()=>{const o=calc(leer(dlg,defs));calcs.forEach(d=>$('#f_'+d.k).value=d.fmt(o))};dlg.querySelectorAll('input,select').forEach(e=>e.addEventListener('input',up));up()}}
function lista(m,{key,rows,cols,click,filtros=[],campos=[]}){const out=document.createElement('div');m.append(out);
 out.innerHTML=filtroHTML(key,filtros);const R=aplicaFiltro(rows,key,campos);const d=document.createElement('div');out.append(d);
 d.innerHTML=tabla(cols,R,{click:!!click,page:FIL[key].page||0});return {R,bind:re=>{bindFiltro(out,key,re);bindTabla(d,click||(()=>{}),p=>{FIL[key].page=p;re()})}}}

/* ============ BANCOS ============ */
// Débitos y créditos de la cuenta. El saldo no se guarda: se calcula en orden de fecha y, en el mismo día, de ingreso (orden).
// Solo la asistente: la base no entrega ni una fila de «bancos» a los demás roles (sql/9_bancos.sql).
const bcoSigno=r=>r.tipo==='Débito'?-num(r.monto):num(r.monto);
const bcoOrden=(a,b)=>(b.tipo==='Saldo inicial')-(a.tipo==='Saldo inicial')||(a.fecha||'').localeCompare(b.fecha||'')||num(a.orden)-num(b.orden);
const bcoFilas=()=>{let s=0;return [...(S.bancos||[])].sort(bcoOrden).map((r,i)=>({...r,_n:i+1,_saldo:s=r2(s+bcoSigno(r))}))};
const BCO_CONC={'Débito':['Transf. Directa','Transf. Interbancaria','IVA cobrado','Comisión transferencia interbancaria enviada'],'Crédito':[]};
// Quién depositó: sale del concepto del banco («Transf. … de X», «18003936-ORO ROJO OROJUE-PT-21»).
const bcoOrigen=c=>String(c||'').replace(/^Transf\.?\s+\S+\s+de\s+/i,'').replace(/^\d+-/,'').replace(/-PT-\s*\d+$/i,'').trim()||'Sin detalle';
const esCargo=r=>/^(iva|comisi[oó]n)\b/i.test(r.concepto||'');
// Análisis debajo de la tabla. Usa las fechas elegidas en los filtros; el tipo y la búsqueda no lo cambian.
function bcoAnalisis(T,fl){const R=T.filter(r=>r.tipo!=='Saldo inicial'&&(!fl.desde||r.fecha>=fl.desde)&&(!fl.hasta||r.fecha<=fl.hasta));if(!R.length)return '';
 const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),mas=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
 const a=R[0].fecha,b=R[R.length-1].fecha,dias=diasEntre(a,b)+1,porMes=dias>112;
 const P=[];if(porMes)for(let k=a.slice(0,7);k<=b.slice(0,7);){P.push({l:mesLbl(k),t:mesLargo(k),en:f=>f.startsWith(k)});const[y,m]=k.split('-').map(Number);k=m===12?(y+1)+'-01':y+'-'+pad(m+1)}
 else for(let s=lunes(a);s<=b;s=mas(s,7)){const f=mas(s,6);P.push({l:fdm(s),t:`Semana ${isoWeek(s)} · ${fdm(s)} al ${fdate(f)}`,en:x=>x>=s&&x<=f})}
 P.forEach(p=>{p.R=R.filter(r=>p.en(r.fecha));p.x=plural(p.R.length,'movimiento','movimientos')});
 const de=(L,t)=>r2(sum(L.filter(r=>r.tipo===t),r=>r.monto)),per=porMes?'mes':'semana';
 const g1={aria:'Créditos y débitos por '+per,cats:P,series:[{n:'Créditos',c:C1,v:P.map(p=>de(p.R,'Crédito'))},{n:'Débitos',c:C2,v:P.map(p=>de(p.R,'Débito'))}],fmt:money,h:250};
 // saldo con que termina cada día (o cada semana, si el período es largo); los días sin movimientos conservan el anterior
 const paso=dias>45?7:1,D=[];for(let f=a;;f=mas(f,paso)){const h=f>b?b:f;let s=0;for(const r of T){if(r.fecha>h)break;s=r._saldo}D.push({l:fdm(h),t:fdate(h),s});if(h>=b)break}
 const g2={aria:'Saldo por día',cats:D,series:[{n:'Saldo',c:C1,v:D.map(d=>d.s)}],fmt:money,h:250,noSum:1};
 const top=(L,key)=>{const G=pivot(L,key,{v:r=>r.monto}).sort((x,y)=>y.v-x.v),o=G.slice(0,8).map(x=>({l:x.k,v:x.v,f:money})),z=G.slice(8);if(z.length)o.push({l:`Otros (${z.length})`,v:sum(z,x=>x.v),f:money});return barras(o)};
 const deb=R.filter(r=>r.tipo==='Débito'),car=deb.filter(esCargo),pag=deb.filter(r=>!esCargo(r)),cre=R.filter(r=>r.tipo==='Crédito'),dif=r2(de(R,'Crédito')-de(R,'Débito'));
 return `<h2 style="margin:22px 0 2px">Análisis</h2><p class="mute small" style="margin:0 0 12px">Del ${fdate(a)} al ${fdate(b)}. ${dif<0?`Salió ${money(-dif)} más de lo que entró.`:dif>0?`Entró ${money(dif)} más de lo que salió.`:'Entró lo mismo que salió.'} El banco cobró ${money(sum(car,r=>r.monto))} en IVA y comisiones.</p>
 <div class="dash2 est2"><div class="card"><h3>Créditos y débitos por ${per}</h3>${grafico(g1)}${tablaDe(g1,porMes?'Mes':'Semana')}</div><div class="card"><h3>Saldo al final de cada ${paso>1?'semana':'día'}</h3>${grafico(g2)}${tablaDe(g2,'Fecha')}</div>
 <div class="card"><h3>A quién se pagó más</h3>${top(pag,r=>r.beneficiario||'Sin beneficiario')}</div><div class="card"><h3>De quién entró dinero</h3>${top(cre,r=>bcoOrigen(r.concepto))}</div></div>`}
function vBancos(m){const k='bancos',re=()=>vBancos(m),T=bcoFilas(),hayIni=T.some(r=>r.tipo==='Saldo inicial'),saldo=T.length?T[T.length-1]._saldo:0;
 FIL[k]=FIL[k]||{desde:'',hasta:'',q:'',tipo:''};
 const abre=(id,tipo0)=>{const r=id?S.bancos.find(x=>x.id===id):null;if(id&&!r)return;const tipo=r?r.tipo:tipo0,ini=tipo==='Saldo inicial',deb=tipo==='Débito',orden=r?num(r.orden):Date.now();
  // saldo que queda justo después de este movimiento, con la fecha y el monto escritos en el formulario
  const queda=o=>{const y={...o,tipo,orden};return r2(sum(S.bancos.filter(x=>x.id!==id&&bcoOrden(x,y)<0),bcoSigno)+bcoSigno(y))};
  const bancos=uniq(S.bancos.map(x=>x.banco)),defs=[{k:'fecha',l:'Fecha',t:'date',req:1},...(ini?[]:[{k:'documento',l:'Número de documento'}]),{k:'concepto',l:'Concepto',t:'dl',o:uniq([...(BCO_CONC[tipo]||[]),...S.bancos.filter(x=>x.tipo===tipo).map(x=>x.concepto)]),w:'w2',req:1},
   ...(deb?[{k:'beneficiario',l:'Beneficiario',t:'dl',o:uniq(S.bancos.map(x=>x.beneficiario)).sort(),w:'w2'},{k:'cuenta',l:'Cuenta beneficiaria'},{k:'banco',l:'Banco beneficiario',t:'dl',o:bancos}]:[]),{k:'monto',l:'Monto $',t:'num',req:1},{k:'_s',l:'Saldo que queda',t:'calc',fmt:o=>money(queda(o))},{k:'obs',l:'Observación',t:'area',w:'wf'}];
  crud({tabla:'bancos',mod:'bancos',titulo:tipo,defs,re,nuevo:ini?{concepto:'Saldo inicial'}:{},calc:o=>({...o,monto:ini?r2(o.monto):Math.abs(r2(o.monto)),tipo,orden})})(id)};
 const R=aplicaFiltro(T,k,['tipo']).sort((a,b)=>b._n-a._n),de=t=>sum(R.filter(r=>r.tipo===t),r=>r.monto),nMov=R.filter(r=>r.tipo!=='Saldo inicial').length;
 const firma=r=>(r.tipo==='Débito'?'-':'')+money(r.monto);
 const cols=[{k:'fecha',l:'Fecha',f:fdate},{k:'concepto',l:'Concepto'},{k:'documento',l:'N° de documento'},{k:'tipo',l:'Tipo',h:r=>`<span class="st ${r.tipo==='Crédito'?'s-Revisado':r.tipo==='Débito'?'s-Observado':'s-Pendiente'}">${esc(r.tipo)}</span>`},{k:'beneficiario',l:'Beneficiario'},{k:'cuenta',l:'Cuenta beneficiaria'},{k:'banco',l:'Banco beneficiario'},
  {k:'monto',l:'Monto',n:1,v:bcoSigno,h:r=>`<span style="white-space:nowrap">${firma(r)}</span>`},{k:'_saldo',l:'Saldo',n:1,f:money},{k:'obs',l:'Observación'}];
 const kpi=(v,t)=>`<div class="card kpi"><b>${v}</b><span>${t}</span></div>`;
 m.innerHTML=`<div class="head"><div><h1>Bancos</h1><p class="mute" style="margin:0">Débitos y créditos de la cuenta. El saldo se calcula solo con cada movimiento.</p></div><div class="row noprint"><button class="pri" data-n="Débito">+ Débito</button><button class="pri" data-n="Crédito">+ Crédito</button>${hayIni?'':'<button class="ghost" data-n="Saldo inicial">+ Saldo inicial</button>'}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button></div></div>
 <div class="grid g4" style="margin-bottom:14px">${kpi(money(saldo),'Saldo actual')}${kpi(money(de('Crédito')),'Créditos')}${kpi(money(de('Débito')),'Débitos')}${kpi(nf(nMov,0),'Movimientos')}</div>`+filtroHTML(k,[{k:'tipo',l:'Tipo',o:['Débito','Crédito']}])+'<div id="out"></div><div id="est" class="noprint"></div>';
 GFX=[];$('#est').innerHTML=bcoAnalisis(T,FIL[k]);pintaGraficos($('#est'));
 const out=$('#out');out.innerHTML=tabla(cols,R,{click:true,foot:false,page:FIL[k].page||0});bindFiltro(m,k,re);bindTabla(out,id=>abre(id),p=>{FIL[k].page=p;re()});
 m.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>abre(null,b.dataset.n));
 $('#exp').onclick=()=>exportar(cols,R,'Bancos');
 $('#pdf').onclick=()=>pdfAbre({titulo:'Bancos',tab:'',base:[...R].reverse(),arma:L=>{const t=x=>sum(L.filter(r=>r.tipo===x),r=>r.monto);return [{cols:cols.map(c=>c.k==='tipo'?{k:'tipo',l:'Tipo'}:c),rows:L},{titulo:'Resumen',foot:false,cols:[{k:'l',l:'Detalle'},{k:'v',l:'Valor',n:1,f:money}],rows:[{l:'Total créditos',v:t('Crédito')},{l:'Total débitos',v:t('Débito')},...(L.length?[{l:'Saldo al '+fdate(L[L.length-1].fecha),v:L[L.length-1]._saldo}]:[])]}]}})}

/* ============ PRODUCCIÓN PALMA ============ */
const pp=p=>({ton:num(p.kg)/1000,prom:p.racimos?num(p.kg)/num(p.racimos):0,fact:num(p.kg)/1000*num(p.precio),totV:num(p.tonVenta)*num(p.precioVenta),ret:num(p.tonVenta)*num(p.precioVenta)*.01,cobrar:num(p.tonVenta)*num(p.precioVenta)*.99,est:p.fechaPago?'Pagado':p.factura?'Pendiente de cobrar':'Sin vender'});
// Semana como en Excel: =WEEKNUM(fecha;2) (semana de lunes a domingo; la semana 1 contiene el 1 de enero)
const semXL=s=>{const d=pd(s);if(!d)return '';const j=new Date(d.getFullYear(),0,1);return Math.floor((Math.round((d-j)/864e5)+(j.getDay()+6)%7)/7)+1};
const skXL=s=>{const d=pd(s);return d?d.getFullYear()*100+semXL(s):0};
const estTag=e=>`<span class="st ${e==='Pagado'?'s-Revisado':e==='Pendiente de cobrar'?'s-Pendiente':'s-Observado'}">${esc(e)}</span>`;
// Tabla dinámica (como las de Excel): grupos anidados con subtotales, filtros de página y total general
function tablaDin(out,{key,rows,filtros,keys,meds,titulo,nota,kpis,re}){
 const F_=FIL[key]||(FIL[key]={});filtros.forEach(x=>{if(F_[x.k]===undefined)F_[x.k]=x.def?x.def(rows):''});
 const R=rows.filter(r=>filtros.every(x=>!F_[x.k]||String(r[x.k])===F_[x.k]));
 const ord=(a,b)=>String(a).localeCompare(String(b),'es',{numeric:true});
 const V=L=>Object.fromEntries(meds.map((m,i)=>[i,m.avg?(L.length?sum(L,m.v)/L.length:0):sum(L,m.v)]));
 const grupo=(L0,ks,lv,acc)=>{const g=new Map();L0.forEach(r=>{const x=ks[0].v(r);if(!g.has(x))g.set(x,[]);g.get(x).push(r)});
  [...g.keys()].sort(ks[0].ord||ord).forEach(x=>{const L=g.get(x);acc.push({lv,lbl:ks[0].lbl?ks[0].lbl(x):x,hoja:ks.length===1,...V(L)});if(ks.length>1)grupo(L,ks.slice(1),lv+1,acc)});return acc};
 const A=grupo(R,keys,0,[]),tg=V(R);
 const sel=x=>`<label>${esc(x.l)}<select data-f="${x.k}"><option value="">(Todas)</option>${x.o(rows).map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(F_[x.k])?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
 const fm=(m,v)=>(m.f||nf)(v);
 out.innerHTML=`<h2 class="tdin">${esc(titulo)}</h2>${nota?`<p class="mute small">${nota}</p>`:''}<div class="filters noprint">${filtros.map(sel).join('')}</div>${kpis?kpis(R):''}`+
  (A.length?`<div class="tw"><table class="tdin"><thead><tr><th>${esc(keys.map(k=>k.l).join(' › '))}</th>${meds.map(m=>`<th class="n">${esc(m.l)}</th>`).join('')}</tr></thead><tbody>${A.map(x=>`<tr class="${x.lv===0&&keys.length>1?'pv0':x.hoja?'':'pv1'}"><td style="padding-left:${8+x.lv*18}px">${esc(x.lbl)}</td>${meds.map((m,i)=>`<td class="n">${fm(m,x[i])}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><td>Total general</td>${meds.map((m,i)=>`<td class="n">${fm(m,tg[i])}</td>`).join('')}</tr></tfoot></table></div>`:'<div class="empty card">Sin registros para los filtros elegidos.</div>');
 out.querySelectorAll('[data-f]').forEach(e=>e.onchange=()=>{F_[e.dataset.f]=e.value;re()});
 return {cols:[{k:'det',l:keys.map(k=>k.l).join(' › ')},...meds.map((m,i)=>({k:i,l:m.l,n:1}))],rows:[...A.map(x=>({...x,det:'  '.repeat(x.lv)+x.lbl})),{det:'Total general',...tg}],base:R,
  arma:L=>[{cols:[{k:'lbl',l:keys.map(k=>k.l).join(' › ')},...meds.map((m,i)=>({k:i,l:m.l,n:1,f:v=>fm(m,v)}))],rows:grupo(L,keys,0,[]).map(x=>keys.length>1?x:{...x,lv:undefined}),pie:{lbl:'Total general',...V(L)}}]}}
const opSem=(k,sk)=>R=>{const m=new Map();R.forEach(r=>{if(r[sk])m.set(r[sk],r[k])});return [...m.entries()].sort((a,b)=>a[0]-b[0]).map(([s,w])=>[w,w])};
const opMes=k=>R=>MESES.filter(x=>R.some(r=>r[k]===x)).map(x=>[x,x]);
const opVal=(k,f)=>R=>uniq(R.map(r=>r[k]).filter(v=>v!==''&&v!=null)).sort((a,b)=>String(a).localeCompare(String(b),'es',{numeric:true})).map(v=>[v,f?f(v):v]);
const ultSem=(k,sk)=>R=>{const L=R.filter(r=>r[sk]).sort((a,b)=>b[sk]-a[sk]);return L[0]?String(L[0][k]):''};
function cajaChica(m,f,re){const c=CAT(f);const defs=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'comprobante',l:'Forma / comprobante',t:'sel',o:c.comprobantes},{k:'nComp',l:'N° comprobante'},{k:'proveedor',l:'Proveedor / cliente',t:'dl',o:uniq(S.caja.map(x=>x.proveedor)),w:'w2'},{k:'detalle',l:'Detalle',w:'w2'},{k:'documento',l:'Documento',t:'sel',o:c.documentos},{k:'ingreso',l:'Ingreso $',t:'num'},{k:'egreso',l:'Egreso $',t:'num'},{k:'_t',l:'Tipo',t:'calc',fmt:o=>tipoCaja(o)},{k:'obs',l:'Observaciones',w:'w2'}];
 const C=S.caja.filter(x=>x.finca===f).sort((a,b)=>a.fecha.localeCompare(b.fecha)||(a.creadoEn||'').localeCompare(b.creadoEn||''));let s=0;C.forEach((x,i)=>{s+=num(x.ingreso)-num(x.egreso);x._saldo=s;x._n=i+1});
 const cols=[{k:'_n',l:'N°'},{k:'fecha',l:'Fecha',f:fdate},{l:'Mes',v:r=>mesDe(r.fecha),pdf:0},{l:'Semana',v:r=>semXL(r.fecha),pl:'Sem'},{k:'comprobante',l:'Comprobante'},{k:'nComp',l:'N° comprobante'},{k:'proveedor',l:'Proveedor'},{k:'detalle',l:'Detalle'},{k:'documento',l:'Documento'},{k:'ingreso',l:'Ingreso',n:1,s:1,f:money},{k:'egreso',l:'Egreso',n:1,s:1,f:money},{k:'_saldo',l:'Saldo',n:1,f:money},{l:'Tipo',v:r=>tipoCaja(r)},{k:'obs',l:'Observaciones'}];
 const head=document.createElement('div');head.innerHTML=`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${money(s)}</b><span>Saldo actual de caja chica</span></div><div class="card kpi"><b>${money(sum(C,x=>x.ingreso))}</b><span>Ingresos acumulados</span></div><div class="card kpi"><b>${money(sum(C,x=>x.egreso))}</b><span>Egresos acumulados</span></div></div>${can('caja',f,true)?`<button class="${f==='palma'?'pri':'pl'}" id="ncaja" style="margin-bottom:10px">+ Movimiento de caja</button>`:''}`;m.append(head);
 const open=crud({tabla:'caja',finca:f,mod:'prod',wmod:'caja',titulo:'Movimiento de caja chica',defs,re});
 const key='caja'+f;const out=document.createElement('div');m.append(out);out.innerHTML=filtroHTML(key,[{k:'comprobante',l:'Comprobante',o:c.comprobantes||[]},{k:'documento',l:'Documento',o:c.documentos||[]}]);
 const R=aplicaFiltro(C,key,['comprobante','documento']).sort((a,b)=>a._n-b._n);if(FIL[key].page===undefined)FIL[key].page=Math.max(0,Math.ceil(R.length/100)-1);
 const d=document.createElement('div');out.append(d);d.innerHTML=tabla(cols,R,{click:true,page:FIL[key].page||0});bindFiltro(out,key,re);bindTabla(d,open,p=>{FIL[key].page=p;re()});
 const b=$('#ncaja');if(b)b.onclick=()=>open();return {cols,rows:R}}
// Tipo de movimiento: =SI(INGRESO>0;"Ingreso";SI(EGRESO>0;"Egreso"))
const tipoCaja=x=>num(x.ingreso)>0?'Ingreso':num(x.egreso)>0?'Egreso':'';
// Filas de la hoja PRODUCCIÓN Y VENTA con todas sus columnas calculadas
function filasPV(){const P=[...S.prod_palma].sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')||(a.creadoEn||'').localeCompare(b.creadoEn||''));
 return P.map((p,i)=>{const x=pp(p);return {...p,_n:i+1,mes:mesDe(p.fecha),sem:semXL(p.fecha),sk:skXL(p.fecha),dia:diaDe(p.fecha),ton:x.ton,prom:x.prom,fact:x.fact,
  mesV:mesDe(p.fechaVenta),semV:semXL(p.fechaVenta),skV:skXL(p.fechaVenta),diaV:diaDe(p.fechaVenta),totV:x.totV,ret:x.ret,cobrar:x.cobrar,est:x.est}})}
function vProdPalma(m,f){const k='prodpalma';TAB[k]=TAB[k]||'pv';const c=CAT(f);const re=()=>vProdPalma(m,f);const w=can('prod',f,true);
 const btn=w&&TAB[k]==='pv'?'<button class="pri" id="nuevo">+ Registro de producción y venta</button>':'';
 m.innerHTML=cab(f,'prod',`${btn}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+tabs([['pv','Producción y venta'],['rp','Resumen producción'],['rv','Resumen venta'],['cxc','Resumen de cuentas x cobrar'],['caja','Caja chica'],['rcc','Resumen de caja chica']],TAB[k]);
 const defs=[{k:'fecha',l:'Fecha de producción',t:'date',req:1},{k:'lote',l:'Lote',t:'sel',o:c.lotes.map(l=>'Lote '+l),req:1},{k:'kg',l:'Kg',t:'num'},{k:'racimos',l:'Racimos',t:'num'},{k:'_t',l:'Toneladas (Kg ÷ 1000)',t:'calc',fmt:o=>nf(pp(o).ton,3)},{k:'_p',l:'Peso promedio por racimo',t:'calc',fmt:o=>nf(pp(o).prom)},{k:'precio',l:'Precio de venta ($/t)',t:'num'},{k:'_f',l:'Valor a facturar (Ton × precio)',t:'calc',fmt:o=>money(pp(o).fact)},{k:'responsable',l:'Responsable',t:'dl',o:['Ing. Ramiro Sanchez'],w:'w2'},
  {k:'fechaVenta',l:'Fecha de venta',t:'date'},{k:'factura',l:'N° factura'},{k:'cliente',l:'Cliente',t:'dl',o:uniq([...c.clientes,...S.prod_palma.map(p=>p.cliente)]),w:'w2'},{k:'_tonV',l:'Ton vendidas (= Toneladas)',t:'calc',fmt:o=>nf(vta(o).tonVenta,3)},{k:'_preV',l:'Precio / ton (= Precio de venta)',t:'calc',fmt:o=>money(vta(o).precioVenta)},{k:'_tv',l:'Total (Ton × precio)',t:'calc',fmt:o=>money(pp(vta(o)).totV)},{k:'_r',l:'Retención 1 %',t:'calc',fmt:o=>money(pp(vta(o)).ret)},{k:'_v',l:'Valor a cobrar (Total − ret.)',t:'calc',fmt:o=>money(pp(vta(o)).cobrar)},{k:'fechaPago',l:'Fecha de pago',t:'date'},{k:'_e',l:'Estado',t:'calc',fmt:o=>pp(vta(o)).est}];
 const vta=o=>({...o,tonVenta:num(o.kg)/1000,precioVenta:num(o.precio),fechaVenta:o.fechaVenta||o.fecha||''});
 const open0=crud({tabla:'prod_palma',finca:f,mod:'prod',titulo:'Producción y venta de palma',defs,re,nuevo:{responsable:'Ing. Ramiro Sanchez',precio:(S.prod_palma.slice(-1)[0]||{}).precio||''},calc:vta});
 // Fecha de venta = fecha de producción, se llena sola (se puede cambiar a mano)
 const open=id=>{open0(id);const fp=dlg.querySelector('[name="fecha"]'),fv=dlg.querySelector('[name="fechaVenta"]');if(!fp||!fv)return;let prev=fp.value;if(!fv.value)fv.value=prev;
  fp.addEventListener('input',()=>{if(!fv.value||fv.value===prev)fv.value=fp.value;prev=fp.value})};
 const P=filasPV();let cols,rows,px;const out=document.createElement('div');m.append(out);
 const fFecha=(k,l)=>({k,l,o:opVal(k,fdate)});
 if(TAB[k]==='pv'){const T=TAB[k];
  cols=[{k:'_n',l:'N°'},{k:'fecha',l:'Fecha',f:fdate},{k:'mes',l:'Mes',pdf:0},{k:'sem',l:'Semana',pl:'Sem'},{k:'dia',l:'Día',pdf:0},{k:'lote',l:'Lote'},{k:'kg',l:'Kg',n:1,s:1,f:v=>nf(v,0)},{k:'ton',l:'Ton',n:1,s:1},{k:'racimos',l:'Racimos',n:1,s:1,f:v=>nf(v,0)},{k:'prom',l:'Peso promedio por racimo',n:1},{k:'precio',l:'Precio de venta',n:1,f:money},{k:'fact',l:'Valor a facturar',n:1,s:1,f:money},{k:'responsable',l:'Responsable',pdf:0},
   {k:'fechaVenta',l:'Fecha',f:fdate,pl:'Fecha de venta'},{k:'mesV',l:'Mes',pdf:0},{k:'semV',l:'Semana',pdf:0},{k:'diaV',l:'Día',pdf:0},{k:'factura',l:'Factura'},{k:'cliente',l:'Cliente'},{k:'tonVenta',l:'Ton',n:1,s:1,pl:'Ton vendidas'},{k:'precioVenta',l:'Precio / ton',n:1,f:money},{k:'totV',l:'Total',n:1,s:1,f:money},{k:'ret',l:'Ret 1 %',n:1,s:1,f:money},{k:'cobrar',l:'Valor a cobrar',n:1,s:1,f:money},{k:'fechaPago',l:'Fecha de pago',f:fdate},{k:'est',l:'Estado',h:r=>estTag(r.est)}];
  out.innerHTML=`<h2 class="tdin">Registro de producción y venta de palma ${esc((P.slice(-1)[0]?.fecha||today()).slice(0,4))}</h2>`+filtroHTML(k,[{k:'lote',l:'Lote',o:c.lotes.map(l=>'Lote '+l)},{k:'cliente',l:'Cliente',o:uniq(P.map(p=>p.cliente).filter(Boolean))},{k:'est',l:'Estado',o:['Pagado','Pendiente de cobrar','Sin vender']}]);
  rows=aplicaFiltro(P,k,['lote','cliente','est']).sort((a,b)=>a._n-b._n);if(FIL[k].page===undefined)FIL[k].page=Math.max(0,Math.ceil(rows.length/100)-1);
  const d=document.createElement('div');out.append(d);
  d.innerHTML=tabla(cols,rows,{click:true,page:FIL[k].page||0,stack:false}).replace('<table class="">','<table class="pvt">').replace('<thead><tr>','<thead><tr class="grp"><th colspan="13" class="gp">PRODUCCIÓN DE PALMA</th><th colspan="13" class="gv">VENTA DE PALMA</th></tr><tr>');
  bindFiltro(out,k,re);bindTabla(d,open,p=>{FIL[k].page=p;re()})}
 else if(TAB[k]==='rp'){const x=tablaDin(out,{key:'rp',re,rows:P,titulo:'Resumen de producción de palma',
   filtros:[{k:'responsable',l:'Responsable',o:opVal('responsable')},{k:'mes',l:'Mes',o:opMes('mes')},{k:'sem',l:'Semana',o:opSem('sem','sk'),def:ultSem('sem','sk')}],
   keys:[{l:'Día de producción',v:r=>r.fecha,lbl:fdate},{l:'Lote',v:r=>r.lote}],
   meds:[{l:'Suma de Kg',v:r=>r.kg,f:v=>nf(v,0)},{l:'Suma de Ton',v:r=>r.ton},{l:'Suma de racimos',v:r=>r.racimos,f:v=>nf(v,0)},{l:'Promedio de peso promedio por racimo',v:r=>r.prom,avg:1},{l:'Promedio de precio de venta',v:r=>r.precio,avg:1,f:money},{l:'Suma de valor a facturar',v:r=>r.fact,f:money},{l:'Suma de valor a cobrar',v:r=>r.cobrar,f:money}],
   kpis:R=>`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${nf(sum(R,r=>r.ton))} t</b><span>Toneladas producidas</span></div><div class="card kpi"><b>${nf(sum(R,r=>r.racimos),0)}</b><span>Racimos</span></div><div class="card kpi"><b>${money(sum(R,r=>r.fact))}</b><span>Valor a facturar</span></div><div class="card kpi"><b>${money(sum(R,r=>r.cobrar))}</b><span>Valor a cobrar</span></div></div>`});cols=x.cols;rows=x.rows;px=x}
 else if(TAB[k]==='rv'){const x=tablaDin(out,{key:'rv',re,rows:P.filter(r=>r.factura),titulo:'Resumen de venta de palma',
   filtros:[{k:'mesV',l:'Mes',o:opMes('mesV')},{k:'semV',l:'Semana',o:opSem('semV','skV'),def:ultSem('semV','skV')}],
   keys:[{l:'Clientes',v:r=>r.cliente||'(sin cliente)'},{l:'Fecha',v:r=>r.fechaVenta||'',lbl:x=>fdate(x)||'(sin fecha)'},{l:'Factura',v:r=>r.factura}],
   meds:[{l:'Suma de Ton',v:r=>r.tonVenta},{l:'Promedio de precio / ton',v:r=>r.precioVenta,avg:1,f:money},{l:'Suma de total',v:r=>r.totV,f:money},{l:'Suma de ret 1 %',v:r=>r.ret,f:money},{l:'Suma de valor a cobrar',v:r=>r.cobrar,f:money}],
   kpis:R=>`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${nf(sum(R,r=>r.tonVenta))} t</b><span>Toneladas vendidas</span></div><div class="card kpi"><b>${uniq(R.map(r=>r.factura)).length}</b><span>Facturas</span></div><div class="card kpi"><b>${money(sum(R,r=>r.totV))}</b><span>Total facturado</span></div><div class="card kpi"><b>${money(sum(R,r=>r.cobrar))}</b><span>Valor a cobrar (−1 %)</span></div></div>`});cols=x.cols;rows=x.rows;px=x}
 else if(TAB[k]==='cxc'){const x=tablaDin(out,{key:'cxc',re,rows:P.filter(r=>r.factura),titulo:'Resumen cuentas por cobrar palma',
   nota:'Una factura pasa a «Pagado» cuando se registra su fecha de pago (abra el registro en «Producción y venta»).',
   filtros:[{k:'mesV',l:'Mes',o:opMes('mesV')},{k:'semV',l:'Semana',o:opSem('semV','skV')},fFecha('fechaVenta','Fecha'),{k:'est',l:'Estado',o:()=>[['Pendiente de cobrar','Pendiente de cobrar'],['Pagado','Pagado']],def:()=>'Pendiente de cobrar'}],
   keys:[{l:'Cliente',v:r=>r.cliente||'(sin cliente)'},{l:'Estado',v:r=>r.est},{l:'Factura',v:r=>r.factura}],
   meds:[{l:'Suma de total',v:r=>r.totV,f:money},{l:'Suma de ret 1 %',v:r=>r.ret,f:money},{l:'Suma de valor a cobrar',v:r=>r.cobrar,f:money}],
   kpis:R=>`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${money(sum(R.filter(r=>r.est!=='Pagado'),r=>r.cobrar))}</b><span>Pendiente de cobrar</span></div><div class="card kpi"><b>${money(sum(R.filter(r=>r.est==='Pagado'),r=>r.cobrar))}</b><span>Pagado</span></div><div class="card kpi"><b>${uniq(R.filter(r=>r.est!=='Pagado').map(r=>r.factura)).length}</b><span>Facturas pendientes</span></div></div>`});cols=x.cols;rows=x.rows;px=x}
 else if(TAB[k]==='rcc'){const C=S.caja.filter(x=>x.finca===f).map(x=>({...x,mes:mesDe(x.fecha),sem:semXL(x.fecha),sk:skXL(x.fecha),tipo:tipoCaja(x)}));
  const x=tablaDin(out,{key:'rcc'+f,re,rows:C,titulo:'Resumen caja chica',
   filtros:[{k:'mes',l:'Mes',o:opMes('mes')},{k:'sem',l:'Semana',o:opSem('sem','sk')},fFecha('fecha','Fecha')],
   keys:[{l:'Tipo',v:r=>r.tipo||'(sin valor)'},{l:'Proveedor',v:r=>r.proveedor||'(sin proveedor)'},{l:'Detalle',v:r=>r.detalle||'(sin detalle)'}],
   meds:[{l:'Suma de ingreso',v:r=>r.ingreso,f:v=>num(v)?money(v):''},{l:'Suma de egreso',v:r=>r.egreso,f:v=>num(v)?money(v):''}],
   kpis:R=>`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${money(sum(R,r=>r.ingreso))}</b><span>Ingresos</span></div><div class="card kpi"><b>${money(sum(R,r=>r.egreso))}</b><span>Egresos</span></div><div class="card kpi"><b>${money(sum(R,r=>r.ingreso)-sum(R,r=>r.egreso))}</b><span>Diferencia (ingresos − egresos)</span></div></div>`});cols=x.cols;rows=x.rows;px=x}
 else{const x=cajaChica(out,f,re);cols=x.cols;rows=x.rows;px=x}
 bindTabs(m,t=>{TAB[k]=t;re()});const n=$('#nuevo');if(n)n.onclick=()=>open();$('#exp').onclick=()=>exportar(cols,rows,'Produccion y venta palma '+TAB[k]);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'prod'),sem:semXL,cols,rows,...px})}

/* ============ CONTROL DE POLINIZACIÓN (PALMA) ============ */
// Hoja «CONTROL POLINIZACIÓN» del Excel 10: fecha de corte =EDATE(fecha;6), semana =WEEKNUM(;2),
// total racimos cortados = suma de CORTE 1..8, saldo = flores − total, estado =SI(saldo>0;"FALTANTE";"COMPLETO")
const NCORTES=8;
const edate=(s,n)=>{const d=pd(s);if(!d)return '';const y=d.getFullYear(),m=d.getMonth()+n,ult=new Date(y,m+1,0).getDate();const x=new Date(y,m,Math.min(d.getDate(),ult));return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())};
const polCalc=o=>{const tot=Array.from({length:NCORTES},(_,i)=>num(o['c'+(i+1)])).reduce((a,b)=>a+b,0);const saldo=num(o.flores)-tot;const fc=edate(o.fecha,6);
 return {...o,mes:mesDe(o.fecha),sem:semXL(o.fecha),sk:skXL(o.fecha),fCorte:fc,semCorte:semXL(fc),tot,saldo,est:saldo>0?'FALTANTE':'COMPLETO'}};
const polTag=e=>`<span class="st ${e==='COMPLETO'?'s-Revisado':'s-Pendiente'}">${esc(e)}</span>`;
// Como en el Excel: un registro por lote y semana (lunes a domingo) con la suma de flores de las actividades
// «Polinización» de Palma; la fecha es el último día polinizado de esa semana en ese lote (comprobado con el respaldo).
// Los cortes se escriben a mano y se guardan en «polinizacion» con el campo auto = clave semana|lote: si luego se
// corrige la actividad, las flores se recalculan y los cortes no se pierden. Un registro manual de la misma semana y
// lote reemplaza a la suma automática (no se cuenta dos veces).
const polClave=(fecha,lote)=>{const w=isoWeek(fecha);return w?isoAnio(fecha)+'-'+pad(w)+'|'+(lote||''):''};
const esPolAct=a=>a.finca==='palma'&&normA(a.actividad).includes('poliniz')&&!esTodo(a.trabajador)&&a.fecha;
function polAuto(){const g=new Map();(S.actividades||[]).filter(esPolAct).forEach(a=>{const lote=a.lote?'Lote '+String(a.lote).replace(/^lote\s*/i,''):'';const k=polClave(a.fecha,lote);
  if(!g.has(k))g.set(k,{auto:k,lote,fecha:'',flores:0,nAct:0,dias:{}});const x=g.get(k);x.flores+=num(a.cant);x.nAct++;if(a.fecha>x.fecha)x.fecha=a.fecha;x.dias[a.fecha]=(x.dias[a.fecha]||0)+num(a.cant)});return g}
function filasPol(){const G=polAuto(),todos=S.polinizacion||[];
 const man=todos.filter(p=>!p.auto),guard=new Map(todos.filter(p=>p.auto).map(p=>[p.auto,p]));const conMan=new Set(man.map(p=>polClave(p.fecha,p.lote)));
 const L=man.map(p=>({...p,origen:'Manual'}));
 G.forEach((x,k)=>{if(conMan.has(k))return;const gu=guard.get(k);L.push({...(gu||{}),id:gu?gu.id:'auto:'+k,finca:'palma',auto:k,lote:x.lote,fecha:x.fecha,flores:x.flores,nAct:x.nAct,dias:x.dias,origen:'Actividades'})});
 // cortes guardados cuya semana ya no tiene actividades: se muestran con las flores que tenía al guardarlos
 guard.forEach((p,k)=>{if(!G.has(k)&&!conMan.has(k))L.push({...p,origen:'Actividades (sin actividades ahora)'})});
 L.sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')||String(a.lote).localeCompare(String(b.lote),'es',{numeric:true})||(a.creadoEn||'').localeCompare(b.creadoEn||''));
 return L.map((p,i)=>({...polCalc(p),_n:i+1}))}
function vPolin(m,f){const k='polin';TAB[k]=TAB[k]||'reg';const c=CAT(f);const re=()=>vPolin(m,f);const w=can('polin',f,true);
 const btn=w&&TAB[k]==='reg'?'<button class="pri" id="nuevo">+ Registro de polinización</button>':'';
 m.innerHTML=cab(f,'polin',`${btn}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+tabs([['reg','Control polinización'],['res','Resumen polinización'],['sem','Resumen por semana']],TAB[k]);
 const P=filasPol();
 // columnas de corte visibles: las usadas + 1 (mínimo 3), hasta 8
 const usados=Math.max(0,...P.map(r=>{let u=0;for(let i=1;i<=NCORTES;i++)if(num(r['c'+i])||num(r['s'+i]))u=i;return u}));const K=Math.min(NCORTES,Math.max(3,usados+1));
 const lotes=c.lotes.map(l=>'Lote '+l);
 const defs=[{k:'fecha',l:'Fecha de polinización',t:'date',req:1},{k:'lote',l:'Lote',t:'sel',o:lotes,req:1},{k:'flores',l:'Flores polinizadas',t:'num',req:1},
  {k:'_m',l:'Mes',t:'calc',fmt:o=>polCalc(o).mes},{k:'_s',l:'Semana',t:'calc',fmt:o=>polCalc(o).sem},{k:'_fc',l:'Fecha de corte (fecha + 6 meses)',t:'calc',fmt:o=>fdate(polCalc(o).fCorte)},{k:'_sc',l:'Semana de corte',t:'calc',fmt:o=>polCalc(o).semCorte},
  ...Array.from({length:NCORTES},(_,i)=>[{k:'s'+(i+1),l:`Sem corte ${i+1}`,t:'num'},{k:'c'+(i+1),l:`Corte ${i+1} (racimos)`,t:'num'}]).flat(),
  {k:'_t',l:'Total racimos cortados',t:'calc',fmt:o=>nf(polCalc(o).tot,0)},{k:'_sa',l:'Saldo (flores − cortados)',t:'calc',fmt:o=>nf(polCalc(o).saldo,0)},{k:'_e',l:'Estado',t:'calc',fmt:o=>polCalc(o).est}];
 // guarda vacío (no 0) en semanas y cortes que no se llenaron, como en el Excel
 const limpiar=o=>{for(let i=1;i<=NCORTES;i++)for(const x of ['s','c']){const e=dlg.querySelector(`[name="${x}${i}"]`);if(e&&e.value.trim()==='')delete o[x+i]}return o};
 const openMan=crud({tabla:'polinizacion',finca:f,mod:'polin',titulo:'Control de polinización (manual)',defs,re,calc:limpiar,nuevo:{lote:''}});
 const nuevoMan=()=>{openMan();const db=dlg.querySelector('.db');if(db)db.insertAdjacentHTML('afterbegin','<p class="note">Las polinizaciones de «Control de actividades diarias» ya se suman solas por lote y semana. Use este registro manual solo para una semana y lote sin actividades: si ya las tiene, este registro reemplaza la suma automática.</p>')};
 // registro que viene de actividades: flores, fecha y lote no se editan aquí (se corrigen en la actividad); solo los cortes
 const openAuto=r=>{const dA=defs.map(d=>['fecha','lote','flores'].includes(d.k)?{...d,t:'calc',fmt:o=>d.k==='fecha'?fdate(r.fecha):d.k==='flores'?nf(r.flores,0):r.lote}:d);
  const base={fecha:r.fecha,lote:r.lote,flores:r.flores};const cc=o=>limpiar({...o,...base});const B=[];
  if(w)B.push({l:'Guardar cortes',c:'pri',f:async()=>{const o=cc(leer(dlg,dA));const g=(S.polinizacion||[]).find(x=>x.auto===r.auto);
   if(g){const v={...g};for(let i=1;i<=NCORTES;i++){delete v['s'+i];delete v['c'+i]}Object.assign(v,o);const{id:_,...pat}=v;
    for(let i=1;i<=NCORTES;i++)for(const x of ['s','c'])if(!(x+i in o))pat[x+i]=null;await DB.upd('polinizacion',g.id,pat)}
   else await DB.add('polinizacion',{...o,auto:r.auto,finca:'palma'});toast('Guardado');re()}});
  modal('Control de polinización · '+r.lote+' · semana '+r.auto.split('|')[0].slice(5),`<p class="note">Flores sumadas de ${r.nAct||0} actividad(es) de polinización de esta semana en este lote. Para corregir flores, fecha o lote, corrija la actividad en «Control de actividades diarias»; los cortes que escriba aquí se conservan.</p>${w?'':'<p class="note">Solo lectura para su usuario.</p>'}<div class="fgrid">${dA.map(d=>F(d,r[d.k])).join('')}</div>`,B);
  const calcs=dA.filter(d=>d.t==='calc');const up=()=>{const o=cc(leer(dlg,dA));calcs.forEach(d=>$('#f_'+d.k).value=d.fmt(o))};dlg.querySelectorAll('input,select').forEach(e=>e.addEventListener('input',up));up()};
 const open=id=>{if(!id)return nuevoMan();const r=P.find(x=>x.id===id);if(r&&r.auto)return openAuto(r);return openMan(id)};
 const out=document.createElement('div');m.append(out);let cols,rows,px;
 const fFecha=(kk,l)=>({k:kk,l,o:opVal(kk,fdate)});
 if(TAB[k]==='reg'){
  cols=[{k:'_n',l:'N°'},{k:'fecha',l:'Fecha',f:fdate},{k:'mes',l:'Mes',pdf:0},{k:'sem',l:'Semana'},{l:'Finca',v:()=>'Finca Palma',pdf:0},{k:'lote',l:'Lote'},{k:'origen',l:'Origen'},{l:'Flores polinizadas',n:1,s:1,v:r=>r._dia?0:r.flores,h:r=>nf(r._dia?r.floresDia:r.flores,0)},{k:'fCorte',l:'Fecha de corte',f:fdate},{k:'semCorte',l:'Semana de corte'},
   ...Array.from({length:K},(_,i)=>[{l:'Sem',v:r=>r._dia?'':r['s'+(i+1)]??''},{l:'Corte '+(i+1),n:1,s:1,v:r=>r._dia?'':r['c'+(i+1)]??'',f:v=>v===''?'':nf(v,0)}]).flat(),
   {l:'Total racimos cortados',n:1,s:1,v:r=>r._dia?'':r.tot,f:v=>v===''?'':nf(v,0)},{l:'Saldo',n:1,s:1,v:r=>r._dia?'':r.saldo,f:v=>v===''?'':nf(v,0)},{k:'est',l:'Estado',h:r=>r._dia?'':polTag(r.est)}];
  out.innerHTML=`<h2 class="tdin">Registro de control de polinización ${esc((P.slice(-1)[0]?.fecha||today()).slice(0,4))}</h2>`+filtroHTML(k,[{k:'lote',l:'Lote',o:lotes},{k:'mes',l:'Mes',o:MESES.filter(x=>P.some(r=>r.mes===x))},{k:'est',l:'Estado',o:['FALTANTE','COMPLETO']}]);
  rows=aplicaFiltro(P,k,['lote','mes','est']).sort((a,b)=>num(a._n)-num(b._n));
  const R=rows;const kp=document.createElement('div');kp.innerHTML=`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${nf(sum(R,r=>r.flores),0)}</b><span>Flores polinizadas</span></div><div class="card kpi"><b>${nf(sum(R,r=>r.tot),0)}</b><span>Racimos cortados</span></div><div class="card kpi"><b>${nf(sum(R,r=>r.saldo),0)}</b><span>Saldo por cortar</span></div><div class="card kpi"><b>${R.filter(r=>r.est==='FALTANTE').length}</b><span>Registros con faltante</span></div></div>`;out.append(kp);
  const d=document.createElement('div');out.append(d);
  // debajo de cada registro semanal, una fila por cada día polinizado (solo detalle: no suma flores ni cortes)
  const conDias=L=>{const RD=[];L.forEach(r=>{RD.push(r);const ds=Object.keys(r.dias||{}).sort();ds.forEach(dd=>{const fc=edate(dd,6);RD.push({id:r.id,_dia:1,_n:'',fecha:dd,mes:mesDe(dd),sem:semXL(dd),lote:r.lote,origen:'Día · '+diaDe(dd),floresDia:r.dias[dd],fCorte:fc,semCorte:semXL(fc)})})});return RD},RD=conDias(rows);
  px={base:rows,arma:L=>[{cols,rows:conDias(L).map(r=>r._dia?{...r,lv:1,hoja:true}:{...r,lv:0,hoja:!r.dias}),pieTxt:'Total'}]};
  if(FIL[k].page===undefined)FIL[k].page=Math.max(0,Math.ceil(RD.length/300)-1);
  d.innerHTML=tabla(cols,RD,{click:true,page:FIL[k].page||0,stack:false,per:300,rowCls:r=>r._dia?'pdia':'psem'}).replace('<table class="">','<table class="pvt">').replace('Total ('+RD.length+')','Total ('+rows.length+' registros)');
  bindFiltro(out,k,re);bindTabla(d,open,p=>{FIL[k].page=p;re()})}
 else if(TAB[k]==='res'){const x=tablaDin(out,{key:'polres',re,rows:P,titulo:'Resumen polinización '+(P.slice(-1)[0]?.fecha||today()).slice(0,4),
   filtros:[{k:'mes',l:'Mes',o:opMes('mes')},{k:'sem',l:'Semana',o:opSem('sem','sk')},fFecha('fecha','Fecha'),{k:'est',l:'Estado',o:()=>[['FALTANTE','FALTANTE'],['COMPLETO','COMPLETO']]}],
   keys:[{l:'Lote',v:r=>r.lote||'(sin lote)'}],
   meds:[{l:'Suma de flores polinizadas',v:r=>r.flores,f:v=>nf(v,0)},...Array.from({length:K},(_,i)=>({l:'Suma de corte '+(i+1),v:r=>r['c'+(i+1)],f:v=>num(v)?nf(v,0):''})),{l:'Suma de total racimos cortados',v:r=>r.tot,f:v=>nf(v,0)},{l:'Suma de saldo',v:r=>r.saldo,f:v=>nf(v,0)}],
   kpis:R=>`<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${nf(sum(R,r=>r.flores),0)}</b><span>Flores polinizadas</span></div><div class="card kpi"><b>${nf(sum(R,r=>r.tot),0)}</b><span>Racimos cortados</span></div><div class="card kpi"><b>${nf(sum(R,r=>r.saldo),0)}</b><span>Saldo</span></div><div class="card kpi"><b>${sum(R,r=>r.flores)?nf(sum(R,r=>r.tot)/sum(R,r=>r.flores)*100,1):0} %</b><span>Cortado sobre polinizado</span></div></div>`});cols=x.cols;rows=x.rows;px=x}
 else{const x=tablaDin(out,{key:'polsem',re,rows:P,titulo:'Resumen polinización por semana '+(P.slice(-1)[0]?.fecha||today()).slice(0,4),
   nota:'Semana de polinización (año entre paréntesis). La semana de corte es el promedio de las semanas de corte de esos registros.',
   filtros:[{k:'mes',l:'Mes',o:opMes('mes')},fFecha('fecha','Fecha'),{k:'est',l:'Estado',o:()=>[['FALTANTE','FALTANTE'],['COMPLETO','COMPLETO']]}],
   keys:[{l:'Semana',v:r=>r.sk,ord:(a,b)=>a-b,lbl:x=>`${x%100} (${Math.floor(x/100)})`}],
   meds:[{l:'Suma de flores polinizadas',v:r=>r.flores,f:v=>nf(v,0)},{l:'Promedio de semana de corte',v:r=>r.semCorte,avg:1,f:v=>nf(v,1)}]});cols=x.cols;rows=x.rows;px=x}
 bindTabs(m,t=>{TAB[k]=t;re()});const n=$('#nuevo');if(n)n.onclick=()=>open();$('#exp').onclick=()=>exportar(cols,rows,'Control polinizacion '+TAB[k]);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'polin'),sem:semXL,cols,rows,...px})}

/* ============ MATRIZ DE COSTO DE PRODUCCIÓN PLÁTANO ============ */
// Réplica del Excel «4. MATRIZ COSTO DE PRODUCCIÓN 2026»: Matriz de costos, Resumen, Cosecha, Resumen cosecha,
// Cintas, Resumen costos, Ventas y Resumen ventas (mes =TEXT(fecha;"MMMM"), semana =WEEKNUM(fecha;2)).
const CALS=[['exp','Exportación'],['seg','Segunda'],['jg','J. Grande'],['jp','J. Pequeño'],['desp','Desperdicio']];
// Cosecha: se ingresan racimos, cajas y libras totales; por calidad, cajas y libras.
// N° racimos de cada calidad = (racimos / cajas) × cajas de la calidad; % = racimos de la calidad / racimos.
const cosTot=t=>r=>num(r[{rac:'racimos',cajas:'cajas',lb:'lb'}[t]]);
const densPl=sub=>sub==='Finca 2026'?2000:1600; // plantas por hectárea (ÁREA = racimos/1600; Finca 2026: /2000)
const cosCalc=r=>{const rac=num(r.racimos),cj=num(r.cajas),rc=cj?rac/cj:0,o={rc,pct:rac?1:0,area:rac/densPl(r.sub)};let sr=0,sc=0,sl=0,sp=0;
 CALS.forEach(([q])=>{const x=rc*num(r['cajas_'+q]);o['rac_'+q]=x;o['pct_'+q]=rac?x/rac:0;sr+=x;sc+=num(r['cajas_'+q]);sl+=num(r['lb_'+q]);sp+=o['pct_'+q]});
 return {...o,dRac:rac-sr,dCaj:cj-sc,dLb:num(r.lb)-sl,dPct:o.pct-sp}};
const ventaSub=v=>num(v.cajas)*num(v.precio);
const ventaRet=v=>ventaSub(v)*num(v.retPct??1)/100; // Excel: RETENCIÓN = SUBTOTAL × 1 %
const ventaTot=v=>ventaSub(v)-ventaRet(v)-num(v.gastos);
const pctF=v=>nf(num(v)*100,1)+' %';
function vMatPlat(m,f){const k='matpl';TAB[k]=TAB[k]||'mat';const c=CAT(f);const re=()=>vMatPlat(m,f);const T=TAB[k];
 const wc=can('costos',f,true),wp=can('prod',f,true);
 const btn={mat:wc?'<button class="ghost" id="mo">Traer mano de obra</button><button class="pl" id="nuevo">+ Nuevo costo</button>':'',cos:wp?'<button class="pl" id="nuevo">+ Registro de cosecha</button>':'',cin:wp?'<button class="pl" id="nuevo">+ Registro de cintas</button>':'',ven:wp?'<button class="pl" id="nuevo">+ Liquidación de venta</button>':''}[T]||'';
 m.innerHTML=cab(f,'costos',btn+'<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>')+tabs([['mat','Matriz de costos'],['res','Resumen'],['cos','Cosecha'],['rcos','Resumen cosecha'],['cin','Cintas'],['rcost','Resumen costos'],['ven','Ventas'],['rven','Resumen ventas'],['caja','Caja chica']],T);
 const out=document.createElement('div');m.append(out);let cols,rows,open,px;
 const X=L=>L.filter(x=>(x.finca||f)===f).map(r=>({...r,mes:mesDe(r.fecha),sem:semXL(r.fecha),sk:skXL(r.fecha)}))
  .sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')||(a.creadoEn||'').localeCompare(b.creadoEn||'')).map((r,i)=>({...r,_n:i+1}));
 const anio=L=>(L.slice(-1)[0]?.fecha||today()).slice(0,4);
 const base=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'sub',l:'Finca',t:'sel',o:c.subfincas},{k:'lote',l:'Lote',t:'sel',o:c.lotes,req:1}];
 const fMSF=[{k:'mes',l:'Mes',o:opMes('mes')},{k:'sem',l:'Semana',o:opSem('sem','sk')},{k:'fecha',l:'Fecha',o:opVal('fecha',fdate)}];
 const kFL=[{l:'Finca',v:r=>r.sub||'(vacío)'},{l:'Lote',v:r=>r.lote||'(vacío)'}];
 const fFL=[{k:'sub',l:'Finca',o:c.subfincas},{k:'lote',l:'Lote',o:c.lotes}];
 const nCol=[{k:'_n',l:'N°'},{k:'fecha',l:'Fecha',f:fdate},{k:'mes',l:'Mes',pdf:0},{k:'sem',l:'Sem'}];
 const n0=v=>nf(v,0);
 // registro tipo hoja de Excel: orden por N°, abre en la última página
 const reg=(titulo,key,R,cs,fil,campos,click,grupos)=>{out.innerHTML=`<h2 class="tdin">${esc(titulo)}</h2>`+filtroHTML(key,fil);
  const rs=aplicaFiltro(R,key,campos).sort((a,b)=>a._n-b._n);if(FIL[key].page===undefined)FIL[key].page=Math.max(0,Math.ceil(rs.length/100)-1);
  const d=document.createElement('div');out.append(d);let h=tabla(cs,rs,{click:!!click,page:FIL[key].page||0,stack:false}).replace('<table class="">','<table class="pvt">');
  if(grupos)h=h.replace('<thead><tr>','<thead><tr class="grp">'+grupos.map(([n,t,cl])=>`<th colspan="${n}" class="${cl||''}">${esc(t)}</th>`).join('')+'</tr><tr>');
  d.innerHTML=h;bindFiltro(out,key,re);bindTabla(d,click||(()=>{}),p=>{FIL[key].page=p;re()});cols=cs;rows=rs};
 if(T==='mat'){open=wc?costoForm(f,re):null;
  reg('Matriz de costos de producción de plátano - Insuplat S.A','mpl',X(S.costos),[...nCol,{k:'sub',l:'Finca'},{l:'Lote',v:loteCosto},{k:'etapa',l:'Etapa del cultivo'},{k:'actPrincipal',l:'Actividad principal'},{k:'clasif',l:'Clasificación del costo'},{k:'tipo',l:'Tipo de costo'},{k:'detalle',l:'Detalle'},{k:'cant',l:'Cantidad',n:1,s:1},{k:'unidad',l:'Unidad'},{k:'valor',l:'Valor',n:1,f:money},{k:'total',l:'Total',n:1,s:1,f:money},{k:'responsable',l:'Responsable'},{k:'formaPago',l:'Forma de pago'},{k:'proveedor',l:'Proveedor'},{k:'comprobante',l:'Comprobante'}],
   [...fFL,{k:'etapa',l:'Etapa',o:c.etapas},{k:'tipo',l:'Tipo de costo',o:c.tiposCosto}],['sub','lote','etapa','tipo'],open)}
 else if(T==='res'){const x=tablaDin(out,{key:'rcpl',re,rows:X(S.costos),titulo:'Resumen de costos plátano - Insuplat S.A',
   filtros:[...fMSF,{k:'sub',l:'Finca',o:opVal('sub')},{k:'lote',l:'Lote',o:opVal('lote')},{k:'tipo',l:'Tipo de costo',o:opVal('tipo')}],
   keys:[{l:'Etapa del cultivo',v:r=>r.etapa||'(vacío)'},{l:'Actividad principal',v:r=>r.actPrincipal||'(vacío)'}],
   meds:[{l:'Suma de cantidad',v:r=>r.cant},{l:'Suma de valor',v:r=>r.valor,f:money},{l:'Suma de total',v:r=>r.total,f:money}]});cols=x.cols;rows=x.rows;px=x}
 else if(T==='cos'){const defs=[...base,{k:'racimos',l:'N.º racimos',t:'num',req:1},{k:'cajas',l:'N.º cajas',t:'num',req:1},{k:'lb',l:'Peso total (Lb)',t:'num'},
   ...CALS.flatMap(([q,l])=>[{k:'cajas_'+q,l:'N° cajas '+l,t:'num'},{k:'lb_'+q,l:'Peso (Lb) '+l,t:'num'}]),
   {k:'_t',l:'Cálculo',t:'calc',w:'w2',fmt:o=>{const z=cosCalc(o);return 'Racimo/caja '+nf(z.rc)+' · Área '+nf(z.area,4)+' has · Diferencia de cajas '+nf(z.dCaj,0)+' · de libras '+nf(z.dLb,0)}}];
  open=wp?crud({tabla:'cosecha',finca:f,mod:'prod',titulo:'Cosecha de plátano',defs,re}):null;
  const R=X(S.cosecha).map(r=>{const d=pd(r.fecha);return {...r,...cosCalc(r),dia:d?d.toLocaleDateString('es',{weekday:'long'}):''}});
  reg('Registro de cosecha de plátano - Insuplat S.A','cospl',R,[...nCol,{k:'dia',l:'Día'},{k:'sub',l:'Finca'},{k:'lote',l:'Lote'},{k:'racimos',l:'N.º racimos',n:1,s:1,f:n0},{k:'cajas',l:'N.º cajas',n:1,s:1,f:n0},{k:'lb',l:'Peso total (Lb)',n:1,s:1,f:n0},{k:'rc',l:'Racimo / caja',n:1},{k:'pct',l:'%',n:1,f:pctF},{k:'area',l:'Área (Has)',n:1,s:1,f:v=>nf(v,4)},
   ...CALS.flatMap(([q,l])=>[{k:'rac_'+q,l:'N° rac '+l,n:1,s:1,f:n0},{k:'cajas_'+q,l:'N° cajas '+l,n:1,s:1,f:n0},{k:'lb_'+q,l:'Peso (Lb)',pl:'Lb '+l,n:1,s:1,f:n0},{k:'pct_'+q,l:'%',pdf:0,n:1,f:pctF}]),
   {k:'dRac',l:'Rac',pl:'Dif. racimos',n:1,s:1,f:n0},{k:'dCaj',l:'Cajas',pl:'Dif. cajas',n:1,s:1,f:n0},{k:'dLb',l:'Lb',pl:'Dif. Lb',n:1,s:1,f:n0},{k:'dPct',l:'%',pdf:0,n:1,f:pctF}],fFL,['sub','lote'],open,
   [[13,'COSECHA','gv'],...CALS.map(([q,l],i)=>[4,l.toUpperCase(),i%2?'gv':'gp']),[4,'CONTROL (debe dar 0)','']])}
 else if(T==='rcos'){const R=X(S.cosecha).map(r=>({...r,...cosCalc(r)}));const a=document.createElement('div'),b=document.createElement('div');b.style.marginTop='26px';out.append(a,b);
  const x=tablaDin(a,{key:'rcos1',re,rows:R,titulo:'Resumen de cosecha Insuplat '+anio(R)+' · Producción general',filtros:fMSF,keys:kFL,
   meds:[{l:'Suma de N.º racimos',v:r=>r.racimos,f:n0},{l:'Suma de N.º cajas',v:r=>r.cajas,f:n0},{l:'Suma de peso total (Lb)',v:r=>r.lb,f:n0},{l:'Promedio de racimo / caja',v:r=>r.rc,avg:1},{l:'Suma de área (Has)',v:r=>r.area}]});
  const x2=tablaDin(b,{key:'rcos2',re,rows:R,titulo:'Producción por cajas',filtros:fMSF,keys:kFL,meds:CALS.map(([q,l])=>({l:'Suma de N° cajas '+l,v:r=>r['cajas_'+q],f:n0}))});cols=x.cols;rows=x.rows;px={base:x.base,arma:L=>[{titulo:'Producción general',...x.arma(L)[0]},{titulo:'Producción por cajas',...x2.arma(L.filter(r=>x2.base.includes(r)))[0]}]}}
 else if(T==='cin'){const defs=[...base,{k:'color',l:'Color de cinta',t:'sel',o:c.cintas,req:1},{k:'racimos',l:'N° racimos',t:'num',req:1}];
  open=wp?crud({tabla:'cintas',finca:f,mod:'prod',titulo:'Cosecha por color de cinta',defs,re}):null;const R=X(S.cintas);
  reg('Resumen de cosecha por color de cinta','cinpl',R,[...nCol,{k:'sub',l:'Finca'},{k:'lote',l:'Lote'},{k:'color',l:'Color cinta'},{k:'racimos',l:'N° racimos',n:1,s:1,f:n0}],[...fFL,{k:'color',l:'Cinta',o:c.cintas}],['sub','lote','color'],open);
  const g=document.createElement('div');g.style.marginTop='26px';out.append(g);
  const x2=tablaDin(g,{key:'cinpv',re,rows:R,titulo:'Racimos por finca, lote y color de cinta',filtros:fMSF,keys:[...kFL,{l:'Color cinta',v:r=>r.color||'(vacío)'}],meds:[{l:'Suma de N° racimos',v:r=>r.racimos,f:n0}]});px={base:rows,arma:L=>[{cols,rows:L},{titulo:'Racimos por finca, lote y color de cinta',...x2.arma(L)[0]}]}}
 else if(T==='rcost'){px={base:null,arma:()=>[{cols,rows}]};out.innerHTML='<h2 class="tdin">Resumen de costos plátano - Insuplat S.A</h2>'+filtroHTML('rcost',[]);bindFiltro(out,'rcost',re);
  const C=aplicaFiltro(S.costos.filter(x=>x.finca===f),'rcost'),H=aplicaFiltro(S.cosecha.filter(x=>(x.finca||f)===f),'rcost');
  rows=S.lotes.filter(l=>l.finca===f).sort((a,b)=>(a.sub||'').localeCompare(b.sub||'')||String(a.lote).localeCompare(String(b.lote),'es',{numeric:true})).map(l=>{
   const hs=H.filter(h=>h.lote===l.lote&&(!h.sub||!l.sub||h.sub===l.sub)),pc=sum(hs,h=>h.racimos),cj=sum(hs,h=>h.cajas),lb=sum(hs,h=>h.lb),ct=sum(C.filter(x=>x.lote===l.lote&&(!x.sub||!l.sub||x.sub===l.sub)),x=>x.total),pl=num(l.plantas),has=num(l.has),dd=densPl(l.sub);
   return {id:l.id,sub:l.sub,lote:l.lote,plantas:pl,has,pct:pl?1:0,pc,hc:pc/dd,pcc:pl?pc/pl:0,cj,lb,rc:cj?pc/cj:0,me:pl-pc,ct,cha:has?ct/has:0,cpl:pl?ct/pl:0,ccj:cj?ct/cj:0,clb:lb?ct/lb:0}});
  cols=[{k:'sub',l:'Finca'},{k:'lote',l:'Lote'},{k:'plantas',l:'N° plantas',n:1,s:1,f:n0},{k:'has',l:'Has',n:1,s:1},{k:'pct',l:'%',n:1,f:pctF},
   {k:'pc',l:'N° plantas cosechadas',n:1,s:1,f:n0},{k:'hc',l:'Has cosechadas',n:1,s:1},{k:'pcc',l:'% cosechado',n:1,f:pctF},{k:'cj',l:'Cajas cosechadas',n:1,s:1,f:n0},{k:'lb',l:'Libras cosechadas',n:1,s:1,f:n0},{k:'rc',l:'Rac / caja',n:1},{k:'me',l:'Margen error',n:1,s:1,f:n0},
   {k:'ct',l:'Costo total',n:1,s:1,f:money},{k:'cha',l:'Costo/ha',n:1,f:money},{k:'cpl',l:'Costo/planta',n:1,f:money},{k:'ccj',l:'Costo/caja',n:1,f:money},{k:'clb',l:'Costo/Lb',n:1,f:money}];
  const d=document.createElement('div');out.append(d);
  d.innerHTML=`<p class="mute small">N° plantas cosechadas = racimos cosechados. Margen de error = plantas − plantas cosechadas.${wc?' Toque un lote para editar su número de plantas y hectáreas.':''}</p>`+tabla(cols,rows,{click:wc,stack:false}).replace('<table class="">','<table class="pvt">').replace('<thead><tr>','<thead><tr class="grp"><th colspan="5" class="gv">SIEMBRA</th><th colspan="7" class="gp">COSECHA</th><th colspan="5" class="gv">COSTO DE PRODUCCIÓN</th></tr><tr>');
  bindTabla(d,id=>{const l=S.lotes.find(x=>x.id===id);const ds=[{k:'plantas',l:'N° plantas',t:'num'},{k:'has',l:'Hectáreas',t:'num'}];modal('Lote '+l.lote,`<div class="fgrid">${ds.map(x=>F(x,l[x.k])).join('')}</div>`,[{l:'Guardar',c:'pl',f:async()=>{await DB.upd('lotes',id,leer(dlg,ds));re()}}])},()=>{})}
 else if(T==='ven'){const defs=[...base,{k:'tipo',l:'Tipo',t:'sel',o:c.calidades},{k:'cliente',l:'Cliente',t:'dl',o:uniq([...c.clientes,...S.ventas_pl.map(v=>v.cliente)])},{k:'cajas',l:'N° cajas',t:'num',req:1},{k:'precio',l:'Precio por caja',t:'num',req:1},{k:'retPct',l:'Retención %',t:'num'},{k:'gastos',l:'Gastos $',t:'num'},{k:'_s',l:'Subtotal',t:'calc',fmt:o=>money(ventaSub(o))},{k:'_t',l:'Total',t:'calc',fmt:o=>money(ventaTot(o))}];
  open=wp?crud({tabla:'ventas_pl',finca:f,mod:'prod',titulo:'Liquidación de cajas',defs,re,nuevo:{retPct:1,gastos:0,tipo:'Exportación'}}):null;
  reg('Reporte de liquidación de cajas '+anio(S.ventas_pl),'venpl',X(S.ventas_pl),[...nCol.slice(0,3),{k:'sem',l:'Semana'},{k:'sub',l:'Finca'},{k:'lote',l:'Lote'},{k:'tipo',l:'Tipo'},{k:'cajas',l:'N° cajas',n:1,s:1,f:n0},{k:'precio',l:'Precio',n:1,f:money},{l:'Subtotal',v:ventaSub,n:1,s:1,f:money},{l:'Retención',v:ventaRet,n:1,s:1,f:money},{k:'gastos',l:'Gastos',n:1,s:1,f:money},{l:'Total',v:ventaTot,n:1,s:1,f:money}],
   [...fFL,{k:'tipo',l:'Tipo',o:c.calidades}],['sub','lote','tipo'],open)}
 else if(T==='rven'){const R=X(S.ventas_pl);const x=tablaDin(out,{key:'rvenpl',re,rows:R,titulo:'Resumen de ventas '+anio(R),filtros:fMSF,keys:[...kFL,{l:'Tipo',v:r=>r.tipo||'(vacío)'}],
   meds:[{l:'Suma de N° cajas',v:r=>r.cajas,f:n0},{l:'Promedio de precio',v:r=>r.precio,avg:1,f:money},{l:'Suma de subtotal',v:ventaSub,f:money},{l:'Suma de retención',v:ventaRet,f:money},{l:'Suma de gastos',v:r=>r.gastos,f:money},{l:'Suma de total',v:ventaTot,f:money}]});cols=x.cols;rows=x.rows;px=x}
 else{const x=cajaChica(out,f,re);cols=x.cols;rows=x.rows;px=x}
 bindTabs(m,t=>{TAB[k]=t;re()});const n=$('#nuevo');if(n&&open)n.onclick=()=>open();const mo=$('#mo');if(mo)mo.onclick=()=>traerMO(f,re);
 $('#exp').onclick=()=>exportar(cols,rows,'Matriz platano '+T);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'costos'),sem:semXL,cols,rows,...px})}

/* ============ COSTOS ============ */
function etapaDe(f,act){const c=CAT(f);const nro=(act.match(/^(\d+)\./)||[])[1];
 if(f==='platano'&&nro){const et=c.etapas.find(e=>e.startsWith(nro+'.'))||c.etapas.at(-1);const nm=act.replace(/^[\d.]+\s*/,'').toLowerCase(),busca=n=>c.actPrincipales.find(a=>a.replace(/^[\d.]+\s*/,'').toLowerCase().startsWith(n));const ap=busca(nm)||busca(nm.slice(0,10))||'7.1. Otros costos indirectos';return [et,ap]}
 const a=act.toLowerCase();if(a.includes('polin'))return ['4. Polinización','4.1. Polinización de flores'];if(a.includes('cosecha'))return ['1. Cosecha','5.1. Corte'];if(a.includes('maleza'))return ['3. Mantenimiento','3.3. Control de maleza'];if(a.includes('fertiliz'))return ['3. Mantenimiento','3.1. Fertilización edáfica'];if(a.includes('poda'))return ['3. Mantenimiento','3.4. Poda'];return [c.etapas.at(-1),'7.1. Otros costos indirectos']}
function traerMO(f,re){const A=S.actividades.filter(a=>a.finca===f&&a.total>0&&!a.costoId&&a.estado==='Revisado');
 modal('Traer mano de obra desde actividades',`<p>Hay <b>${A.length}</b> actividades revisadas con pago (${money(sum(A,a=>a.total))}) que aún no están en la matriz de costos. Se creará una fila de «1.1. Mano de obra» por cada una, con su etapa y actividad principal sugeridas.</p><p class="small mute">Las actividades pendientes de revisión no se incluyen.</p>`,A.length?[{l:'Cancelar',c:'ghost',f:()=>{}},{l:'Traer '+A.length+' filas',c:f==='palma'?'pri':'pl',f:async()=>{const rows=A.map(a=>{const [et,ap]=etapaDe(f,a.actividad);return {id:uid(),finca:f,fecha:a.fecha,sub:a.sub,lote:a.lote,etapa:et,actPrincipal:ap,clasif:'1. Costo Directo',tipo:'1.1. Mano de obra',detalle:a.actividad,cant:a.jornal||1,unidad:'Jornal',valor:a.jornal?r2(a.total/a.jornal):a.total,total:a.total,responsable:'Luis Zambrano',formaPago:'Transferencia',proveedor:a.trabajador,comprobante:'S/N',actId:a.id}});
  await DB.addMany('costos',rows);for(const r of rows)await DB.upd('actividades',r.actId,{costoId:r.id});toast(rows.length+' filas agregadas');re()}}]:[])}
function costoForm(f,re){const c=CAT(f);
 const defs=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'sub',l:'Finca',t:'sel',o:c.subfincas},{k:'lote',l:'Lote',t:'sel',o:c.lotes},{k:'etapa',l:'Etapa del cultivo',t:'sel',o:c.etapas,req:1},{k:'actPrincipal',l:'Actividad principal',t:'sel',o:c.actPrincipales,w:'w2'},{k:'clasif',l:'Clasificación',t:'sel',o:c.clasificaciones},{k:'tipo',l:'Tipo de costo',t:'sel',o:c.tiposCosto,req:1},{k:'detalle',l:'Detalle',w:'w2',req:1},{k:'cant',l:'Cantidad',t:'num'},{k:'unidad',l:'Unidad',t:'sel',o:c.unidadesCosto},{k:'valor',l:'Valor unitario $',t:'num'},{k:'_t',l:'Total $',t:'calc',fmt:o=>money(o.cant*o.valor)},{k:'responsable',l:'Responsable',t:'sel',o:c.responsablesCosto},{k:'formaPago',l:'Forma de pago',t:'sel',o:c.formasPago},{k:'proveedor',l:'Proveedor / trabajador',t:'dl',o:uniq([...c.proveedores,...S.costos.filter(x=>x.finca===f).map(x=>x.proveedor)]).slice(0,300),w:'w2'},{k:'comprobante',l:'Comprobante'}];
 return crud({tabla:'costos',finca:f,mod:'costos',titulo:'Costo de producción',defs,re,nuevo:{sub:c.subfincas[0],clasif:'1. Costo Directo',cant:1,formaPago:'Transferencia'},calc:o=>({...o,total:r2(o.cant*o.valor)})})}
function vCostos(m,f){if(f==='platano')return vMatPlat(m,f);const k='cost'+f;TAB[k]=TAB[k]||'mat';const c=CAT(f);const re=()=>vCostos(m,f);const w=can('costos',f,true);
 m.innerHTML=cab(f,'costos',`${w?`<button class="ghost" id="mo">Traer mano de obra</button><button class="${f==='palma'?'pri':'pl'}" id="nuevo">+ Nuevo costo</button>`:''}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+tabs([['mat','Matriz de costos'],['eta','Por etapa y actividad'],['tip','Por tipo de costo'],['lot','Costo por lote']],TAB[k]);
 const open=costoForm(f,re);
 const K=S.costos.filter(x=>x.finca===f);const out=document.createElement('div');m.append(out);let cols,rows,px;
 const fil=[{k:'lote',l:'Lote',o:c.lotes},{k:'etapa',l:'Etapa',o:c.etapas},{k:'tipo',l:'Tipo de costo',o:c.tiposCosto}];
 if(TAB[k]==='mat'){cols=[{k:'fecha',l:'Fecha',f:fdate},{l:'Sem',v:r=>isoWeek(r.fecha)},{l:'Lote',v:loteCosto},{k:'etapa',l:'Etapa'},{k:'actPrincipal',l:'Actividad principal'},{k:'tipo',l:'Tipo de costo'},{k:'detalle',l:'Detalle'},{k:'cant',l:'Cant.',n:1},{k:'unidad',l:'Unidad'},{k:'valor',l:'Valor',n:1,f:money},{k:'total',l:'Total',n:1,s:1,f:money},{k:'proveedor',l:'Proveedor'},{k:'formaPago',l:'Pago'}];
  const L=lista(out,{key:k,rows:K,cols,click:open,filtros:fil,campos:['lote','etapa','tipo']});L.bind(re);rows=L.R;px={base:porDia(rows)}}
 else{out.innerHTML=filtroHTML(k,fil);const R=aplicaFiltro(K,k,['lote','etapa','tipo']);const d=document.createElement('div');out.append(d);bindFiltro(out,k,re);const tot=sum(R,x=>x.total);const pvK=(L,k)=>pivot(L,k,{t:x=>x.total}).sort((a,b)=>a.k.localeCompare(b.k,'es',{numeric:true})),conPct=(L,rs)=>{const t=sum(L,x=>x.total);return [{cols:[...cols.slice(0,-1),{l:'%',n:1,v:r=>t?r.t/t*100:0,f:v=>nf(v,1)+' %'}],rows:rs}]};
  if(TAB[k]==='eta'){rows=pvK(R,x=>x.etapa+' › '+x.actPrincipal);px={base:R,arma:L=>conPct(L,pvK(L,x=>x.etapa+' › '+x.actPrincipal))};cols=[{k:'k',l:'Etapa › actividad principal'},{k:'n',l:'Registros',n:1,s:1},{k:'t',l:'Total',n:1,s:1,f:money},{l:'%',v:r=>tot?r.t/tot*100:0,n:1,f:v=>nf(v,1)+' %'}];
   d.innerHTML=`<div class="grid g2"><div>${tabla(cols,rows)}</div><div class="card"><h3>Costo por etapa</h3>${barras(pivot(R,x=>x.etapa,{t:x=>x.total}).sort((a,b)=>a.k.localeCompare(b.k,'es',{numeric:true})).map(x=>({l:x.k,v:x.t,f:money})),f==='platano'?'y':'')}</div></div>`}
  else if(TAB[k]==='tip'){rows=pvK(R,x=>x.tipo);px={base:R,arma:L=>conPct(L,pvK(L,x=>x.tipo))};cols=[{k:'k',l:'Tipo de costo'},{k:'n',l:'Registros',n:1,s:1},{k:'t',l:'Total',n:1,s:1,f:money},{l:'%',v:r=>tot?r.t/tot*100:0,n:1,f:v=>nf(v,1)+' %'}];
   const cl=pivot(R,x=>x.clasif,{t:x=>x.total});d.innerHTML=`<div class="grid g2"><div>${tabla(cols,rows)}</div><div class="card"><h3>Directo vs indirecto</h3>${barras(cl.map(x=>({l:x.k,v:x.t,f:money})),f==='platano'?'y':'')}</div></div>`}
  else{px={base:null,arma:()=>[{cols,rows}]};const LT=S.lotes.filter(l=>l.finca===f);
   if(f==='platano'){const H=aplicaFiltro(S.cosecha,k,[]);rows=LT.map(l=>{const ct=sum(R.filter(x=>x.lote===l.lote),x=>x.total),hs=H.filter(h=>h.lote===l.lote),cj=sum(hs,cosTot('cajas')),lb=sum(hs,cosTot('lb'));return {id:l.id,sub:l.sub,lote:l.lote,plantas:l.plantas,has:l.has,cj,lb,ct}});
    cols=[{k:'sub',l:'Finca'},{k:'lote',l:'Lote'},{k:'plantas',l:'N° plantas',n:1,s:1},{k:'has',l:'Has',n:1,s:1},{k:'cj',l:'Cajas cosechadas',n:1,s:1},{k:'lb',l:'Libras',n:1,s:1},{k:'ct',l:'Costo total',n:1,s:1,f:money},{l:'Costo/ha',v:r=>r.has?r.ct/r.has:0,n:1,f:money},{l:'Costo/planta',v:r=>r.plantas?r.ct/r.plantas:0,n:1,f:money},{l:'Costo/caja',v:r=>r.cj?r.ct/r.cj:0,n:1,f:money},{l:'Costo/lb',v:r=>r.lb?r.ct/r.lb:0,n:1,f:money}]}
   else{const P=aplicaFiltro(S.prod_palma,k,[]);rows=LT.map(l=>{const ct=sum(R.filter(x=>String(x.lote)===l.lote),x=>x.total),t=sum(P.filter(p=>p.lote==='Lote '+l.lote),p=>p.kg)/1000;return {id:l.id,lote:l.lote,plantas:l.plantas,has:l.has,t,ct,ing:sum(P.filter(p=>p.lote==='Lote '+l.lote),p=>pp(p).fact)}});
    cols=[{k:'lote',l:'Lote'},{k:'plantas',l:'N° plantas',n:1,s:1},{k:'has',l:'Has',n:1,s:1},{k:'t',l:'Toneladas',n:1,s:1},{k:'ct',l:'Costo total',n:1,s:1,f:money},{k:'ing',l:'Valor producción',n:1,s:1,f:money},{l:'Costo/t',v:r=>r.t?r.ct/r.t:0,n:1,f:money},{l:'Costo/ha',v:r=>r.has?r.ct/r.has:0,n:1,f:money},{l:'Margen',v:r=>r.ing-r.ct,n:1,s:1,f:money}]}
   d.innerHTML=`<p class="mute small">Toque un lote para editar su número de plantas y hectáreas.${R.some(x=>!x.lote)?' Hay costos sin lote asignado que no se reparten aquí.':''}</p>`+tabla(cols,rows,{click:w?1:0});
   bindTabla(d,id=>{const l=S.lotes.find(x=>x.id===id);const ds=[{k:'plantas',l:'N° plantas',t:'num'},{k:'has',l:'Hectáreas',t:'num'}];modal('Lote '+l.lote,`<div class="fgrid">${ds.map(x=>F(x,l[x.k])).join('')}</div>`,[{l:'Guardar',c:'pri',f:async()=>{await DB.upd('lotes',id,leer(dlg,ds));re()}}])},()=>{})}}
 bindTabs(m,t=>{TAB[k]=t;re()});const n=$('#nuevo');if(n)n.onclick=()=>open();const mo=$('#mo');if(mo)mo.onclick=()=>traerMO(f,re);$('#exp').onclick=()=>exportar(cols,rows,'Costos '+FINCAS[f].n);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'costos'),cols,rows,...px})}

/* ============ INVENTARIO / BODEGA ============ */
const r4=v=>Math.round(num(v)*1e4)/1e4;
function stock(cod,bod){return r4(sum(S.movs.filter(x=>x.codigo===cod&&(!bod||x.bodega===bod)),x=>x.tipo==='Ingreso'?x.cant:-x.cant))}
const prodLbl=p=>p.codigo+' · '+p.descripcion;
function sigCodigo(){const n=Math.max(0,...S.productos.map(p=>+(String(p.codigo).match(/\d+/)||[0])[0]));return 'BGN '+String(n+1).padStart(3,'0')}
function formProducto(id,re){const g=CAT('general'),p=id?S.productos.find(x=>x.id===id):{codigo:sigCodigo(),estado:'Activo',unidad:'unidad',minimo:0};const w=esAsis()||ME.rol==='admin_platano';
 const ds=[{k:'codigo',l:'Código',req:1},{k:'categoria',l:'Categoría',t:'sel',o:g.categorias},{k:'producto',l:'Producto / material',req:1},{k:'descripcion',l:'Descripción',w:'w2',req:1},{k:'unidad',l:'Unidad de medida',t:'sel',o:g.unidades},{k:'precio',l:'Precio ($ por unidad de medida)',t:'num'},{k:'minimo',l:'Stock mínimo (alerta)',t:'num'},{k:'estado',l:'Estado',t:'sel',o:['Activo','Inactivo'],blank:false},{k:'alias',l:'Otros nombres en «Material usado» (separados por coma)',w:'wf'}];
 let sal=0;const mv=id?S.movs.filter(x=>x.codigo===p.codigo).sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||'')||(a.creadoEn||'').localeCompare(b.creadoEn||'')).map(x=>({...x,saldo:sal=r4(sal+(x.tipo==='Ingreso'?1:-1)*num(x.cant))})).reverse():[];
 const conteo=id&&w?`<div class="card" style="margin:12px 0;background:var(--bg)"><b>Conteo de bodega</b><p class="small mute" style="margin:2px 0 8px">Escriba lo que hay de verdad en la bodega. El sistema registra la diferencia como ajuste y el stock queda igual al conteo. Antes de contar, ingrese las actividades pendientes de días anteriores.</p><div class="row"><select id="cb" aria-label="Bodega" style="width:auto">${opts(g.bodegas,Object.values(FINCAS).find(x=>location.hash.includes(x===FINCAS.palma?'palma':'platano'))?.bodega)}</select><input id="cq" type="number" step="any" min="0" inputmode="decimal" placeholder="Cantidad contada" style="width:170px"><button type="button" class="ghost" id="cg">Guardar conteo</button></div></div>`:'';
 modal(id?prodLbl(p):'Nuevo producto',`<div class="fgrid">${ds.map(d=>F(d,p[d.k])).join('')}</div>${conteo}${id?`<h3 style="margin-top:16px">Kárdex</h3><div class="grid g4" style="margin-bottom:8px">${g.bodegas.map(b=>`<div class="kpi"><b>${nf(stock(p.codigo,b))}</b><span>${esc(b)}</span></div>`).join('')}</div>${tabla([{k:'fecha',l:'Fecha',f:fdate},{k:'tipo',l:'Tipo'},{k:'bodega',l:'Bodega'},{k:'motivo',l:'Motivo'},{k:'cant',l:'Cantidad',n:1,f:(v,r)=>(r.tipo==='Ingreso'?'+':'−')+nf(v)},{k:'saldo',l:'Saldo total',n:1},{k:'responsable',l:'Responsable'},{k:'obs',l:'Obs.'}],mv,{foot:false})}`:''}`,w?[{l:'Guardar',c:'pri',f:async()=>{const o=leer(dlg,ds);if(!o.codigo||!o.descripcion){toast('Código y descripción son obligatorios');return false}if(o.precio<0){toast('El precio no puede ser negativo');return false}if(!o.producto)o.producto=o.descripcion;
  if(o.codigo!==p.codigo||!id){if(S.productos.some(x=>x.codigo===o.codigo&&x.id!==id)){toast('Ese código ya existe');return false}if(id&&mv.length){toast('No se puede cambiar el código: el producto ya tiene movimientos');return false}}
  if(id&&o.unidad!==p.unidad&&mv.length){toast('No se puede cambiar la unidad: el producto ya tiene movimientos');return false}
  const rep=[o.descripcion,...String(o.alias||'').split(',')].filter(x=>x.trim()).find(x=>prods().some(y=>y.codigo!==p.codigo&&y.estado!=='Inactivo'&&[normM(y.descripcion),...aliasDe(y)].includes(normM(x))));if(rep){toast('«'+rep.trim()+'» ya pertenece a otro producto');return false}
  if(id)await DB.upd('productos',id,o);else await DB.add('productos',o);toast('Guardado');re()}}]:[]);
 const cg=$('#cg');if(cg)cg.onclick=async()=>{const v=$('#cq').value,b=$('#cb').value;if(v===''||num(v)<0){toast('Escriba la cantidad contada');return}cg.disabled=true;
  try{if(CFG.modo==='supabase')await DB.load('movs');const dif=r4(num(v)-stock(p.codigo,b));if(!dif&&S.movs.some(x=>x.codigo===p.codigo&&x.bodega===b)){toast('El stock ya es igual al conteo');return} // si nunca se contó aquí, el 0 también se guarda
  
   await DB.add('movs',{tipo:dif>=0?'Ingreso':'Egreso',fecha:today(),codigo:p.codigo,producto:p.descripcion,bodega:b,ndoc:'',nEgreso:'',tercero:'',cant:Math.abs(dif),unidad:p.unidad,responsable:ME.nombre,motivo:MOT_AJU,obs:'Conteo de bodega: '+nf(v)+' '+p.unidad,finca:Object.keys(FINCAS).find(k=>FINCAS[k].bodega===b)||(location.hash.includes('palma')?'palma':'platano'),grupo:uid()});
   toast('Conteo guardado: quedan '+nf(v)+' '+p.unidad);re();formProducto(id,re)}catch(e){toast('Error: '+e.message)}finally{cg.disabled=false}}}
/* --- Inventario › Consumo por fechas: qué salió de la bodega cada día, en qué labor, lote y con quién ---
   Sale de los mismos egresos que mueven el stock, así siempre cuadra con la columna «Salió». Las ventas, bajas,
   transferencias y ajustes de conteo no son consumo y no entran. */
const CONS_MOT=[MOT_CONS,'Consumo interno','Producción','Entrega a finca'],CONS_VER=[['dia','Día'],['semana','Semana'],['quincena','Quincena'],['mes','Mes'],['todos','Todos']];
const REND1={flores:'flor',plantas:'planta',racimos:'racimo',cajas:'caja',has:'ha',sacos:'saco',colines:'colín',gavetas:'gaveta',kg:'kg',tanque:'tanque',unidad:'unidad'};
const uniTxt=(v,u)=>nf(v)+'\u00a0'+(num(v)===1?u:({unidad:'unidades',funda:'fundas',saco:'sacos',rollo:'rollos',caneca:'canecas',tanque:'tanques'})[u]||u);
const primMay=t=>t?t[0].toUpperCase()+t.slice(1):'';
const consPer={dia:s=>s,semana:s=>lunes(s),quincena:s=>s.slice(0,7)+(+s.slice(8)<=15?'-1':'-2'),mes:s=>s.slice(0,7),todos:()=>''};
const consPerTxt={dia:s=>primMay(diaDe(s))+' '+fdate(s),semana:s=>`Semana ${isoWeek(s)} (${rangoSem(s)})`,mes:s=>primMay(mesDe(s))+' '+s.slice(0,4),
 quincena:s=>{const p=+s.slice(8)<=15,[y,m]=s.split('-').map(Number);return (p?'1 al 15':'16 al '+new Date(y,m,0).getDate())+' de '+mesDe(s)+' '+y}};
function filasConsumo(f){const B=FINCAS[f].bodega,A=new Map(S.actividades.map(a=>[a.id,a]));
 return S.movs.filter(x=>x.tipo==='Egreso'&&x.bodega===B&&x.fecha&&num(x.cant)>0&&CONS_MOT.includes(x.motivo)).map(x=>{const a=x.actId?A.get(x.actId):null,p=prodCod(x.codigo),b=baseDe({unidad:x.unidad,descripcion:p?.descripcion||x.producto});
  const act=a?.actividad||(x.actId?String(x.obs||'').split(' · ')[0]:x.motivo),g=['g','ml'].includes(b.u)?num(x.cant)*b.f:0,rk=normM(a?.rend),hecho=REND1[rk]?num(a?.cant):0;
  return {id:x.id,actId:a?.id||'',codigo:x.codigo,producto:p?.descripcion||x.producto,cant:num(x.cant),unidad:x.unidad,g,gu:b.u,fecha:x.fecha,lote:a?String(a.lote||''):String(x.tercero||'').replace(/^lote\s+/i,''),
   principal:x.actId?etapaDe(f,act)[1]:'',actividad:act,trabajador:a?.trabajador||x.responsable||'',hecho,rend:hecho?a.rend.toLowerCase():'',r1:REND1[rk]||'',dosis:hecho?(g||num(x.cant))/hecho:0,du:g?b.u:x.unidad}})}
const consTxt=(L,sep=' · ')=>pivot(L,r=>r.producto+'|'+r.unidad,{t:r=>r.cant}).map(x=>{const [p,u]=x.k.split('|');return `${p}: ${uniTxt(x.t,u)}`}).join(sep);
const grTxt=(L)=>{const u=uniq(L.map(r=>r.g?r.gu:''));return u.length===1&&L.every(r=>r.g)?nf(sum(L,r=>r.g),0)+'\u00a0'+u[0]:''};
const consOrd=(a,b)=>String(a.lote).localeCompare(String(b.lote),'es',{numeric:true})||a.actividad.localeCompare(b.actividad,'es',{numeric:true})||a.producto.localeCompare(b.producto,'es')||a.trabajador.localeCompare(b.trabajador,'es');
function vConsumo(m,f,re){const k='cons'+f,B=FINCAS[f].bodega,T=filasConsumo(f),F_=FIL[k]||(FIL[k]={ver:'mes',per:null,codigo:'',lote:'',principal:'',actividad:''});
 const dias=uniq(T.map(r=>r.fecha)).sort().reverse(),pk=consPer[F_.ver],P=F_.ver==='todos'?[]:[...new Map(dias.map(d=>[pk(d),consPerTxt[F_.ver](d)]))];
 if(F_.ver!=='todos'&&!P.some(p=>p[0]===F_.per))F_.per=P[0]?.[0]||'';const ip=P.findIndex(p=>p[0]===F_.per);
 const en=s=>F_.ver==='todos'||pk(s)===F_.per,CF=['codigo','lote','principal','actividad'],pasa=r=>CF.every(c=>!F_[c]||String(r[c])===F_[c]);
 const R=T.filter(r=>en(r.fecha)&&pasa(r)).sort((a,b)=>b.fecha.localeCompare(a.fecha)||consOrd(a,b));
 const ord=(a,b)=>String(a).localeCompare(String(b),'es',{numeric:true}),PR=[...new Map(T.map(r=>[r.codigo,r.producto]))].sort((a,b)=>ord(a[1],b[1]));
 const sel=(c,l,O,todo='Todos')=>`<label>${l}<select data-c="${c}"><option value="">${todo}</option>${O.map(([v,t])=>`<option value="${esc(v)}"${v===F_[c]?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`,U=c=>uniq(T.map(r=>r[c])).sort(ord).map(v=>[v,v]);
 // Actividades con material que no movieron el stock: se avisa para que el total no engañe.
 const fuera=S.actividades.filter(a=>a.finca===f&&a.fecha&&en(a.fecha)&&(!F_.lote||String(a.lote)===F_.lote)&&(!F_.actividad||a.actividad===F_.actividad)&&(!F_.principal||etapaDe(f,a.actividad||'')[1]===F_.principal));
 const hist=fuera.filter(a=>a.creadoPor==='Histórico Excel').flatMap(a=>consumosDe(a).out).filter(c=>!F_.codigo||c.codigo===F_.codigo);
 const sin=F_.codigo?[]:fuera.filter(a=>a.creadoPor!=='Histórico Excel'&&matsDe(a).some(x=>num(x.cantMat)>0&&!(a.consumos||[]).some(c=>normM(c.material)===normM(x.material))));
 const nd=uniq(R.map(r=>r.fecha)).length,uno=uniq(R.map(r=>r.codigo)).length===1,kp=(v,l)=>`<div class="card kpi"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
 const Rh=R.filter(r=>r.hecho),mismo=uno&&Rh.length&&Rh.length===R.length&&uniq(Rh.map(r=>r.rend+r.du)).length===1;
 const resumen=L=>[...new Set(L.map(r=>r.codigo))].map(c=>{const X=L.filter(r=>r.codigo===c),d=uniq(X.map(r=>r.fecha)).length,t=sum(X,r=>r.cant);return {id:c,producto:X[0].producto,cant:t,unidad:X[0].unidad,gr:grTxt(X),d,prom:t/d,hay:stock(c,B)}}).sort((a,b)=>ord(a.producto,b.producto));
 const colR=[{k:'producto',l:'Producto'},{k:'cant',l:'Consumido',n:1},{k:'unidad',l:'Unidad'},{k:'gr',l:'Gramaje'},{k:'d',l:'Días con consumo',n:1},{k:'prom',l:'Promedio por día',n:1},{k:'hay',l:'Stock hoy',n:1}];
 const col=[{k:'fecha',l:'Fecha',f:fdate},{k:'producto',l:'Producto'},{k:'cant',l:'Cantidad',n:1,exacto:1,s:uno?1:0},{k:'unidad',l:'Unidad'},{l:'Gramaje',v:r=>r.g?nf(r.g,1)+' '+r.gu:''},{k:'lote',l:'Lote'},{k:'principal',l:'Actividad principal'},{k:'actividad',l:'Actividad',v:r=>nomAct(r.actividad)},{k:'trabajador',l:'Trabajador'},{l:'Trabajo hecho',v:r=>r.hecho?nf(r.hecho)+' '+r.rend:''},{l:'Dosis',v:r=>r.hecho?`${nf(r.dosis,r.dosis<1?3:1)} ${r.du} por ${r.r1}`:''}],colD=col.slice(1);
 const D=uniq(R.map(r=>r.fecha)),per=31,pg=Math.min(F_.page||0,Math.max(0,Math.ceil(D.length/per)-1)),np=Math.ceil(D.length/per);
 const filaD=d=>{const L=R.filter(r=>r.fecha===d);return `<tr class="pv0"><td colspan="${colD.length}" data-l="" style="padding-inline-start:8px;white-space:normal"><b>${esc(consPerTxt.dia(d))}</b> &nbsp; ${esc(consTxt(L))}</td></tr>`+L.map(r=>`<tr class="clk" data-id="${esc(r.id)}">${colD.map(c=>`<td class="${c.n?'n':''}">${esc(c.n?nf(r[c.k]):c.v?c.v(r):r[c.k])}</td>`).join('')}</tr>`).join('')};
 const box=document.createElement('div');m.append(box);
 box.innerHTML=`<p class="mute" style="margin-top:-2px">Qué se gastó cada día en <b>${esc(B)}</b>: producto, cantidad, lote, actividad y quién lo usó. Sale solo de las actividades diarias y de los egresos de bodega por consumo.</p>
 <div class="row noprint" style="margin-bottom:12px"><span class="small mute">Ver por</span>${segm('cv',CONS_VER,F_.ver)}</div>
 <div class="filters noprint">${P.length?`<label style="flex:2 1 220px;max-width:300px">Período<select data-c="per">${P.map(([v,t])=>`<option value="${esc(v)}"${v===F_.per?' selected':''}>${esc(t)}</option>`).join('')}</select></label><div class="pan-nav"><button class="ghost" data-n="1" aria-label="Período anterior" ${ip<P.length-1?'':'disabled style="opacity:.4"'}>‹</button><button class="ghost" data-n="-1" aria-label="Período siguiente" ${ip>0?'':'disabled style="opacity:.4"'}>›</button></div>`:''}${sel('codigo','Producto',PR)}${sel('lote','Lote',U('lote'))}${sel('principal','Actividad principal',U('principal'),'Todas')}${sel('actividad','Actividad',U('actividad').map(([v])=>[v,nomAct(v)]),'Todas')}</div>
 ${R.length?`<div class="grid g4" style="margin-bottom:12px">${uno?kp(uniTxt(sum(R,r=>r.cant),R[0].unidad),'Consumido de '+R[0].producto+(grTxt(R)?' ('+grTxt(R)+')':''))+(nd>1?kp(uniTxt(sum(R,r=>r.cant)/nd,R[0].unidad),'Promedio por día ('+nd+' días con consumo)'):'')+(mismo?kp(nf(sum(Rh,r=>r.g||r.cant)/sum(Rh,r=>r.hecho),1)+' '+R[0].du,'Promedio por '+R[0].r1+' ('+nf(sum(Rh,r=>r.hecho),0)+' '+R[0].rend+')'):''):kp(nf(uniq(R.map(r=>r.codigo)).length),'Productos consumidos')}${uno?kp(uniTxt(stock(R[0].codigo,B),R[0].unidad),'Queda hoy en bodega'):kp(nf(nd),nd===1?'Día con consumo':'Días con consumo')+kp(nf(R.length),'Registros de consumo')}</div>`:''}
 ${hist.length?`<p class="note">No suma ${esc(pivot(hist,c=>c.producto+'|'+c.unidad,{t:c=>c.cant}).map(x=>{const [p,u]=x.k.split('|');return uniTxt(x.t,u)+' de '+p}).join(', '))}: se usó antes del conteo de bodega y no se descontó del inventario.</p>`:''}
 ${sin.length?`<p class="note">Faltan ${esc(plural(sin.length,'actividad','actividades'))} con material que todavía no se descuenta del inventario. Véalas en «Existencias».</p>`:''}
 ${!uno&&R.length?`<h3>Total por producto</h3><p class="small mute" style="margin-top:-4px">Toque un producto para ver solo ese.</p><div id="cr">${tabla(colR,resumen(R),{click:1,foot:false})}</div>`:''}
 ${R.length?`<h3 style="margin-top:16px">Día por día</h3><div id="cd"><div class="tw"><table class="stack"><thead><tr>${colD.map(c=>`<th class="${c.n?'n':''}">${esc(c.l)}</th>`).join('')}</tr></thead><tbody>${D.slice(pg*per,(pg+1)*per).map(filaD).join('')}</tbody></table></div>${np>1?`<div class="pager"><button class="sm ghost" data-pg="${pg-1}" ${pg?'':'disabled'}>Más recientes</button><span>Página ${pg+1} de ${np}</span><button class="sm ghost" data-pg="${pg+1}" ${pg+1<np?'':'disabled'}>Más antiguos</button></div>`:''}</div>`:`<div class="empty card">${T.length?'Sin consumos para los filtros elegidos.':'Todavía no hay consumos registrados en esta bodega.'}</div>`}`;
 // al cambiar de día a semana, mes, etc. se queda en la misma época que se estaba viendo
 box.querySelectorAll('[data-seg="cv"] button').forEach(b=>b.onclick=()=>{const d=dias.find(en)||dias[0];F_.ver=b.dataset.v;F_.per=d?consPer[F_.ver](d):'';F_.page=0;re()});
 box.querySelectorAll('[data-c]').forEach(e=>e.onchange=()=>{F_[e.dataset.c]=e.value;F_.page=0;re()});
 box.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{F_.per=P[ip+ +b.dataset.n][0];F_.page=0;re()});
 const cr=box.querySelector('#cr');if(cr)bindTabla(cr,id=>{F_.codigo=id;F_.page=0;re()},()=>{});
 const cd=box.querySelector('#cd');if(cd)bindTabla(cd,id=>{const r=R.find(x=>x.id===id);if(r.actId)formAct(f,r.actId,re);else formMov(f,'Egreso',re,S.movs.find(x=>x.id===id))},p=>{F_.page=p;re()});
 const rp=porDia(R);
 $('#exp').onclick=()=>R.length?exportar(col,rp,'Consumo '+B):toast('No hay consumos para exportar');
 $('#pdf').onclick=()=>pdfAbre({finca:f,titulo:'Consumo de inventario · '+B,tab:'',base:rp,arma:L=>[{cols:col,rows:L},{titulo:'Total por producto',foot:false,cols:colR,rows:resumen(L)}]})}
function vInv(m,f){const k='inv'+f;const re=()=>vInv(m,f);TAB[k]=TAB[k]||'stock';const pest=tabs([['stock','Existencias'],['cons','Consumo por fechas']],TAB[k]),irTab=()=>bindTabs(m,t=>{TAB[k]=t;re()});
 if(TAB[k]==='cons'){m.innerHTML=cab(f,'inv','<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>')+pest;vConsumo(m,f,re);irTab();return}
 const g=CAT('general'),B=FINCAS[f].bodega;FIL[k]=FIL[k]||{desde:'',hasta:'',q:'',ver:'Registrados en bodega'};const w=esAsis()||ME.rol==='admin_platano';
 const mvB=S.movs.filter(x=>x.bodega===B);const mvT=(cod,t)=>r4(sum(mvB.filter(x=>x.codigo===cod&&x.tipo===t),x=>x.cant));
 const rows=prods().map(p=>({...p,ent:mvT(p.codigo,'Ingreso'),usa:mvT(p.codigo,'Egreso'),sF:stock(p.codigo,B),sG:stock(p.codigo,'Bodega general'),reg:mvB.some(x=>x.codigo===p.codigo)}));
 const agot=rows.filter(p=>p.reg&&p.sF===0); // contado o usado en esta bodega y sin existencias
 const neg=rows.filter(p=>p.sF<0);
 // Actividades (no históricas) cuyo material no se descontó porque no estaba en el inventario.
 const sinDesc=enPares(S.actividades.filter(a=>a.finca===f&&a.creadoPor!=='Histórico Excel'&&matsDe(a).some(x=>num(x.cantMat)>0&&!(a.consumos||[]).some(c=>normM(c.material)===normM(x.material)))));
 const bajo=p=>p.reg&&p.minimo>0&&p.sF<p.minimo; // el maestro es compartido: solo avisa de lo registrado en esta bodega
 const low=rows.filter(bajo);
 m.innerHTML=cab(f,'inv',`${w?'<button class="ghost" id="np">+ Producto</button>':''}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+pest+
 `<p class="mute" style="margin-top:-6px">Maestro de inventario compartido por ambas fincas (códigos BGN). Aquí se ve el stock de <b>${esc(B)}</b> y de la Bodega general.</p>
 <div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${rows.filter(p=>p.sF>0).length}</b><span>Productos con stock en ${esc(B)}</span></div><div class="card kpi"><b>${rows.length}</b><span>Productos en el maestro</span></div><div class="card kpi"><b style="color:${low.length?'var(--warn)':'inherit'}">${low.length}</b><span>Bajo el stock mínimo</span></div><div class="card kpi"><b style="color:${agot.length?'var(--warn)':'inherit'}">${agot.length}</b><span>Agotados (en 0)</span></div><div class="card kpi"><b style="color:${neg.length?'var(--warn)':'inherit'}">${neg.length}</b><span>En negativo (falta compra o conteo)</span></div></div>
 ${sinDesc.length?`<details class="note"><summary><b>${sinDesc.length} actividad(es) con material sin descontar</b></summary><p>El material no estaba en el inventario cuando se registró. Cree el producto o registre su compra; luego abra la actividad y pulse Guardar para que se descuente.</p><div id="sd">${tabla([{k:'fecha',l:'Fecha',f:fdate},{k:'lote',l:'Lote'},{k:'trabajador',l:'Trabajador'},{k:'actividad',l:'Actividad',v:r=>nomAct(r.actividad)},{l:'Material',v:a=>matsDe(a).map(x=>nf(x.cantMat)+' '+x.material).join(' + ')}],sinDesc.slice(0,100),{click:1,foot:false})}</div></details>`:''}
 <div class="filters"><label>Categoría<select data-g="cat"><option value="">Todas</option>${opts(g.categorias,FIL[k].cat)}</select></label><label>Mostrar<select data-g="ver">${opts(['Registrados en bodega','Con stock','Agotados','Bajo mínimo','En negativo','Sin precio','Todos'],FIL[k].ver)}</select></label><label style="flex:2 1 200px;max-width:320px">Buscar<input data-g="q" value="${esc(FIL[k].q)}"></label></div><div id="out"></div>`;
 const fl=FIL[k],q=(fl.q||'').toLowerCase();const R=rows.filter(p=>(!fl.cat||p.categoria===fl.cat)&&(fl.ver==='Todos'||(fl.ver==='Registrados en bodega'?(p.reg||p.sG):fl.ver==='Agotados'?p.reg&&p.sF===0:fl.ver==='Con stock'?(p.sF||p.sG):fl.ver==='En negativo'?p.sF<0:fl.ver==='Sin precio'?!num(p.precio):bajo(p)))&&(!q||(p.codigo+p.producto+p.descripcion+(p.alias||'')).toLowerCase().includes(q))).sort((a,b)=>a.codigo.localeCompare(b.codigo));
 const cols=[{k:'codigo',l:'Código'},{k:'categoria',l:'Categoría'},{k:'descripcion',l:'Producto'},{k:'unidad',l:'Unidad'},{k:'precio',l:'Precio',n:1,exacto:1,v:r=>num(r.precio)||'',h:r=>num(r.precio)?precio4(r.precio):'<span class="mute">Falta</span>'},{k:'ent',l:'Entró',n:1},{k:'usa',l:'Salió',n:1},{k:'sF',l:'Stock',n:1,h:r=>`<b${r.sF<0||(r.reg&&!r.sF)?' style="color:var(--warn)"':''}>${nf(r.sF)}</b>`},{k:'sG',l:'Bodega general',n:1},{k:'minimo',l:'Mínimo',n:1},{l:'Alerta',h:r=>r.sF<0?'<span class="st s-Observado">Falta stock</span>':r.reg&&r.sF===0?'<span class="st s-Observado">Agotado</span>':bajo(r)?'<span class="st s-Observado">Reponer</span>':''},{k:'estado',l:'Estado'}];
 $('#out').innerHTML=tabla(cols,R,{click:1,foot:false,page:fl.page||0});bindTabla($('#out'),id=>formProducto(id,re),p=>{fl.page=p;re()});const sd=$('#sd');if(sd)bindTabla(sd,id=>formAct(f,id,re),()=>{});
 m.querySelectorAll('[data-g]').forEach(e=>e.onchange=()=>{fl[e.dataset.g]=e.value;fl.page=0;re()});const np=$('#np');if(np)np.onclick=()=>formProducto(null,re);irTab();$('#exp').onclick=()=>exportar(cols,R,'Inventario '+B);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:'Inventario · '+B,cols,base:R.map(({fecha,lote,proveedor,...p})=>p),tab:'',lineas:['Stock al '+fdate(today())]})}
function itemsHTML(items,conPrecio,extra=[]){const P=prods().filter(p=>p.estado!=='Inactivo');return `<datalist id="dlp">${P.map(p=>`<option value="${esc(prodLbl(p))}">`).join('')}${extra.map(m=>`<option value="${esc(m)}">`).join('')}</datalist><datalist id="dlu">${opts(CAT('general').unidades)}</datalist><div class="scroll"><table id="its"><thead><tr><th>Producto (código · descripción)</th><th class="n">Cantidad</th><th>Unidad</th>${conPrecio?'<th class="n">Precio unit.</th><th class="n">Subtotal</th>':''}<th></th></tr></thead><tbody>${items.map(it=>itemRow(it,conPrecio)).join('')}</tbody></table></div><button class="sm ghost" id="addit" style="margin-top:8px">+ Agregar producto</button>`}
const itemRow=(it,cp)=>`<tr><td style="min-width:210px"><input list="dlp" data-i="p" value="${esc(it.p||'')}"></td><td style="min-width:120px"><input type="number" step="any" min="0" data-i="q" value="${esc(it.q??'')}"></td><td style="min-width:115px"><input list="dlu" data-i="u" value="${esc(it.u||'')}"></td>${cp?`<td style="width:120px"><input type="number" step="any" data-i="pr" value="${esc(it.pr??'')}"></td><td class="n" data-i="st"></td>`:''}<td><button class="sm del" data-rm>✕</button></td></tr>`;
function bindItems(cp,onCh){const tb=$('#its tbody');const wire=()=>{tb.querySelectorAll('tr').forEach(tr=>{const pi=tr.querySelector('[data-i=p]');const fija=()=>{const p=prodPorNombre(pi.value),u=tr.querySelector('[data-i=u]');if(p)u.value=p.unidad;u.readOnly=!!p;u.title=p?'Unidad del inventario':'';return p};fija();pi.onchange=()=>{const p=fija();if(p)pi.value=prodLbl(p);onCh&&onCh()};tr.querySelectorAll('input').forEach(i=>i.oninput=()=>onCh&&onCh());tr.querySelector('[data-rm]').onclick=()=>{tr.remove();onCh&&onCh()}})};
 $('#addit').onclick=()=>{tb.insertAdjacentHTML('beforeend',itemRow({},cp));wire()};wire();onCh&&onCh()}
// Con cero=true se conserva la fila que tiene un 0 escrito (inventario físico: producto agotado). Una casilla vacía no es 0.
function leerItems(cero){return $$('#its tbody tr').map(tr=>{const g=k=>tr.querySelector(`[data-i=${k}]`)?.value||'';const p=prodPorNombre(g('p'));return {p:p?prodLbl(p):g('p').trim(),codigo:p?.codigo||'',producto:p?.descripcion||g('p').trim(),q:num(g('q')),u:p?.unidad||g('u').trim(),pr:num(g('pr')),vacio:g('q')===''}}).filter(i=>i.p&&(i.q||(cero&&!i.vacio))).map(({vacio,...i})=>i)}
// Primera fila con producto pero sin cantidad válida: se avisa en vez de descartarla en silencio.
const itemSinCant=cero=>{for(const tr of $$('#its tbody tr')){const p=tr.querySelector('[data-i=p]').value.trim(),v=tr.querySelector('[data-i=q]').value;if(p&&(v===''||num(v)<0||(!cero&&!num(v))))return p}return ''};
function formMov(f,tipo,re,ver){const g=CAT('general'),B=FINCAS[f].bodega;const ing=tipo==='Ingreso';
 if(ver){const L=S.movs.filter(x=>x.grupo&&x.grupo===ver.grupo||x.id===ver.id);return modal(tipo+' '+(ver.nEgreso||ver.ndoc||''),tabla([{k:'fecha',l:'Fecha',f:fdate},{k:'codigo',l:'Código'},{k:'producto',l:'Producto'},{k:'cant',l:'Cantidad',n:1},{k:'unidad',l:'Unidad'},{k:'bodega',l:'Bodega'},{k:'motivo',l:'Motivo'},{k:'tercero',l:ing?'Proveedor':'Destino'},{k:'responsable',l:'Responsable'},{k:'obs',l:'Obs.'}],L,{foot:false})+(ver.actId||ver.compraId?`<p class="note" style="margin-top:12px">Este movimiento lo hizo el sistema con ${ver.actId?'una actividad diaria':'una compra'}. Para cambiarlo, corrija o elimine ${ver.actId?'esa actividad':'esa compra'} y el stock se ajusta solo.</p>`:''),can('bodega',f,true)&&!ver.actId&&!ver.compraId?[{l:'Anular movimiento',c:'del',f:()=>{confirmar('¿Anular (eliminar) este movimiento completo? El stock se recalcula.',async()=>{for(const x of L)await DB.del('movs',x.id);toast('Anulado');re()});return false}}]:[])}
 const sigE=()=>String(1+Math.max(0,...S.movs.filter(x=>x.tipo==='Egreso').map(x=>+x.nEgreso||0))).padStart(4,'0');
 const ds=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'bodega',l:'Bodega',t:'sel',o:g.bodegas,blank:false},{k:'motivo',l:'Motivo',t:'sel',o:ing?g.motivosIngreso:g.motivosEgreso,blank:false},{k:'tercero',l:ing?'Proveedor':'Entregado a / destino',w:'w2'},{k:'ndoc',l:ing?'N° documento':'N° egreso'},{k:'responsable',l:'Responsable',t:'dl',o:uniq(S.usuarios.map(u=>u.nombre))},{k:'obs',l:'Observaciones',w:'wf'}];
 modal((ing?'Ingreso a ':'Egreso de ')+'bodega',`<div class="fgrid">${ds.map(d=>F(d,{fecha:today(),bodega:B,motivo:ing?'Compra':'Entrega a finca',responsable:ME.nombre,ndoc:ing?'':sigE()}[d.k])).join('')}</div><h3 style="margin-top:16px">Productos</h3>${itemsHTML([{}],false)}`,[{l:'Guardar '+tipo.toLowerCase(),c:f==='palma'?'pri':'pl',f:async()=>{const o=leer(dlg,ds),fisico=ing&&o.motivo===MOT_AJU,its=leerItems(fisico),mal=itemSinCant(fisico);
  if(mal){toast(ing&&!fisico?`Escriba la cantidad de «${mal}». Para registrar un producto en 0 elija el motivo «${MOT_AJU}».`:`Escriba la cantidad de «${mal}»${fisico?' (puede ser 0)':''}`);return false}
  if(!its.length){toast('Agregue al menos un producto con cantidad');return false}
  if(its.some(i=>!i.codigo)){toast('Elija los productos de la lista (con código)');return false}
  if(!ing){if(CFG.modo==='supabase')await DB.load('movs');const tq=c=>sum(its.filter(i=>i.codigo===c),i=>i.q);const falta=its.find(i=>stock(i.codigo,o.bodega)<tq(i.codigo));if(falta){toast('Stock insuficiente de '+falta.producto+' ('+nf(stock(falta.codigo,o.bodega))+')');return false}}
  if(its.some(i=>!i.q)){if(CFG.modo==='supabase')await DB.load('movs');const hay=its.find(i=>!i.q&&stock(i.codigo,o.bodega)>0);
   if(hay){toast(hay.producto+' tiene '+nf(stock(hay.codigo,o.bodega))+' en '+o.bodega+': un ingreso en 0 no lo cambia. Para dejarlo en 0 use «Conteo de bodega» en Inventario.');return false}}
  const grupo=uid();await DB.addMany('movs',its.map(i=>({tipo,fecha:o.fecha,codigo:i.codigo,producto:i.producto,bodega:o.bodega,ndoc:o.ndoc,nEgreso:ing?'':o.ndoc,tercero:o.tercero,cant:i.q,unidad:i.u,responsable:o.responsable,motivo:o.motivo,obs:o.obs,finca:f,grupo})));toast(tipo+' guardado');re()}}]);bindItems(false)}
function vBodega(m,f){const k='bod'+f;TAB[k]=TAB[k]||'Ingreso';const re=()=>vBodega(m,f);const B=FINCAS[f].bodega,g=CAT('general');const w=can('bodega',f,true);
 m.innerHTML=cab(f,'bodega',`${w&&TAB[k]!=='fmt'?`<button class="${f==='palma'?'pri':'pl'}" id="nuevo">+ ${TAB[k]==='Ingreso'?'Ingreso':'Egreso'}</button>`:''}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+tabs([['Ingreso','Ingresos'],['Egreso','Egresos'],['fmt','Formato de egreso']],TAB[k]);
 const out=document.createElement('div');m.append(out);let cols,rows,px;
 if(TAB[k]==='fmt'){const E=pivot(S.movs.filter(x=>x.tipo==='Egreso'&&x.nEgreso),x=>x.nEgreso,{}).map(x=>x.k).sort().reverse();FIL[k+'f']=FIL[k+'f']||E[0]||'';const sel=FIL[k+'f'];const L=S.movs.filter(x=>x.tipo==='Egreso'&&x.nEgreso===sel);const h=L[0]||{};cols=[];rows=[];
  px={titulo:'Egreso de bodega N° '+sel,tab:'',filt:[],firmas:1,nomFirmas:['Despachado por','Recibí conforme'],base:null,lineas:L.length?[`Fecha: ${fdate(h.fecha)} · Bodega: ${h.bodega||''} · Entregado a / destino: ${h.tercero||''}`,`Motivo: ${h.motivo||''} · Solicitado por: ${h.responsable||''} · Finca: ${FINCAS[h.finca]?.n||''}`,...(h.obs?['Observaciones: '+h.obs]:[])]:[],arma:()=>L.length?[{foot:false,cols:[{k:'_i',l:'N°'},{k:'codigo',l:'Código'},{k:'producto',l:'Descripción'},{k:'cant',l:'Cantidad',n:1},{k:'unidad',l:'Unidad'}],rows:L.map((x,i)=>({...x,_i:i+1}))}]:[]};
  out.innerHTML=`<div class="filters noprint"><label>N° de egreso<select id="fe">${opts(E,sel)}</select></label><button class="ghost" id="imp">Imprimir</button></div>${L.length?`<div class="card" style="max-width:820px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">EGRESO DE BODEGA</h2><b>N° ${esc(sel)}</b></div><p class="small mute">Importadora y Exportadora Insuplat</p>
  <div class="grid g2 small" style="margin:10px 0"><div>Fecha: <b>${fdate(h.fecha)}</b> · ${esc(diaDe(h.fecha))} · semana ${isoWeek(h.fecha)}</div><div>Bodega: <b>${esc(h.bodega)}</b></div><div>Entregado a / destino: <b>${esc(h.tercero)}</b></div><div>Motivo: <b>${esc(h.motivo)}</b></div><div>Solicitado por: <b>${esc(h.responsable)}</b></div><div>Finca: <b>${esc(FINCAS[h.finca]?.n||'')}</b></div></div>
  <table><thead><tr><th>N°</th><th>Código</th><th>Descripción</th><th class="n">Cantidad</th><th>Unidad</th></tr></thead><tbody>${L.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.codigo)}</td><td>${esc(x.producto)}</td><td class="n">${nf(x.cant)}</td><td>${esc(x.unidad)}</td></tr>`).join('')}</tbody></table>
  <p class="small">Observaciones: ${esc(h.obs)}</p><div class="grid g2" style="margin-top:50px;text-align:center"><div style="border-top:1px solid var(--ink);padding-top:6px">Despachado por</div><div style="border-top:1px solid var(--ink);padding-top:6px">Recibí conforme</div></div></div>`:'<div class="empty card">Aún no hay egresos registrados.</div>'}`;
  const fe=$('#fe');if(fe)fe.onchange=e=>{FIL[k+'f']=e.target.value;re()};$('#imp').onclick=()=>{try{window.print()}catch(e){}}}
 else{const T=TAB[k];const M=S.movs.filter(x=>x.tipo===T);cols=[{k:'fecha',l:'Fecha',f:fdate},{l:'Sem',v:r=>isoWeek(r.fecha)},...(T==='Egreso'?[{k:'nEgreso',l:'N° egreso'}]:[{k:'ndoc',l:'Documento'}]),{k:'codigo',l:'Código'},{k:'producto',l:'Producto'},{k:'bodega',l:'Bodega'},{k:'cant',l:'Cantidad',n:1},{k:'unidad',l:'Unidad'},{k:'tercero',l:T==='Ingreso'?'Proveedor':'Destino'},{k:'motivo',l:'Motivo'},{k:'responsable',l:'Responsable'},{k:'obs',l:'Obs.'}];
  FIL[k+T]=FIL[k+T]||{desde:'',hasta:'',q:'',bodega:B};const L=lista(out,{key:k+T,rows:M,cols,click:id=>formMov(f,T,re,S.movs.find(x=>x.id===id)),filtros:[{k:'bodega',l:'Bodega',o:g.bodegas},{k:'motivo',l:'Motivo',o:T==='Ingreso'?g.motivosIngreso:g.motivosEgreso}],campos:['bodega','motivo']});L.bind(re);rows=L.R;px={base:porDia(rows)}}
 bindTabs(m,t=>{TAB[k]=t;re()});const n=$('#nuevo');if(n)n.onclick=()=>formMov(f,TAB[k],re);$('#exp').onclick=()=>exportar(cols,rows,'Bodega '+TAB[k]);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'bodega'),cols,rows,...px})}

/* ============ COMPRAS ============ */
const compraTot=c=>{const s=sum(c.items||[],i=>i.q*i.pr);return {sub:s,iva:s*num(c.ivaPct)/100,tot:s*(1+num(c.ivaPct)/100)}};
// «Todos los lotes»: el costo queda una sola vez como costo general (sin lote), igual que los demás costos generales; no se reparte ni se repite por lote.
const TODOS_L='Todos los lotes';
function costoDeCompra(f,o,i,compraId){const c=CAT(f),iv=1+num(o.ivaPct)/100,todos=o.lote===TODOS_L,lote=todos?'':o.lote||'';
 const sub=c.subfincas.length===1?c.subfincas[0]:(S.lotes.find(l=>l.finca===f&&l.lote===lote)?.sub||'');
 return {finca:f,fecha:o.fecha,sub,lote,todosLotes:todos,etapa:c.etapas.at(-1),actPrincipal:'7.1. Otros costos indirectos',clasif:o.tipoCosto?.startsWith('2')?'2. Costo Indirecto':'1. Costo Directo',tipo:o.tipoCosto,detalle:i.producto,cant:i.q,unidad:i.u,valor:r2(i.pr*iv),total:r2(i.q*i.pr*iv),responsable:'Luis Zambrano',formaPago:o.formaPago,proveedor:o.proveedor,comprobante:o.nDoc,compraId}}
// Al corregir una compra se corrigen sus costos. Se respeta lo ajustado a mano en la matriz: etapa, actividad y responsable nunca se tocan;
// lote y tipo solo si cambiaron en la compra; una fila borrada a mano no se vuelve a crear.
async function corregirCostos(f,prev,o){const libres=S.costos.filter(x=>x.compraId===prev.id),antes=[...(prev.items||[])];
 for(const i of o.items){const n=costoDeCompra(f,o,i,prev.id);let k=libres.findIndex(x=>x.detalle===i.producto&&num(x.cant)===i.q);if(k<0)k=libres.findIndex(x=>x.detalle===i.producto);
  const h=antes.findIndex(x=>x.producto===i.producto);if(h>=0)antes.splice(h,1);
  if(k<0){if(h<0)await DB.add('costos',n);continue}
  const [x]=libres.splice(k,1),p={};['fecha','detalle','cant','unidad','valor','total','formaPago','proveedor','comprobante'].forEach(c=>p[c]=n[c]);
  if((prev.lote||'')!==(o.lote||''))Object.assign(p,{lote:n.lote,sub:n.sub,todosLotes:n.todosLotes});
  if(prev.tipoCosto!==o.tipoCosto)Object.assign(p,{tipo:n.tipo,clasif:n.clasif});
  await DB.upd('costos',x.id,p)}
 for(const x of libres)await DB.del('costos',x.id)}
const loteCosto=r=>r.lote||(r.todosLotes?TODOS_L:'');
// Los insumos agrícolas no gravan IVA; los demás tipos de costo proponen 15 %. Siempre se puede cambiar a mano.
const ivaDe=t=>/insumos/i.test(t||'')?0:15;
function formCompra(f,id,re){const c=CAT(f),r=id?S.compras.find(x=>x.id===id):{fecha:today(),ivaPct:ivaDe('1.2. Insumos agrícolas'),estadoPago:'Pendiente',tipoDoc:'Factura',formaPago:'Transferencia',items:[{}],aBodega:true,aCosto:true,bodega:FINCAS[f].bodega,tipoCosto:'1.2. Insumos agrícolas'};const w=can('compras',f,true);
 const ds=[{k:'fecha',l:'Fecha',t:'date',req:1},{k:'proveedor',l:'Proveedor',t:'dl',o:uniq([...c.proveedores,...S.compras.map(x=>x.proveedor)]),w:'w2',req:1},{k:'ruc',l:'RUC / cédula'},{k:'tipoDoc',l:'Documento',t:'sel',o:c.documentos},{k:'nDoc',l:'N° documento'},{k:'formaPago',l:'Forma de pago',t:'sel',o:c.formasPago},{k:'estadoPago',l:'Estado de pago',t:'sel',o:['Pendiente','Pagado'],blank:false},{k:'fechaPago',l:'Fecha de pago',t:'date'},{k:'ivaPct',l:'IVA %',t:'num'},{k:'lote',l:'Lote (para costos)',t:'sel',o:[TODOS_L,...c.lotes]},{k:'tipoCosto',l:'Tipo de costo',t:'sel',o:c.tiposCosto},{k:'obs',l:'Observaciones',w:'wf'}];
 const ingr=id?!!r.ingresado:true;
 const opc=`<div class="row" style="margin-top:12px"><label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="aB" style="width:auto;min-height:0" ${ingr?'checked':''}> Ingresar al inventario en</label><select id="bB" aria-label="Bodega" style="width:auto">${opts(CAT('general').bodegas,r.bodega)}</select>${id?(r.costeado?'<span class="small mute">✓ Registrado en matriz de costos</span>':''):'<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="aC" style="width:auto;min-height:0" checked> Registrar en matriz de costos</label>'}</div><p class="small mute" id="nvo" style="margin:8px 0 0"></p>`;
 const B=[];if(id&&w)B.push({l:'Eliminar',c:'del',f:()=>{confirmar('¿Eliminar esta compra? Los ingresos a bodega y costos que generó también se eliminan.',async()=>{for(const x of S.costos.filter(x=>x.compraId===id))await DB.del('costos',x.id);await DB.del('compras',id);await traerStock();toast('Compra eliminada');re()});return false}});
 if(w)B.push({l:'Guardar compra',c:f==='palma'?'pri':'pl',f:async()=>{const o={...leer(dlg,ds),items:leerItems()},mal=itemSinCant();if(mal){toast('Escriba la cantidad de «'+mal+'»');return false}if(!o.proveedor||!o.items.length){toast('Proveedor y al menos un producto con cantidad');return false}
  if(o.items.some(i=>i.q<0)){toast('La cantidad no puede ser negativa');return false}
  const aB=$('#aB').checked,bod=$('#bB').value,cat=/^1\.4/.test(o.tipoCosto)?'Equipos':/^1\.3/.test(o.tipoCosto)?'Materiales':'Insumos';
  if(aB&&o.items.some(i=>!i.codigo&&!i.u)){toast('Escriba la unidad del producto nuevo');return false}
  o.items.forEach(i=>{if(!i.codigo)i.categoria=/^(cinta|funda|corbat|protector)/i.test(i.producto)?'Materiales':cat});
  Object.assign(o,{bodega:bod,ingresado:aB,stockAuto:true}); // el ingreso a bodega lo genera el sistema junto con la compra
  if(id){if(r.costeado)await corregirCostos(f,{...r},o);await DB.upd('compras',id,o);await traerStock('compras','productos');toast(aB?'Compra e inventario actualizados':'Compra actualizada');re();return}
  const aC=$('#aC').checked;const cp=await DB.add('compras',{...o,finca:f,costeado:aC});
  if(aC)await DB.addMany('costos',o.items.map(i=>costoDeCompra(f,o,i,cp.id)));
  await traerStock('compras','productos');toast(aB?'Compra guardada e ingresada a '+bod:'Compra guardada');re()}});
 modal(id?'Compra · '+r.proveedor:'Nueva compra · '+FINCAS[f].n,`<div class="fgrid">${ds.map(d=>F(d,r[d.k])).join('')}</div><h3 style="margin-top:16px">Detalle</h3>${itemsHTML(r.items||[{}],true,uniq([...c.materiales,...CAT('platano').cintas.map(x=>'Cinta '+x.toLowerCase())]).filter(m=>!sinMaterial(m)&&!prodPorNombre(m)))}<p style="text-align:right;margin:10px 0 0" id="ctot"></p>${opc}${!id?'<p class="small mute">La etapa del costo queda en «Otros»; puede ajustarla luego en la matriz de costos.</p>':''}`,B);
 const up=()=>{const o={ivaPct:num($('#f_ivaPct').value),items:leerItems()};$$('#its tbody tr').forEach(tr=>{const q=num(tr.querySelector('[data-i=q]').value),p=num(tr.querySelector('[data-i=pr]').value);tr.querySelector('[data-i=st]').textContent=money(q*p)});const nv=o.items.filter(i=>!i.codigo);$('#nvo').textContent=$('#aB').checked&&nv.length?'Producto nuevo: '+nv.map(i=>i.producto).join(', ')+'. Se creará en el inventario con su código. Use el mismo nombre en «Material usado» de las actividades.':'';const t=compraTot(o);$('#ctot').innerHTML=`Subtotal ${money(t.sub)} · IVA ${money(t.iva)} · <b>Total ${money(t.tot)}</b>`};
 bindItems(true,up);const iv=$('#f_ivaPct');let ivaMano=!!id;iv.oninput=()=>{ivaMano=true;up()};$('#f_tipoCosto').addEventListener('change',e=>{if(!ivaMano){iv.value=ivaDe(e.target.value);up()}});$('#aB').onchange=up}
function vCompras(m,f){const k='comp'+f;TAB[k]=TAB[k]||'all';const re=()=>vCompras(m,f);const w=can('compras',f,true);
 const C=S.compras.filter(x=>x.finca===f).map(x=>({...x,...compraTot(x)}));
 m.innerHTML=cab(f,'compras',`${w?`<button class="${f==='palma'?'pri':'pl'}" id="nuevo">+ Nueva compra</button>`:''}<button class="ghost" id="exp">Exportar</button><button class="ghost" id="pdf">Descargar PDF</button>`)+
 `<div class="grid g4" style="margin-bottom:12px"><div class="card kpi"><b>${money(sum(C,x=>x.tot))}</b><span>Compras registradas</span></div><div class="card kpi"><b style="color:${C.some(x=>x.estadoPago!=='Pagado')?'var(--warn)':'inherit'}">${money(sum(C.filter(x=>x.estadoPago!=='Pagado'),x=>x.tot))}</b><span>Por pagar a proveedores</span></div><div class="card kpi"><b>${uniq(C.map(x=>x.proveedor)).length}</b><span>Proveedores</span></div></div>`+
 tabs([['all','Compras'],['pp','Por pagar'],['prov','Por proveedor']],TAB[k]);
 const out=document.createElement('div');m.append(out);let cols,rows,px;
 if(TAB[k]==='prov'){const P=L=>pivot(L,x=>x.proveedor,{t:x=>x.tot,p:x=>x.estadoPago!=='Pagado'?x.tot:0}).sort((a,b)=>b.t-a.t);rows=P(C);px={base:C,arma:L=>[{cols,rows:P(L)}]};cols=[{k:'k',l:'Proveedor'},{k:'n',l:'Compras',n:1,s:1},{k:'t',l:'Total comprado',n:1,s:1,f:money},{k:'p',l:'Pendiente de pago',n:1,s:1,f:money}];out.innerHTML=tabla(cols,rows)}
 else{cols=[{k:'fecha',l:'Fecha',f:fdate},{k:'proveedor',l:'Proveedor'},{l:'Documento',v:r=>(r.tipoDoc||'')+' '+(r.nDoc||'')},{l:'Productos',v:r=>(r.items||[]).map(i=>i.producto).join(', ')},{k:'sub',l:'Subtotal',n:1,s:1,f:money},{k:'iva',l:'IVA',n:1,s:1,f:money},{k:'tot',l:'Total',n:1,s:1,f:money},{k:'formaPago',l:'Pago'},{l:'Estado',h:r=>`<span class="st s-${r.estadoPago==='Pagado'?'Revisado':'Pendiente'}">${esc(r.estadoPago)}</span>`}];
  const L=lista(out,{key:k+TAB[k],rows:TAB[k]==='pp'?C.filter(x=>x.estadoPago!=='Pagado'):C,cols,click:id=>formCompra(f,id,re),filtros:[{k:'proveedor',l:'Proveedor',o:uniq(C.map(x=>x.proveedor))}],campos:['proveedor']});L.bind(re);rows=L.R;px={base:porDia(rows)}}
 if(!C.length&&TAB[k]==='all')out.insertAdjacentHTML('afterbegin','<p class="mute">Al registrar una compra, sus productos pueden ingresar solos a la bodega y a la matriz de costos.</p>');
 bindTabs(m,t=>{TAB[k]=t;re()});const n=$('#nuevo');if(n)n.onclick=()=>formCompra(f,null,re);$('#exp').onclick=()=>exportar(cols,rows,'Compras '+FINCAS[f].n);$('#pdf').onclick=()=>pdfAbre({finca:f,titulo:modNom(f,'compras'),cols,rows,...px})}

/* ============ DESCARGAR EN PDF ============ */
// Arma el PDF en el mismo equipo (sirve sin internet y en el celular) con los registros de la pantalla, ya filtrados.
// Cada pantalla llama a pdfAbre({finca,titulo,cols,rows,base?,arma?,sem?,firmas?,abre?}):
//   base = registros sueltos que se pueden elegir y separar por semana, lote, etc.; arma(registros) = tablas que salen de ellos.
//   Una tabla es {titulo?,cols,rows,pie?,pieTxt?,foot?} o ya lista {titulo?,head,body,foot,n}. En una columna: pdf:0 no sale; pl = título en el PDF.
const PDFA={libs:null,logo:null};
const guion=(src)=>new Promise((ok,mal)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();mal(new Error('No se pudo preparar el PDF. Revise el internet e intente de nuevo.'))};document.head.append(s)});
function pdfLibs(){return PDFA.libs||(PDFA.libs=(async()=>{await guion('jspdf.umd.min.js?v=4.2.1');await guion('jspdf.autotable.min.js?v=5.0.9');PDFA.logo=await pdfLogo()})().catch(e=>{PDFA.libs=null;throw e}))}
// El logo es blanco en SVG: se dibuja sobre el verde de la marca. Si falla, el encabezado lleva el nombre escrito.
async function pdfLogo(){try{const W=630,H=244,t=(await (await fetch('logo-insuplat.svg')).text()).replace('<svg ',`<svg width="${W}" height="${H}" `);const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(t);await im.decode();
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#006a39';x.fillRect(0,0,W,H);x.drawImage(im,0,0,W,H);return c.toDataURL('image/png')}catch(e){return null}}
// La letra del PDF solo tiene los signos del español: los demás se cambian o se quitan.
const pdfTxt=v=>String(v??'').replace(/[\u2212\u2010\u2011]/g,'-').replace(/[\u00a0\u202f\u2009]/g,' ').replace(/[^\x20-\x7e\n\u00a1-\u00ff\u20ac\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u2039\u203a]/g,'').trim();
const deHTML=h=>{const t=document.createElement('template');t.innerHTML=String(h).replace(/<(br|div|p|\/span)\b/g,' <$1').replace(/<\/span/g,' </span');return t.content.textContent.replace(/\s+/g,' ').trim()};
const celdaPDF=(c,r)=>{const v=c.v?c.v(r):r[c.k];return pdfTxt(c.h?deHTML(c.h(r)):c.f?c.f(v,r):c.n?(v===''||v==null?'':nf(v)):v)};
const valCol=(c,r)=>c.v?c.v(r):r[c.k];
// Las columnas sin ningún dato no se imprimen: dejan más espacio a las que sí tienen.
const colsPDF=t=>t.cols.filter(c=>c.pdf!==0&&(c.k==='total'||t.rows.some(r=>{const x=celdaPDF(c,r);return x!==''&&!(c.n&&!c.h&&!num(valCol(c,r)))})));
function tablaPDF(t,cols){if(t.head)return t;const C=cols||colsPDF(t),conPie=t.foot!==false&&!t.pie&&C.some(c=>c.s);
 return {titulo:t.titulo,head:C.map(c=>pdfTxt(c.pl||c.l)),n:C.map(c=>!!c.n),lv:t.rows.map(r=>r.lv),negr:t.rows.map(r=>r.lv!==undefined&&!r.hoja),body:t.rows.map(r=>C.map(c=>celdaPDF(c,r))),
  foot:t.pie?C.map(c=>celdaPDF(c,t.pie)):conPie?C.map((c,i)=>c.s?pdfTxt((c.f||nf)(sum(t.rows,r=>valCol(c,r)))):i===0?(t.pieTxt||'Total ('+t.rows.length+')'):''):null}}
/* --- por qué se puede elegir y separar --- */
const rangoSem=s=>{const a=pd(lunes(s)),b=new Date(a);b.setDate(b.getDate()+6);const f=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1);return f(a)+' al '+f(b)+'/'+b.getFullYear()};
const loteTxt=v=>!v||v==='(sin lote)'?'Sin lote':/^(lote|todos)/i.test(v)?String(v):'Lote '+v;
function carasPDF(base,sem=isoWeek){const hay=k=>base.some(r=>r[k]!==undefined&&r[k]!=='');const A=[];
 if(hay('fecha'))A.push({k:'semana',l:'Semana',todo:'Todas',id:r=>r.fecha?lunes(r.fecha)+'|'+sem(r.fecha):'',t:r=>r.fecha?`Semana ${sem(r.fecha)} (${rangoSem(r.fecha)})`:'Sin fecha',desc:1});
 if(hay('lote'))A.push({k:'lote',l:'Lote',todo:'Todos',id:r=>loteTxt(r.lote||(r.todosLotes?TODOS_L:'')),t:r=>loteTxt(r.lote||(r.todosLotes?TODOS_L:''))});
 [['trabajador','Trabajador'],['cliente','Cliente'],['beneficiario','Beneficiario'],['categoria','Categoría','Todas']].forEach(([k,l,todo])=>{if(hay(k))A.push({k,l,todo:todo||'Todos',id:r=>String(r[k]||''),t:r=>r[k]||'(sin '+l.toLowerCase()+')'})});
 if(hay('proveedor')&&!hay('cliente'))A.push({k:'proveedor',l:'Proveedor',todo:'Todos',id:r=>String(r.proveedor||''),t:r=>r.proveedor||'(sin proveedor)'});
 if(hay('fecha'))A.push({k:'dia',l:'Día',solo:1,id:r=>r.fecha||'',t:r=>r.fecha?diaDe(r.fecha)[0].toUpperCase()+diaDe(r.fecha).slice(1)+' '+fdate(r.fecha):'Sin fecha'});
 return A}
const gruposDe=(R,x)=>{const m=new Map();R.forEach(r=>{const k=x.id(r);if(!m.has(k))m.set(k,{k,t:x.t(r),R:[]});m.get(k).R.push(r)});return [...m.values()].sort((a,b)=>a.k.localeCompare(b.k,'es',{numeric:true}))};
// Filtros puestos en la pantalla, para que el papel diga qué contiene.
const filtrosPDF=()=>$$('#main .filters label').map(l=>{const e=l.querySelector('select,input');if(!e||!e.value)return '';const n=l.firstChild.textContent.trim();return n+': '+(e.type==='date'?fdate(e.value):e.tagName==='SELECT'?e.selectedOptions[0].textContent:e.value)}).filter(Boolean);
/* --- ventana --- */
const PDFSEP={};
function pdfAbre(o){const base=o.base===undefined?o.rows:o.base,arma=o.arma||(R=>[{cols:o.cols,rows:R}]);const tab=o.tab??($('#main .tabs button.on')?.textContent||'');
 const filt=o.filt||filtrosPDF(),D={...o,arma,tab,filt};
 if(base?!base.length:!arma([]).length)return toast('No hay registros para descargar con los filtros elegidos');
 const listo=()=>{if(!dlg.open)return;const b=dlg.querySelector('[data-b="0"]');if(b&&b.textContent==='Preparando…'){b.textContent='Descargar PDF';b.disabled=false}};
 const X=base?carasPDF(base,o.sem):[],sel=X.filter(x=>!x.solo),S_=Object.create(null),clave=location.hash+'|'+tab;
 const has=k=>X.find(x=>x.k===k),seps=[['','Todo junto'],...(has('semana')?[['semana','Por semana']]:[]),...(has('lote')?[['lote','Por lote']]:[]),...(has('semana')&&has('lote')?[['semana,lote','Por semana y lote'],['lote,semana','Por lote y semana']]:[]),...X.filter(x=>!['semana','lote'].includes(x.k)).map(x=>[x.k,'Por '+x.l.toLowerCase()])];
 if(!seps.some(s=>s[0]===PDFSEP[clave]))PDFSEP[clave]='';
 modal('Descargar PDF',`<p class="mute" style="margin-top:0">${esc(o.titulo)}${o.finca?' · Finca '+esc(FINCAS[o.finca].n):''}${tab?' · '+esc(tab):''}</p>
 ${X.length?`<div class="fgrid">${sel.map(x=>`<label${x.k==='semana'?' class="w2"':''}>${esc(x.l)}<select data-p="${x.k}"></select></label>`).join('')}<label>Separar<select id="p_sep">${seps.map(([k,l])=>`<option value="${k}" ${k===PDFSEP[clave]?'selected':''}>${esc(l)}</option>`).join('')}</select></label></div>`:''}
 <label id="p_hnl" style="display:flex;gap:8px;align-items:center;color:var(--ink);margin-top:14px"><input type="checkbox" id="p_hn" style="width:auto;min-height:0" checked> Empezar cada parte en una hoja nueva</label>
 <label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin-top:14px"><input type="checkbox" id="p_fir" style="width:auto;min-height:0" ${o.firmas?'checked':''}> Dejar espacio para firmas al final</label>
 <p id="p_n" aria-live="polite" style="margin:14px 0 0"></p>${filt.length?`<p class="small mute" style="margin:6px 0 0">Sale lo filtrado en la pantalla: ${esc(filt.join(' · '))}</p>`:''}`,
 [{l:'Descargar PDF',c:o.finca==='platano'?'pl':'pri',f:async()=>{const R=elegidos();if(base&&!R.length){toast('No hay registros con lo elegido');return false}
   const b=dlg.querySelector('[data-b="0"]');b.textContent='Creando PDF…';try{await pdfLibs();await pdfBaja(D,R,(PDFSEP[clave]||'').split(',').filter(Boolean).map(has),sel.filter(x=>S_[x.k]).map(x=>x.t(R[0])),$('#p_fir').checked,$('#p_hn').checked)}catch(e){console.error(e);if(e.name==='AbortError')return false;toast(e.message&&/internet/.test(e.message)?e.message:'No se pudo crear el PDF');return false}}}]);
 const elegidos=sin=>base?base.filter(r=>sel.every(x=>x.k===sin||!S_[x.k]||x.id(r)===S_[x.k])):null;
 // cada lista ofrece solo lo que existe con las demás elecciones
 const pinta=()=>{sel.forEach(x=>{const e=dlg.querySelector(`[data-p="${x.k}"]`),G=gruposDe(elegidos(x.k),x);if(x.desc)G.reverse();e.innerHTML=`<option value="">${x.todo}</option>`+G.map(g=>`<option value="${esc(g.k)}" ${g.k===S_[x.k]?'selected':''}>${esc(g.t)}</option>`).join('')});
  const n=base?elegidos().length:0;$('#p_n').innerHTML=base?`Se imprimirán <b>${plural(n,'registro','registros')}</b>.`:'Se imprimirá lo que está en la pantalla.'};
 sel.forEach(x=>dlg.querySelector(`[data-p="${x.k}"]`).onchange=e=>{S_[x.k]=e.target.value;pinta()});const sp=$('#p_sep');const verHN=()=>$('#p_hnl').style.display=PDFSEP[clave]?'flex':'none';if(sp)sp.onchange=()=>{PDFSEP[clave]=sp.value;verHN()};verHN();pinta();
 const b=dlg.querySelector('[data-b="0"]');if(!window.jspdf?.jsPDF){b.textContent='Preparando…';b.disabled=true;pdfLibs().then(listo,listo)}}
/* --- archivo --- */
const VERDE=[0,106,57],SUAVE=[232,242,236],GRIS=[95,105,99];
function pdfHojas(D,R,seps,elegido,firmas,nueva=true){
 const todo=D.arma(R||[]),cs=todo.map(t=>t.head?null:colsPDF(t));const parte=(L,ks)=>ks.length?gruposDe(L,ks[0]).flatMap(g=>parte(g.R,ks.slice(1)).map(p=>({t:[g.t,...p.t],R:p.R}))):[{t:[],R:L}];
 const P=seps.length?parte(R,seps):[{t:[],R}];const hojas=P.map(p=>({t:p.t.join(' · '),T:(seps.length?D.arma(p.R):todo).map((t,i)=>tablaPDF(t,seps.length?cs[i]:null))}));
 if(hojas.length>1&&cs[0]){const C=cs[0],G=tablaPDF(todo[0],C),ix=C.map((c,i)=>i).filter(i=>i&&G.foot&&G.foot[i]!==''); // hoja final: el total de cada parte y el total general
  if(ix.length)hojas.push({t:'Resumen',T:[{head:['Detalle',...ix.map(i=>G.head[i])],n:[false,...ix.map(()=>true)],body:hojas.map(h=>[h.t,...ix.map(i=>h.T[0].foot[i])]),foot:['Total general',...ix.map(i=>G.foot[i])]}]})}
 const doc=new window.jspdf.jsPDF({orientation:Math.max(...hojas.flatMap(h=>h.T.map(t=>t.head.length)),0)>6?'landscape':'portrait',unit:'mm',format:'a4',compress:true});
 const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),M=9;
 const sub=[D.tab,...elegido].filter(Boolean).join(' · '),linea=[...(D.filt.length?[D.filt.join(' · ')]:[]),...(D.lineas||[])].join('\n');
 const cabeza=t=>{doc.setFillColor(...VERDE);doc.rect(0,0,W,17,'F');if(PDFA.logo)doc.addImage(PDFA.logo,'PNG',M,1.5,36.2,14,'logo');else{doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(15);doc.text('INSUPLAT',M,11)}
  doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(13);doc.text(pdfTxt(D.titulo),W-M,7.6,{align:'right'});doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(pdfTxt(D.finca?'Finca '+FINCAS[D.finca].n+' · '+FINCAS[D.finca].lugar:'Insuplat'),W-M,13,{align:'right'});
  let y=23.5;doc.setTextColor(25);if(t){doc.setFont('helvetica','bold');doc.setFontSize(11.5);const x=doc.splitTextToSize(pdfTxt(t),W-2*M);doc.text(x,M,y);y+=5*x.length}
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...GRIS);[sub,linea].filter(Boolean).forEach(s=>{const x=doc.splitTextToSize(pdfTxt(s),W-2*M);doc.text(x,M,y);y+=4*x.length});return y+.5};
 let y=0;const y0=13;
 hojas.forEach((h,i)=>{if(!i||nueva){if(i)doc.addPage();y=cabeza(h.t)}else{if(y>H-45){doc.addPage();cinta();y=y0}doc.setFont('helvetica','bold');doc.setFontSize(11.5);doc.setTextColor(25);doc.text(pdfTxt(h.t),M,y+4);y+=6.5}let pag=doc.getNumberOfPages();
  if(!h.T.some(t=>t.body.length)){doc.setFontSize(10);doc.text('Sin registros.',M,y+5)}
  h.T.forEach((t,ti)=>{if(!t.body.length)return;if(t.hoja&&ti){doc.addPage();cinta();y=y0;pag=doc.getNumberOfPages()}const nc=t.head.length,fs=nc>19?6:nc>15?6.6:nc>11?7.3:nc>7?8.2:9;
   if(t.titulo){if(y>H-35){doc.addPage();cinta();y=y0}doc.setFont('helvetica','bold');doc.setFontSize(10.5);doc.setTextColor(25);doc.text(pdfTxt(t.titulo),M,y+4);y+=6}
   doc.autoTable({startY:y,margin:{left:M,right:M,top:y0,bottom:13},head:[t.head],body:t.body,foot:t.foot?[t.foot]:undefined,showFoot:'lastPage',theme:'grid',rowPageBreak:'avoid',horizontalPageBreak:nc>22,horizontalPageBreakRepeat:nc>22?[0,Math.max(1,t.head.indexOf('Lote'))]:null,
    styles:{font:'helvetica',fontSize:fs,cellPadding:{top:1.1,bottom:1.1,left:1.2,right:1.2},lineColor:[205,214,208],lineWidth:.15,textColor:[25,30,27],overflow:'linebreak',valign:'middle'},headStyles:{fillColor:VERDE,textColor:255,fontStyle:'bold',lineColor:VERDE},footStyles:{fillColor:SUAVE,textColor:[0,70,38],fontStyle:'bold'},alternateRowStyles:{fillColor:[248,250,248]},
    didParseCell:d=>{if(t.n[d.column.index]){d.cell.styles.halign='right';if(d.section!=='head'&&d.cell.raw&&d.cell.raw.length<16)d.cell.styles.cellWidth='wrap';if(d.section!=='head'&&String(d.cell.raw).includes('\n'))d.cell.styles.minCellWidth=Math.max(...d.cell.raw.split('\n').map(x=>doc.getStringUnitWidth(x)))*fs*.3528*(d.section==='foot'?1.08:1)+3}if(/^\d\d\/\d\d\/\d{4}$/.test(d.cell.raw))d.cell.styles.minCellWidth=doc.getStringUnitWidth('00/00/0000')*fs*.3528+2.8;else if(d.section==='body'&&d.cell.raw&&d.cell.raw.length<10)d.cell.styles.minCellWidth=doc.getStringUnitWidth(d.cell.raw)*fs*.3528+3;
     if(d.section==='body'){if(t.negr?.[d.row.index]){d.cell.styles.fontStyle='bold';if(t.lv[d.row.index]===0)d.cell.styles.fillColor=SUAVE}if(d.column.index===0&&t.lv?.[d.row.index])d.cell.styles.cellPadding={top:1.1,bottom:1.1,right:1.2,left:1.2+t.lv[d.row.index]*4}}},
    didDrawPage:()=>{if(doc.getNumberOfPages()>pag){cinta();pag=doc.getNumberOfPages()}}});y=doc.lastAutoTable.finalY+5;pag=doc.getNumberOfPages()});
  if(firmas&&(i===hojas.length-1)){if(y+26>H-12){doc.addPage();cinta();y=y0}const f=D.nomFirmas||['Elaborado por','Revisado por','Aprobado por'],w=(W-2*M)/f.length;y=Math.min(y+18,H-20);doc.setDrawColor(90);doc.setFontSize(9);doc.setFont('helvetica','normal');doc.setTextColor(40);f.forEach((x,j)=>{doc.line(M+j*w+6,y,M+(j+1)*w-6,y);doc.text(x,M+j*w+w/2,y+4.5,{align:'center'})})}});
 // franja de las hojas de continuación
 function cinta(){doc.setFillColor(...VERDE);doc.rect(0,0,W,3,'F');const f=doc.getFontSize();doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(...GRIS);doc.text(pdfTxt(D.titulo+(D.finca?' · Finca '+FINCAS[D.finca].n:'')+' (continúa)'),M,9);doc.setFontSize(f)}
 const n=doc.getNumberOfPages(),d=new Date(),pie='Generado el '+fdate(today())+' a las '+pad(d.getHours())+':'+pad(d.getMinutes())+' por '+ME.nombre;for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...GRIS);doc.text(pdfTxt(pie),M,H-6);doc.text('Página '+i+' de '+n,W-M,H-6,{align:'right'})}
 return doc}
async function pdfBaja(D,R,seps,elegido,firmas,nueva){const doc=pdfHojas(D,R,seps,elegido,firmas,nueva);
 const nom=['Insuplat',D.titulo,D.finca&&!D.titulo.includes(FINCAS[D.finca].n)?FINCAS[D.finca].n:'',D.tab,...elegido.map(x=>x.replace(/ \(.*/,''))].filter(Boolean).join(' - ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/·/g,'-').replace(/[^\w .,()-]+/g,' ').replace(/ +/g,' ')+'.pdf',b=doc.output('blob');
 // en iPhone y iPad la app instalada no descarga archivos: se abre la hoja de compartir (Guardar en Archivos, Imprimir, WhatsApp)
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),a=new File([b],nom,{type:'application/pdf'});
 if(ios&&navigator.canShare?.({files:[a]}))try{await navigator.share({files:[a],title:nom});return}catch(e){if(e.name==='AbortError')throw e}
 const l=document.createElement('a');l.href=URL.createObjectURL(b);l.download=nom;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),60000);toast('PDF descargado: '+nom)}
/* --- pantallas sin listas de columnas (Techo y control): se leen las tablas ya dibujadas --- */
function tablasDe(root){return [...root.querySelectorAll('table')].map(t=>{const tx=e=>pdfTxt(deHTML(e.innerHTML)),fil=s=>[...t.querySelectorAll(s+' tr')].map(tr=>[...tr.children].map(tx));const th=[...t.querySelectorAll('thead tr:last-child th')];
 let e=t.closest('.tw')||t,h='';const c=t.closest('.cp-rec .card');if(c)h=tx(c.querySelector('.cp-h>div')||c);else for(;e&&e!==root&&!h;e=e.parentElement){let p=e;while((p=p.previousElementSibling)&&!h){if(p.matches('table,.tw'))break;const x=p.matches('h3')?p:p.querySelector('h3');if(x)h=tx(x)}}
 return {titulo:h,head:th.map(tx),n:th.map(x=>x.classList.contains('n')),body:fil('tbody'),foot:fil('tfoot')[0]||null}}).filter(t=>t.body.length)}

/* ============ USUARIOS ============ */
// Pide a la base una clave temporal al azar y la muestra una sola vez.
async function claveNueva(u,re){const k=await SB.rpc('nueva_clave_temporal',{p_cedula:u.cedula});if(!k){toast('No se pudo crear la clave');return false}
 u.cambiarClave=true;if(u.cedula===ME.cedula)cierraSesion();else re();
 modal('Clave temporal de '+u.nombre,`<p>Entréguesela solo a esa persona. No se volverá a mostrar.</p><p>Usuario: <b>${esc(u.cedula)}</b><br>Clave temporal: <b style="font-size:20px;letter-spacing:1px;user-select:all">${esc(k)}</b></p><p class="small mute">Al entrar deberá crear su propia clave.</p>`);return false}
function vUsuarios(m){const re=()=>vUsuarios(m);const U=S.usuarios;
 const cols=[{k:'cedula',l:'Cédula',h:r=>esc(r.cedula)+(cedulaValida(r.cedula)?'':' <span class="st s-Observado">por completar</span>')},{k:'nombre',l:'Nombre'},{k:'cargo',l:'Cargo / área'},{l:'Rol en el sistema',v:r=>ROLES[r.rol]},{l:'Estado',h:r=>r.activo===false?'<span class="st s-Observado">Inactivo</span>':r.cambiarClave?'<span class="st s-Pendiente">Clave temporal</span>':'<span class="st s-Revisado">Activo</span>'}];
 m.innerHTML=`<div class="head"><div><h1>Usuarios</h1><p class="mute" style="margin:0">Cada persona entra con su cédula y su clave. Al primer ingreso el sistema le pide crear una clave personal.</p></div><button class="pri" id="nu">+ Usuario</button></div>
 ${U.some(u=>!cedulaValida(u.cedula))?`<div class="note">Las cédulas marcadas «por completar» son provisionales. Ábralas y escriba el número real de cada persona. </div>`:''}
 <div class="card" style="margin-bottom:12px"><h3>Qué puede hacer cada rol</h3><div class="scroll small"><table><thead><tr><th>Rol</th><th>Acceso</th></tr></thead><tbody>
 <tr><td>Asistente de producción</td><td>Todo el sistema, ambas fincas. Revisa las actividades, administra usuarios y catálogos.</td></tr>
 <tr><td>Responsable de cultivo (Palma / Plátano)</td><td>Control de actividades diarias de su finca: registra y corrige lo suyo mientras esté pendiente. También pide insumos y ve las dosis, sin valores en dólares.</td></tr>
 <tr><td>Gerente y Presidenta <span class="st s-Pendiente">por confirmar</span></td><td>Consulta de todos los módulos y reportes de ambas fincas, sin modificar. El Gerente además fija el techo y decide los pedidos que lo pasan.</td></tr>
 <tr><td>Contadora <span class="st s-Pendiente">por confirmar</span></td><td>Consulta todo; registra compras, matriz de costos y caja chica.</td></tr>
 <tr><td>Administrador finca Plátano <span class="st s-Pendiente">por confirmar</span></td><td>Todos los módulos de la finca de plátano (Quinindé).</td></tr></tbody></table></div></div>`+tabla(cols,U,{click:1,foot:false});
 const open=id=>{const u=id?U.find(x=>x.id===id):{activo:true,rol:'gerente'};const ds=[{k:'cedula',l:'Cédula (10 dígitos)',req:1},{k:'nombre',l:'Nombres y apellidos',w:'w2',req:1},{k:'cargo',l:'Cargo / área',w:'w2'},{k:'rol',l:'Rol',t:'sel',o:Object.values(ROLES),blank:false,w:'w2'}];
  modal(id?u.nombre:'Nuevo usuario',`<div class="fgrid">${ds.map(d=>F(d,d.k==='rol'?ROLES[u.rol]:u[d.k])).join('')}<label class="wf" style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="uact" style="width:auto;min-height:0" ${u.activo!==false?'checked':''}> Usuario activo</label></div><p class="small mute">${id?'«Restablecer clave» crea una clave temporal distinta, la muestra una sola vez y pide cambiarla al entrar.':'Al guardar se crea una clave temporal y se muestra una sola vez; el usuario la cambia en su primer ingreso.'}</p>`,
  [...(id?[{l:'Restablecer clave',c:'ghost',f:async()=>{if(CFG.modo==='supabase')return claveNueva(u,re);await DB.upd('usuarios',id,{clave:await hashClave(u.cedula,CLAVE0),cambiarClave:true});toast('Clave restablecida a '+CLAVE0);re()}}]:[]),
   {l:'Guardar',c:'pri',f:async()=>{const o=leer(dlg,ds);o.rol=Object.keys(ROLES).find(r=>ROLES[r]===o.rol);o.activo=$('#uact').checked;if(!o.cedula||!o.nombre){toast('Cédula y nombre son obligatorios');return false}
    if(U.some(x=>x.cedula===o.cedula&&x.id!==id)){toast('Esa cédula ya está registrada');return false}if(!cedulaValida(o.cedula))toast('Aviso: la cédula no pasa la validación ecuatoriana');
    if(id&&ME.id===id&&o.rol!=='asistente'){toast('No puede quitarse a sí misma el rol de asistente');return false}
    if(id){const pat={...o};if(CFG.modo!=='supabase'&&o.cedula!==u.cedula){pat.clave=await hashClave(o.cedula,CLAVE0);pat.cambiarClave=true}await DB.upd('usuarios',id,pat)}else{const n=await DB.add('usuarios',{...o,...(CFG.modo==='supabase'?{}:{clave:await hashClave(o.cedula,CLAVE0)}),cambiarClave:true});if(CFG.modo==='supabase')return claveNueva(n,re)}toast('Usuario guardado');re()}}])};
 bindTabla(m,open,()=>{});$('#nu').onclick=()=>open()}

/* ============ CATÁLOGOS ============ */
function vCatalogos(m){const re=()=>vCatalogos(m);TAB.cat=TAB.cat||'palma';const f=TAB.cat;const c=CAT(f);
 const L=f==='general'?[['categorias','Categorías de inventario'],['unidades','Unidades de medida'],['bodegas','Bodegas'],['motivosIngreso','Motivos de ingreso'],['motivosEgreso','Motivos de egreso']]:
 [['subfincas','Fincas / sectores'],['lotes','Lotes'],['trabajadores','Trabajadores'],['actividades','Actividades'],['rendimientos','Unidades de rendimiento'],['materiales','Materiales'],['etapas','Etapas del cultivo'],['actPrincipales','Actividades principales (costos)'],['unidadesCosto','Unidades (costos)'],['responsablesCosto','Responsables (costos)'],['clientes','Clientes'],['proveedores','Proveedores'],...(f==='platano'?[['calidades','Tipos / calidades de venta'],['cintas','Colores de cinta']]:[])];
 m.innerHTML=`<div class="head"><div><h1>Catálogos</h1><p class="mute" style="margin:0">Listas que aparecen en los formularios. Una opción por línea. Cambiarlas no modifica los registros ya guardados.</p></div><button class="pri" id="gc">Guardar catálogos</button></div>`+tabs([['palma','Finca Palma'],['platano','Finca Plátano'],['general','Inventario y bodega']],f)+
 `<div class="grid g2">${L.map(([k,l])=>`<label>${esc(l)} (${(c[k]||[]).length})<textarea data-c="${k}" rows="8">${esc((c[k]||[]).join('\n'))}</textarea></label>`).join('')}</div>`;
 bindTabs(m,t=>{TAB.cat=t;re()});
 $('#gc').onclick=async()=>{const o={};m.querySelectorAll('[data-c]').forEach(t=>o[t.dataset.c]=uniq(t.value.split('\n').map(x=>x.trim())));const ex=S.catalogos.find(x=>x.id===f);
  if(f==='palma'||f==='platano'){const nl=o.lotes.filter(l=>!S.lotes.some(x=>x.finca===f&&x.lote===l));if(nl.length)await DB.addMany('lotes',nl.map(l=>({finca:f,sub:o.subfincas[0],lote:l,plantas:0,has:0})))}
  if(ex)await DB.upd('catalogos',f,o);else await DB.add('catalogos',{id:f,...o});toast('Catálogos guardados')}}

/* ============ TECHO Y CONTROL DE PRODUCCIÓN ============
   Todo sale de lo ya registrado: personal y consumo de Actividades, precios de Compras o del producto, cajas del embarque o de la cosecha,
   toneladas del reporte de Palma. Lo único propio se guarda en la tabla control_prod, con «clase»:
   produccion (techo, plan y cierre), receta (dosis por labor) y pedido. Si esa tabla no existe, las pantallas se ven pero no guardan. */
const CP={falta:false,umb:{am:80,ro:90},rxc:2.34}; // rxc: racimos por caja de agosto a noviembre de 2026, hasta tener embarques suficientes
async function cargaCP(ms){try{await DB.load('control_prod',ms);CP.falta=false}catch(e){if(pasajero(e))throw e;console.warn('control_prod:',e.message);S.control_prod=S.control_prod||[];CP.falta=true}}
const cpFilas=(f,clase)=>(S.control_prod||[]).filter(x=>x.finca===f&&x.clase===clase);
const cpVe=()=>!!ME&&!ME.rol.startsWith('resp_'); // los responsables de campo ven cantidades y colores, no dólares
const cpFija=()=>ME?.rol==='gerente'||esAsis();   // la asistente propone; vale como aceptado solo si lo guarda el Gerente
const cpPide=f=>can('act',f,true);                // quien registra actividades de la finca puede pedir
const cpEntrega=f=>esAsis()||(ME?.rol==='admin_platano'&&f==='platano');
const cpU=f=>f==='palma'?{u:'tonelada',us:'toneladas',c:'t',d:2}:{u:'caja',us:'cajas',c:'caja',d:0};
const CPG=[['personal','Personal'],['fert','Fertilizantes y enmiendas'],['fito','Herbicidas, fungicidas e insecticidas'],['enfunde','Materiales de enfunde'],['polin','Polvo de polinización'],['cosecha','Cartón, transporte y embarque'],['herr','Herramientas y equipos'],['gen','Gastos generales']];
const CPGN=Object.fromEntries(CPG);
const CPE={platano:[['siembra','Preparación y siembra'],['cuidado','Cuidado del cultivo'],['enfunde','Enfunde'],['cosecha','Cosecha y embarque'],['gen','Generales y otros']],palma:[['cuidado','Mantenimiento'],['polin','Polinización'],['cosecha','Cosecha'],['gen','Generales y otros']]};
const CPREP={platano:{personal:62,fert:12,fito:6,enfunde:6,polin:0,cosecha:8,herr:1,gen:5},palma:{personal:55,fert:20,fito:5,enfunde:0,polin:6,cosecha:6,herr:2,gen:6}}; // reparto de partida, se cambia en «Techo»
/* ---- labores: qué se pide en el ingreso y con qué base se mide la dosis ---- */
const CPL={siembra:{n:'Siembra',e:'siembra',c:[['modo','Tipo de siembra',['Siembra nueva','Resiembra']],['plantas','Plantas sembradas'],['has','Hectáreas sembradas']]},
 elim:{n:'Eliminación de plantas',e:'cuidado',c:[['plantas','Plantas eliminadas']]},
 fert:{n:'Fertilización',e:'cuidado',b:'planta',c:[['plantas','Plantas atendidas']]},
 maleza:{n:'Maleza y fumigación',e:'cuidado',b:'ha',c:[['has','Hectáreas atendidas'],['tanques','Tanques usados']]},
 poda:{n:'Poda y deshoje',e:'cuidado',b:'planta',c:[['plantas','Plantas atendidas']]},
 enfunde:{n:'Enfunde',e:'enfunde',b:'racimo',c:[]},polin:{n:'Polinización',e:'polin',b:'flor',c:[]},
 embarque:{n:'Cosecha y embarque',e:'cosecha',b:'caja',c:[['cj_exp','Cajas exportación'],['cj_seg','Cajas segunda'],['cj_jg','Cajas J. grande'],['cj_jp','Cajas J. pequeño'],['sacos','Sacos'],['gavetas','Gavetas']]},
 cosecha:{n:'Cosecha',e:'cosecha',c:[]}};
const CPB={planta:['planta','plantas'],ha:['hectárea','hectáreas'],tanque:['tanque','tanques'],racimo:['racimo','racimos'],flor:['flor','flores'],caja:['caja','cajas']};
function laborDe(f,act){const a=sinTilde(act);if(!a.trim())return '';
 if(/poliniz/.test(a))return 'polin';if(/enfund/.test(a))return 'enfunde';if(/corbatin/.test(a))return 'enfunde';if(/eliminacion de plantas/.test(a))return 'elim';
 if(/fertiliz|enmienda/.test(a))return 'fert';if(/^2\.6|siembra de semilla|resiembra/.test(a))return 'siembra';
 if(/maleza|sigatoka|insectos|fumiga/.test(a))return 'maleza';if(/embarque/.test(a)&&f==='platano')return 'embarque';
 if(/cosecha|corte|embarque|destalle|empaque|lavado|traslado|despacho/.test(a))return 'cosecha';if(/poda|deshoje|deshije/.test(a))return 'poda';return ''}
const etapaCP=(f,act)=>{const l=laborDe(f,act);if(l)return CPL[l].e;if(f==='platano'&&/^[12]\./.test(act||''))return 'siembra';if(f==='platano'&&/^6\./.test(act||''))return 'cosecha';return 'cuidado'};
/* ---- productos ---- */
function grupoProd(d,cat){const a=sinTilde(d);if(/polvo ana|polen/.test(a))return 'polin';if(/^cinta|funda|corbatin|protector/.test(a))return 'enfunde';if(/carton|\bcajas?\b|etiqueta|transporte|flete/.test(a))return 'cosecha';
 if(/Herramientas|Equipos|Repuestos/.test(cat||'')||/podon|machete|bomba|motoguadana|lubricante|aceite gl|hy-gard/.test(a))return 'herr';
 if(/abono|urea|calcimag|abotex|yara|boro|enmienda|\bcal\b|bio cal|melaza|fertiliz|qba|calcio|caltrac|rafos|complex|nitrato|sulfato|muriato|green terra|palmapak|aminoacid|enraizador|rooter|zeolita|nairobi/.test(a))return 'fert';return 'fito'}
const prodCod=c=>prods().find(p=>p.codigo===c)||null;
// Cuántos gramos o mililitros trae una unidad del inventario. Si no se sabe (saco sin peso en la descripción), se mide en unidades.
function baseDe(p){const u=normM(p?.unidad),d=sinTilde(p?.descripcion);if(u==='kg')return {f:1000,u:'g'};if(u==='gr')return {f:1,u:'g'};if(u==='lt')return {f:1000,u:'ml'};if(u==='gal'||u==='caneca'||u==='tanque')return {f:1,u:u};
 const m=d.match(/(\d+(?:[.,]\d+)?)\s*(kg|gr|g|lt|l|ml)\b/);if(m&&ENVASE.includes(u)){const q=num(m[1]);return m[2]==='kg'?{f:q*1000,u:'g'}:/^g/.test(m[2])?{f:q,u:'g'}:m[2]==='ml'?{f:q,u:'ml'}:{f:q*1000,u:'ml'}}return {f:1,u:u||'unidad'}}
// Precio que valía el producto en esa fecha: última compra hasta entonces (con IVA) o, si no hay, el precio de su ficha.
function preciosCP(){const m=new Map();[...(S.compras||[])].sort(porFecha).forEach(c=>(c.items||[]).forEach(i=>{if(!i.codigo||!(num(i.pr)>0))return;const p=prodCod(i.codigo);if(p&&i.u&&normM(i.u)!==normM(p.unidad))return;
  if(!m.has(i.codigo))m.set(i.codigo,[]);m.get(i.codigo).push({f:c.fecha||'',pr:num(i.pr)*(1+num(c.ivaPct)/100),prov:c.proveedor,finca:c.finca,producto:i.producto})}));
 return {m,de(cod,fecha){const L=(m.get(cod)||[]).filter(x=>!fecha||x.f<=fecha);return L.length?L[L.length-1].pr:num(prodCod(cod)?.precio)||(m.get(cod)||[])[0]?.pr||0}}}
/* ---- producción (campaña) ---- */
const masUnAnio=s=>{const d=pd(s);d.setFullYear(d.getFullYear()+1);d.setDate(d.getDate()-1);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
function producciones(f){return cpFilas(f,'produccion').sort((a,b)=>(b.desde||'').localeCompare(a.desde||''))}
function prodAbierta(f){const x=producciones(f).find(p=>p.estado!=='Cerrada');if(x)return x;const u=producciones(f)[0];
 const ini=u?sumaDias(u.hasta,1):S.actividades.filter(a=>a.finca===f&&a.creadoPor!=='Histórico Excel'&&a.fecha).reduce((m,a)=>a.fecha<m?a.fecha:m,today());
 return {virtual:true,finca:f,nombre:'Producción '+ini.slice(0,4)+'-'+masUnAnio(ini).slice(0,4),desde:ini,hasta:masUnAnio(ini),techo:0,plan:{},rep:u?.foto?.rep||CPREP[f],estado:'Abierta'}}
const nivel=(r,U=CP.umb)=>!isFinite(r)||r==null?'nd':r>1.0005?'al':r*100>=U.ro?'ro':r*100>=U.am?'am':'ok';
const NVN={ok:'En orden',am:'Atención',ro:'Cerca del techo',al:'Pasó el techo',nd:'Sin techo',ba:'Menos de lo debido'};const NVO={nd:0,ok:1,ba:2,am:2,ro:3,al:4};
const peor=(...a)=>a.reduce((m,x)=>NVO[x]>NVO[m]?x:m,'nd');
const semDosis=r=>!r?'nd':r<.9?'ba':r<=1.0049?'ok':r<=1.05?'am':r<=1.1001?'ro':'al';
const DSN={ok:'Dosis correcta',am:'Poco más de lo debido',ro:'Más de lo debido',al:'Dosis pasada',ba:'Menos de lo debido',nd:'Sin receta'};
const luz=(n,t)=>`<span class="luz l-${n}"><i></i>${esc(t||NVN[n])}</span>`;
// Regla con las zonas de color y la marca del techo; el valor llega hasta el 130 %.
const regla=(r,n,chica)=>`<div class="regla ${chica?'ch':''} l-${n}" role="img" aria-label="${n==='nd'?'Sin techo':nf(r*100,0)+' % del techo'}"><span class="z"></span><i style="width:${Math.min(100,Math.max(0,num(r))/1.3*100)}%"></i><b></b></div>`;
/* Junta lo que pasó un mismo día, en un lote y una labor (varios trabajadores = una sola labor). */
function jornadas(f,A){const m=new Map();A.forEach(a=>{const t=laborDe(f,a.actividad);if(!t)return;const k=[a.fecha,a.lote||'',t].join('|');if(!m.has(k))m.set(k,{k,tipo:t,fecha:a.fecha,lote:a.lote||'',acts:[],labs:new Map()});const j=m.get(k);j.acts.push(a);
  if(a.lab?.tipo===t){const y=j.labs.get(a.lab.gid);if(!y||(a.editadoEn||a.creadoEn||'')>(y.en||''))j.labs.set(a.lab.gid,{...a.lab,en:a.editadoEn||a.creadoEn||''})}});
 return [...m.values()].map(j=>{const v=new Map();j.labs.forEach(l=>{const{gid,en,motivo,...x}=l;v.set(JSON.stringify(orden(x)),l)}); // la misma casilla escrita dos veces cuenta una
  const L=[...v.values()],lab=k=>sum(L,l=>l[k]),rend=u=>{const R=j.acts.filter(a=>a.rend===u&&num(a.cant)),T=R.filter(a=>esTodo(a.trabajador));return sum(T.length?T:R,a=>a.cant)};
  j.base={planta:lab('plantas')||rend('Plantas'),ha:lab('has')||rend('Has'),tanque:lab('tanques')||rend('Tanque'),flor:rend('Flores'),racimo:j.tipo==='enfunde'?sum(j.acts.filter(a=>/enfund/i.test(a.actividad)),racimosDe):0};
  j.fin=[...j.labs.values()].some(l=>l.fin);j.motivo=[...j.labs.values()].map(l=>l.motivo).filter(Boolean).join(' · ');j.L=L;return j})}
// Consumo de una actividad. En cosecha y embarque la cinta solo dice de qué color era el racimo: no es material usado.
const consCP=(f,a)=>{const cos=['embarque','cosecha'].includes(laborDe(f,a.actividad));return (a.creadoPor==='Histórico Excel'||!a.consumos?consumosDe(a).out:a.consumos).filter(c=>!(cos&&/^cinta/i.test(c.material||c.producto||'')))};
/* Plantas y hectáreas: la ficha del lote más lo que las actividades sumaron o restaron después de la última vez que se corrigió la ficha. */
function terreno(f){const o=new Map();(S.lotes||[]).filter(l=>l.finca===f).forEach(l=>o.set(l.lote,{id:l.id,lote:l.lote,sub:l.sub,plantas:num(l.plantas),has:num(l.has),en:l.editadoEn||''}));
 jornadas(f,S.actividades.filter(a=>a.finca===f&&a.lab&&a.lote&&o.has(a.lote)&&(a.creadoEn||'')>o.get(a.lote).en)).forEach(j=>{const l=o.get(j.lote);j.L.forEach(x=>{
  if(j.tipo==='siembra'){l.plantas+=num(x.plantas);if(x.modo!=='Resiembra'){l.has=Math.round((l.has+num(x.has))*1e4)/1e4;if(!l.siembra||j.fecha<l.siembra)l.siembra=j.fecha}}
  if(j.tipo==='elim')l.plantas=Math.max(0,l.plantas-num(x.plantas))})});return [...o.values()]}
const nq=(v,u,d)=>nf(v,d)+(u?' '+(num(v)===1?u:({saco:'sacos',funda:'fundas',unidad:'unidades',rollo:'rollos',caneca:'canecas',tanque:'tanques'})[normM(u)]||u):''); // cantidad con su unidad
const loteP=l=>String(l||'').replace(/^lote\s*/i,'');
/* ---- cálculo de una producción ---- */
function calcCP(f,P=prodAbierta(f)){const hoy=today(),fin=hoy<P.hasta?hoy:P.hasta,en=s=>enRango(s,P.desde,P.hasta),PR=preciosCP();
 const A=S.actividades.filter(a=>a.finca===f&&en(a.fecha)),T=terreno(f),LT=new Map(T.map(l=>[l.lote,{...l,u:0,uRep:0,rac:0,racPend:0,sacos:0,gavetas:0,g:{},e:{},tot:0,items:[],prod:new Map()}]));
 const gen={g:{},e:{},tot:0,items:[]},falta={sinPago:[],sinPrecio:new Map(),sinInv:new Map(),compras:[],cajasRep:0};
 const mete=(lote,g,e,x)=>{const o=LT.get(lote)||gen;o.g[g]=num(o.g[g])+x.total;o.e[e]=num(o.e[e])+x.total;o.tot+=x.total;o.items.push({...x,g,e,lote:LT.has(lote)?lote:''})};
 const usoP=(lote,c,p,total,q)=>{const o=LT.get(lote);if(!o)return;const y=o.prod.get(c)||{codigo:c,p,q:0,total:0};y.q+=q;y.total+=total;o.prod.set(c,y)};
 const pagado=new Set(A.filter(a=>num(a.total)).map(a=>a.fecha+'|'+a.trabajador));
 A.forEach(a=>{const et=etapaCP(f,a.actividad);if(num(a.total))mete(a.lote,'personal',et,{fecha:a.fecha,det:a.actividad,quien:a.trabajador,total:num(a.total),actId:a.id});else if(!esTodo(a.trabajador)&&!/corbatin/i.test(a.actividad)&&!pagado.has(a.fecha+'|'+a.trabajador))falta.sinPago.push(a);
  consCP(f,a).forEach(c=>{const p=prodCod(c.codigo),pr=PR.de(c.codigo,a.fecha),t=num(c.cant)*pr;if(!pr)falta.sinPrecio.set(c.codigo,p?.descripcion||c.producto);usoP(a.lote,c.codigo,p,t,num(c.cant));const gr=grupoProd(p?.descripcion||c.producto,p?.categoria);if(t)mete(a.lote,gr==='fito'&&laborDe(f,a.actividad)==='fert'?'fert':gr,et,{fecha:a.fecha,det:`${p?.descripcion||c.producto} · ${nq(c.cant,p?.unidad||c.unidad)}`,quien:a.actividad,total:t,actId:a.id})});
  if(!['embarque','cosecha'].includes(laborDe(f,a.actividad)))consumosDe(a,a).sin.forEach(x=>falta.sinInv.set(normM(x.material),x.material))});
 // Pagos de enfunde escritos a mano en «Control de jornales de enfunde» que no están en Actividades (los anticipos no son otro costo)
 if(f==='platano'&&(S.jornales_enf||[]).length){const ya=new Set(A.filter(a=>esEnfunde(a)&&num(a.total)).map(a=>claveJE({...a,color:colorDe(a)})));
  S.jornales_enf.filter(x=>en(x.fecha)&&x.tipo!=='Descuentos'&&num(x.total)>0&&!ya.has(claveJE(x))).forEach(x=>mete(x.lote,'personal','enfunde',{fecha:x.fecha,det:x.detalle||'Enfunde',quien:x.trabajador,total:num(x.total)}))}
 // Matriz de costos: solo lo que no viene de actividades ni de una compra que entró a bodega (eso se cuenta cuando se usa).
 const cm=new Map((S.compras||[]).map(c=>[c.id,c])),deAct=new Set(S.actividades.map(a=>a.costoId).filter(Boolean));
 S.costos.filter(c=>c.finca===f&&en(c.fecha)&&!c.actId&&!deAct.has(c.id)&&!(c.compraId&&(cm.get(c.compraId)?.ingresado))).forEach(c=>{const t=c.tipo||'',s=sinTilde(c.detalle);
  const g=/^1\.1/.test(t)?'personal':/^1\.2/.test(t)?grupoProd(c.detalle,'Insumos'):/^1\.3/.test(t)?(grupoProd(c.detalle)==='fito'?'cosecha':grupoProd(c.detalle)):/^1\.4/.test(t)?'herr':/^1\.6|^2\.6/.test(t)?'cosecha':'gen';
  const e=/^2\./.test(t)||g==='gen'?'gen':g==='cosecha'?'cosecha':g==='polin'?'polin':g==='enfunde'&&f==='platano'?'enfunde':/siembra|^[12]\./i.test(c.etapa||'')&&f==='platano'?'siembra':/cosecha/i.test(c.etapa||'')?'cosecha':'cuidado';
  mete(c.lote,g,e,{fecha:c.fecha,det:c.detalle||t,quien:c.proveedor||t,total:num(c.total),costoId:c.id})});
 falta.compras=(S.compras||[]).filter(c=>c.finca===f&&en(c.fecha)&&!c.ingresado&&!c.costeado);
 // Salidas de bodega escritas a mano como consumo
 (S.movs||[]).filter(x=>x.tipo==='Egreso'&&!x.actId&&!x.compraId&&['Consumo interno','Producción'].includes(x.motivo)&&x.bodega===FINCAS[f].bodega&&en(x.fecha)).forEach(x=>{const p=prodCod(x.codigo),t=num(x.cant)*PR.de(x.codigo,x.fecha);if(t)mete(loteP(x.tercero),grupoProd(p?.descripcion||x.producto,p?.categoria),'cuidado',{fecha:x.fecha,det:`${p?.descripcion||x.producto} · ${nq(x.cant,x.unidad)}`,quien:'Salida de bodega',total:t})});
 // Producción: toneladas (Palma) o cajas (Plátano)
 let sinLote=0;const pon=(l,k,v)=>{const o=LT.get(l);if(o)o[k]+=v;else if(k==='u')sinLote+=v};
 if(f==='palma')S.prod_palma.filter(p=>en(p.fecha)).forEach(p=>{pon(loteP(p.lote),'u',num(p.kg)/1000);pon(loteP(p.lote),'rac',num(p.racimos))});
 else{const C=S.cosecha.filter(c=>(c.finca||f)===f&&en(c.fecha)),con=new Set(C.map(c=>c.fecha));C.forEach(c=>{pon(c.lote,'u',num(c.cajas));pon(c.lote,'rac',num(c.racimos))}); // un día con hoja de cosecha manda sobre el embarque
  const dias=new Map();jornadas(f,A.filter(a=>laborDe(f,a.actividad)==='embarque'&&!con.has(a.fecha))).forEach(j=>{const d=dias.get(j.fecha)||{rac:new Map(),sin:0};dias.set(j.fecha,d);const gid=new Set(j.acts.filter(a=>a.lab).map(a=>a.id));
   const suma=u=>sum(j.acts.filter(a=>a.rend===u&&esTodo(a.trabajador)&&!gid.has(a.id)),a=>a.cant),rac=sum(j.acts.filter(a=>a.rend==='Racimos'&&esTodo(a.trabajador)),a=>a.cant);
   const sc=suma('Sacos')+sum(j.L,l=>l.sacos),gv=suma('Gavetas')+sum(j.L,l=>l.gavetas),cj=suma('Cajas')+sum(j.L,l=>num(l.cj_exp)+num(l.cj_seg)+num(l.cj_jg)+num(l.cj_jp))+sc*num(P.eqSaco)+gv*num(P.eqGav);
   if(LT.has(j.lote)){const o=LT.get(j.lote);o.u+=cj;o.rac+=rac;o.sacos+=sc;o.gavetas+=gv;d.rac.set(j.lote,num(d.rac.get(j.lote))+rac)}else d.sin+=cj});
  // Cajas embarcadas sin lote: se reparten según los racimos que cada lote puso ese día
  dias.forEach(d=>{const r=sum([...d.rac.values()],x=>x);if(!d.sin)return;if(r){d.rac.forEach((v,l)=>{LT.get(l).u+=d.sin*v/r;LT.get(l).uRep+=d.sin*v/r});falta.cajasRep+=d.sin}else sinLote+=d.sin})}
 const L=[...LT.values()],uT=sum(L,l=>l.u)+sinLote,racT=sum(L,l=>l.rac),rR=uT>=100?racT/uT:0,rxc=f!=='platano'?0:rR>=1.5&&rR<=4?rR:CP.rxc;
 // Lo enfundado que todavía no se corta
 const E=f==='platano'?S.actividades.filter(a=>a.finca===f&&esEnfunde(a)&&a.fecha<=hoy):[];E.forEach(a=>{const c=fCosecha(a),o=LT.get(a.lote);if(o&&c>hoy&&c<=P.hasta)o.racPend+=racimosDe(a)});
 const hayEnf=E.some(a=>a.fecha<=sumaDias(hoy,-49)); // sin 7 semanas de enfunde registrado no se puede anunciar la cosecha
 // Gastos sin lote: por hectáreas; si a un lote en uso le faltan, por plantas; si tampoco, por lo producido
 const vivos=L.filter(l=>l.has||l.plantas||l.u||l.tot),crit=vivos.length&&vivos.every(l=>l.has)?'has':vivos.length&&vivos.every(l=>l.plantas)?'plantas':vivos.some(l=>l.u)?'u':'';const pT=sum(vivos,l=>l[crit]);
 L.forEach(l=>{l.gen=crit&&pT&&vivos.includes(l)?gen.tot*num(l[crit])/pT:0;l.gt={...l.g};l.et={...l.e};if(l.gen)CPG.forEach(([g])=>{const v=num(gen.g[g])*l.gen/gen.tot;if(v)l.gt[g]=num(l.gt[g])+v});if(l.gen)l.et.gen=num(l.et.gen)+l.gen;l.costo=l.tot+l.gen});
 const dias=Math.max(1,diasEntre(P.desde,fin)+1),total=Math.max(dias,diasEntre(P.desde,P.hasta)+1),quedan=total-dias,rep=P.rep||CPREP[f],umb={...CP.umb,...(P.umb||{})};
 const mide=(o,plan)=>{o.plan=num(plan);o.cu=o.u>0?o.costo/o.u:null;o.pres=num(P.techo)*o.plan;o.r=o.pres?o.costo/o.pres:null;
  o.nuevo=f==='platano'&&!o.u&&!o.racPend&&!!o.siembra&&o.siembra>=P.desde;
  const lin=o.u/dias*total;o.uFin=quedan<=0?o.u:o.nuevo?o.plan:hayEnf&&o.racPend?o.u+o.racPend/rxc+o.u/dias*Math.max(0,quedan-56):lin||o.plan;
  o.cFin=quedan<=0?o.costo:o.nuevo?(o.pres?sum(CPG,([g])=>Math.max(num(o.gt[g]),o.pres*num(rep[g])/100)):o.costo):o.costo/dias*total;
  o.proy=o.uFin>0&&o.costo?o.cFin/o.uFin:null;o.firme=quedan<=0||o.nuevo||(dias>=30&&o.u>0);o.rp=num(P.techo)&&o.proy!=null?o.proy/num(P.techo):null;
  const n1=nivel(o.r,umb),n2=o.nuevo&&!(o.rp>1.0005)?'nd':nivel(o.rp,umb);o.n=!num(P.techo)?'nd':o.firme?(n2==='al'||n1==='al'?'al':peor(n1,n2)):n1;
  if(P.estado==='Cerrada'&&num(P.techo))o.n=o.cu==null?'nd':o.cu<=num(P.techo)*1.0005?'ok':'al';return o};
 L.forEach(l=>mide(l,P.plan?.[l.lote]));
 const F={u:uT,racPend:sum(L,l=>l.racPend),gt:{},et:{},costo:sum(L,l=>l.tot)+gen.tot,siembra:'',plantas:sum(L,l=>l.plantas),has:sum(L,l=>l.has)};CPG.forEach(([g])=>F.gt[g]=sum(L,l=>l.g[g])+num(gen.g[g]));CPE[f].forEach(([e])=>F.et[e]=sum(L,l=>l.e[e])+num(gen.e[e]));F.et.gen=num(F.et.gen)+(f==='platano'?num(gen.e.polin):0);
 mide(F,sum(Object.values(P.plan||{}),x=>x));
 if(P.estado==='Cerrada'&&P.foto){const fija=(o,y)=>{if(y){o.u=num(y.u);o.costo=num(y.costo);o.cu=y.cu==null?null:num(y.cu);o.n=!num(P.techo)||o.cu==null?'nd':o.cu<=num(P.techo)*1.0005?'ok':'al'}};fija(F,P.foto);(P.foto.lotes||[]).forEach(y=>fija(L.find(l=>l.lote===y.lote)||{},y))} // la foto del cierre no cambia aunque después se corrija un registro
F.items=[...L.flatMap(l=>l.items),...gen.items];
 // Ingreso real por unidad, para ver la ganancia al lado del costo
 let ing=0,uv=0;if(f==='palma')filasPV().filter(r=>en(r.fecha)&&r.factura).forEach(r=>{ing+=r.cobrar;uv+=num(r.tonVenta)});else(S.ventas_pl||[]).filter(v=>en(v.fecha)).forEach(v=>{ing+=ventaTot(v);uv+=num(v.cajas)});
 return {f,P,L,F,gen,falta,crit,vivos,dias,total,quedan,rxc,hayEnf,umb,rep,PR,venta:uv?ing/uv:0,J:jornadas(f,A)}}
/* ---- dosis y recetas ---- */
const recetasDe=f=>cpFilas(f,'receta').filter(r=>r.activa!==false);
const recetaDe=(f,t,cod)=>recetasDe(f).find(r=>r.labor===t&&r.codigo===cod);
const unidadDosis=(p,por)=>baseDe(p).u+' por '+CPB[por][0];
// Todas las aplicaciones de producto con su base (plantas, hectáreas…): lo usado contra lo que manda la receta.
function aplicaciones(C){return C.J.flatMap(j=>{const m=new Map();j.acts.forEach(a=>consCP(C.f,a).forEach(c=>m.set(c.codigo,num(m.get(c.codigo))+num(c.cant))));
 return [...m].map(([cod,q])=>{const p=prodCod(cod),R=recetaDe(C.f,j.tipo,cod),por=R?.por||CPL[j.tipo].b||'planta',b=num(j.base[por]),k=baseDe(p),d=b?q*k.f/b:0;return {j,cod,p,q,por,b,d,R,nec:R&&b?num(R.dosis)*b/k.f:0,r:R&&d?d/num(R.dosis):0,n:R&&d?semDosis(d/num(R.dosis)):'nd'}})})}
// Techo en cantidad de un producto en un lote para toda la producción: dosis × base del lote × veces al año.
function topeCant(C,l,R){const b=R.por==='planta'?l.plantas:R.por==='ha'?l.has:R.por==='caja'?l.plan:R.por==='racimo'?l.plan*C.rxc:0;const p=prodCod(R.codigo);return b&&num(R.veces)?num(R.dosis)*b/baseDe(p).f*num(R.veces)*Math.min(1,C.total/365):0}
const usado=(l,R,C)=>sum(C.J.filter(j=>j.lote===l.lote&&j.tipo===R.labor).flatMap(j=>j.acts).flatMap(a=>consCP(C.f,a)).filter(c=>c.codigo===R.codigo),c=>c.cant);
/* ---- pedidos ---- */
const PED={dec:'Por decidir',ok:'Aprobado',no:'Rechazado',ent:'Entregado',fin:'Cerrado'};
const pedTag=e=>`<span class="st ${{[PED.dec]:'s-Pendiente',[PED.no]:'s-Observado'}[e]||'s-Revisado'}">${esc(e)}</span>`;
// Lo usado se reparte entre los pedidos entregados del mismo lote y producto, del más viejo al más nuevo.
function pedidosCP(f){const P=cpFilas(f,'pedido').map(p=>({...p,usado:0})).sort((a,b)=>(a.entregadoEn||a.fecha||'').localeCompare(b.entregadoEn||b.fecha||''));const g=new Map();
 P.filter(p=>p.entregado>0).forEach(p=>{const k=p.lote+'|'+p.codigo;if(!g.has(k))g.set(k,[]);g.get(k).push(p)});
 g.forEach(L=>{const ini=L[0].entregadoEn;S.actividades.filter(a=>a.finca===f&&a.lote===L[0].lote&&a.fecha>=ini).sort(porFecha).forEach(a=>{let q=sum(consCP(f,a).filter(c=>c.codigo===L[0].codigo),c=>c.cant);
  for(const p of L){if(q<=1e-6)break;if(p.entregadoEn>a.fecha)continue;const x=Math.min(q,Math.max(0,num(p.entregado)-num(p.devuelto)-p.usado));p.usado=r4(p.usado+x);q-=x}})});
 P.forEach(p=>p.dif=p.entregado>0?r4(num(p.entregado)-num(p.devuelto)-p.usado):0);return P.reverse()}
function revisaPedido(C,o,ped=pedidosCP(C.f)){const l=C.L.find(x=>x.lote===o.lote),p=prodCod(o.codigo);if(!l||!p)return null;const R=recetaDe(C.f,o.labor,o.codigo),k=baseDe(p),b=num(o.base)||(R?.por==='planta'?l.plantas:R?.por==='ha'?l.has:0);
 const nec=R&&b?num(R.dosis)*b/k.f:0,rD=nec?num(o.cant)/nec:0,hay=stock(o.codigo,FINCAS[C.f].bodega);
 const camino=sum(ped.filter(x=>x.id!==o.id&&x.lote===o.lote&&x.codigo===o.codigo&&[PED.ok,PED.ent].includes(x.estado)),x=>x.estado===PED.ok?x.cant:Math.max(0,x.dif));
 const ya=R?usado(l,R,C):0,tope=R?topeCant(C,l,R):0,rT=tope?(ya+camino+num(o.cant))/tope:0,pr=C.PR.de(o.codigo),val=num(o.cant)*pr,rV=l.pres?(l.costo+val)/l.pres:0;
 const n=peor(rD>=.9?semDosis(rD):'ok',tope?nivel(rT,C.umb):'ok',l.pres?nivel(rV,C.umb):'ok'),por=[];
 if(!R)por.push('no hay receta para comparar');if(rD>1.1001)por.push(`pide ${nf(rD*100,0)} % de lo que manda la receta`);if(rT>1.0005)por.push('pasa la cantidad máxima del lote');if(rV>1.0005)por.push('pasa el techo del lote');
 return {l,p,R,b,k,nec,rD,hay,ya,camino,tope,rT,val,rV,n,por,directo:!por.length}}
/* ---- avisos ---- */
function avisosCP(f,C=calcCP(f)){const A=[],u=cpU(f),N=FINCAS[f].n,r=f+'-ctrl',V=cpVe();const dec=cpFilas(f,'pedido').filter(p=>p.estado===PED.dec);
 if(dec.length)A.push({n:3,t:`${plural(dec.length,'pedido espera','pedidos esperan')} decisión · ${N}`,d:dec.slice(0,3).map(p=>`${p.producto} para el lote ${p.lote}`).join(', '),ruta:r,tab:'ped'});
 if(V&&num(C.P.techo))[...(C.F.n==='al'||C.F.n==='ro'?[{...C.F,lote:''}]:[]),...C.L.filter(l=>l.n==='al'||l.n==='ro')].forEach(l=>{const pr=l.firme&&l.proy!=null&&NVO[nivel(l.rp,C.umb)]>=NVO[nivel(l.r,C.umb)];
  A.push({n:l.n==='al'?3:2,t:`${l.lote?'Lote '+l.lote:'Finca '+N}: ${l.n==='al'?'pasó el techo':'cerca del techo'}`,d:pr?`Va a terminar en ${money(l.proy)} por ${u.u}; el techo es ${money(C.P.techo)}. ${causaCP(C,l)}`:`Lleva ${money(l.costo)} de ${money(l.pres)} (${nf(l.r*100,0)} %).`,ruta:r,tab:'lot',lote:l.lote})});
 aplicaciones(C).filter(x=>(x.n==='al'||x.n==='ba')&&diasEntre(x.j.fecha,today())<=30).forEach(x=>A.push({n:x.n==='al'?2:1,t:`Lote ${x.j.lote||'sin lote'}: ${x.n==='al'?'más':'menos'} ${x.p?.descripcion||x.cod} de lo debido`,d:`${fdate(x.j.fecha)} · se usó ${nf(x.r*100,0)} % de la receta${x.j.motivo?' · Motivo: '+x.j.motivo:' · sin motivo escrito'}`,ruta:r,tab:'dos'}));
 pedidosCP(f).filter(p=>p.estado===PED.ent&&p.dif>0&&diasEntre(p.entregadoEn,today())>7).forEach(p=>A.push({n:2,t:`Lote ${p.lote}: ${nq(p.dif,p.unidad)} de ${p.producto} sin explicar`,d:`Entregado el ${fdate(p.entregadoEn)} a ${p.recibe||'sin nombre'}; no aparece usado ni devuelto`,ruta:r,tab:'ped'}));
 if(V)subidas(C).filter(x=>x.s>.05&&enRango(x.f,C.P.desde,C.P.hasta)).forEach(x=>A.push({n:x.s>.1?2:1,t:`${x.producto} subió ${nf(x.s*100,0)} %`,d:`${money(x.antes)} a ${money(x.pr)} · compra del ${fdate(x.f)} a ${x.prov||'proveedor sin nombre'}`,ruta:r,tab:'dos'}));
 return A.sort((a,b)=>b.n-a.n)}
const subidas=C=>[...C.PR.m].flatMap(([cod,L])=>L.map((x,i)=>i&&(x.finca===C.f)?{...x,cod,antes:L[i-1].pr,s:x.pr/L[i-1].pr-1}:null).filter(Boolean)).sort((a,b)=>b.f.localeCompare(a.f));
// Por qué sube el costo por unidad: menos producción de la planificada, precios más altos, o más cantidad de trabajo e insumos.
function causaCP(C,l){if(!(l.proy>num(C.P.techo))||!l.plan)return '';const planR=l.plan,porProd=l.uFin&&l.uFin<planR?l.cFin/l.uFin-l.cFin/planR:0;
 const it=l.lote?C.L.find(x=>x.lote===l.lote).prod:null,pre=it&&l.uFin?sum([...it.values()],x=>{const L=C.PR.m.get(x.codigo)||[];return L.length>1?Math.max(0,(L[L.length-1].pr-L[0].pr)*x.q):0})/Math.max(1e-9,l.u||l.uFin):0;
 const exc=l.proy-num(C.P.techo),cant=Math.max(0,exc-porProd-pre),m=Math.max(porProd,pre,cant);return m===porProd?`Pesa más la producción: vienen ${nf(l.uFin,cpU(C.f).d)} de ${nf(planR,cpU(C.f).d)} ${cpU(C.f).us} planificadas.`:m===pre?'Pesa más el precio de los insumos.':'Pesa más la cantidad de trabajo e insumos usados.'}
/* ---- pantalla ---- */
ICO.ctrl='<path d="M4 18a8.5 8.5 0 1 1 16 0"/><path d="M12 15l4.5-5"/><circle cx="12" cy="15" r="1.6"/>';
const CPV={};
function vCtrl(m,f){GFX=[];ORIG=[];const V=cpVe(),v=CPV[f]||(CPV[f]={tab:V?'lot':'ped',lote:'',ver:'u',pid:''});if(!V&&!['ped','dos'].includes(v.tab))v.tab='ped';
 const re=()=>vCtrl(m,f),ir=(tab,lote='')=>{v.tab=tab;v.lote=lote;re();window.scrollTo(0,0)};const PS=producciones(f),P=PS.find(p=>p.id===v.pid)||prodAbierta(f),C=calcCP(f,P),X={m,f,v,C,P,V,re,ir,u:cpU(f)};
 m.innerHTML=cab(f,'ctrl','<button class="ghost" id="pdf">Descargar PDF</button>'+(v.tab==='ped'&&cpPide(f)?`<button class="${f==='palma'?'pri':'pl'}" id="nuevo">+ Nuevo pedido</button>`:v.tab==='dos'&&cpPide(f)?`<button class="${f==='palma'?'pri':'pl'}" id="nuevo">+ Nueva receta</button>`:''))+
 (CP.falta?'<p class="note">Falta activar la parte de techo, recetas y pedidos en la base de datos. Mientras tanto puede ver los costos, pero no guardar aquí.</p>':'')+
 tabs([...(V?[['lot','Lotes y semáforo'],['cmp','Comparar lotes']]:[]),['dos',V?'Dosis y precios':'Dosis'],['ped','Pedidos'],...(V?[['tec','Techo y cierre']]:[])],v.tab)+'<div id="cp"></div>';
 const out=$('#cp');({lot:v.lote?cpFicha:cpLotes,cmp:cpCompara,dos:cpDosis,ped:cpPedidos,tec:cpTecho})[v.tab](out,X);
 bindTabs(m,t=>ir(t));bindTips(out);bindOrig(out);out.querySelectorAll('[data-lt]').forEach(b=>b.onclick=()=>ir('lot',b.dataset.lt));out.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>ir(b.dataset.ir));
 out.querySelectorAll('[data-av]').forEach(b=>b.onclick=()=>{const [t,l]=b.dataset.av.split('|');ir(t,l||'')});bindSeg(out,'ver',x=>{v.ver=x;re()});$('#pdf').onclick=()=>pdfCtrl(X);const pid=$('#cpid');if(pid)pid.onchange=()=>{v.pid=pid.value;re()}}
// PDF: el semáforo por lotes sale como tabla; las demás pestañas, con sus tablas completas (sin páginas).
function pdfCtrl(X){const {f,v,C,P,u,re}=X,lotes=v.tab==='lot'&&!v.lote;let T;
 if(lotes){const L=C.L.filter(l=>l.costo||l.u||l.plan||l.plantas).sort((a,b)=>String(a.lote).localeCompare(String(b.lote),'es',{numeric:true})),d=x=>x==null?'—':money(x);T=[{titulo:'Lotes y semáforo',foot:false,cols:[{l:'Lote',v:l=>l.lote},{l:'Plantas',n:1,v:l=>l.plantas,f:v=>v?nf(v,0):'—'},{l:'Hectáreas',n:1,v:l=>l.has,f:v=>v?nf(v):'—'},{l:u.us[0].toUpperCase()+u.us.slice(1),n:1,v:l=>l.u,f:v=>nf(v,u.d)},{l:'Gastado',n:1,v:l=>l.costo,f:money},{l:'Presupuesto',n:1,v:l=>l.pres,f:v=>v?money(v):'—'},{l:'Hoy cuesta por '+u.u,v:l=>l.cu,n:1,f:d},{l:'Va a terminar en',v:l=>l.proy,n:1,f:d},{l:'Semáforo',v:l=>NVN[l.n]}],rows:L},
   {titulo:'Avisos',cols:[{k:'t',l:'Aviso'},{k:'d',l:'Detalle'}],rows:avisosCP(f,C)}]}
 else{TODO_PG=true;try{re();T=tablasDe($('#cp'))}finally{TODO_PG=false;re()}}
 const F_=C.F,cer=P.estado==='Cerrada';pdfAbre({finca:f,titulo:modNom(f,'ctrl'),base:null,arma:()=>T,lineas:[`${P.nombre} · ${cpPer(P)}`+(v.tab==='lot'&&v.lote?` · Lote ${v.lote}`:''),...(lotes?[`${cer?'Terminó costando':'Hoy cuesta'} cada ${u.u}: ${F_.cu==null?'—':money(F_.cu)} · Techo: ${num(P.techo)?money(P.techo):'sin fijar'}${cer||F_.proy==null?'':' · Va a terminar en: '+money(F_.proy)} · Gastado: ${money(F_.costo)}`]:[])]})}
const cpPer=P=>`${fdate(P.desde)} al ${fdate(P.hasta)}`;
const cpProd=(X,extra='')=>{const L=producciones(X.f);return `<div class="cp-bar"><div class="small mute"><b style="color:var(--ink)">${esc(X.P.nombre)}</b> · ${cpPer(X.P)}${X.P.estado==='Cerrada'?' · <b>cerrada</b>':` · día ${X.C.dias} de ${X.C.total}`}</div><div class="row noprint">${L.length>1?`<select id="cpid" aria-label="Producción">${L.map(p=>`<option value="${esc(p.id)}" ${p.id===X.P.id?'selected':''}>${esc(p.nombre)}</option>`).join('')}</select>`:''}${extra}</div></div>`};
const avisoHTML=(A,max)=>A.length?A.slice(0,max).map(a=>{const c=NIV[a.n][0];return `<button type="button" class="alr ${c}" data-av="${esc(a.tab)}|${esc(a.lote||'')}"><span class="ai">${icoA(c)}</span><span><b>${esc(a.t)}</b><span>${esc(a.d)}</span></span></button>`}).join('')+(A.length>max?`<p class="mute small">y ${A.length-max} más.</p>`:''):`<div class="alr ok"><span class="ai">${icoA('ok')}</span><div><b>Sin avisos</b><span>Nada pasó su techo, su dosis ni su precio.</span></div></div>`;
// Lo que todavía falta para que el costo sea completo
function faltasCP(X){const {C,f,P}=X,o=[],c=C.falta;const sinT=C.L.filter(l=>(l.tot||l.u)&&(!l.plantas||!l.has));
 if(!num(P.techo))o.push('el techo: lo fija el Gerente en «Techo y cierre»');
 if(sinT.length)o.push(`plantas o hectáreas de ${sinT.length===1?'el lote':'los lotes'} ${sinT.map(l=>l.lote).join(', ')}`);
 if(c.sinPago.length)o.push(`el pago de ${plural(c.sinPago.length,'registro','registros')} de actividades`);
 if(c.sinPrecio.size)o.push(`el precio de ${[...c.sinPrecio.values()].slice(0,4).join(', ')}${c.sinPrecio.size>4?` y ${c.sinPrecio.size-4} más`:''}`);
 if(c.sinInv.size)o.push(`en el inventario: ${[...c.sinInv.values()].slice(0,5).join(', ')}${c.sinInv.size>5?` y ${c.sinInv.size-5} más`:''}`);
 if(c.compras.length)o.push(`el destino de ${plural(c.compras.length,'compra','compras')} (ni a bodega ni a costos)`);
 if(!C.F.gt.gen)o.push('gastos generales: sueldos fijos, servicios, arriendo');if(f==='platano'&&!C.F.gt.cosecha)o.push('cartón y transporte');return o}
const faltaHTML=X=>{const L=faltasCP(X);return L.length?`<details class="note cp-f"><summary><b>Costo parcial.</b> ${L.length===1?'Falta 1 dato':`Faltan ${L.length} datos`} para que sea completo</summary><ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`:''};
const cpNota=C=>[C.falta.cajasRep?`${nf(C.falta.cajasRep,0)} cajas se registraron sin lote: se repartieron según los racimos que cada lote puso ese día.`:'',C.gen.tot?(C.crit?`${money(C.gen.tot)} de gastos sin lote se repartieron por ${{has:'hectáreas',plantas:'plantas',u:'lo producido (faltan hectáreas)'}[C.crit]}.`:`${money(C.gen.tot)} de gastos sin lote quedan solo en el total de la finca.`):''].filter(Boolean).join(' ');
// Cada grupo por caja o tonelada contra su parte del techo
const grupoU=(C,l)=>CPG.map(([g,n])=>{const t=l.plan?l.pres/l.plan*num(C.rep[g])/100:0,s=l.u?num(l.gt[g])/l.u:0;return {g,n,t,s,r:t?s/t:null,nv:t&&l.u?nivel(s/t,C.umb):'nd'}}).filter(x=>x.s||x.t);
const grupoLista=(C,l,u)=>{const G=grupoU(C,l);return l.u&&G.length?`<div class="cp-gr"><div class="small mute"><span>Por ${u.u}</span><span>Va</span><span>Techo</span><span></span></div>${G.map(x=>`<div class="l-${x.nv}"><span>${esc(x.n)}</span><b>${money(x.s)}</b><span class="mute">${x.t?money(x.t):'—'}</span><span>${x.t?regla(x.r,x.nv,1):''}</span></div>`).join('')}</div>`:''};
function cpLotes(out,X){const {C,P,u,f,v}=X,F=C.F,T=num(P.techo),A=avisosCP(f,C),cer=P.estado==='Cerrada';
 const proy=cer?F.cu:F.proy,L=C.L.filter(l=>l.costo||l.u||l.plan||l.plantas);
 out.innerHTML=cpProd(X)+`<div class="cp-top"><div class="card cp-hero l-${F.n}"><div class="cp-n"><div><span class="small mute">${cer?'Terminó costando':'Hoy cuesta'} cada ${u.u}</span><b>${F.cu==null?'—':money(F.cu)}</b></div><div><span class="small mute">Techo por ${u.u}</span><b>${T?money(T):'Sin fijar'}</b></div>${cer?'':`<div><span class="small mute">Va a terminar en</span><b>${proy==null?'—':money(proy)}</b></div>`}<div class="cp-l">${luz(F.n)}</div></div>
  ${T?regla(marcaCP(F,cer,T),F.n)+`<div class="cp-esc small mute"><span>0</span><span style="left:${C.umb.am/1.3}%">${C.umb.am} %</span><span style="left:${C.umb.ro/1.3}%">${C.umb.ro} %</span><span style="left:${100/1.3}%">Techo</span></div>`:''}
  <p class="small mute">Gastado ${money(F.costo)}${F.pres?` de ${money(F.pres)} (${nf(F.r*100,0)} %)`:''} · ${nf(F.u,u.d)} ${u.us}${F.plan?` de ${nf(F.plan,u.d)} planificadas`:''}${f==='platano'?` · ${nf(C.rxc)} racimos por caja`:''}${C.venta?` · se vende a ${money(C.venta)}, deja ${money(C.venta-num(F.cu))} por ${u.u}`:''}.${!cer&&!F.firme?' El cálculo de cómo terminará se toma en cuenta para el color desde el día 30.':''}</p>${grupoLista(C,F,u)}</div>
  <div class="card"><h3>Avisos</h3><div class="alrs">${avisoHTML(A,4)}</div></div></div>${faltaHTML(X)}
 <div class="cp-lotes">${L.map(l=>`<button type="button" class="card cp-lt l-${l.n}" data-lt="${esc(l.lote)}"><span class="cp-h"><b>Lote ${esc(l.lote)}</b>${luz(l.n)}</span><span class="cp-v"><b>${l.cu==null?money(l.costo):money(l.cu)}</b><span class="small mute">${l.cu==null?'gastado, aún sin cosecha':'por '+u.u}</span></span>${l.pres?regla(marcaCP(l,cer,T),l.n,1):''}<span class="small mute">${l.pres?`Gastado ${money(l.costo)} de ${money(l.pres)}`:'Gastado '+money(l.costo)}${l.proy!=null&&!cer?`<br>Terminará en ${money(l.proy)} por ${u.u}${l.firme?'':' (referencia)'}`:''}<br>${nf(l.u,u.d)} ${u.us}${l.plantas?` · ${nf(l.plantas,0)} plantas`:''}${l.has?` · ${nf(l.has)} ha`:''}</span></button>`).join('')||'<div class="empty card">Todavía no hay registros en esta producción.</div>'}</div><p class="small mute">${esc(cpNota(C))}</p>`}
// Hasta dónde llega la barra: lo peor entre lo gastado y lo proyectado; en un lote recién sembrado, lo gastado
const marcaCP=(l,cer,T)=>cer?num(l.cu)/T:l.firme&&!l.nuevo?Math.max(num(l.rp),num(l.r)):l.r;
const VER=u=>[['t','Total'],['p','Por planta'],['h','Por hectárea'],['u','Por '+u.u]];
const divV=(l,ver)=>ver==='t'?1:ver==='p'?l.plantas:ver==='h'?l.has:l.u;
const enV=(v,l,ver)=>{const d=divV(l,ver);return d?(ver==='p'?precio4(v/d):money(v/d)):'—'};
function cpFicha(out,X){const {C,P,u,f,v}=X,l=C.L.find(x=>x.lote===v.lote);if(!l){v.lote='';return cpLotes(out,X)}const ver=v.ver;
 const porU=ver==='u'&&l.u>0,vv=porU?v=>money(v):v=>enV(v,l,ver);const G=porU?grupoU(C,l).map(x=>({...x,q:x.t-x.s})):CPG.map(([g,n])=>{const s=num(l.gt[g]),t=l.pres*num(C.rep[g])/100;return {g,n,s,t,q:t-s,nv:t?nivel(s/t,C.umb):'nd',r:t?s/t:null}}).filter(x=>x.s||x.t);
 const E=CPE[f].map(([e,n])=>({n,s:num(l.et[e])})),eT=sum(E,x=>x.s);
 const U=[...l.prod.values()].map(x=>{const rs=recetasDe(f).filter(r=>r.codigo===x.codigo),t=sum(rs,r=>topeCant(C,l,r));return {...x,t,n:t?nivel(x.q/t,C.umb):'nd'}}).sort((a,b)=>b.total-a.total);
 const it=[...l.items].sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));
 out.innerHTML=cpProd(X,`<button class="ghost sm" data-lt="">‹ Todos los lotes</button>`)+`<div class="card cp-hero l-${l.n}"><div class="cp-n"><div><span class="small mute">Lote</span><b>${esc(l.lote)}</b></div><div><span class="small mute">Hoy cuesta cada ${u.u}</span><b>${l.cu==null?'—':money(l.cu)}</b></div><div><span class="small mute">Va a terminar en</span><b>${l.proy==null?'—':money(l.proy)}</b></div><div><span class="small mute">Techo</span><b>${num(P.techo)?money(P.techo):'Sin fijar'}</b></div><div class="cp-l">${luz(l.n)}</div></div>${l.pres?regla(marcaCP(l,P.estado==='Cerrada',num(P.techo)),l.n):''}
  <p class="small mute">${[l.plantas?nf(l.plantas,0)+' plantas':'',l.has?nf(l.has)+' ha':'',`${nf(l.u,u.d)} ${u.us}`,l.rac?nf(l.rac,0)+' racimos cortados':'',l.racPend?`${nf(l.racPend,0)} racimos enfundados por cortar (unas ${nf(l.racPend/C.rxc,0)} cajas)`:'',l.siembra?'sembrado el '+fdate(l.siembra):''].filter(Boolean).join(' · ')}. ${esc(causaCP(C,l))}</p></div>
 <div class="row" style="justify-content:space-between;margin:14px 0 8px"><h3 style="margin:0">En qué se va el dinero</h3>${segm('ver',VER(u),ver)}</div>
 <div class="cp-dos"><div>${tabla([{k:'n',l:'Grupo'},{l:'Techo',n:1,v:r=>r.t,h:r=>r.t?vv(r.t):'—'},{l:'Gastado',n:1,v:r=>r.s,h:r=>`<b>${vv(r.s)}</b>`},{l:porU?'Diferencia':'Queda',n:1,v:r=>r.q,h:r=>r.t?`<span class="${r.q<0?'neg':''}">${vv(r.q)}</span>`:'—'},{l:'Semáforo',h:r=>r.t?regla(r.r,r.nv,1)+luz(r.nv,nf(r.r*100,0)+' %'):luz('nd')}],G,{foot:false,stack:false})}<p class="small mute">${porU?'Compara lo que va costando cada '+u.u+' con la parte del techo que le toca a cada grupo.':'Compara lo gastado con el presupuesto de toda la producción.'}</p></div>
 <div class="card"><h3>Por etapa</h3>${barras(E.map(x=>({l:x.n,v:x.s,f:v=>`${enV(v,l,ver)} · ${eT?nf(v/eT*100,0):0} %`})),f==='platano'?'y':'')}</div></div>
 ${U.length?`<h3 style="margin-top:16px">Productos usados</h3>${tabla([{l:'Producto',v:r=>r.p?.descripcion||r.codigo},{l:'Usado',n:1,v:r=>r.q,f:(v,r)=>nq(v,r.p?.unidad)},{l:'Máximo de la producción',n:1,v:r=>r.t,f:(v,r)=>v?nq(v,r.p?.unidad):'Sin receta'},{l:'Costo',n:1,s:1,v:r=>r.total,f:money},{l:'Semáforo',h:r=>r.t?luz(r.n,nf(r.q/r.t*100,0)+' %'):luz('nd','Sin receta')}],U,{stack:false})}`:''}
 <h3 style="margin-top:16px">De dónde sale cada valor</h3><div id="cpit"></div>`;
 const d=$('#cpit'),pinta=p=>{const R=it.map((x,i)=>({...x,id:String(i)}));d.innerHTML=tabla([{k:'fecha',l:'Fecha',f:fdate},{l:'Grupo',v:r=>CPGN[r.g]},{k:'det',l:'Detalle'},{k:'quien',l:'Trabajador, labor o proveedor'},{k:'total',l:'Valor',n:1,s:1,f:money}],R,{per:25,page:p,click:1});bindTabla(d,id=>{const x=R[+id];if(x.actId)formAct(f,x.actId,X.re);else toast('Este valor viene de la matriz de costos o de bodega')},pinta)};pinta(0)}
function cpCompara(out,X){const {C,u,v,f}=X,L=C.L.filter(l=>l.costo||l.u);const ver=v.ver;
 const val=(l,x)=>{const d=divV(l,ver);return d?x/d:null},f$=ver==='p'?precio4:money;
 const fila=(n,k,b)=>{const V=L.map(l=>val(l,k(l))),c=V.filter(x=>x!=null&&x>0),mx=Math.max(...c),mn=Math.min(...c);return `<tr class="${b?'pv0':''}"><td>${esc(n)}</td>${V.map(x=>`<td class="n ${ver!=='t'&&c.length>1&&x===mx&&mx>mn*1.15?'cp-mx':''}">${x==null?'—':f$(x)}</td>`).join('')}</tr>`};
 out.innerHTML=cpProd(X,segm('ver',VER(u),ver))+(L.length?`<div class="tw"><table class="pvt"><thead><tr><th>Grupo</th>${L.map(l=>`<th class="n">Lote ${esc(l.lote)}</th>`).join('')}</tr></thead><tbody>${CPG.filter(([g])=>L.some(l=>l.gt[g])).map(([g,n])=>fila(n,l=>num(l.gt[g]))).join('')}${fila('Total',l=>l.costo,1)}<tr><td>Semáforo</td>${L.map(l=>`<td class="n">${luz(l.n)}</td>`).join('')}</tr><tr><td>${f==='palma'?'Toneladas':'Cajas'}</td>${L.map(l=>`<td class="n">${nf(l.u,u.d)}</td>`).join('')}</tr><tr><td>${f==='palma'?'Toneladas':'Cajas'} por hectárea</td>${L.map(l=>`<td class="n">${l.has?nf(l.u/l.has,1):'—'}</td>`).join('')}</tr></tbody></table></div><p class="small mute">${ver==='t'?'Elija «Por hectárea» o «Por '+u.u+'» para comparar parejo.':'Resaltado: el lote que más gasta en ese grupo. «—» significa que al lote le faltan plantas, hectáreas o cosecha.'} ${esc(cpNota(C))}</p>`:'<div class="empty card">Todavía no hay costos por lote en esta producción.</div>')}
/* ---- dosis, recetas y precios ---- */
function cpDosis(out,X){const {C,f,V,re}=X,R=recetasDe(f),A=aplicaciones(C).filter(x=>x.b||x.R).sort((a,b)=>b.j.fecha.localeCompare(a.j.fecha)),w=cpPide(f)&&!CP.falta;
 const ud=x=>unidadDosis(x.p,x.por),sinR=A.filter(x=>!x.R),S_=V?subidas(C):[];
 const RR=R.map(r=>{const p=prodCod(r.codigo);return {...r,p,lotes:C.L.map(l=>{const b=r.por==='planta'?l.plantas:r.por==='ha'?l.has:0;return {l,b,q:b?num(r.dosis)*b/baseDe(p).f:0,t:topeCant(C,l,r),us:usado(l,r,C)}}).filter(x=>x.b||x.us)}});
 out.innerHTML=cpProd(X)+`<h3>Recetas: cuánto debe usarse</h3>${RR.length?`<div class="cp-rec">${RR.map(r=>{const q=sum(r.lotes,x=>x.q),pr=C.PR.de(r.codigo);return `<div class="card"><div class="cp-h"><div><b>${esc(r.p?.descripcion||r.codigo)}</b><div class="small mute">${esc(CPL[r.labor]?.n||r.labor)} · ${nf(r.dosis,3)} ${esc(unidadDosis(r.p,r.por))}${num(r.veces)?` · ${nf(r.veces)} ${num(r.veces)===1?'vez':'veces'} al año`:''}${r.por_confirmar?' · <b>por confirmar</b>':''}</div></div>${w?`<button class="sm ghost" data-rec="${esc(r.id)}">Cambiar</button>`:''}</div>
  ${r.lotes.length?tabla([{l:'Lote',v:x=>x.l.lote},...(['ha','planta'].includes(r.por)?[{l:r.por==='ha'?'Hectáreas':'Plantas',n:1,s:1,v:x=>x.b,f:v=>v?nf(v):'—'},{l:'Cada vez',n:1,s:1,v:x=>x.q,f:v=>v?nq(v,r.p?.unidad):'—'}]:[]),...(V&&pr&&q?[{l:'Costo',n:1,s:1,v:x=>x.q*pr,f:money}]:[]),{l:'Usado del máximo',h:x=>x.t?luz(nivel(x.us/x.t,C.umb),nf(x.us/x.t*100,0)+' %')+`<div class="small mute">${nf(x.us,1)} de ${nf(x.t,1)}</div>`:nf(x.us)}],r.lotes,{stack:false}):'<p class="small mute">Se compara cada vez que se registra la labor.</p>'}${q&&stock(r.codigo,FINCAS[f].bodega)<q?`<p class="small neg">En ${esc(FINCAS[f].bodega)} hay ${esc(nq(stock(r.codigo,FINCAS[f].bodega),r.p?.unidad||''))}: no alcanza para una aplicación completa.</p>`:''}</div>`}).join('')}</div>`:`<div class="empty card">Todavía no hay recetas.${w?' Cree la primera con «+ Nueva receta»: el sistema propone la última dosis registrada.':''}</div>`}
 <h3 style="margin-top:18px">Lo que se usó, contra la receta</h3><p class="small mute">Sale del ingreso de actividades. Verde: entre 90 y 100 % de la receta.${sinR.length?` ${plural(sinR.length,'uso','usos')} de productos sin receta: ${esc(uniq(sinR.map(x=>x.p?.descripcion||x.cod)).slice(0,6).join(', '))}.`:''}</p>${tabla([{l:'Fecha',v:x=>x.j.fecha,f:fdate},{l:'Lote',v:x=>x.j.lote||'Sin lote'},{l:'Labor',v:x=>CPL[x.j.tipo].n},{l:'Producto',v:x=>x.p?.descripcion||x.cod},{l:'Usado',n:1,v:x=>x.q,f:(v,x)=>nq(v,x.p?.unidad)},{l:'Sobre',n:1,h:x=>x.b?`${nf(x.b)} ${CPB[x.por][1]}`:'<span class="mute">falta escribir</span>'},{l:'Dosis usada',n:1,h:x=>x.d?`${nf(x.d,2)} ${esc(ud(x))}`:'—'},{l:'Debía usarse',n:1,h:x=>x.nec?`${esc(nq(x.nec,x.p?.unidad||''))}`:'—'},{l:'Semáforo',h:x=>x.r?luz(x.n,`${DSN[x.n]} · ${nf(x.r*100,0)} %`)+(x.j.motivo?`<div class="small mute">${esc(x.j.motivo)}</div>`:''):luz('nd','Falta un dato')}],A.filter(x=>x.R),{foot:false,per:40})}
 ${V?`<h3 style="margin-top:18px">Precio pagado, contra la compra anterior</h3>${S_.length?tabla([{k:'f',l:'Fecha',f:fdate},{k:'producto',l:'Producto'},{k:'prov',l:'Proveedor'},{k:'antes',l:'Antes',n:1,f:precio4},{k:'pr',l:'Ahora',n:1,f:precio4},{l:'Semáforo',h:x=>luz(x.s<=.0005?'ok':x.s<=.05?'am':x.s<=.1?'ro':'al',(x.s>0?'+':'')+nf(x.s*100,1)+' %')}],S_,{foot:false}):'<p class="mute small">Cuando un producto se compre dos veces, aquí se verá si subió. Los precios incluyen IVA.</p>'}`:''}`;
 out.querySelectorAll('[data-rec]').forEach(b=>b.onclick=()=>formReceta(f,b.dataset.rec,re,C));const n=$('#nuevo');if(n)n.onclick=()=>formReceta(f,null,re,C)}
const LABDOS=f=>['fert','maleza','siembra','poda','enfunde','polin',...(f==='platano'?['embarque']:[])].filter(t=>f==='platano'||t!=='enfunde');
const prodOp=()=>prods().filter(p=>p.estado!=='Inactivo'&&['Insumos','Materiales'].includes(p.categoria)&&p.descripcion);
async function cpGuarda(id,o){if(CP.falta){toast('Falta activar esta parte en la base de datos');return false}if(id)await DB.upd('control_prod',id,o);else await DB.add('control_prod',o);return true}
function formReceta(f,id,re,C){const r=id?S.control_prod.find(x=>x.id===id):{labor:'fert',por:'planta',veces:''},n0=Object.fromEntries(LABDOS(f).map(t=>[CPL[t].n,t]));
 modal(id?'Receta':'Nueva receta · '+FINCAS[f].n,`<div class="fgrid"><label>Labor<select id="r_l">${opts(Object.keys(n0),CPL[r.labor]?.n)}</select></label><label class="w2">Producto<input id="r_p" list="r_pl" value="${esc(prodCod(r.codigo)?.descripcion||'')}" autocomplete="off" placeholder="Escriba o elija"><datalist id="r_pl">${opts(prodOp().map(p=>p.descripcion))}</datalist></label>
  <label>La dosis es por<select id="r_b">${Object.entries(CPB).map(([k,x])=>`<option value="${k}" ${k===r.por?'selected':''}>${x[0]}</option>`).join('')}</select></label><label>Dosis (<span id="r_u">g</span>)<input id="r_d" type="number" step="any" min="0" inputmode="decimal" value="${esc(r.dosis||'')}"></label><label>Veces al año<input id="r_v" type="number" step="any" min="0" inputmode="decimal" value="${esc(r.veces||'')}"></label></div><div id="r_i" class="small" style="margin-top:12px" aria-live="polite"></div>`,
 [...(id?[{l:'Quitar receta',c:'del',f:()=>{confirmar('¿Quitar esta receta? Las actividades registradas no cambian.',async()=>{await cpGuarda(id,{activa:false});toast('Receta quitada');re()});return false}}]:[]),{l:'Guardar receta',c:f==='palma'?'pri':'pl',f:async()=>{const p=prodPorNombre($('#r_p').value),t=n0[$('#r_l').value],d=num($('#r_d').value);if(!p){toast('Elija un producto del inventario');return false}if(!(d>0)){toast('Escriba la dosis');return false}
  if(recetasDe(f).some(x=>x.id!==id&&x.labor===t&&x.codigo===p.codigo)){toast('Ya hay una receta de ese producto para esa labor');return false}
  if(await cpGuarda(id,{clase:'receta',finca:f,labor:t,codigo:p.codigo,producto:p.descripcion,dosis:d,por:$('#r_b').value,veces:num($('#r_v').value)||'',activa:true,por_confirmar:false})===false)return false;toast('Receta guardada');re()}}]);
 const ver=(prop)=>{const p=prodPorNombre($('#r_p').value),t=n0[$('#r_l').value];$('#r_u').textContent=p?baseDe(p).u:'g';if(!p){$('#r_i').innerHTML='';return}
  const ult=aplicaciones(C).filter(x=>x.j.tipo===t&&x.cod===p.codigo&&x.b).sort((a,b)=>b.j.fecha.localeCompare(a.j.fecha))[0];if(prop&&!id&&ult&&!$('#r_d').value&&$('#r_b').value===ult.por)$('#r_d').value=Math.round(ult.d*1000)/1000;
  const d=num($('#r_d').value),por=$('#r_b').value,k=baseDe(p),L=['planta','ha'].includes(por)&&d?C.L.map(l=>[l.lote,d*num(por==='planta'?l.plantas:l.has)/k.f]).filter(x=>x[1]):[];
  $('#r_i').innerHTML=(ult?`<p class="mute">Última dosis registrada: <b>${nf(ult.d,2)} ${esc(unidadDosis(p,ult.por))}</b>, lote ${esc(ult.j.lote||'sin lote')}, el ${fdate(ult.j.fecha)}.</p>`:'')+(k.u===normM(p.unidad)&&ENVASE.includes(k.u)?`<p class="neg">Este producto se lleva en ${esc(p.unidad)} y su descripción no dice cuánto pesa. Escriba la dosis en ${esc(p.unidad)} o agregue el peso a la descripción, por ejemplo «(25 kg)».</p>`:'')+(L.length?`<p>Una aplicación: ${L.map(([l,q])=>`lote ${esc(l)} <b>${nf(q)}</b>`).join(' · ')}. Total <b>${esc(nq(sum(L,x=>x[1]),p.unidad))}</b>.</p>`:'')};
 $('#r_l').onchange=()=>{$('#r_b').value=CPL[n0[$('#r_l').value]].b||'planta';ver(1)};$('#r_p').onchange=()=>ver(1);['r_p','r_b','r_d'].forEach(x=>$('#'+x).addEventListener('input',()=>ver()));ver()}
/* ---- pedidos ---- */
function cpPedidos(out,X){const {f,C,V,re}=X,L=pedidosCP(f),D=L.filter(p=>p.estado===PED.dec),ger=ME.rol==='gerente';
 const cols=[{k:'fecha',l:'Para el',f:fdate},{k:'lote',l:'Lote'},{l:'Labor y producto',h:r=>`${esc(r.producto)}<div class="small mute">${esc(CPL[r.labor]?.n||'')}</div>`,v:r=>r.producto},{k:'cant',l:'Pedido',n:1,f:(v,r)=>nq(v,r.unidad)},{l:'Debía pedir',n:1,v:r=>r.chk?.nec,f:(v,r)=>v?nq(v,r.unidad):'—'},{l:'Entregado',n:1,v:r=>r.entregado,f:v=>v?nf(v):'—'},{l:'Usado',n:1,v:r=>r.usado,f:v=>v?nf(v):'—'},{l:'Devuelto',n:1,v:r=>r.devuelto,f:v=>v?nf(v):'—'},{l:'Por explicar',n:1,h:r=>r.entregado>0?`<b class="${r.dif>0?'neg':''}">${nf(r.dif)}</b>`:'—'},{l:'Semáforo',h:r=>luz(r.chk?.n||'nd',{ok:'En orden',am:'Atención',ro:'Al límite',al:'Se pasa',ba:'Pide de menos'}[r.chk?.n]||'Sin receta')},{l:'Estado',h:r=>pedTag(r.estado)},{k:'creadoPor',l:'Pidió'}];
 out.innerHTML=(D.length?`<h3>${ger?'Esperan su decisión':'Esperan al Gerente'}</h3><div class="cp-rec">${D.map(p=>pedCard(p,V,ger)).join('')}</div>`:'')+`<h3 style="margin-top:14px">Todos los pedidos</h3><p class="small mute">El pedido no mueve el inventario: el producto se descuenta cuando se registra la actividad. Así no se cuenta dos veces.</p>`+(L.length?tabla(cols,L,{click:1,foot:false,per:40}):'<div class="empty card">Todavía no hay pedidos. El administrador de la finca los crea con «+ Nuevo pedido».</div>');
 bindTabla(out,id=>verPedido(f,id,X),()=>{});out.querySelectorAll('[data-pd]').forEach(b=>b.onclick=()=>verPedido(f,b.dataset.pd,X));const n=$('#nuevo');if(n)n.onclick=()=>formPedido(f,X)}
const pedCard=(p,V,ger)=>`<div class="card"><div class="cp-h"><b>Lote ${esc(p.lote)} · ${esc(p.producto)}</b>${pedTag(p.estado)}</div><p class="small">Pide <b>${esc(nq(p.cant,p.unidad))}</b>${p.chk?.nec?`; la receta manda ${nf(p.chk.nec)}`:''}${V&&p.chk?.val?`. Cuesta ${money(p.chk.val)}`:''}.<br><span class="mute">${esc((p.chk?.por||[]).join(', '))}${p.nota?` · «${esc(p.nota)}»`:''}</span></p><button class="sm ${ger?'pri':'ghost'}" data-pd="${esc(p.id)}">${ger?'Revisar y decidir':'Ver'}</button></div>`;
function chkHTML(k,o,V,f){if(!k)return '';const ln=(t,v,n)=>`<div><span>${t}</span><b>${v}</b>${n?luz(n[0],n[1]):'<span></span>'}</div>`;
 return `<div class="cp-chk">${ln('Debe usarse según la receta',k.nec?esc(nq(k.nec,k.p.unidad)):'Sin receta',k.rD?[semDosis(k.rD),nf(k.rD*100,0)+' %']:0)}${ln('Hay en '+esc(FINCAS[f].bodega),esc(nq(k.hay,k.p.unidad)),k.hay<num(o.cant)?['ro','No alcanza']:['ok','Alcanza'])}${k.tope?ln('Usado y pedido, de lo máximo en la producción',`${nf(k.ya+k.camino+num(o.cant))} de ${esc(nq(k.tope,k.p.unidad))}`,[nivel(k.rT),nf(k.rT*100,0)+' %']):''}${V?ln('Costo del pedido',k.val?money(k.val):'Sin precio'):''}${k.l.pres?ln('El lote queda con',V?`${money(k.l.costo+k.val)} de ${money(k.l.pres)}`:'su techo en',[nivel(k.rV),nf(k.rV*100,0)+' %']):''}</div>`}
function formPedido(f,X){const {C,re,V}=X,n0=Object.fromEntries(LABDOS(f).map(t=>[CPL[t].n,t])),c=CAT(f);
 modal('Nuevo pedido · '+FINCAS[f].n,`<div class="fgrid"><label>¿Para qué día?<input id="d_f" type="date" value="${today()}"></label><label>Lote<select id="d_l"><option value=""></option>${opts(c.lotes)}</select></label><label>Labor<select id="d_t">${opts(Object.keys(n0))}</select></label><label class="w2">Producto<input id="d_p" list="d_pl" autocomplete="off" placeholder="Escriba o elija"><datalist id="d_pl">${opts(prodOp().map(p=>p.descripcion))}</datalist></label><label><span id="d_bl">Plantas por atender</span><input id="d_b" type="number" step="any" min="0" inputmode="decimal"></label><label>Cantidad (<span id="d_u">unidad</span>)<input id="d_c" type="number" step="any" min="0" inputmode="decimal"></label><label class="wf">Nota para el Gerente<input id="d_n" placeholder="Obligatoria si se pasa de la receta o del techo"></label></div><div id="d_k" style="margin-top:12px" aria-live="polite"></div>`,
 [{l:'Enviar pedido',c:f==='palma'?'pri':'pl',f:async()=>{const o=lee();if(!o.fecha||!o.lote){toast('Elija el día y el lote');return false}if(!o.codigo){toast('Elija un producto del inventario');return false}if(!(o.cant>0)){toast('Escriba la cantidad');return false}
  if(CFG.modo==='supabase')await Promise.all([DB.load('control_prod'),DB.load('movs')]).catch(e=>{if(!pasajero(e))console.error(e)});
  const k=revisaPedido(calcCP(f),o);if(!k){toast('Ese lote no está en la lista de lotes de la finca');return false}if(!k.directo&&!o.nota){toast('Escriba una nota para el Gerente: '+k.por.join(', '));$('#d_n').focus();return false}
  const chk={nec:r4(k.nec),rD:r4(k.rD),rT:r4(k.rT),rV:r4(k.rV),val:r2(k.val),n:k.n,por:k.por};if(await cpGuarda(null,{clase:'pedido',finca:f,...o,estado:k.directo?PED.ok:PED.dec,directo:k.directo,chk})===false)return false;toast(k.directo?'Pedido dentro del techo: pasa directo a bodega':'Pedido enviado al Gerente');re()}}]);
 const lee=()=>{const p=prodPorNombre($('#d_p').value);return {fecha:$('#d_f').value,lote:$('#d_l').value,labor:n0[$('#d_t').value],codigo:p?.codigo||'',producto:p?.descripcion||'',unidad:p?.unidad||'',base:num($('#d_b').value),cant:num($('#d_c').value),nota:$('#d_n').value.trim()}};
 let mano=false;const ver=e=>{const o=lee(),R=recetaDe(f,o.labor,o.codigo),por=R?.por||CPL[o.labor].b||'planta',l=C.L.find(x=>x.lote===o.lote);$('#d_u').textContent=o.unidad||'unidad';$('#d_bl').textContent={planta:'Plantas por atender',ha:'Hectáreas por atender',tanque:'Tanques',racimo:'Racimos por enfundar',flor:'Flores por polinizar',caja:'Cajas'}[por];
  if(['d_l','d_p','d_t'].includes(e?.target?.id)&&l){const b=por==='planta'?l.plantas:por==='ha'?l.has:'';if(b)$('#d_b').value=b}
  if(e?.target?.id==='d_c')mano=true;const o2=lee(),k=o2.lote&&o2.codigo?revisaPedido(C,o2):null;if(k&&!mano&&k.nec){$('#d_c').value=Math.ceil(k.nec*100-1e-6)/100}const o3=lee(),k3=k&&revisaPedido(C,o3);
  $('#d_k').innerHTML=k3?chkHTML(k3,o3,V,f)+(o3.cant?`<p class="small">${k3.directo?`${luz(k3.n,k3.n==='ok'?'Pasa directo a bodega':'Pasa directo, con aviso al Gerente')}`:`${luz('al','Lo decide el Gerente')} ${esc(k3.por.join(', '))}.`}</p>`:''):''};
 dlg.querySelectorAll('.db input,.db select').forEach(x=>x.addEventListener('input',ver));ver()}
function verPedido(f,id,X){const p=pedidosCP(f).find(x=>x.id===id);if(!p)return;const {re,V}=X,C=calcCP(f),k=[PED.dec,PED.ok].includes(p.estado)?revisaPedido(C,p):null,ger=ME.rol==='gerente',ent=cpEntrega(f),mio=p.creadoPor===ME.nombre,B=[];
 const nota=()=>$('#v_n')?.value.trim()||'';const hoy=today();const g=async(o,t)=>{if(await cpGuarda(id,o)===false)return false;toast(t);re()};
 if((mio||esAsis())&&p.estado===PED.dec)B.push({l:'Retirar pedido',c:'del',f:async()=>{await DB.del('control_prod',id);toast('Pedido retirado');re()}});
 if(ger&&p.estado===PED.dec)B.push({l:'Rechazar',c:'ghost',f:()=>nota()?g({estado:PED.no,decide:ME.nombre,decideEn:hoy,motivo:nota()},'Pedido rechazado'):(toast('Escriba por qué lo rechaza'),false)},{l:'Aprobar',c:'pri',f:()=>nota()?g({estado:PED.ok,decide:ME.nombre,decideEn:hoy,motivo:nota()},'Pedido aprobado'):(toast('Escriba por qué lo aprueba'),false)});
 if(ent&&p.estado===PED.ok)B.push({l:'Registrar entrega',c:'pri',f:()=>{const q=num($('#v_q').value),r=$('#v_r').value.trim();if(!(q>0)||!r){toast('Escriba cuánto entrega y a quién');return false}if(q>num(p.cant)*1.0001){toast(`No puede entregar más de lo aprobado (${nq(p.cant,p.unidad)})`);return false}return g({estado:PED.ent,entregado:q,recibe:r,entregadoEn:$('#v_f').value||hoy,entrega:ME.nombre},'Entrega registrada')}});
 if(p.estado===PED.ent&&(ent||mio)){if(cpPide(f)&&p.dif>0)B.push({l:'Registrar la labor',c:'ghost',f:()=>{const act=CAT(f).actividades.find(a=>laborDe(f,a)===p.labor)||'';setTimeout(()=>formAct(f,null,re,{lote:p.lote,sub:X.C.L.find(l=>l.lote===p.lote)?.sub,actividad:act,material:p.producto,medida:'Ninguno',cantMat:p.dif}));return true}});
  if(ent)B.push({l:'Guardar devolución y cerrar',c:'pri',f:()=>{const q=num($('#v_q').value),x=r4(num(p.entregado)-q-p.usado);if(q<0||q>num(p.entregado)){toast('Revise la cantidad devuelta');return false}if(x>0.0001&&!nota()){toast(`Quedan ${nq(x,p.unidad)} sin explicar: escriba qué pasó`);return false}return g({estado:PED.fin,devuelto:q,usadoCierre:p.usado,cierra:ME.nombre,cierraEn:hoy,explica:nota()},'Pedido cerrado')}})}
 const paso=(t,q)=>q?`<li>${t}</li>`:'';
 modal(`Pedido · lote ${p.lote}`,`<div class="cp-h"><div><b>${esc(p.producto)}</b><div class="small mute">${esc(CPL[p.labor]?.n||'')} · para el ${fdate(p.fecha)} · pidió ${esc(p.creadoPor||'')}</div></div>${pedTag(p.estado)}</div><p>Pide <b>${esc(nq(p.cant,p.unidad))}</b>${p.nota?` · «${esc(p.nota)}»`:''}</p>${k?chkHTML(k,p,V,f):''}${p.estado===PED.dec&&k?.por.length?`<p class="small neg">Necesita decisión porque ${esc(k.por.join(', '))}.</p>`:''}
 <ul class="small cp-pasos">${paso(p.directo?'Pasó directo: estaba dentro de la receta y del techo.':`${p.estado===PED.no?'Rechazó':'Aprobó'} ${esc(p.decide)} el ${fdate(p.decideEn)}: ${esc(p.motivo)}`,p.directo||p.decide)}${paso(`${esc(p.entrega)} entregó ${esc(nq(p.entregado,p.unidad))} a ${esc(p.recibe)} el ${fdate(p.entregadoEn)}.`,p.entregado)}${paso(`Usado en actividades: ${esc(nq(p.usado,p.unidad))}.`,p.entregado)}${paso(`Devuelto: ${esc(nq(p.devuelto,p.unidad))}. ${esc(p.explica||'')}`,p.estado===PED.fin)}${p.entregado>0?`<li class="${p.dif>0?'neg':''}">Por explicar: <b>${esc(nq(p.dif,p.unidad))}</b></li>`:''}</ul>
 ${ger&&p.estado===PED.dec?'<label>Motivo de su decisión<input id="v_n"></label>':''}${ent&&p.estado===PED.ok?`<div class="fgrid"><label>Cantidad que entrega<input id="v_q" type="number" step="any" min="0" value="${esc(p.cant)}"></label><label>Recibe<input id="v_r" list="v_rl" autocomplete="off"><datalist id="v_rl">${opts(CAT(f).trabajadores.filter(t=>!esTodo(t)))}</datalist></label><label>Fecha<input id="v_f" type="date" value="${hoy}"></label></div>`:''}${ent&&p.estado===PED.ent?`<div class="fgrid"><label>Devuelto a bodega (${esc(p.unidad)})<input id="v_q" type="number" step="any" min="0" value="0"></label><label class="w2">Si falta algo, ¿qué pasó?<input id="v_n"></label></div>`:''}`,B)}
/* ---- techo, plan y cierre ---- */
// Unidades que se pueden esperar de un lote: su ritmo real si ya lleva 14 días; si no, un racimo por planta al año.
function planSugerido(C,l){const f=C.f;if(l.u&&C.dias>=14&&C.P.estado!=='Cerrada')return Math.round(l.u/C.dias*C.total*(f==='palma'?10:1))/(f==='palma'?10:1);return f==='platano'&&l.plantas?Math.round(l.plantas/C.rxc*C.total/365):0}
function cpTecho(out,X){const {C,P,f,u,re}=X,w=cpFija()&&!CP.falta,cer=P.estado==='Cerrada',PS=producciones(f),wl=!cer&&(esAsis()||(ME.rol==='admin_platano'&&f==='platano')||ME.rol==='gerente');
 out.innerHTML=cpProd(X)+`<div class="cp-dos"><div class="card"><h3>Techo</h3><p class="cp-big">${num(P.techo)?money(P.techo):'Sin fijar'} <span class="small mute">por ${u.u}</span></p><p class="small mute">${num(P.techo)?(P.aceptado?`Aceptado por ${esc(P.aceptadoPor||'')} el ${fdate(P.aceptadoEn)}`:'<b>Propuesto: falta que el Gerente lo acepte.</b>')+(P.motivo?` · ${esc(P.motivo)}`:''):'Sin techo no hay semáforo de costos. El Gerente lo fija una vez y se puede corregir.'}</p>${w&&!cer?`<div class="row"><button class="${f==='palma'?'pri':'pl'}" id="t_ed">${num(P.techo)?'Cambiar techo y plan':'Fijar techo y plan'}</button>${ME.rol==='gerente'&&num(P.techo)&&!P.aceptado&&!P.virtual?'<button class="ghost" id="t_ok">Aceptar</button>':''}${!P.virtual&&num(P.techo)?'<button class="ghost" id="t_ci">Cerrar producción</button>':''}</div>`:''}
  ${(P.hist||[]).length?`<details class="tv"><summary>Cambios del techo</summary><ul class="small">${P.hist.slice().reverse().map(h=>`<li>${fdate(h.en)}: ${money(h.de)} a ${money(h.a)}, ${esc(h.por)}. ${esc(h.motivo||'')}</li>`).join('')}</ul></details>`:''}</div>
 <div class="card"><h3>Producciones anteriores</h3>${PS.some(p=>p.estado==='Cerrada')?tabla([{k:'nombre',l:'Producción'},{l:'Techo',n:1,v:p=>p.techo,f:money},{l:'Costó por '+u.u,n:1,v:p=>p.foto?.cu,f:money},{l:'Resultado',h:p=>luz(p.foto?.cu<=num(p.techo)*1.0005?'ok':'al',p.foto?.cu<=num(p.techo)*1.0005?'Cerrada en orden':'Pasó el techo')}],PS.filter(p=>p.estado==='Cerrada'),{foot:false,stack:false}):'<p class="mute small">Al cerrar una producción, su costo real queda guardado aquí y se propone como techo de la siguiente.</p>'}</div></div>
 <h3 style="margin-top:16px">Plantas, hectáreas y plan por lote</h3>${tabla([{l:'Lote',v:l=>l.lote},{l:'Plantas',n:1,s:1,v:l=>l.plantas,f:v=>v?nf(v,0):'Falta'},{l:'Hectáreas',n:1,s:1,v:l=>l.has,f:v=>v?nf(v,4):'Falta'},{l:u.us[0].toUpperCase()+u.us.slice(1)+' planificadas',n:1,s:1,v:l=>l.plan,f:v=>v?nf(v,u.d):'—'},{l:'Presupuesto',n:1,s:1,v:l=>l.pres,f:v=>v?money(v):'—'}],C.L,{click:wl&&ME.rol!=='gerente',stack:false})}<p class="small mute">Las siembras y eliminaciones que se registran en Actividades suman o restan solas.${wl&&ME.rol!=='gerente'?' Toque un lote para corregir sus plantas y hectáreas.':''}</p>`;
 if(wl&&ME.rol!=='gerente')bindTabla(out,()=>{},()=>{});out.querySelectorAll('tr.clk').forEach((tr,i)=>tr.onclick=()=>{const l=C.L[i],ds=[{k:'plantas',l:'N° plantas',t:'num'},{k:'has',l:'Hectáreas',t:'num'}];modal('Lote '+l.lote,`<p class="note">Escriba lo que hay hoy en el lote. Las siembras y eliminaciones que se registren después se sumarán a este dato.</p><div class="fgrid">${ds.map(x=>F(x,l[x.k]||'')).join('')}</div>`,[{l:'Guardar',c:'pri',f:async()=>{await DB.upd('lotes',l.id,leer(dlg,ds));toast('Lote actualizado');re()}}])});
 const a=$('#t_ed');if(a)a.onclick=()=>formTecho(X);const b=$('#t_ok');if(b)b.onclick=async()=>{b.disabled=true;try{if(await cpGuarda(P.id,{aceptado:true,aceptadoPor:ME.nombre,aceptadoEn:today()})!==false){toast('Techo aceptado');re()}}catch(e){b.disabled=false;toast(e.red?'Sin internet: no se guardó':'No se pudo guardar')}};const c=$('#t_ci');if(c)c.onclick=()=>cierraProd(X)}
function formTecho(X){const {C,P,f,u,re}=X,ant=producciones(f).find(p=>p.estado==='Cerrada'),sug=num(P.techo)||(ant?Math.min(...[num(ant.foto?.cu),num(ant.techo)].filter(Boolean)):0),L=C.L;
 modal('Techo y plan · '+FINCAS[f].n,`<div class="fgrid"><label>Nombre<input id="k_n" value="${esc(P.nombre)}"></label><label>Desde<input id="k_d" type="date" value="${esc(P.desde)}"></label><label>Hasta<input id="k_h" type="date" value="${esc(P.hasta)}"></label><label>Techo ($ por ${u.u})<input id="k_t" type="number" step="any" min="0" inputmode="decimal" value="${esc(sug?r2(sug):'')}"></label><label class="w2">Motivo<input id="k_m" placeholder="ej. mismo costo de la producción anterior"></label></div>
 ${ant?`<p class="small mute">La producción anterior costó ${money(ant.foto?.cu)} por ${u.u} con un techo de ${money(ant.techo)}. Se propone el menor de los dos, para que un exceso no se vuelva normal.</p>`:C.F.cu?`<p class="small mute">Como referencia: con lo registrado hasta hoy, cada ${u.u} va en ${money(C.F.cu)}. Es un costo parcial.</p>`:''}${C.venta?`<p class="small mute">Precio de venta promedio: ${money(C.venta)}. El techo debe quedar por debajo.</p>`:''}
 <h3>${u.us[0].toUpperCase()+u.us.slice(1)} planificadas por lote</h3><p class="small mute">El presupuesto de cada lote es el techo por estas ${u.us}. Lo que aparece en gris es una sugerencia; corríjalo con lo que usted espera.</p><div class="fgrid cp-pl">${L.map(l=>{const s=planSugerido(C,l);return `<label>Lote ${esc(l.lote)}<input data-pl="${esc(l.lote)}" type="number" step="any" min="0" inputmode="decimal" value="${esc(l.plan||'')}" placeholder="${s||''}"></label>`}).join('')}</div><button type="button" class="sm ghost" id="k_s" style="margin-top:8px">Usar las sugerencias</button>
 <details class="tv" style="margin-top:14px"><summary>Reparto del techo por grupo, colores${f==='platano'?', sacos y gavetas':''}</summary><p class="small mute">Reparto de partida: cámbielo con lo que gastó la última producción. Debe sumar 100 %.</p><div class="fgrid">${CPG.map(([g,n])=>`<label>${esc(n)} (%)<input data-rp="${g}" type="number" step="any" min="0" value="${esc(num(C.rep[g]))}"></label>`).join('')}</div><p class="small" id="k_r"></p><div class="fgrid"><label>Amarillo desde (%)<input id="k_a" type="number" value="${C.umb.am}"></label><label>Rojo desde (%)<input id="k_o" type="number" value="${C.umb.ro}"></label>${f==='platano'?`<label>Un saco equivale a (cajas)<input id="k_es" type="number" step="any" min="0" value="${esc(P.eqSaco||'')}"></label><label>Una gaveta equivale a (cajas)<input id="k_eg" type="number" step="any" min="0" value="${esc(P.eqGav||'')}"></label>`:''}</div></details>`,
 [{l:ME.rol==='gerente'?'Guardar y aceptar':'Guardar como propuesta',c:f==='palma'?'pri':'pl',f:async()=>{const t=num($('#k_t').value),d=$('#k_d').value,h=$('#k_h').value,mo=$('#k_m').value.trim(),am=num($('#k_a').value),ro=num($('#k_o').value);
  if(!(t>0)){toast('Escriba el techo');return false}if(!d||!h||h<=d){toast('Revise las fechas');return false}if(producciones(f).some(p=>p.id!==P.id&&p.desde<=h&&p.hasta>=d)){toast('Esas fechas se cruzan con otra producción');return false}
  const rep=Object.fromEntries($$('[data-rp]').map(x=>[x.dataset.rp,num(x.value)])),sm=sum(Object.values(rep),x=>x);if(Math.abs(sm-100)>.5){toast(`El reparto suma ${nf(sm)} %: debe sumar 100 %`);return false}if(!(am>0&&am<ro&&ro<=100)){toast('El amarillo debe empezar antes que el rojo');return false}
  const plan=Object.fromEntries($$('[data-pl]').map(x=>[x.dataset.pl,num(x.value)]).filter(x=>x[1]));if(!Object.keys(plan).length){toast(`Escriba las ${u.us} planificadas de al menos un lote`);return false}
  const de=num(P.techo),camb=de&&Math.abs(de-t)>.0001;if(camb&&!mo){toast('Escriba por qué cambia el techo');return false}const ger=ME.rol==='gerente',base={clase:'produccion',finca:f,nombre:$('#k_n').value.trim()||P.nombre,desde:d,hasta:h,techo:t,plan,rep,umb:{am,ro},motivo:mo||(camb?'':P.motivo||''),estado:'Abierta',eqSaco:num($('#k_es')?.value),eqGav:num($('#k_eg')?.value),aceptado:ger,aceptadoPor:ger?ME.nombre:'',aceptadoEn:ger?today():'',hist:[...(P.hist||[]),...(camb?[{en:today(),por:ME.nombre,de,a:t,motivo:mo}]:[])]};
  if(await cpGuarda(P.virtual?null:P.id,base)===false)return false;toast(ger?'Techo guardado':'Propuesta guardada: falta que el Gerente la acepte');re()}}]);
 const suma=()=>{const s=sum($$('[data-rp]'),x=>x.value);$('#k_r').textContent=`Suma: ${nf(s)} %`;$('#k_r').className='small '+(Math.abs(s-100)>.5?'neg':'')};$$('[data-rp]').forEach(x=>x.oninput=suma);suma();$('#k_s').onclick=()=>$$('[data-pl]').forEach(x=>{if(!x.value&&x.placeholder)x.value=x.placeholder})}
function cierraProd(X){const {C,P,f,u,re}=X,F=C.F;const temprano=today()<P.hasta;
 modal('Cerrar '+P.nombre,`<p>${nf(F.u,u.d)} ${u.us}, ${money(F.costo)} gastados. Cada ${u.u} costó <b>${F.cu==null?'—':money(F.cu)}</b> con un techo de <b>${money(P.techo)}</b>.</p>${temprano?`<p class="note">Esta producción termina el ${fdate(P.hasta)}. Si la cierra hoy, la nueva empieza mañana.</p>`:''}${faltaHTML(X)}<p class="small mute">Al cerrar se guarda la foto con el costo por lote y por grupo. Los registros no se borran ni cambian.</p>`,[{l:'Cancelar',c:'ghost',f:()=>{}},{l:'Cerrar producción',c:'pri',f:async()=>{if(!F.u){toast('Todavía no hay producción registrada');return false}
  const ct=sum(CPG,([g])=>F.gt[g]),rep={};let r=100;CPG.slice().reverse().forEach(([g])=>{if(g==='personal')rep[g]=Math.round(r*10)/10;else{rep[g]=ct?Math.round(num(F.gt[g])/ct*1000)/10:0;r-=rep[g]}});
  if(await cpGuarda(P.id,{estado:'Cerrada',hasta:temprano?today():P.hasta,foto:{cu:r4(F.cu),u:r4(F.u),costo:r2(F.costo),venta:r4(C.venta),rep,grupos:F.gt,lotes:C.L.filter(l=>l.costo||l.u).map(l=>({lote:l.lote,u:r4(l.u),costo:r2(l.costo),cu:l.cu==null?null:r4(l.cu),plantas:l.plantas,has:l.has})),por:ME.nombre,en:today()}})===false)return false;X.v.pid='';toast('Producción cerrada');re()}}])}
/* ---- casillas por labor dentro del ingreso de actividades ---- */
function labForm(f,r,id,filas){const box=$('#lab');if(!box)return {leer:()=>undefined,pinta(){}};const gid=r?.lab?.gid||uid();let tipo='',C=null,toco=false;const val={...(r?.lab||{})};
 const tipoDe=()=>laborDe(f,$('[name=actividad]')?.value)||laborDe(f,$('[name=t_actividad]')?.value);
 const guarda=()=>box.querySelectorAll('[data-lb]').forEach(x=>val[x.dataset.lb]=x.type==='checkbox'?x.checked:x.value);
 const leer=()=>{if(!tipo||box.hidden)return undefined;guarda();const o={gid,tipo};let hay=false;CPL[tipo].c.forEach(([k,,op])=>{if(op){o[k]=val[k]||op[0];return}const n=num(val[k]);if(n>0){o[k]=n;hay=true}});if(val.fin){o.fin=true;hay=true}if(String(val.motivo||'').trim()){o.motivo=String(val.motivo).trim();hay=true}return hay?o:r?.lab&&toco?null:undefined};
 const info=()=>{const e=$('#labi');if(!e)return;const lote=$('[name=lote]').value,fecha=$('[name=fecha]').value,F_=filas().map(x=>({...x,actividad:x.actividad||(esTodo(x.trabajador)?$('[name=t_actividad]')?.value:'')})),L=leer()||{},m=new Map();let h='',alza=false;
  const otras=S.actividades.filter(a=>a.id!==id&&a.finca===f&&a.fecha===fecha&&(a.lote||'')===lote&&laborDe(f,a.actividad)===tipo&&!F_.some(x=>normA(x.trabajador)===normA(a.trabajador)&&normA(x.actividad)===normA(a.actividad))); // lo que ya se registró ese día en la misma labor
  [...F_.filter(x=>laborDe(f,x.actividad)===tipo),...otras].forEach(a=>{const c=a.id?consCP(f,a):consumosDe(a,r).out;(['embarque','cosecha'].includes(tipo)?c.filter(x=>!/^cinta/i.test(x.material||'')):c).forEach(x=>m.set(x.codigo,num(m.get(x.codigo))+x.cant))});
  const t=terreno(f).find(x=>x.lote===lote),P=polvoAna(),rac=sum(F_.filter(x=>/enfund/i.test(x.actividad)),a=>racimosDe(a)),base={planta:num(L.plantas),ha:num(L.has),tanque:num(L.tanques),flor:P?sum(Object.values(P.flw),x=>x):$('[name=rend]').value==='Flores'?num($('[name=cant]').value):0,racimo:tipo==='enfunde'?rac:0,caja:['cj_exp','cj_seg','cj_jg','cj_jp'].reduce((s,k)=>s+num(L[k]),0)};
  if(t&&CPL[tipo].c.some(c=>c[0]==='plantas')&&tipo!=='siembra'&&base.planta&&t.plantas&&base.planta>t.plantas*1.02)h+=`<p class="neg">El lote ${esc(lote)} tiene ${nf(t.plantas,0)} plantas: revise el número.</p>`;
  if(t&&tipo==='maleza'&&base.ha&&t.has&&base.ha>t.has*1.02)h+=`<p class="neg">El lote ${esc(lote)} tiene ${nf(t.has)} hectáreas: revise el número.</p>`;
  if(tipo==='siembra'&&L.plantas&&L.has)h+=`<p>${nf(L.plantas/L.has,0)} plantas por hectárea.</p>`;
  if(tipo==='enfunde'&&rac&&fecha)h+=`<p>${nf(rac,0)} racimos: unas <b>${nf(rac/CP.rxc,0)} cajas</b> hacia el ${fdate(fCosecha({fecha}))}.</p>`;
  m.forEach((q,cod)=>{const p=prodCod(cod),R=recetaDe(f,tipo,cod),por=R?.por||CPL[tipo].b||'planta',b=base[por],k=baseDe(p);if(!b){if(R)h+=`<p class="mute">Escriba ${por==='ha'?'las hectáreas':por==='planta'?'las plantas':'los '+CPB[por][1]} para comparar ${esc(p?.descripcion)} con su receta.</p>`;return}
   const d=q*k.f/b;if(!R){h+=`<p>${esc(p?.descripcion)}: <b>${nf(d,2)} ${esc(unidadDosis(p,por))}</b>. Sin receta para comparar.</p>`;return}const n=semDosis(d/num(R.dosis));if(n==='al'||n==='ba')alza=true;
   h+=`<p>${luz(n,DSN[n])} ${esc(p?.descripcion)}: <b>${nf(d,2)}</b> de ${nf(R.dosis,2)} ${esc(unidadDosis(p,por))}. Debían usarse ${esc(nq(num(R.dosis)*b/k.f,p?.unidad||''))}.</p>`});
  if(!C&&lote)C=calcCP(f);const l=lote&&C?.L.find(x=>x.lote===lote);if(l?.pres&&l.n!=='ok'&&l.n!=='nd'){h+=`<p>${luz(l.n)} Lote ${esc(lote)}${cpVe()?(l.firme&&l.rp>=num(l.r)?`: cada ${cpU(f).u} va a terminar en ${money(l.proy)}; el techo es ${money(C.P.techo)}`:`: lleva ${money(l.costo)} de ${money(l.pres)}`):''}.</p>`;if(l.n==='al')alza=true}
  e.innerHTML=h;const w=$('#labm');if(w)w.hidden=!alza&&!String(val.motivo||'').trim()};
 const pinta=()=>{const t=tipoDe();if(t!==tipo){if(tipo)guarda();tipo=t;box.hidden=!t;if(t){const L=CPL[t],sg=L.c.some(c=>c[0]==='has'||c[0]==='plantas'),con=!['embarque','cosecha','enfunde','polin'].includes(t);
   box.innerHTML=`<h3>Datos de la labor · ${esc(L.n)}</h3>${L.c.length?`<p class="small mute" style="margin:0 0 8px">${id?'Valen para toda la labor de ese día en el lote.':'Escríbalos una sola vez, aunque marque varios trabajadores.'}${t==='embarque'?' Si prefiere, siga anotando las cajas en la casilla 2; no escriba lo mismo en los dos lados.':''}</p>`:''}<div class="fgrid">${L.c.map(([k,n,op])=>op?`<label>${esc(n)}<select data-lb="${k}">${opts(op,val[k])}</select></label>`:`<label>${esc(n)}<input data-lb="${k}" type="number" step="any" min="0" inputmode="decimal" value="${esc(val[k]||'')}"></label>`).join('')}</div>${sg?'<button type="button" class="sm ghost" id="labt" style="margin-top:8px" hidden>Todo el lote</button>':''}${con?`<label class="labf"><input type="checkbox" data-lb="fin" ${val.fin?'checked':''}> Con esto se terminó el lote</label>`:''}<div id="labi" aria-live="polite"></div><label id="labm" hidden>¿Por qué? (lo verá el Gerente)<input data-lb="motivo" value="${esc(val.motivo||'')}" placeholder="No impide guardar"></label>`;
   box.querySelectorAll('[data-lb]').forEach(x=>x.addEventListener('input',()=>{toco=true}));const b=$('#labt');if(b)b.onclick=()=>{const x=terreno(f).find(y=>y.lote===$('[name=lote]').value);if(!x)return;[['plantas',x.plantas],['has',x.has]].forEach(([k,v])=>{const e=box.querySelector(`[data-lb="${k}"]`);if(e&&v)e.value=v});toco=true;info()}}}
  if(!tipo)return;const b=$('#labt');if(b){const x=terreno(f).find(y=>y.lote===$('[name=lote]').value);b.hidden=tipo==='siembra'||tipo==='elim'||!x||!(CPL[tipo].c.some(c=>c[0]==='plantas')?x.plantas:x.has);if(!b.hidden)b.textContent=`Todo el lote ${x.lote}`}info()};
 return {leer,pinta,tipo:()=>tipo}}
// En los paneles los avisos van juntos: uno por pedidos, uno por lotes y uno por dosis y precios de cada finca
function avisosPanel(f){const L=avisosCP(f),N=FINCAS[f].n,l=L.filter(a=>a.tab==='lot'&&a.lote),d=L.filter(a=>a.tab==='dos'&&a.n>1),al=l.filter(a=>a.n===3),o=L.filter(a=>a.tab==='ped');
 if(l.length)o.push({n:al.length?3:2,t:al.length?`${N}: ${plural(al.length,'lote pasó','lotes pasaron')} el techo`:`${N}: ${plural(l.length,'lote cerca','lotes cerca')} del techo`,d:`Lote ${(al.length?al:l).map(a=>a.lote).join(', ')}. Vea «Techo y control de costos»`});
 if(d.length)o.push({n:2,t:`${N}: ${plural(d.length,'aviso','avisos')} de dosis o precios`,d:d.slice(0,2).map(a=>a.t).join(' · ')});return o}
// Resumen de las dos fincas para el panel del Gerente
function cpMini(){try{return `<div class="cp-lotes" style="margin-top:12px">${Object.keys(FINCAS).map(f=>{const C=calcCP(f),F=C.F,u=cpU(f);return `<a class="card cp-lt pan-in l-${F.n}" href="#${f}-ctrl"><span class="cp-h"><b>${FINCAS[f].n} · costo por ${u.u}</b>${luz(F.n)}</span><span class="cp-v"><b>${F.cu==null?'—':money(F.cu)}</b><span class="small mute">${num(C.P.techo)?'techo '+money(C.P.techo):'falta fijar el techo'}</span></span>${F.pres?regla(marcaCP(F,false,num(C.P.techo)),F.n,1):''}</a>`}).join('')}</div>`}catch(e){console.error(e);return ''}}

/* ============ PROYECCIONES DE PLÁTANO ============
   Costo del primer ciclo de una siembra (preparación hasta la primera cosecha) contra el techo por rubro.
   Los criterios (presupuesto, dosis y cronograma) y los datos de cada lote viven en control_prod, clases «criterio» y «proyeccion»
   (sql/11_proyecciones.sql). Lo gastado sale de Actividades, Matriz de costos y bodega con el mismo cálculo de «Techo y control»:
   esta pantalla solo lee esos registros, nunca los cambia. */
ICO.proyecciones='<path d="M3 3v18h18"/><path d="M7 14l4-4 3 2 6-7"/><path d="M16 5h4v4"/>';
const PY={tab:'sem',lote:'',ver:'t',sp:'',sh:''};
const pyCrit=()=>(S.control_prod||[]).find(x=>x.clase==='criterio'&&x.finca==='platano');
const pyEdita=()=>cpFija()&&!CP.falta;
const pyCfg=l=>cpFilas('platano','proyeccion').find(x=>x.lote===l);
const pyLotes=()=>(S.lotes||[]).filter(l=>l.finca==='platano'&&(/2026$/.test(l.lote)||pyCfg(l.lote))).map(l=>l.lote).sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
const esColin=a=>/seleccion de semilla|limpieza de semilla/.test(sinTilde(a.actividad))||/colin/.test(sinTilde(a.obs));
// A qué rubro del presupuesto va cada gasto. La maleza antes de sembrar es limpieza del terreno.
function pyRubro(x,siembra){const a=x.actId&&S.actividades.find(y=>y.id===x.actId),c=x.costoId&&S.costos.find(y=>y.id===x.costoId),t=sinTilde(a?a.actividad:c?[c.actPrincipal||c.etapa,c.detalle].join(' '):x.det);
 if(a&&/colin/.test(sinTilde(a.obs)))return 2;
 if(/fertilizacion de base/.test(t))return 4;if(/limpieza de terreno|preparacion del suelo|drenaj/.test(t))return 1;
 if(/trazado|ahoyado|hoyo|limpieza de semilla|siembra de semilla|baliz/.test(t))return 3;if(/semilla|cormo|colin/.test(t))return 2;
 if(/fertiliz|enmienda|abono/.test(t))return 4;
 if(/maleza/.test(t)&&(!siembra||x.fecha<siembra))return 1;if(/maleza|sigatoka|insect|fumiga|picudo|nemat|corona/.test(t))return 5;
 if(/apuntal|aporque|deshij|deshoj|cuje|deschante|eliminacion|enfund|deschive|corbatin|otras labores/.test(t))return 6;
 if(/cosecha|corte|embarque|traslado|destalle|recepcion|seleccion|lavado|empaque|despacho|visita/.test(t))return 7;
 return {fert:4,fito:5,enfunde:6,personal:6}[x.g]||7}
// Techo y meta de una superficie: cada rubro crece por planta o por hectárea, según su base.
function pyTecho(K,plantas,has){const f=r=>r.b==='ha'?has/num(K.ref.has):plantas/num(K.ref.plantas),R=K.rubros.map(r=>({...r,meta:num(r.meta)*f(r),techo:num(r.techo)*f(r)}));
 const sT=sum(K.rubros,r=>r.techo),sM=sum(K.rubros,r=>r.meta),tr=sum(R,r=>r.techo);
 return {R,suma:tr,techo:sT?tr*num(K.ref.techo)/sT:0,meta:sM?sum(R,r=>r.meta)*num(K.ref.meta)/sM:0}} // el total impreso manda sobre la suma de rubros
const pyDens=K=>num(K.ref.plantas)/num(K.ref.has);
const pyCajas=(K,plantas,rxc)=>plantas*num(K.aprov)/100/(num(K.rxc)||rxc);
// Parte del presupuesto de un rubro que ya debía estar gastada en la semana w: partes iguales entre las veces que marca el cronograma.
function pyAvance(K,r,w){const M=K.crono.filter(c=>c.r===r).flatMap(c=>c.s);return M.length?M.filter(s=>s<=w).length/M.length:0}
const pySem=s=>s?(today()<s?0:Math.floor(diasEntre(s,today())/7)+1):null;
const pyFecha=(s,w)=>sumaDias(s,(w-1)*7);
function pyBase(){return calcCP('platano',{virtual:true,finca:'platano',desde:XL_INICIO,hasta:'2099-12-31',techo:0,plan:{},rep:CPREP.platano,estado:'Abierta'})}
function pyCalc(K,C,lote){const g=pyCfg(lote)||{},l=C.L.find(x=>x.lote===lote)||{items:[]},siembra=g.siembra||l.siembra||'';let plantas=Math.max(num(g.plantas),num(l.plantas)),has=Math.max(num(g.has),num(l.has)),est='';
 if(plantas&&!has){has=plantas/pyDens(K);est='hectáreas'}else if(has&&!plantas){plantas=Math.round(has*pyDens(K));est='plantas'}
 const sumar=new Set(g.sumar||[]),items=[...l.items.filter(x=>(x.fecha||'')>=(g.desde||XL_INICIO)),...C.F.items.filter(x=>x.actId&&sumar.has(x.actId)&&x.lote!==lote).map(x=>({...x,de:x.lote}))].map(x=>({...x,r:pyRubro(x,siembra)}));
 const T=pyTecho(K,plantas,has),w=pySem(siembra),U={...CP.umb,...(K.umb||{})},hay=plantas>0;
 const R=T.R.map(r=>{const s=sum(items.filter(x=>x.r===r.n),x=>x.total),av=w==null?0:pyAvance(K,r.n,w-1),listo=w!=null&&pyAvance(K,r.n,w-5)>=1; // un rubro se da por terminado 4 semanas después de su última labor: los pagos se registran tarde
  const fin=!hay?null:listo?s:s>r.techo*av*1.1&&av>.1?Math.max(r.techo,s+r.techo*(1-av)):Math.max(r.techo,s);return {...r,s,av,listo,fin,q:r.techo-s,k:hay?s/r.techo:null,nv:hay?nivel(s/r.techo,U):'nd'}});
 const s=sum(R,r=>r.s),fin=hay?s+sum(R,r=>r.fin-r.s)*(T.suma?T.techo/T.suma:1):null,cajas=pyCajas(K,plantas,C.rxc),k=hay?s/T.techo:null,rubMal=R.filter(r=>r.nv==='al');
 return {lote,g,siembra,plantas,has,est,w,items,R,T,s,fin,cajas,k,hay,nv:!hay?'nd':peor(nivel(k,U),rubMal.length?'ro':'ok'),rubMal,U}}
/* ---- colines: cuántos van, cuántos faltan y cuántos se guardan para resiembra ---- */
const pyResi=K=>K.resi===undefined||K.resi===''?10:num(K.resi); // % de resiembra sobre los colines del lote
const pyDia=a=>a.fecha+'|'+a.lote;
// Colines de un día: el total de «Todo el personal» si existe; si todas las filas dicen lo mismo es el total repetido por trabajador; si no, se suman.
function pyColDia(k){const R=S.actividades.filter(a=>a.finca==='platano'&&pyDia(a)===k&&a.rend==='Colines'&&num(a.cant)>0),T=R.filter(a=>esTodo(a.trabajador)),V=R.map(a=>num(a.cant));
 if(T.length)return {n:sum(T,a=>a.cant)};if(!V.length)return {n:0};const rep=V.length>1&&V.every(v=>v===V[0]);return {n:rep?V[0]:sum(V,v=>v),rep:rep?V:null}}
function pyCuenta(K,X){const g=X.g,sm=new Set(g.sumar||[]),ks=uniq(S.actividades.filter(a=>a.finca==='platano'&&(sm.has(a.id)||(a.lote===X.lote&&a.rend==='Colines'&&num(a.cant)>0&&a.fecha>=(g.desde||XL_INICIO)))).map(pyDia)).sort();
 const D=ks.map(k=>{const c=pyColDia(k),m=g.colines?.[k];return {k,fecha:k.split('|')[0],de:k.split('|')[1],n:m!=null?num(m):c.n,rep:m==null&&c.rep}}).filter(d=>d.n);
 const van=sum(D,d=>d.n),meta=X.plantas,resi=Math.ceil(meta*pyResi(K)/100-1e-9);return {D,van,meta,resi,total:meta+resi,falta:Math.max(0,meta-van),faltaT:Math.max(0,meta+resi-van),ha:X.has?van/X.has:0,metaHa:X.has?meta/X.has:0}}
function pyColinesHTML(Z){const {K,X}=Z,c=pyCuenta(K,X),n=v=>nf(v,0),pc=c.meta?c.van/c.meta*100:0,rep=c.D.filter(d=>d.rep);
 return `<div class="card" style="margin-top:14px"><div class="cp-h"><h3 style="margin:0">Colines del lote ${esc(X.lote)}</h3>${pyEdita()?'<button class="sm ghost noprint" data-pyc>Corregir colines</button>':''}</div>
 <div class="cp-n py-n" style="margin-top:10px">${pyNum('Van',n(c.van),X.hay?`${nf(pc,0)} % de lo estipulado`:'')}${pyNum('Faltan',X.hay?n(c.falta):'—',X.hay?`para llegar a ${n(c.meta)}`:'')}${pyNum('Van por hectárea',X.hay?n(c.ha):'—',X.hay?`de ${n(c.metaHa)} estipulados`:'')}${pyNum(`Para resiembra (${nf(pyResi(K))} %)`,X.hay?n(c.resi):'—')}${pyNum('Faltan con resiembra',X.hay?n(c.faltaT):'—',X.hay?`para llegar a ${n(c.total)}`:'')}</div>
 ${X.hay?`<div class="py-av" role="img" aria-label="${nf(pc,0)} % de los colines"><i style="width:${Math.min(100,pc)}%"></i></div>`:''}
 ${c.D.length?tabla([{l:'Fecha',v:d=>d.fecha,f:fdate},{l:'Sacados del lote',v:d=>d.de},{l:'Colines',n:1,s:1,v:d=>d.n,f:n},{l:'Van sumando',n:1,v:d=>sum(c.D.filter(x=>x.k<=d.k),x=>x.n),f:n}],c.D,{stack:false}):'<p class="small mute">Todavía no hay colines contados. En Actividades, escriba la cantidad con rendimiento «Colines».</p>'}
 ${rep.length?`<p class="note" style="margin-top:10px">${rep.map((d,i)=>`${i?'el':'El'} ${fdate(d.fecha)} hay ${d.rep.length} registros de ${n(d.rep[0])} colines cada uno`).join('; ')}. Se contaron una sola vez, como total del día. Si cada trabajador sacó esa cantidad, corríjalo; si está bien, guárdelo igual en «Corregir colines» y este aviso se quita.</p>`:''}</div>`}
/* ---- pantalla ---- */
const pyDiv=(v,X,ver)=>{const d=ver==='p'?X.plantas:ver==='h'?X.has:1;return d?(ver==='p'?precio4(v/d):money(v/d)):'—'};
const PYV=[['t','Total del lote'],['p','Por planta'],['h','Por hectárea']];
const pyNum=(t,v,x='')=>`<div><span class="small mute">${t}</span><b>${v}</b>${x?`<span class="small mute">${x}</span>`:''}</div>`;
function vProy(m){GFX=[];ORIG=[];const re=()=>vProy(m),K=pyCrit(),L=pyLotes();
 const head=`<div class="head"><div><span class="tag t-platano"><span class="dot dy"></span>Finca Plátano · Quinindé</span><h1>Proyecciones</h1><p class="mute" style="margin:0">Costo de una siembra nueva hasta su primera cosecha, contra el techo de cada rubro.</p></div><div class="row noprint">${K?'<button class="ghost" id="pdf">Descargar PDF</button>':''}</div></div>`;
 if(!K||!L.length){m.innerHTML=head+`<div class="empty card">${K?'No hay lotes 2026 en la lista de lotes de Plátano.':'Falta activar los criterios de Proyecciones en la base de datos.'}</div>`;return}
 if(!L.includes(PY.lote))PY.lote=L[0];const C=pyBase(),X=pyCalc(K,C,PY.lote),porLote=['sem','cro','fer'].includes(PY.tab);
 m.innerHTML=head+tabs([['sem','Techo y semáforo'],['cro','Semana por semana'],['fer','Fertilización'],['nue','Siembras nuevas'],['cri','Criterios']],PY.tab)+(porLote?`<div class="cp-bar noprint"><div class="row"><label class="row" style="gap:8px;margin:0">Lote<select id="pyl">${opts(L,PY.lote)}</select></label>${pyEdita()?'<button class="ghost sm" id="pyd">Datos del lote</button>':''}</div>${PY.tab==='sem'?segm('ver',PYV,PY.ver):''}</div>`:'')+'<div id="est"></div>';
 const out=$('#est'),Z={K,C,X,L,re};({sem:pySemaforo,cro:pyCrono,fer:pyFert,nue:pyNuevas,cri:pyCriterios})[PY.tab](out,Z);
 bindTabs(m,t=>{PY.tab=t;re();window.scrollTo(0,0)});bindSeg(m,'ver',x=>{PY.ver=x;re()});const s=$('#pyl');if(s)s.onchange=()=>{PY.lote=s.value;re()};
 m.querySelectorAll('#pyd,[data-pyd]').forEach(b=>b.onclick=()=>pyDatos(Z));m.querySelectorAll('[data-pyc]').forEach(b=>b.onclick=()=>pyColin(Z));pintaGraficos(out);
 $('#pdf').onclick=()=>{const nom=$('#main .tabs button.on')?.textContent||'';pdfAbre({finca:'platano',titulo:'Proyecciones',base:null,arma:()=>{TODO_PG=true;try{re();return tablasDe($('#est'))}finally{TODO_PG=false;re()}},lineas:[nom+(porLote?` · Lote ${PY.lote}`:''),...(porLote&&X.hay?[`Gastado ${money(X.s)} · Techo ${money(X.T.techo)} · ${nf(X.plantas,0)} plantas · ${nf(X.has)} ha`]:[])]})}}
function pyAvisos(Z){const {X}=Z,A=[];const btn=t=>pyEdita()?` <button class="sm ghost" data-pyd>${t}</button>`:'';
 if(!X.hay)A.push(`<p class="note"><b>Faltan las plantas y las hectáreas del lote ${esc(X.lote)}.</b> Sin ese dato se ve lo gastado, pero no el techo ni el semáforo.${btn('Escribir')}</p>`);
 else if(!X.siembra)A.push(`<p class="note"><b>Falta la fecha de siembra del lote ${esc(X.lote)}.</b> Con ella se ponen fechas al cronograma.${btn('Escribir')}</p>`);
 const P=pyColines(Z.C),t=sum(P,a=>a.total);if(P.length)A.push(`<p class="note"><b>${money(t)} en sacar, limpiar y cargar colín</b> están registrados en ${uniq(P.map(a=>a.lote)).sort().map(l=>'el lote '+esc(l)).join(' y ')}. Si ese colín fue la semilla de un lote nuevo, su costo es de esa siembra.${pyEdita()?` <button class="sm ghost" data-pyc>Revisar y sumar al lote ${esc(X.lote)}</button>`:''}</p>`);
 return A.join('')}
function pySemaforo(out,Z){const {K,X}=Z,v=PY.ver,$v=x=>pyDiv(x,X,v),sT=sum(K.rubros,r=>r.techo);
 const filas=[...X.R,{tot:1,r:'Total',meta:X.T.meta,techo:X.T.techo,s:X.s,q:X.T.techo-X.s,k:X.k,nv:X.hay?nivel(X.k,X.U):'nd'}];
 out.innerHTML=pyAvisos(Z)+`<div class="card cp-hero l-${X.nv}"><div class="cp-n py-n">${pyNum('Gastado hasta hoy',money(X.s))}${pyNum('Techo del lote',X.hay?money(X.T.techo):'—')}${pyNum('Queda',X.hay?money(X.T.techo-X.s):'—')}${pyNum('Costo por planta',X.hay?precio4(X.s/X.plantas):'—',X.hay?'techo '+money(X.T.techo/X.plantas):'')}${pyNum('Costo por hectárea',X.hay?money(X.s/X.has):'—',X.hay?'techo '+money(X.T.techo/X.has):'')}<div class="cp-l">${luz(X.nv,X.hay?NVN[X.nv]:'Faltan datos')}</div></div>${X.hay?regla(X.k,nivel(X.k,X.U)):''}
 <p class="small mute">${X.hay?`${nf(X.plantas,0)} plantas · ${nf(X.has)} ha${X.est?` (${X.est} calculadas con ${nf(pyDens(K),0)} plantas por hectárea)`:''}${X.siembra?` · sembrado el ${fdate(X.siembra)}, semana ${X.w}`:''}. ${X.rubMal.length?`Pasó el techo en: ${esc(X.rubMal.map(r=>r.r.toLowerCase()).join(', '))}. `:''}Si lo que falta usa todo su techo, cerraría en ${money(X.fin)}.`:'El semáforo se enciende cuando el lote tenga plantas o hectáreas.'}</p></div>${pyColinesHTML(Z)}
 <h3 style="margin:16px 0 8px">Techo por rubro</h3>${tabla([{l:'Rubro',h:r=>r.tot?'<b>Total</b>':esc(r.n+'. '+r.r)},{l:'% del gasto',n:1,h:r=>r.tot?'100 %':nf(num(K.rubros.find(x=>x.n===r.n).techo)/num(K.ref.techo)*100,1)+' %'},{l:'Meta',n:1,h:r=>X.hay?$v(r.meta):'—'},{l:'Techo',n:1,h:r=>X.hay?$v(r.techo):'—'},{l:'Gastado',n:1,h:r=>`<b>${v==='t'||X.hay?$v(r.s):'—'}</b>`},{l:'Queda',n:1,h:r=>X.hay?`<span class="${r.q<0?'neg':''}">${$v(r.q)}</span>`:'—'},{l:'Semáforo',h:r=>X.hay?regla(r.k,r.nv,1)+luz(r.nv,nf(r.k*100,0)+' %'):luz('nd','Faltan datos')}],filas,{foot:false,rowCls:r=>r.tot?'pv0':''})}
 <p class="small mute">Verde hasta ${X.U.am} % del techo, amarillo hasta ${X.U.ro} %, rojo hasta 100 % y alerta al pasarlo. La meta es el valor bajo del presupuesto y el techo, el alto.${Math.abs(sT-num(K.ref.techo))>1?` Los techos de los rubros suman ${money(sT)} para ${nf(K.ref.has)} ha y el total del presupuesto dice ${money(K.ref.techo)}: manda el total.`:''}</p>
 <h3 style="margin-top:16px">De dónde sale lo gastado</h3><div id="pyit"></div>`;
 const d=$('#pyit'),R=[...X.items].sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||'')).map((x,i)=>({...x,id:String(i)})),pinta=p=>{d.innerHTML=R.length?tabla([{k:'fecha',l:'Fecha',f:fdate},{l:'Rubro',v:r=>K.rubros.find(y=>y.n===r.r)?.r},{k:'det',l:'Detalle'},{k:'quien',l:'Trabajador, labor o proveedor'},{l:'Registrado en',v:r=>'Lote '+(r.de||X.lote)},{k:'total',l:'Valor',n:1,s:1,f:money}],R,{per:25,page:p}):'<div class="empty card">Este lote todavía no tiene gastos registrados.</div>';bindTabla(d,()=>{},pinta)};pinta(0)}
function pyCrono(out,Z){const {K,X}=Z,f=X.siembra,W=uniq(K.crono.flatMap(c=>c.s)).sort((a,b)=>a-b),cero=f?sumaDias(f,-7):'';const real=w=>!f||w>X.w?null:sum(X.items.filter(x=>w===0?x.fecha<f:x.fecha<sumaDias(pyFecha(f,w),7)),x=>x.total);
 const plan=w=>sum(X.T.R,r=>r.techo*pyAvance(K,r.n,w)),ks=X.T.suma?X.T.techo/X.T.suma:1;
 const F=W.map((w,i)=>({w,lab:K.crono.filter(c=>c.s.includes(w)),acum:plan(w)*ks,sem:(plan(w)-(i?plan(W[i-1]):0))*ks,real:real(w)})),act=f?W.filter(w=>w<=X.w).pop():null;
 const g={aria:'Techo y gasto acumulados por semana',cats:F.map(x=>({l:'S'+x.w,t:`Semana ${x.w}${f?' · '+fdate(x.w?pyFecha(f,x.w):cero):''}`})),series:[{n:'Techo acumulado',c:C2,v:F.map(x=>x.acum),fijo:1},{n:'Gastado acumulado',c:C1,v:F.map(x=>x.real??0)}],fmt:money,h:250,noSum:1};
 out.innerHTML=pyAvisos(Z)+(X.hay?`<div class="card"><h3>Cuánto debería llevar gastado el lote, como máximo</h3>${grafico(g)}</div>`:'')+`<h3 style="margin:16px 0 8px">Labores y dinero por semana</h3>${tabla([{l:'Semana',h:r=>`<b>${r.w}</b>${r.w===act?' '+luz('ok','Va aquí'):''}`},{l:'Fecha',h:r=>f?(r.w?fdate(pyFecha(f,r.w)):'antes del '+fdate(f)):'—'},{l:'Labores del cronograma',h:r=>esc(r.lab.map(c=>c.a.replace(/^[\d.]+ /,'')).join(', '))},{l:'Techo de la semana',n:1,h:r=>X.hay?money(r.sem):'—'},{l:'Techo acumulado',n:1,h:r=>X.hay?money(r.acum):'—'},{l:'Gastado acumulado',n:1,h:r=>r.real==null?'—':money(r.real)}],F,{foot:false,rowCls:r=>r.w===act?'pv0':''})}
 <p class="small mute">El presupuesto no dice cuánto va en cada semana: el techo de cada rubro se reparte en partes iguales entre las veces que el cronograma marca sus labores.</p>`}
function pyFert(out,Z){const {K,X}=Z,f=X.siembra,p=X.plantas,A=K.arranque||{},kg=g=>g*p/1000,qq=g=>kg(g)/45.36,mn=sum(K.fert,x=>x.min),mx=sum(K.fert,x=>x.max),r4_=K.rubros.find(r=>r.n===4),t4=X.T.R.find(r=>r.n===4).techo;
 const usa=S.actividades.filter(a=>a.finca==='platano'&&a.lote===X.lote&&laborDe('platano',a.actividad)==='fert').flatMap(a=>consCP('platano',a).map(c=>({a,c,p:prodCod(c.codigo)}))).sort((x,y)=>y.a.fecha.localeCompare(x.a.fecha));
 out.innerHTML=(X.hay?'':pyAvisos(Z))+tabla([{l:'Etapa',h:r=>`<b>${esc(r.e)}</b><div class="small mute">${esc(r.mom)}</div>`},{l:'Fecha',h:r=>f?(r.d1?`${fdate(sumaDias(f,r.d0))} al ${fdate(sumaDias(f,r.d1))}`:fdate(f)):'—'},{l:'Producto',h:r=>`${esc(r.mez)}<div class="small mute">${esc(r.nut)}</div>`},{l:'Dosis por planta',n:1,h:r=>`${nf(r.min)} a ${nf(r.max)} g`},{l:'Para el lote',n:1,h:r=>p?`${nf(kg(r.min),0)} a ${nf(kg(r.max),0)} kg`:'—'},{l:'Sacos de 50 kg',n:1,h:r=>p?`${Math.ceil(kg(r.min)/50)} a ${Math.ceil(kg(r.max)/50)}`:'—'},{l:'Cómo se aplica',h:r=>esc(r.forma)}],K.fert,{foot:false})+
 `<div class="card" style="margin-top:12px"><h3>Al sembrar, además</h3><p>${nf(A.cal)} g de cal agrícola o dolomita y ${nf(A.orgMin)} a ${nf(A.orgMax)} kg de abono orgánico por planta${p?`: <b>${nf(kg(A.cal),0)} kg de cal</b> y <b>${nf(A.orgMin*p,0)} a ${nf(A.orgMax*p,0)} kg de abono orgánico</b> para el lote`:''}.</p>
 <p>En los primeros 6 meses son <b>${nf(mn)} a ${nf(mx)} g</b> de fertilizante químico por planta${p?`, ${nf(qq(mn),0)} a ${nf(qq(mx),0)} quintales para el lote. El techo de fertilización del lote es ${money(t4)}`:''}.</p><p class="small mute">El presupuesto cuenta 180 a 210 quintales al año para ${nf(K.ref.has)} ha y estas cuatro etapas suman ${nf(mn*K.ref.plantas/45360,0)} a ${nf(mx*K.ref.plantas/45360,0)}. Falta definir la dosis de los meses 7 a 12, cuando se llena el racimo. Las dosis se ajustan con el análisis de suelo.</p></div>
 <h3 style="margin-top:16px">Lo aplicado en este lote</h3>${usa.length?tabla([{l:'Fecha',v:x=>x.a.fecha,f:fdate},{l:'Producto',v:x=>x.p?.descripcion||x.c.producto},{l:'Cantidad',n:1,h:x=>esc(nq(x.c.cant,x.p?.unidad||x.c.unidad))},{l:'Por planta',n:1,h:x=>p?`${nf(num(x.c.cant)*baseDe(x.p).f/p,1)} ${esc(baseDe(x.p).u)}`:'—'}],usa,{foot:false}):'<div class="empty card">Todavía no hay fertilizaciones registradas en este lote.</div>'}`}
function pyNuevas(out,Z){const {K,C,L}=Z,D=pyDens(K),b=pyCalc(K,C,L[0]),h=num(PY.sh)||(num(PY.sp)?num(PY.sp)/D:1),p=num(PY.sp)||Math.round(h*D),T=pyTecho(K,p,h),cj=pyCajas(K,p,C.rxc),cj$=cj?T.techo/cj:0,ref=b.hay;
 // costo real del primer lote 2026, llevado a esta superficie; solo cuentan los rubros que ya terminaron según el cronograma
 const real=r=>{const y=b.R.find(x=>x.n===r.n);return ref&&y.listo&&y.s?y.s*(r.b==='ha'?h/b.has:p/b.plantas):null};
 out.innerHTML=`<div class="card"><h3>¿Cuánto costará la próxima siembra?</h3><div class="fgrid"><label>Hectáreas<input id="py_h" type="number" step="any" min="0" inputmode="decimal" value="${esc(PY.sh)}" placeholder="1"></label><label>Plantas<input id="py_p" type="number" step="1" min="0" inputmode="numeric" value="${esc(PY.sp)}" placeholder="${nf(p,0)}"></label></div>
 <div class="cp-n py-n" style="margin-top:14px">${pyNum('Techo hasta la cosecha',money(T.techo),'meta '+money(T.meta))}${pyNum('Por planta',money(T.techo/p))}${pyNum('Por hectárea',money(T.techo/h))}${pyNum('Colines con resiembra',nf(p+Math.ceil(p*pyResi(K)/100-1e-9),0),`${nf(p,0)} más ${nf(Math.ceil(p*pyResi(K)/100-1e-9),0)}`)}${pyNum('Cajas esperadas',nf(cj,0),nf(cj/h,0)+' por hectárea')}${pyNum('Costo por caja',money(cj$),num(K.precio)?`precio oficial ${money(K.precio)}`:'')}</div>
 <p class="small mute">${nf(p,0)} plantas en ${nf(h)} ha. Cajas: ${nf(K.aprov)} % de las plantas llega a cosecha y se usan ${nf(num(K.rxc)||C.rxc)} racimos por caja. ${esc(K.precioNota||'')}. La primera cosecha paga también la preparación y la siembra; las siguientes no las repiten.</p></div>
 <h3 style="margin:16px 0 8px">Techo por rubro</h3>${tabla([{l:'Rubro',h:r=>r.tot?'<b>Total</b>':`${esc(r.n+'. '+r.r)}<div class="small mute">${esc(r.det)}</div>`},{l:'Por planta',n:1,h:r=>precio4(r.techo/p)},{l:'Por hectárea',n:1,h:r=>money(r.techo/h)},{l:'Meta',n:1,h:r=>money(r.meta)},{l:'Techo',n:1,h:r=>`<b>${money(r.techo)}</b>`},{l:'Según el lote '+L[0],n:1,h:r=>{const v=r.tot?null:real(r);return v==null?'—':money(v)}}],[...T.R,{tot:1,meta:T.meta,techo:T.techo}],{foot:false,rowCls:r=>r.tot?'pv0':''})}
 <p class="small mute">La última columna usa lo que de verdad costó el lote ${esc(L[0])} y se llena sola cuando cada rubro termina.</p>
 <h3 style="margin:16px 0 8px">Lotes 2026</h3>${tabla([{k:'lote',l:'Lote'},{k:'plantas',l:'Plantas',n:1,s:1,f:v=>v?nf(v,0):'Falta'},{k:'has',l:'Hectáreas',n:1,s:1,f:v=>v?nf(v):'Falta'},{l:'Siembra',v:r=>r.siembra,f:v=>v?fdate(v):'—'},{l:'Cosecha esperada',v:r=>r.siembra,f:v=>v?fdate(pyFecha(v,45)):'—'},{l:'Colines que van',n:1,s:1,v:r=>pyCuenta(K,r).van,f:v=>nf(v,0)},{l:'Faltan',n:1,s:1,v:r=>pyCuenta(K,r).falta,f:v=>v?nf(v,0):'—'},{l:'Techo',n:1,s:1,v:r=>r.hay?r.T.techo:0,f:v=>v?money(v):'—'},{l:'Gastado',n:1,s:1,v:r=>r.s,f:money},{l:'Semáforo',h:r=>luz(r.nv,r.hay?nf(r.k*100,0)+' %':'Faltan datos')}],L.map(l=>pyCalc(K,C,l)),{stack:false})}`;
 [['py_h','sh'],['py_p','sp']].forEach(([i,k])=>$('#'+i).onchange=e=>{PY[k]=num(e.target.value)>0?String(num(e.target.value)):'';Z.re()})}
function pyCriterios(out,Z){const {K,C}=Z,sT=sum(K.rubros,r=>r.techo),sM=sum(K.rubros,r=>r.meta),W=Array.from({length:46},(_,i)=>i);
 out.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Presupuesto de referencia: ${nf(K.ref.has)} ha, ${nf(K.ref.plantas,0)} plantas</h3>${pyEdita()?'<button class="pl" id="pye">Cambiar techos</button>':''}</div>${tabla([{l:'Rubro',h:r=>r.tot?'<b>Total del presupuesto</b>':`${esc(r.n+'. '+r.r)}<div class="small mute">${esc(r.det)}</div>`},{l:'Crece por',v:r=>r.tot?'':r.b==='ha'?'Hectárea':'Planta'},{l:'Meta',n:1,v:r=>r.meta,f:money},{l:'% meta',n:1,h:r=>nf(r.meta/K.ref.meta*100,1)+' %'},{l:'Techo',n:1,v:r=>r.techo,f:money},{l:'% techo',n:1,h:r=>nf(r.techo/K.ref.techo*100,1)+' %'}],[...K.rubros,{tot:1,meta:K.ref.meta,techo:K.ref.techo}],{foot:false,rowCls:r=>r.tot?'pv0':''})}
 ${Math.abs(sT-K.ref.techo)>1||Math.abs(sM-K.ref.meta)>1?`<p class="note">Los techos de los rubros suman ${money(sT)} y el total del presupuesto dice ${money(K.ref.techo)}: ${money(Math.abs(sT-K.ref.techo))} de diferencia. El semáforo del lote usa el total; el de cada rubro, su propio techo.</p>`:''}
 <p class="small mute">Cajas esperadas: ${nf(K.aprov)} % de las plantas llega a cosecha, ${nf(num(K.rxc)||C.rxc)} racimos por caja. Colines para resiembra: ${nf(pyResi(K))} %. ${esc(K.precioNota||'Precio de la caja')}: ${money(K.precio)}.</p>
 <h3 style="margin:16px 0 8px">Cronograma del cultivo, semanas 0 a 45</h3><div class="tw"><table class="pvt py-cr"><thead><tr><th>Labor</th>${W.map(w=>`<th class="n">${w}</th>`).join('')}</tr></thead><tbody>${K.crono.map(c=>`<tr><td>${esc(c.a)}</td>${W.map(w=>`<td class="n">${c.s.includes(w)?'●':''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <h3 style="margin-top:16px">De dónde salen</h3><ul class="small">${K.fuentes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${(K.hist||[]).length?`<details class="tv"><summary>Cambios de los techos</summary><ul class="small">${K.hist.slice().reverse().map(h=>`<li>${fdate(h.en)}: total ${money(h.de)} a ${money(h.a)}, ${esc(h.por)}. ${esc(h.motivo||'')}</li>`).join('')}</ul></details>`:''}`;
 const b=$('#pye');if(b)b.onclick=()=>{modal('Cambiar techos · '+nf(K.ref.has)+' ha',`<div class="tw"><table class="cp-pl"><thead><tr><th>Rubro</th><th class="n">Meta $</th><th class="n">Techo $</th></tr></thead><tbody>${K.rubros.map(r=>`<tr><td>${esc(r.n+'. '+r.r)}</td><td><input type="number" step="any" min="0" data-m="${r.n}" value="${r.meta}" aria-label="Meta"></td><td><input type="number" step="any" min="0" data-t="${r.n}" value="${r.techo}" aria-label="Techo"></td></tr>`).join('')}<tr><td><b>Total</b></td><td><input type="number" step="any" min="0" id="y_m" value="${K.ref.meta}" aria-label="Meta total"></td><td><input type="number" step="any" min="0" id="y_t" value="${K.ref.techo}" aria-label="Techo total"></td></tr></tbody></table></div>
  <div class="fgrid" style="margin-top:12px"><label>Plantas que llegan a cosecha (%)<input id="y_a" type="number" step="any" min="1" max="100" value="${K.aprov}"></label><label>Racimos por caja<input id="y_r" type="number" step="any" min="0" value="${esc(K.rxc)}" placeholder="${nf(C.rxc)} (de los registros)"></label><label>Colines para resiembra (%)<input id="y_s" type="number" step="any" min="0" max="100" value="${pyResi(K)}"></label><label>Precio de la caja $<input id="y_p" type="number" step="any" min="0" value="${K.precio}"></label><label class="wf">Motivo del cambio<input id="y_n"></label></div>`,
  [{l:'Guardar',c:'pl',f:async()=>{const n=i=>num($('#'+i).value),R=K.rubros.map(r=>({...r,meta:num(dlg.querySelector(`[data-m="${r.n}"]`).value),techo:num(dlg.querySelector(`[data-t="${r.n}"]`).value)}));
   if(R.some(r=>!(r.techo>0)||r.meta>r.techo)||!(n('y_t')>0)||n('y_m')>n('y_t')){toast('Cada techo debe ser mayor que cero y no menor que su meta');return false}if(!(n('y_a')>0&&n('y_a')<=100)){toast('El porcentaje de cosecha va de 1 a 100');return false}if(n('y_s')<0||n('y_s')>100){toast('El porcentaje de resiembra va de 0 a 100');return false}const mot=$('#y_n').value.trim();if(!mot){toast('Escriba el motivo del cambio');return false}
   if(await cpGuarda(K.id,{rubros:R,ref:{...K.ref,meta:n('y_m'),techo:n('y_t')},aprov:n('y_a'),resi:n('y_s'),rxc:n('y_r')||'',precio:n('y_p'),precioNota:n('y_p')===num(K.precio)?K.precioNota:'Precio de la caja escrito en Criterios',hist:[...(K.hist||[]),{en:today(),por:ME.nombre,de:K.ref.techo,a:n('y_t'),motivo:mot}]})===false)return false;toast('Techos guardados');Z.re()}}])}}
async function pyGuardaLote(lote,o){const g=pyCfg(lote);return cpGuarda(g?.id,g?o:{clase:'proyeccion',finca:'platano',lote,sumar:[],...o})}
function pyDatos(Z){const {K,X,re}=Z,g=X.g,D=pyDens(K),ds=[{k:'has',l:'Hectáreas a sembrar',t:'num'},{k:'plantas',l:'Plantas a sembrar',t:'num'},{k:'siembra',l:'Fecha de siembra',t:'date'},{k:'desde',l:'Contar gastos desde',t:'date'}];
 modal('Datos del lote '+X.lote,`<p class="note">Escriba lo planificado para todo el lote. Esto solo se usa en Proyecciones; no cambia la ficha del lote. Si falta uno de los dos, se calcula con ${nf(D,0)} plantas por hectárea.</p><div class="fgrid">${ds.map(d=>F(d,d.k==='desde'?g.desde||XL_INICIO:d.k==='siembra'?X.siembra:g[d.k]||'')).join('')}</div>`,
 [{l:'Guardar',c:'pl',f:async()=>{const o=leer(dlg,ds);if(o.has<0||o.plantas<0){toast('Revise las cantidades');return false}if(o.has&&o.plantas&&(o.plantas/o.has<800||o.plantas/o.has>4000)){toast(`Serían ${nf(o.plantas/o.has,0)} plantas por hectárea: revise los dos datos`);return false}
  if(await pyGuardaLote(X.lote,o)===false)return false;toast('Datos del lote guardados');re()}}])}
// Trabajos de colín pagados en otros lotes y que todavía no se sumaron a ninguna siembra nueva
function pyColines(C){const L=pyLotes(),ya=new Set(cpFilas('platano','proyeccion').flatMap(g=>g.sumar||[]));return S.actividades.filter(a=>a.finca==='platano'&&a.fecha>=XL_INICIO&&num(a.total)>0&&!L.includes(a.lote)&&esColin(a)&&!ya.has(a.id)).sort(porFecha)}
function pyColin(Z){const {X,C,re}=Z,mios=new Set(X.g.sumar||[]),A=[...S.actividades.filter(a=>mios.has(a.id)),...pyColines(C)].sort(porFecha),G=uniq(A.map(pyDia)).map(k=>({k,c:pyColDia(k).n,rep:!!pyColDia(k).rep,R:A.filter(a=>pyDia(a)===k)}));
 modal('Semilla para el lote '+X.lote,`<p class="note">Marque los días en que el colín fue para el lote ${esc(X.lote)}. El registro queda igual en Actividades; aquí solo se cuenta como semilla de esta siembra. Puede corregir cuántos colines salieron cada día.</p>${G.map((g,i)=>`<div class="py-cd"><label class="row" style="gap:10px;margin:8px 0;font-weight:500"><input type="checkbox" data-c="${i}" style="width:20px;min-height:20px" ${g.R.every(a=>mios.has(a.id))?'checked':''}><span><b>${fdate(g.R[0].fecha)}</b> · sacado del lote ${esc(g.R[0].lote)} · ${plural(g.R.length,'pago','pagos')} · <b>${money(sum(g.R,a=>a.total))}</b></span></label><label>Colines<input type="number" step="1" min="0" inputmode="numeric" data-q="${i}" value="${num(X.g.colines?.[g.k]??g.c)}"></label></div>`).join('')||'<p class="mute">No hay trabajos de colín de otros lotes.</p>'}`,
 [{l:'Guardar',c:'pl',f:async()=>{const ids=G.flatMap((g,i)=>dlg.querySelector(`[data-c="${i}"]`).checked?g.R.map(a=>a.id):[]);const colines={...(X.g.colines||{})};G.forEach((g,i)=>{const q=num(dlg.querySelector(`[data-q="${i}"]`).value);if(q>=0&&(q!==g.c||(g.rep&&dlg.querySelector(`[data-c="${i}"]`).checked)))colines[g.k]=q;else delete colines[g.k]});if(await pyGuardaLote(X.lote,{sumar:ids,colines})===false)return false;toast('Semilla actualizada');re()}}])}

/* ============ PANELES POR ROL: Gerente, Contadora y Presidenta ============
   Todo se calcula en el navegador con los datos ya cargados (sin consultas extra).
   Usa los mismos ayudantes de app.js: grafico/pintaGraficos, kpiO/bindOrig, tabla, exportar. */

const PNL={gSem:null,gPer:'3m',cTab:'cxc',cCli:'',cMes:'',nMes:'',nFin:'ambas',cierre:'',pMes:'',plazo:8};
const panelNombre=r=>({gerente:'Panel del Gerente',contadora:'Panel de la Contadora',presidenta:'Panel de la Presidenta'})[r];
const tienePanel=()=>['gerente','contadora','presidenta'].includes(ME?.rol); // cada panel lo ve solo el usuario de ese rol
ICO.panel='<path d="M3 12a9 9 0 1 1 18 0"/><path d="M12 12l4-4"/><circle cx="12" cy="12" r="1.5"/><path d="M5 18h14"/>';

/* ---- utilidades ---- */
const enRango=(s,a,b)=>!!s&&s>=a&&s<=b;
const finMes=k=>{const [y,m]=k.split('-').map(Number);return k+'-'+pad(new Date(y,m,0).getDate())};
const mesAnt=k=>{let [y,m]=k.split('-').map(Number);if(--m<1){m=12;y--}return y+'-'+pad(m)};
const sumaDias=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const lunes=s=>{const d=pd(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const pctTxt=v=>nf(v*100,1)+' %';
const fac3=v=>v?String(v).slice(-3):'';
/* animación de cifras: <b data-cu="i"> cuenta desde 0 hasta el valor */
let CU=[];
const cu=(v,f)=>`<b class="cu" data-cu="${CU.push({v:num(v),f})-1}">${esc(f(num(v)))}</b>`;
const sinMov=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function animaCifras(root){const els=[...root.querySelectorAll('[data-cu]')];if(sinMov())return;
 const t0=performance.now(),D=900;els.forEach(e=>{const o=CU[+e.dataset.cu];if(o)e.textContent=o.f(0)});
 const paso=t=>{const p=Math.min(1,(t-t0)/D),k=1-Math.pow(1-p,3);els.forEach(e=>{const o=CU[+e.dataset.cu];if(o)e.textContent=o.f(p<1?o.v*k:o.v)});if(p<1)requestAnimationFrame(paso)};requestAnimationFrame(paso)}
/* barras que crecen desde la base, una tras otra */
function animaBarras(root){if(sinMov())return;root.querySelectorAll('.gfx svg').forEach(s=>{s.querySelectorAll('path').forEach((p,i)=>{p.classList.add('gr');p.style.animationDelay=Math.min(i*28,700)+'ms'})})}
function pintaPanel(root){pintaGraficos(root);animaBarras(root);animaCifras(root);bindOrig(root);
 root.querySelectorAll('.pan-in').forEach((e,i)=>e.style.animationDelay=Math.min(i*60,600)+'ms')}
addEventListener('resize',()=>{clearTimeout(window._rzp);window._rzp=setTimeout(()=>{const e=$('#pan');if(e&&GFX.length)pintaGraficos(e)},150)});

/* ---- datos de base ---- */
// Facturas de Palma agrupadas (una factura puede tener varias filas de producción)
function facturasPalma(){const m=new Map();filasPV().filter(r=>r.factura).forEach(r=>{let f=m.get(r.factura);
 if(!f){f={factura:r.factura,cliente:r.cliente||'',fechaVenta:r.fechaVenta||r.fecha,fechaPago:r.fechaPago||'',cobrar:0,kg:0,filas:[]};m.set(r.factura,f)}
 f.cobrar+=r.cobrar;f.kg+=num(r.kg);f.filas.push(r);if((r.fechaVenta||'')<f.fechaVenta)f.fechaVenta=r.fechaVenta;if(!r.fechaPago)f.fechaPago=''});
 const hoy=today();return [...m.values()].map(f=>({...f,dias:f.fechaPago?0:diasEntre(f.fechaVenta,hoy)}))}
const tramo=d=>d<=8?'0-8':d<=30?'9-30':'+30';
const TRAMOS=[['0-8','0 a 8 días','ok'],['9-30','9 a 30 días','wa'],['+30','Más de 30 días','cr']];
// Ingresos y costos de un período por finca (ingresos: Palma = neto a cobrar por fecha de venta; Plátano = total neto de la liquidación)
function resultado(f,a,b){let ing,iR;if(f==='palma'){iR=filasPV().filter(r=>enRango(r.fechaVenta,a,b));ing=sum(iR,r=>r.cobrar)}else{iR=(S.ventas_pl||[]).filter(v=>enRango(v.fecha,a,b));ing=sum(iR,v=>ventaTot(v))}
 const cR=S.costos.filter(c=>(c.finca||'palma')===f&&enRango(c.fecha,a,b));const cost=sum(cR,c=>c.total);return {ing,cost,ut:ing-cost,mg:ing?(ing-cost)/ing:null,iR,cR}}
const ogRes=(f,r,per,que)=>()=>que==='ing'?(f==='palma'?{mod:'Reporte de producción y venta Palma',ruta:'palma-prod',per,calc:'Suma del neto a cobrar (toneladas × precio menos la retención del 1 %) de las facturas con fecha de venta en el período.',cols:OC.vent,rows:[...r.iR].sort((a,b)=>(a.fechaVenta||'').localeCompare(b.fechaVenta||''))}
 :{mod:'Matriz de costo de producción Plátano › Ventas',ruta:'platano-costos',per,calc:'Suma del total neto (cajas × precio menos retención y gastos) de las liquidaciones del período.',cols:[{k:'fecha',l:'Fecha',f:fdate},{k:'lote',l:'Lote'},{k:'cajas',l:'Cajas',n:1,s:1,f:v=>nf(v,0)},{k:'precio',l:'Precio',n:1,f:money},{l:'Neto',n:1,s:1,v:x=>ventaTot(x),f:money}],rows:[...r.iR].sort(porFecha)})
 :{mod:'Matriz de costo de producción '+FINCAS[f].n,ruta:f+'-costos',per,calc:'Suma de la columna Total de la matriz de costos en el período (incluye mano de obra, insumos y transporte).',cols:OC.cost,rows:[...r.cR].sort(porFecha)};
function mesesConDatos(){return uniq([today().slice(0,7),...S.prod_palma.map(p=>(p.fechaVenta||p.fecha||'').slice(0,7)),...S.costos.map(c=>(c.fecha||'').slice(0,7)),...(S.ventas_pl||[]).map(v=>(v.fecha||'').slice(0,7))]).filter(Boolean).sort().reverse()}
const mesSel=(id,l,v)=>selHTML(id,l,mesesConDatos().map(k=>[k,mesLargo(k)]),v);
const segm=(id,ops,v)=>`<div class="seg" role="radiogroup" data-seg="${id}">${ops.map(([k,t])=>`<button type="button" role="radio" aria-checked="${k===v}" class="${k===v?'on':''}" data-v="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
const bindSeg=(root,id,fn)=>root.querySelectorAll(`[data-seg="${id}"] button`).forEach(b=>b.onclick=()=>fn(b.dataset.v));

/* ---- alertas comunes ---- */
function alertas(){const A=[],hoy=today();const F=facturasPalma().filter(f=>!f.fechaPago);
 const v30=F.filter(f=>f.dias>30),venc=F.filter(f=>f.dias>PNL.plazo);
 if(v30.length)A.push({n:3,t:`${v30.length} ${v30.length===1?'factura':'facturas'} con más de 30 días sin cobrar`,d:`${money(sum(v30,f=>f.cobrar))} · la más antigua es la ${fac3(v30.sort((a,b)=>b.dias-a.dias)[0].factura)}`,ruta:'cxc'});
 else if(venc.length)A.push({n:2,t:`${venc.length} ${venc.length===1?'factura vencida':'facturas vencidas'} (más de ${PNL.plazo} días)`,d:`${money(sum(venc,f=>f.cobrar))} por cobrar a ${uniq(venc.map(f=>f.cliente)).join(', ')}`,ruta:'cxc'});
 const W=semanasPalma(filasPV(),8);if(W.length>=5){const u=W[W.length-1],enc=hoy>=u.ini&&hoy<=u.fin;const a=enc?W[W.length-2]:u,i=W.indexOf(a),prev=W.slice(Math.max(0,i-4),i),pm=prev.length?sum(prev,w=>w.kg)/prev.length:0;
  if(pm&&a.kg<pm*.8)A.push({n:2,t:`Producción de Palma bajó ${nf((1-a.kg/pm)*100,0)} % en la semana ${a.sem}`,d:`${nf(a.kg,0)} kg contra un promedio de ${nf(pm,0)} kg en las 4 semanas anteriores`})}
 const P=filasPol();if(P.length){const ult=P.reduce((m,r)=>(r.fecha||'')>m?r.fecha:m,'');const dd=diasEntre(ult,hoy);
  if(dd>14)A.push({n:2,t:`Sin registros de polinización desde el ${fdate(ult)}`,d:`Han pasado ${dd} días. Revise si falta ingresar el control de polinización.`});
  const corte=sumaDias(ult,-27),ini=sumaDias(ult,-111);const lotes=uniq(P.map(r=>r.lote).filter(Boolean)).sort();
  lotes.forEach(l=>{const R=P.filter(r=>r.lote===l);const rec=sum(R.filter(r=>r.fecha>=corte),r=>r.flores),base=sum(R.filter(r=>r.fecha>=ini&&r.fecha<corte),r=>r.flores)/3;
   if(base>0&&rec<base*.7)A.push({n:1,t:`${l}: polinización baja`,d:`${nf(rec,0)} flores en las últimas 4 semanas registradas, ${nf((1-rec/base)*100,0)} % menos que su promedio (${nf(base,0)})`})})}
 try{Object.keys(FINCAS).forEach(f=>A.push(...avisosPanel(f)))}catch(e){console.error(e)} // techo, dosis, precios y pedidos
 return A.sort((a,b)=>b.n-a.n)}
const NIV={3:['cr','Crítica'],2:['wa','Atención'],1:['in','Aviso']};
const ICOA={cr:'<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',wa:'<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',in:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',ok:'<path d="M20 6L9 17l-5-5"/>'};
const icoA=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICOA[k]}</svg>`;
function listaAlertas(A,max){if(!A.length)return `<div class="alr ok pan-in"><span class="ai">${icoA('ok')}</span><div><b>Todo en orden</b><span>No hay facturas vencidas, caídas de producción, lotes con polinización baja ni costos cerca del techo.</span></div></div>`;
 return A.slice(0,max).map(a=>{const [c,l]=NIV[a.n];return `<div class="alr ${c} pan-in"><span class="ai">${icoA(c)}</span><div><b>${esc(a.t)}</b><span>${esc(a.d)}</span></div><em>${l}</em></div>`}).join('')+(A.length>max?`<p class="mute small">y ${A.length-max} ${A.length-max===1?'aviso':'avisos'} más.</p>`:'')}

/* ---- vista principal ---- */
function vPanel(m){GFX=[];ORIG=[];CU=[];const re=()=>vPanel(m);
 const rol=ME.rol;
 m.innerHTML=`<div class="head pan-head"><div><span class="tag t-palma"><span class="dot dp"></span>${esc(ROLES[rol]||'')}</span><h1>${esc(panelNombre(rol))}</h1><p class="mute" style="margin:0">${esc({gerente:'Producción, ventas, utilidad por lote y alertas para decidir la semana.',contadora:'Cuentas por cobrar, compras para el SRI, nómina de jornales y cierre del mes.',presidenta:'Vista de alto nivel de las dos fincas. Solo lectura.'}[rol])}</p></div></div><div id="pan" class="pan"></div>`;
 const out=$('#pan');
 ({gerente:panGerente,contadora:panContadora,presidenta:panPresidenta})[rol](out,re);pintaPanel(out)}

/* =================== GERENTE =================== */
function panGerente(out,re){const P=filasPV(),hoy=today();const W=semanasPalma(P,26);
 if(!W.length){out.innerHTML='<div class="empty card">Aún no hay registros de producción.</div>';return}
 const u=W[W.length-1],enc=hoy>=u.ini&&hoy<=u.fin;let w=W.find(x=>x.k===PNL.gSem)||(enc&&W.length>1?W[W.length-2]:u);const i=W.indexOf(w),b=W[i-1]||{kg:0,rac:0,rows:[]};
 const vS=P.filter(r=>enRango(r.fechaVenta,w.ini,w.fin)),vB=b.ini?P.filter(r=>enRango(r.fechaVenta,b.ini,b.fin)):[];
 const mk=w.fin.slice(0,7),mkLY=(+mk.slice(0,4)-1)+mk.slice(4);const kgLY=sum(P.filter(r=>(r.fecha||'').startsWith(mkLY)),r=>r.kg),kgM=sum(P.filter(r=>(r.fecha||'').startsWith(mk)),r=>r.kg);
 const F=facturasPalma().filter(f=>!f.fechaPago);const pc=sum(F,f=>f.cobrar);
 const per=`Semana ${w.sem} (${fdm(w.ini)} al ${fdm(w.fin)})`;
 const ogW=(rows,calc,cols=OC.prod)=>()=>({mod:'Reporte de producción y venta Palma',ruta:'palma-prod',per,calc,cols,rows:[...rows].sort(porFecha)});
 const ly=kgLY?`<span class="ly">Mismo mes ${mkLY.slice(0,4)}: ${nf(kgLY,0)} kg${delta(kgM,kgLY)}</span>`:`<span class="ly">${esc(MESES[+mk.slice(5)-1])} ${mkLY.slice(0,4)}: sin registros para comparar</span>`;
 const hk=(ic,v,f,lab,d,orig,extra='')=>`<div class="kpi hk pan-in"><span class="kic">${ico(ic)}</span>${cu(v,f)}<span>${lab}${d}${orig?` <button class="orig" data-o="${ORIG.push(orig)-1}" title="¿De dónde sale?" aria-label="¿De dónde sale esta cifra?">?</button>`:''}</span>${extra}</div>`;
 // gráfico 12 semanas, la semana elegida resaltada
 const W12=W.slice(Math.max(0,i-11),i+1);const g={aria:'Kg de Palma por semana',cats:W12.map(x=>({l:'S'+x.sem,t:`Semana ${x.sem} · ${fdm(x.ini)} al ${fdm(x.fin)}/${x.y}`,x:`${nf(x.rac,0)} racimos · ${x.rows.length} registros`})),series:[{n:'Kg producidos',c:C1,v:W12.map(x=>x.kg)}],line:{n:'Promedio 4 semanas',v:W12.map(x=>x.tend==null?null:Math.round(x.tend))},fmt:v=>nf(v,0)+' kg',label:'last',hi:W12.length-1,h:240};
 // utilidad por lote
 const PER={mes:['Este mes',hoy.slice(0,7)+'-01',hoy],'3m':['Últimos 3 meses',ultMeses(3)[0]+'-01',hoy],anio:['Este año',hoy.slice(0,4)+'-01-01',hoy],todo:['Todo','0000','9999']};const [pl,pa,pb]=PER[PNL.gPer];
 const Cp=S.costos.filter(c=>(c.finca||'palma')==='palma'&&enRango(c.fecha,pa,pb)),Vp=P.filter(r=>enRango(r.fechaVenta,pa,pb)),Pp=P.filter(r=>enRango(r.fecha,pa,pb));
 const lotes=uniq([...CAT('palma').lotes,...Cp.map(c=>lnum(c.lote)),...Vp.map(r=>lnum(r.lote))]).filter(Boolean).sort();
 const L=lotes.map(l=>{const ing=sum(Vp.filter(r=>lnum(r.lote)===l),r=>r.cobrar),cs=Cp.filter(c=>lnum(c.lote)===l),cost=sum(cs,c=>c.total),t=sum(Pp.filter(r=>lnum(r.lote)===l),r=>r.kg)/1000;return {l,ing,cost,ut:ing-cost,t,ct:t?cost/t:0,cs,vs:Vp.filter(r=>lnum(r.lote)===l)}}).sort((a,b)=>b.ut-a.ut);
 const gen=sum(Cp.filter(c=>!lnum(c.lote)),c=>c.total);const mx=Math.max(1,...L.map(x=>Math.abs(x.ut)));
 const lotesHTML=L.map((x,j)=>`<div class="ul pan-in ${x.ut<0?'neg':''}" data-tip="${esc(`<b>Lote ${x.l} · ${pl.toLowerCase()}</b><div><i style="background:var(--s1)"></i>Ventas netas<span>${money(x.ing)}</span></div><div><i style="background:var(--s2)"></i>Costos<span>${money(x.cost)}</span></div><div class="tt"><i></i>Utilidad<span>${money(x.ut)}</span></div><div class="small">${nf(x.t,2)} t producidas · ${x.t?money(x.ct)+' por tonelada':'sin producción'}</div>`)}">
  <span class="rk">${j+1}</span><span class="ln">Lote ${esc(x.l)}</span><span class="trk"><span class="z"></span><i style="--w:${Math.abs(x.ut)/mx*50}%"></i></span><span class="v">${money(x.ut)}</span><span class="ct">${x.t?money(x.ct)+'/t':'—'}</span></div>`).join('');
 // proyección de cosecha de Plátano a 8 semanas, desde el enfunde (cosecha = enfunde + 8 semanas)
 const E=S.actividades.filter(a=>a.finca==='platano'&&esEnfunde(a)).map(a=>({...a,fc:fCosecha(a),rac:racimosDe(a),color:cintaDe(a).replace(/^cinta\s*/i,'')||'Sin cinta'}));
 const l0=lunes(hoy),S8=Array.from({length:8},(_,k)=>{const ini=sumaDias(l0,k*7),fin=sumaDias(ini,6);const R=E.filter(e=>enRango(e.fc,ini,fin));return {ini,fin,sem:isoWeek(ini),R,rac:sum(R,e=>e.rac)}});
 const tRac=sum(S8,s=>s.rac);
 const gP={aria:'Racimos de plátano por cosechar en las próximas 8 semanas',cats:S8.map(s=>({l:'S'+s.sem,t:`Semana ${s.sem} · ${fdm(s.ini)} al ${fdm(s.fin)}`,x:s.R.length?`≈ ${nf(s.rac/2,0)} cajas · cintas: ${uniq(s.R.map(e=>e.color)).join(', ')} · lotes ${uniq(s.R.map(e=>e.lote)).sort().join(', ')}`:'Sin enfunde registrado para esta semana'})),series:[{n:'Racimos por cosechar',c:C2,v:S8.map(s=>s.rac)}],fmt:v=>nf(v,0)+' racimos',h:220};
 const ogE=()=>({mod:'Control de actividades diarias Plátano (7.4 Enfundando)',ruta:'platano-act',per:`${fdm(S8[0].ini)} al ${fdm(S8[7].fin)}`,calc:'Racimos enfundados (cantidad de cinta o, si no hay, la cantidad) cuya fecha de cosecha (fecha de enfunde + 8 semanas) cae en las próximas 8 semanas. Cajas estimadas = racimos ÷ 2.',cols:[{k:'fecha',l:'Enfunde',f:fdate},{k:'fc',l:'Cosecha',f:fdate},{k:'lote',l:'Lote'},{k:'trabajador',l:'Trabajador'},{k:'color',l:'Cinta'},{k:'rac',l:'Racimos',n:1,s:1,f:v=>nf(v,0)}],rows:S8.flatMap(s=>s.R).sort((a,b)=>a.fc.localeCompare(b.fc))});

 out.innerHTML=`<div class="pan-bar noprint"><label>Semana${'<select id="gsem">'+W.slice().reverse().map(x=>`<option value="${x.k}" ${x===w?'selected':''}>Semana ${x.sem} · ${fdm(x.ini)} al ${fdm(x.fin)}/${x.y}${hoy>=x.ini&&hoy<=x.fin?' (en curso)':''}</option>`).join('')+'</select>'}</label>
  <div class="pan-nav"><button class="ghost sm" id="gprev" ${i?'':'disabled'} aria-label="Semana anterior">‹</button><button class="ghost sm" id="gnext" ${i<W.length-1?'':'disabled'} aria-label="Semana siguiente">›</button></div></div>
 <div class="hero pan-in"><div class="hero-t"><span class="tag t-palma"><span class="dot dp"></span>Finca Palma · Las Golondrinas</span><h2>Semana ${w.sem}${hoy>=w.ini&&hoy<=w.fin?' <span class="st s-Pendiente">en curso</span>':''}</h2><p class="mute small">${fdm(w.ini)} al ${fdm(w.fin)}/${w.y} · comparada con la semana ${b.sem||'—'}</p>${ly}</div>
 <div class="grid g4 kpis">${hk('prod',w.kg,v=>nf(v,0)+' kg','Kg producidos',delta(w.kg,b.kg),ogW(w.rows,`Suma de la columna Kg de la semana ${w.sem}. Semana ${b.sem||'—'}: ${nf(b.kg,0)} kg.`))}
 ${hk('jres',w.rac,v=>nf(v,0),'Racimos',delta(w.rac,b.rac),ogW(w.rows,`Suma de la columna Racimos de la semana ${w.sem}. Semana ${b.sem||'—'}: ${nf(b.rac,0)}.`))}
 ${hk('pagos',sum(vS,r=>r.cobrar),money,'Ventas netas de la semana',delta(sum(vS,r=>r.cobrar),sum(vB,r=>r.cobrar)),ogW(vS,'Neto a cobrar (toneladas × precio − 1 % de retención) de las facturas con fecha de venta en la semana.',OC.vent))}
 ${hk('revision',pc,money,`Por cobrar hoy · ${F.length} facturas`,'',()=>({mod:'Reporte de producción y venta Palma › Cuentas x cobrar',ruta:'palma-prod',antes:()=>{TAB.prodpalma='cxc'},per:'A hoy',calc:'Suma del neto a cobrar de las facturas sin fecha de pago.',cols:OC.vent,rows:F.flatMap(f=>f.filas)}))}</div></div>
 ${cpMini()}<div class="dash2 est2" style="margin-top:12px"><div class="card pan-in"><h3>Kg por semana</h3><p class="mute small">Toque una barra para ver el detalle. La línea es el promedio de las últimas 4 semanas.</p>${grafico(g)}${tablaDe(g,'Semana')}</div>
 <div class="card pan-in"><h3>Alertas</h3><div class="alrs">${listaAlertas(alertas(),5)}</div></div></div>
 <div class="dash2 est2" style="margin-top:12px"><div class="card pan-in"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3>¿Qué lote deja más? · Palma</h3><p class="mute small" style="margin:0">Utilidad = ventas netas del lote − costos del lote. A la derecha, el costo por tonelada.</p></div>${segm('gper',[['mes','Mes'],['3m','3 meses'],['anio','Año'],['todo','Todo']],PNL.gPer)}</div>
  <div class="uls">${lotesHTML||'<p class="mute">Sin datos en el período.</p>'}</div>${gen?`<p class="mute small">Costos generales sin lote: ${money(gen)} (no se reparten entre lotes).</p>`:''}
  <details class="tv noprint"><summary>Ver tabla de datos</summary>${tabla([{l:'Lote',v:r=>'Lote '+r.l},{l:'Ventas netas',n:1,s:1,v:r=>r.ing,f:money},{l:'Costos',n:1,s:1,v:r=>r.cost,f:money},{l:'Utilidad',n:1,s:1,v:r=>r.ut,f:money},{l:'Toneladas',n:1,s:1,v:r=>r.t,f:v=>nf(v,2)},{l:'Costo/t',n:1,v:r=>r.ct,f:money}],L,{stack:false})}</details></div>
 <div class="card pan-in f-platano fcard"><span class="tag t-platano"><span class="dot dy"></span>Finca Plátano · Quinindé</span><h3 style="margin-top:10px">Proyección de cosecha · 8 semanas</h3><p class="mute small">Sale del enfunde: cada racimo enfundado se cosecha 8 semanas después.</p>
  <div class="grid g2 kpis" style="margin:10px 0">${hk('jenf',tRac,v=>nf(v,0),'Racimos por cosechar','',ogE)}${hk('prod',tRac/2,v=>nf(v,0),'Cajas estimadas (racimos ÷ 2)','',ogE)}</div>${grafico(gP)}${tablaDe(gP,'Semana')}</div></div>`;
 const sel=$('#gsem');sel.onchange=()=>{PNL.gSem=+sel.value;re()};$('#gprev').onclick=()=>{PNL.gSem=W[i-1].k;re()};$('#gnext').onclick=()=>{PNL.gSem=W[i+1].k;re()};
 bindSeg(out,'gper',v=>{PNL.gPer=v;re()});bindTips(out)}

/* =================== CONTADORA =================== */
function panContadora(out,re){const T=PNL.cTab;
 out.innerHTML=tabs([['cxc','Cuentas por cobrar'],['sri','Compras para el SRI'],['nom','Nómina de jornales'],['cie','Cierre mensual']],T)+'<div id="ct"></div>';
 bindTabs(out,t=>{PNL.cTab=t;re()});const o=$('#ct');({cxc:conCxC,sri:conSRI,nom:conNom,cie:conCierre})[T](o,re)}

function conCxC(o,re){const F0=facturasPalma().filter(f=>!f.fechaPago);const clis=uniq(F0.map(f=>f.cliente)).sort();const F=F0.filter(f=>!PNL.cCli||f.cliente===PNL.cCli).sort((a,b)=>b.dias-a.dias);
 const tot=sum(F,f=>f.cobrar);const B=TRAMOS.map(([k,l,c])=>{const R=F.filter(f=>tramo(f.dias)===k);return {k,l,c,R,v:sum(R,f=>f.cobrar)}});
 // dona animada por antigüedad
 const r=70,C=2*Math.PI*r;let acc=0;const seg=B.map(x=>{const len=tot?x.v/tot*C:0;const s=len>0?`<circle class="dseg d-${x.c}" r="${r}" cx="90" cy="90" stroke-dasharray="${Math.max(0,len-3)} ${C}" stroke-dashoffset="${-acc}" data-tip="${esc(`<b>${x.l}</b><div><span>${money(x.v)}</span></div><div class="small">${x.R.length} facturas · ${tot?pctTxt(x.v/tot):'0 %'} del total</div>`)}"/>`:'';acc+=len;return s}).join('');
 const og=(R,calc)=>()=>({mod:'Reporte de producción y venta Palma › Cuentas x cobrar',ruta:'palma-prod',antes:()=>{TAB.prodpalma='cxc'},per:'A hoy',calc,cols:OC.vent,rows:R.flatMap(f=>f.filas)});
 const cols=[{l:'Factura',v:f=>fac3(f.factura),h:f=>`<b>${esc(fac3(f.factura))}</b><div class="small mute">${esc(f.factura)}</div>`},{k:'cliente',l:'Cliente'},{l:'Fecha de venta',v:f=>fdate(f.fechaVenta)},{l:'Kg',n:1,s:1,v:f=>f.kg,f:v=>nf(v,0)},{l:'Neto a cobrar',n:1,s:1,v:f=>f.cobrar,f:money},{l:'Días',n:1,v:f=>f.dias,f:v=>nf(v,0)},{l:'Antigüedad',v:f=>TRAMOS.find(t=>t[0]===tramo(f.dias))[1],h:f=>{const t=TRAMOS.find(x=>x[0]===tramo(f.dias));return `<span class="ag ag-${t[2]}">${esc(t[1])}</span>`}}];
 o.innerHTML=`<div class="pan-bar noprint">${selHTML('ccli','Cliente',[['','Todos los clientes'],...clis.map(c=>[c,c])],PNL.cCli)}<button class="ghost" id="cexp">Exportar a Excel</button></div>
 <div class="dash2 est2"><div class="card pan-in"><h3>Por cobrar según antigüedad · Palma</h3><p class="mute small">Días desde la fecha de venta hasta hoy. Toque un sector para ver el monto.</p>
 <div class="donut-w"><svg class="donut" viewBox="0 0 180 180" role="img" aria-label="Cuentas por cobrar por antigüedad"><circle r="${r}" cx="90" cy="90" class="dbg"/>${seg}<text x="90" y="86" text-anchor="middle" class="dt">${esc(money(tot))}</text><text x="90" y="106" text-anchor="middle" class="ds">${F.length} facturas</text></svg>
 <div class="dleg">${B.map(x=>`<div class="pan-in"><span class="ag ag-${x.c}">${esc(x.l)}</span>${cu(x.v,money)}<span class="mute small">${x.R.length} ${x.R.length===1?'factura':'facturas'} <button class="orig" data-o="${ORIG.push(og(x.R,`Facturas pendientes con ${x.l.toLowerCase()} desde la venta.`))-1}" aria-label="¿De dónde sale?">?</button></span></div>`).join('')}</div></div></div>
 <div class="card pan-in"><h3>Resumen</h3><div class="grid kpis">${kpiO('pagos',money(tot),`Total por cobrar${PNL.cCli?' · '+esc(PNL.cCli):''}`,og(F,'Suma del neto a cobrar (99 % del valor, descontada la retención del 1 %) de las facturas sin fecha de pago.'))}
 ${kpiO('jenf',nf(F.length?sum(F,f=>f.dias)/F.length:0,1)+' días','Antigüedad promedio',og(F,'Promedio de días desde la fecha de venta de las facturas pendientes.'))}</div>
 <p class="mute small" style="margin-top:12px">Plátano: las liquidaciones de venta no registran fecha de cobro, por eso no entran en este reporte.</p></div></div>
 <div class="card pan-in" style="margin-top:12px"><h3>Detalle de facturas pendientes</h3>${tabla(cols,F,{stack:true})}</div>`;
 $('#ccli').onchange=e=>{PNL.cCli=e.target.value;re()};$('#cexp').onclick=()=>exportar(cols,F,'Cuentas por cobrar Palma');bindTips(o)}

function conSRI(o,re){const M=mesesConDatos();const mes=PNL.cMes&&M.includes(PNL.cMes)?PNL.cMes:(M.find(k=>k<today().slice(0,7))||M[0]);const a=mes+'-01',b=finMes(mes);
 const Cm=(S.compras||[]).filter(c=>enRango(c.fecha,a,b)).map(c=>({...c,...compraTot(c),origen:'Compras',doc:((c.tipoDoc||'')+' '+(c.nDoc||'')).trim()}));
 const Mc=S.costos.filter(c=>!c.compraId&&c.proveedor&&num(c.total)>0&&!/mano de obra/i.test(c.tipo||'')&&!/^s\/?n$/i.test(c.proveedor)&&enRango(c.fecha,a,b)).map(c=>({...c,ruc:'',doc:c.comprobante||'',sub:num(c.total),iva:null,tot:num(c.total),origen:'Matriz de costos'}));
 const R=[...Cm,...Mc].sort(porFecha);const prov=pivot(R,r=>r.proveedor,{s:r=>r.sub,i:r=>num(r.iva),t:r=>r.tot}).sort((x,y)=>y.t-x.t);
 const cols=[{k:'fecha',l:'Fecha',f:fdate},{l:'Finca',v:r=>FINCAS[r.finca]?.n||''},{k:'proveedor',l:'Proveedor'},{l:'RUC',v:r=>r.ruc||'',h:r=>r.ruc?esc(r.ruc):'<span class="mute small">por completar</span>'},{k:'doc',l:'Comprobante'},{k:'sub',l:'Base imponible',n:1,s:1,f:money},{l:'IVA',n:1,s:1,v:r=>num(r.iva),f:(v,r)=>r&&r.iva==null?'—':money(v)},{k:'tot',l:'Total',n:1,s:1,f:money},{k:'origen',l:'Origen'}];
 const mx=Math.max(1,...prov.map(p=>p.t));
 o.innerHTML=`<div class="pan-bar noprint">${mesSel('cmes','Mes',mes)}<button class="ghost" id="sexp">Exportar a Excel</button></div>
 <div class="grid g4 kpis" style="margin-bottom:12px">${kpiO('compras',money(sum(R,r=>r.sub)),'Base imponible del mes')}${kpiO('pagos',money(sum(Cm,r=>r.iva)),'IVA en compras')}${kpiO('usuarios',nf(prov.length,0),'Proveedores')}${kpiO('revision',nf(R.filter(r=>!r.ruc).length,0),'Comprobantes sin RUC')}</div>
 <div class="card pan-in"><h3>Por proveedor · ${esc(mesLargo(mes))}</h3>${prov.map(p=>`<div class="bar" data-tip="${esc(`<b>${esc(p.k)}</b><div>Base<span>${money(p.s)}</span></div><div>IVA<span>${money(p.i)}</span></div><div class="tt"><i></i>Total<span>${money(p.t)}</span></div><div class="small">${p.n} comprobantes</div>`)}"><span class="lb" title="${esc(p.k)}">${esc(p.k)}</span><span class="trk"><i class="gw" style="--w:${Math.max(2,p.t/mx*100)}%"></i></span><span class="v">${money(p.t)}</span></div>`).join('')||'<p class="mute">Sin compras en el mes.</p>'}
 <p class="note small" style="margin-top:12px">El RUC y el IVA vienen del menú Compras. Los gastos que solo están en la matriz de costos no guardan RUC ni IVA: complételos al registrar la compra para que el reporte quede listo para el SRI. Los pagos de mano de obra van en la pestaña Nómina.</p></div>
 <div class="card pan-in" style="margin-top:12px"><h3>Detalle de compras</h3>${tabla(cols,R,{stack:true,per:50})}</div>`;
 $('#cmes').onchange=e=>{PNL.cMes=e.target.value;re()};$('#sexp').onclick=()=>exportar(cols,R,'Compras SRI '+mesLargo(mes));bindTips(o)}

function conNom(o,re){const fins=['palma','platano'];const A0=S.actividades.filter(a=>a.trabajador&&!esTodo(a.trabajador)&&num(a.total)>0);
 const M=uniq(A0.map(a=>(a.fecha||'').slice(0,7))).sort().reverse();if(!M.length){o.innerHTML='<div class="empty card">Aún no hay actividades con pago.</div>';return}
 const mes=PNL.nMes&&M.includes(PNL.nMes)?PNL.nMes:M[0];const sel=PNL.nFin==='ambas'?fins:[PNL.nFin];
 const A=A0.filter(a=>(a.fecha||'').startsWith(mes)&&sel.includes(a.finca));const sems=uniq(A.map(a=>isoWeek(a.fecha))).sort((x,y)=>x-y);
 const g={aria:'Nómina de jornales por semana',cats:sems.map(s=>{const R=A.filter(a=>isoWeek(a.fecha)===s);return {l:'S'+s,t:`Semana ${s}`,x:`${uniq(R.map(a=>a.trabajador)).length} trabajadores · ${new Set(R.map(a=>a.fecha+'|'+a.trabajador)).size} jornadas en ${nDias(R)} ${nDias(R)===1?'día':'días'}`}}),series:sel.map(f=>({n:'Finca '+FINCAS[f].n,c:f==='palma'?C1:C2,v:sems.map(s=>sum(A.filter(a=>a.finca===f&&isoWeek(a.fecha)===s),a=>a.total))})),stack:1,fmt:money,ax:v=>'$'+fAx(v),h:220};
 const tr=uniq(A.map(a=>a.trabajador)).sort().map(t=>{const R=A.filter(a=>a.trabajador===t);const o={t,fin:uniq(R.map(a=>FINCAS[a.finca].n)).join(', '),dias:new Set(R.map(a=>a.fecha)).size,tot:sum(R,a=>a.total),bono:sum(R,a=>a.bono)};sems.forEach(s=>o['s'+s]=sum(R.filter(a=>isoWeek(a.fecha)===s),a=>a.total));return o}).sort((x,y)=>y.tot-x.tot);
 const cols=[{k:'t',l:'Trabajador'},{k:'fin',l:'Finca'},{k:'dias',l:'Días',n:1,s:1,f:v=>nf(v,0)},...sems.map(s=>({k:'s'+s,l:'Sem '+s,n:1,s:1,f:v=>v?money(v):'—'})),{k:'bono',l:'Bonos',n:1,s:1,f:money},{k:'tot',l:'Total a pagar',n:1,s:1,f:money}];
 const ogN=()=>({mod:'Control de actividades diarias',ruta:(sel.length===1?sel[0]:'palma')+'-act',per:mesLargo(mes),calc:'Suma de la columna Total (jornal × precio + bono) de las actividades del mes, sin las filas «Todo el personal».',cols:OC.act,rows:[...A].sort(porFecha)});
 o.innerHTML=`<div class="pan-bar noprint">${selHTML('nmes','Mes',M.map(k=>[k,mesLargo(k)]),mes)}${segm('nfin',[['ambas','Ambas fincas'],['palma','Palma'],['platano','Plátano']],PNL.nFin)}<button class="ghost" id="nexp">Exportar a Excel</button></div>
 <div class="grid g4 kpis" style="margin-bottom:12px">${kpiO('pagos',money(sum(A,a=>a.total)),'Total nómina del mes',ogN)}${kpiO('usuarios',nf(tr.length,0),'Trabajadores')}${kpiO('jenf',nf(new Set(A.map(a=>a.fecha+'|'+a.trabajador)).size,0),'Jornadas de trabajadores',null,` · en ${nDias(A)} ${nDias(A)===1?'día':'días'}`)}${kpiO('jres',money(sum(A,a=>a.bono)),'Bonos')}</div>
 <div class="card pan-in"><h3>Nómina por semana · ${esc(mesLargo(mes))}</h3>${grafico(g)}</div>
 <div class="card pan-in" style="margin-top:12px"><h3>Rol por trabajador</h3><p class="mute small">Base para los roles de pago y el IESS. Días = fechas distintas en que ese trabajador tuvo alguna labor pagada. La suma de esta columna da las jornadas de trabajadores del mes.</p>${tabla(cols,tr,{stack:true})}</div>`;
 $('#nmes').onchange=e=>{PNL.nMes=e.target.value;re()};bindSeg(o,'nfin',v=>{PNL.nFin=v;re()});$('#nexp').onclick=()=>exportar(cols,tr,'Nomina jornales '+mesLargo(mes))}

function conCierre(o,re){const M=mesesConDatos();const mes=PNL.cierre&&M.includes(PNL.cierre)?PNL.cierre:(M.find(k=>k<today().slice(0,7))||M[0]);const a=mes+'-01',b=finMes(mes),per=mesLargo(mes);
 const fins=['palma','platano'].map(f=>({f,...resultado(f,a,b)}));const T={ing:sum(fins,x=>x.ing),cost:sum(fins,x=>x.cost)};T.ut=T.ing-T.cost;
 const tipos=uniq(fins.flatMap(x=>x.cR.map(c=>c.tipo||'Sin tipo'))).sort();
 const filas=[{c:'Ingresos (ventas netas)',...Object.fromEntries(fins.map(x=>[x.f,x.ing])),t:T.ing,cls:'b'},...tipos.map(t=>({c:'Costo · '+t.replace(/^\d+\.\d+\.\s*/,''),...Object.fromEntries(fins.map(x=>[x.f,-sum(x.cR.filter(c=>(c.tipo||'Sin tipo')===t),c=>c.total)])),t:-sum(fins.flatMap(x=>x.cR).filter(c=>(c.tipo||'Sin tipo')===t),c=>c.total)})),{c:'Total costos',...Object.fromEntries(fins.map(x=>[x.f,-x.cost])),t:-T.cost,cls:'b'},{c:'Utilidad',...Object.fromEntries(fins.map(x=>[x.f,x.ut])),t:T.ut,cls:'b u'},{c:'Margen',pct:1,...Object.fromEntries(fins.map(x=>[x.f,x.mg])),t:T.ing?T.ut/T.ing:null}];
 const fv=(v,r)=>r.pct?(v==null?'—':pctTxt(v)):money(v);
 const cols=[{k:'c',l:'Concepto'},{k:'palma',l:'Palma',n:1,f:fv},{k:'platano',l:'Plátano',n:1,f:fv},{k:'t',l:'Total',n:1,f:fv}];
 o.innerHTML=`<div class="pan-bar noprint">${mesSel('cmc','Mes a cerrar',mes)}<button class="ghost" id="cxl">Descargar Excel</button><button class="pri" id="cpdf">Descargar PDF</button></div>
 <div class="card pan-in print1"><div class="row" style="justify-content:space-between"><div><h2 style="margin:0">Cierre mensual · ${esc(per)}</h2><p class="mute small" style="margin:2px 0 0">Insuplat · ingresos, costos y utilidad por finca</p></div><span class="mute small">Generado el ${fdate(today())}</span></div>
 <div class="grid g4 kpis" style="margin:14px 0">${kpiO('jres',money(T.ing),'Ingresos')}${kpiO('costos',money(T.cost),'Costos')}${kpiO('pagos',money(T.ut),'Utilidad')}${kpiO('revision',T.ing?pctTxt(T.ut/T.ing):'—','Margen')}</div>
 <div class="tw"><table class="cierre"><thead><tr>${cols.map(c=>`<th class="${c.n?'n':''}">${c.l}</th>`).join('')}</tr></thead><tbody>${filas.map(r=>`<tr class="${r.cls||''}">${cols.map(c=>`<td class="${c.n?'n':''} ${c.n&&!r.pct&&num(r[c.k])<0?'neg':''}">${esc(c.f?c.f(r[c.k],r):r[c.k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
 <p class="mute small" style="margin-top:10px">Ingresos de Palma: neto a cobrar de las facturas con fecha de venta en el mes. Ingresos de Plátano: total neto de las liquidaciones. Costos: matriz de costo de producción de cada finca (incluye mano de obra, insumos y transporte).</p></div>`;
 $('#cmc').onchange=e=>{PNL.cierre=e.target.value;re()};$('#cxl').onclick=()=>exportar(cols.map(c=>c.n?{...c,v:r=>r.pct?(r[c.k]==null?'':r2(r[c.k]*100)):r[c.k]}:c),filas,'Cierre mensual '+per);$('#cpdf').onclick=()=>imprimir('Cierre mensual '+per)}

function imprimir(t){const old=document.title;document.title='Insuplat - '+t;document.documentElement.classList.add('imp');setTimeout(()=>{print();document.title=old;document.documentElement.classList.remove('imp')},60)}

/* =================== PRESIDENTA =================== */
function panPresidenta(out,re){const M=mesesConDatos();const mes=PNL.pMes&&M.includes(PNL.pMes)?PNL.pMes:(M.find(k=>k<today().slice(0,7))||M[0]); // por defecto, el último mes cerrado
 const a=mes+'-01',b=finMes(mes),ma=mesAnt(mes),y0=mes.slice(0,4)+'-01-01';const per=mesLargo(mes);
 const R=f=>resultado(f,a,b),Ra=f=>resultado(f,ma+'-01',finMes(ma)),Ry=f=>resultado(f,y0,b);
 const fins=['palma','platano'].map(f=>({f,m:R(f),a:Ra(f),y:Ry(f)}));const tot=k=>({ing:sum(fins,x=>x[k].ing),cost:sum(fins,x=>x[k].cost)});const Tm=tot('m'),Ta=tot('a'),Ty=tot('y');[Tm,Ta,Ty].forEach(t=>{t.ut=t.ing-t.cost;t.mg=t.ing?t.ut/t.ing:null});
 const F=facturasPalma().filter(f=>!f.fechaPago),f30=F.filter(f=>f.dias>30);const A=alertas();
 // semáforo: verde = margen ≥ 15 % y sin facturas de +30 días; amarillo = margen entre 0 y 15 % o con avisos; rojo = pérdida
 const luz=x=>{const r=x.m;if(!r.ing&&!r.cost)return ['gr','Sin movimientos','No hay ventas ni costos registrados en el mes.'];
  if(r.ut<0)return ['cr','Rojo',r.ing?`Pérdida de ${money(-r.ut)} en el mes: los costos superan las ventas.`:`Costos de ${money(r.cost)} sin ventas registradas en el mes.`];
  const av=x.f==='palma'?A.filter(z=>z.n>=2).length:0;if(r.mg<.15||av)return ['wa','Amarillo',`Margen de ${pctTxt(r.mg)}${av?` y ${av} ${av===1?'alerta':'alertas'} por revisar`:''}.`];
  return ['ok','Verde',`Margen de ${pctTxt(r.mg)} y sin alertas importantes.`]};
 const sem=x=>{const [c,l,d]=luz(x);return `<div class="card sema pan-in fcard f-${x.f}"><div class="lamp" role="img" aria-label="Semáforo ${l}"><i class="${c==='cr'?'on cr':''}"></i><i class="${c==='wa'?'on wa':''}"></i><i class="${c==='ok'?'on ok':''}"></i></div>
  <div><span class="tag ${FINCAS[x.f].cls}"><span class="dot ${FINCAS[x.f].dot}"></span>Finca ${FINCAS[x.f].n}</span><h3 style="margin:8px 0 2px">${esc(l)}</h3><p class="small mute" style="margin:0">${esc(d)}</p>
  <div class="sm3"><div><span>Ventas</span><b>${money(x.m.ing)}</b></div><div><span>Costos</span><b>${money(x.m.cost)}</b></div><div><span>Utilidad</span><b class="${x.m.ut<0?'neg':''}">${money(x.m.ut)}</b></div></div></div></div>`};
 const og=(f,k,que)=>{const x=fins.find(z=>z.f===f);return ogRes(f,x[k],k==='y'?'Año '+mes.slice(0,4):per,que)};
 const kp=(ic,v,f,lab,d,sub)=>`<div class="kpi hk pan-in"><span class="kic">${ico(ic)}</span>${cu(v,f)}<span>${lab}${d}</span><span class="ly">${sub}</span></div>`;
 // ingresos vs costos, 6 meses
 const K=ultMeses(6,mes);const S6=K.map(k=>{const r=['palma','platano'].map(f=>resultado(f,k+'-01',finMes(k)));return {k,ing:sum(r,x=>x.ing),cost:sum(r,x=>x.cost)}});
 const g={aria:'Ingresos y costos de las dos fincas por mes',cats:S6.map(s=>({l:mesLbl(s.k),t:mesLargo(s.k),x:`Utilidad ${money(s.ing-s.cost)}`})),series:[{n:'Ingresos',c:C1,v:S6.map(s=>s.ing)},{n:'Costos',c:C2,v:S6.map(s=>s.cost)}],fmt:money,ax:v=>'$'+fAx(v),h:230,hi:5};
 // producción acumulada del año contra meta (meta editable, guardada en este navegador)
 const yr=mes.slice(0,4),Pa=S.prod_palma.filter(p=>(p.fecha||'').startsWith(yr)&&p.fecha<=b),Pl=(S.cosecha||[]).filter(c=>(c.fecha||'').startsWith(yr)&&c.fecha<=b);
 const kgY=sum(Pa,p=>p.kg),cjY=sum(Pl,c=>c.cajas),kgLY=sum(S.prod_palma.filter(p=>(p.fecha||'').startsWith(String(yr-1))),p=>p.kg),cjLY=sum((S.cosecha||[]).filter(c=>(c.fecha||'').startsWith(String(yr-1))),c=>c.cajas);
 const meta=k=>num(localStorage.getItem('insuplat_meta_'+k+'_'+yr));
 const ring=(k,v,u,ly,col)=>{const mt=meta(k),ref=mt||ly,p=ref?Math.min(1,v/ref):0,r=46,C=2*Math.PI*r;
  return `<div class="ring pan-in"><svg viewBox="0 0 120 120" role="img" aria-label="${esc(u)} acumulado ${ref?pctTxt(v/ref)+' de la '+(mt?'meta':'producción del año anterior'):''}"><circle r="${r}" cx="60" cy="60" class="rbg"/><circle r="${r}" cx="60" cy="60" class="rfg" style="stroke:${col};--c:${C};--o:${C*(1-p)}" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p)}"/><text x="60" y="58" text-anchor="middle" class="rt">${ref?nf(v/ref*100,0)+' %':'—'}</text><text x="60" y="76" text-anchor="middle" class="rs">${mt?'de la meta':ly?'vs. '+(yr-1):'sin meta'}</text></svg>
  <div><span class="mute small">${esc(u)} acumulado ${yr}</span>${cu(v,x=>nf(x,0))}<label class="noprint mt">Meta anual<input type="number" min="0" data-meta="${k}" value="${mt||''}" placeholder="Escriba la meta"></label>${ly?`<span class="mute small">${yr-1}: ${nf(ly,0)}</span>`:''}</div></div>`};
 out.innerHTML=`<div class="pan-bar noprint">${mesSel('pmes2','Mes',mes)}<button class="pri" id="ppdf">Informe PDF para directorio</button></div>
 <div class="print1"><div class="pr-only"><h2 style="margin:0">Informe de directorio · ${esc(per)}</h2><p class="mute small">Insuplat · Palma (Las Golondrinas) y Plátano (Quinindé) · generado el ${fdate(today())}</p></div>
 <div class="grid g2 semas">${fins.map(sem).join('')}</div>
 <div class="grid g4 kpis" style="margin:12px 0">${kp('jres',Tm.ing,money,'Ingresos del mes',delta(Tm.ing,Ta.ing),`En el año: ${money(Ty.ing)}`)}${kp('costos',Tm.cost,money,'Costos del mes',delta(Tm.cost,Ta.cost,1),`En el año: ${money(Ty.cost)}`)}
 ${kp('pagos',Tm.ut,money,'Utilidad del mes','',`${esc(MESES[+ma.slice(5)-1])}: ${money(Ta.ut)} · en el año: ${money(Ty.ut)}`)}${kp('revision',Tm.mg==null?0:Tm.mg*100,v=>Tm.mg==null?'—':nf(v,1)+' %','Margen del mes',Ta.mg!=null&&Tm.mg!=null?` <em class="dl ${Tm.mg>=Ta.mg?'up':'dn'}">${Tm.mg>=Ta.mg?'▲':'▼'} ${nf(Math.abs(Tm.mg-Ta.mg)*100,1)} pts</em>`:'',`En el año: ${Ty.mg==null?'—':pctTxt(Ty.mg)}`)}</div>
 <div class="dash2 est2"><div class="card pan-in"><h3>Ingresos y costos · últimos 6 meses</h3><p class="mute small">Las dos fincas juntas. Toque un mes para ver la utilidad.</p>${grafico(g)}${tablaDe(g,'Mes')}</div>
 <div class="card pan-in"><h3>Producción acumulada del año</h3><div class="rings">${ring('palma',kgY,'Kg de Palma',kgLY,'var(--s1)')}${ring('platano',cjY,'Cajas de Plátano',cjLY,'var(--s2)')}</div></div></div>
 <div class="dash2 est2" style="margin-top:12px"><div class="card pan-in"><h3>Cuentas por cobrar</h3><div class="grid g2 kpis">${kpiO('pagos',money(sum(F,f=>f.cobrar)),`Total por cobrar · ${F.length} facturas`,()=>({mod:'Reporte de producción y venta Palma › Cuentas x cobrar',ruta:'palma-prod',antes:()=>{TAB.prodpalma='cxc'},per:'A hoy',calc:'Suma del neto a cobrar de las facturas sin fecha de pago.',cols:OC.vent,rows:F.flatMap(f=>f.filas)}))}${kpiO('revision',nf(f30.length,0),`Facturas con más de 30 días · ${money(sum(f30,f=>f.cobrar))}`)}</div></div>
 <div class="card pan-in"><h3>Alertas importantes</h3><div class="alrs">${listaAlertas(A,4)}</div></div></div></div>`;
 $('#pmes2').onchange=e=>{PNL.pMes=e.target.value;re()};$('#ppdf').onclick=()=>imprimir('Informe de directorio '+per);
 out.querySelectorAll('[data-meta]').forEach(i=>i.onchange=()=>{try{localStorage.setItem('insuplat_meta_'+i.dataset.meta+'_'+yr,String(Math.max(0,num(i.value))))}catch(_){}re()});bindTips(out)}


/* ============ instalar la app ============
   Android y computadora (Chrome, Edge): el navegador avisa con beforeinstallprompt (se captura en index.html) y el botón abre su ventana.
   iPhone y iPad no tienen esa ventana: se muestran los pasos. Dentro de la app instalada no aparece ningún botón. */
const INSTALADA=()=>['standalone','minimal-ui','window-controls-overlay'].some(m=>matchMedia(`(display-mode:${m})`).matches)||navigator.standalone===true;
const EQUIPO=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(navigator.userAgent)?'android':'pc';
function botonInstalar(){const ver=!INSTALADA()&&(!!window.INSTALAR||EQUIPO!=='pc');document.querySelectorAll('[data-inst]').forEach(b=>{b.hidden=!ver;b.onclick=instalar})}
async function instalar(){const ev=window.INSTALAR;
 if(ev){window.INSTALAR=null;try{await ev.prompt();await ev.userChoice}catch(e){console.error(e)}botonInstalar();return}
 if(EQUIPO==='ios'){const n=COLA.todo().length;const comp='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  // En iPhone la app instalada guarda sus datos aparte de Safari: lo pendiente se quedaría en Safari.
  modal('Instalar en iPhone o iPad',(n?`<p class="perr"><b>Primero envíe lo pendiente.</b> Aquí hay ${plural(n,'registro','registros')} sin enviar. La app instalada no los verá: ingrese aquí con internet y espere a que se envíen antes de instalar.</p>`:'')+`<ol class="pasos"><li>Abra esta página en Safari y toque <b>Compartir</b> ${comp}. Si no lo ve, toque primero los tres puntos <b>···</b>.</li><li>Baje en la lista y toque <b>Agregar a Inicio</b>. Si no aparece, toque antes <b>Ver más</b>.</li><li>Si sale la opción <b>Abrir como app web</b>, déjela encendida.</li><li>Toque <b>Agregar</b>. Abra Insuplat desde su ícono e ingrese una vez con internet.</li></ol>`);return}
 modal('Instalar en Android','<ol class="pasos"><li>Abra esta página en <b>Chrome</b> y toque los tres puntos <b>⋮</b> de arriba.</li><li>Toque <b>Agregar a la pantalla principal</b> o <b>Instalar app</b>.</li><li>Confirme con <b>Instalar</b>.</li></ol><p class="mute small">Si ya la instaló, ábrala desde el ícono de Insuplat en su teléfono.</p>')}
addEventListener('instalable',botonInstalar);addEventListener('appinstalled',()=>{window.INSTALAR=null;document.querySelectorAll('[data-inst]').forEach(b=>b.hidden=true);toast('Insuplat quedó instalada. Ábrala desde su ícono')});
// Pide al equipo no borrar los registros pendientes por falta de espacio (solo en la app instalada: en ella no molesta con preguntas).
if(INSTALADA())navigator.storage?.persist?.().catch(()=>{});
// Actualización automática: la página puede quedar abierta días sin recargarse. Cada 5 minutos, al volver a ella y al cambiar de pantalla
// compara su versión con la publicada. Si hay una nueva, la carga sola al cambiar de pantalla o tras 2 minutos sin uso; nunca con una
// ventana abierta, algo escrito sin guardar o un envío en curso. Lo guardado sin internet (COLA) y la sesión no se pierden al recargar.
const verDe=t=>(/Versión (\d[\d.]*)/.exec(t)||[])[1],MIVER=verDe($('meta[name="publicacion"]').content),VERVISTA=verDe($('#login .ver').textContent);
const ACT={v:'',lista:false,visto:Date.now(),uso:Date.now(),sucio:false,cargando:false};
// La versión nueva está lista cuando sw.js ya guardó todos sus archivos: así la recarga no vuelve a abrir la anterior con señal lenta.
async function copiaLista(v){if(!navigator.serviceWorker?.controller)return true;try{const r=await caches.match('index.html');return !!r&&verDe(await r.text())===v}catch(e){return true}}
const ocupada=()=>$('#dlg').open||ENTRANDO||RED.enviando||SB.curso>0||Date.now()-SB.fin<3000;
const escribiendo=()=>ACT.sucio||(!ME&&!!($('#lc').value||$('#lp').value));
// Un solo intento automático por versión cada 10 minutos, para no recargar en círculo si algo falla.
function intento(v){try{const x=JSON.parse(sessionStorage.getItem('insuplat_act')||'null');if(x&&x.v===v&&Date.now()-x.t<600000)return false;sessionStorage.setItem('insuplat_act',JSON.stringify({v,t:Date.now()}));return true}catch(e){return false}}
function actualizaSola(){if(!ACT.lista||ACT.cargando||navigator.onLine===false||RED.off||ocupada()||escribiendo()||!intento(ACT.v))return false;ACT.cargando=true;location.reload();return true}
async function buscaVersion(min=60000){if(navigator.onLine===false||Date.now()-ACT.visto<min)return;ACT.visto=Date.now();
 try{const reg=await navigator.serviceWorker?.getRegistration();reg?.update().catch(()=>{});
  const r=await fetch('index.html',{cache:'no-cache'});if(!r.ok)return;const v=verDe(await r.text());if(!v)return;
  if(v===MIVER){ACT.v='';ACT.lista=false;$('#nueva').hidden=true;return}
  ACT.v=v;$('#nueva').hidden=false;ACT.lista=await copiaLista(v)}catch(e){}}
async function revisaVersion(){if(ACT.v&&!ACT.lista)ACT.lista=await copiaLista(ACT.v);if(Date.now()-ACT.uso>120000)actualizaSola()}
['pointerdown','keydown','wheel','touchmove','input'].forEach(t=>addEventListener(t,()=>{ACT.uso=Date.now()},{passive:true,capture:true}));
$('#main').addEventListener('input',e=>{if(e.target.matches('textarea,input'))ACT.sucio=true});
addEventListener('hashchange',e=>{ACT.sucio=false;if(actualizaSola())e.stopImmediatePropagation();else buscaVersion()},{capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;revisaVersion();buscaVersion()});
addEventListener('online',()=>buscaVersion());
setInterval(()=>buscaVersion(290000),300000);setInterval(revisaVersion,15000);
$('#nueva button').onclick=()=>{if($('#dlg').open){toast('Primero guarde o cierre la ventana abierta');return}location.reload()};
try{const x=JSON.parse(sessionStorage.getItem('insuplat_act')||'null');if(x&&x.v===MIVER){sessionStorage.removeItem('insuplat_act');setTimeout(()=>toast('Insuplat se actualizó a la versión '+VERVISTA),1500)}}catch(e){}

/* ============ arranque ============ */
botonInstalar();
(async()=>{
 $('#lf').onsubmit=entrar;$('#lver').onclick=()=>verClave($('#lp').type==='password');
 if(CFG.modo!=='supabase'){await sembrar();$('#demousers').innerHTML=`<p>Cédulas provisionales (la asistente las cambia por las reales en «Usuarios»). Clave temporal: <b>${CLAVE0}</b></p><ul style="padding-left:18px;margin:0">${USU0.map((u,i)=>`<li>${'000000000'+(i+1)} · ${esc(u[0])} (${esc(u[1])})</li>`).join('')}</ul>`}else $('#demoinfo').hidden=true;
 // Mantener la sesión al refrescar la página: se guarda en este navegador hasta que el usuario pulse «Salir» o la sesión venza.
 const ses=SES.get();
 if(ses){const sb=CFG.modo==='supabase',foto=sb?await FOTO.lee(ses.ced):null;
  try{if(sb)SB.tok=ses.t;if(foto&&navigator.onLine===false)throw errRed();await cargarTodo(foto?12000:undefined);ME=(S.usuarios||[]).find(u=>sb?u.cedula===ses.ced:u.id===ses.id);
   if(ME&&ME.activo!==false){listo();$('#login').hidden=true;$('#app').hidden=false;go()}
   else{if(ME||!sb)SES.del();ME=null;SB.tok=null;$('#lc').value=sb?ses.ced:'';$('#lerr').textContent='Su sesión terminó. Ingrese de nuevo.'}}
  catch(e){console.error(e);ME=null;
   if(e.red&&foto){[...TABLAS,'control_prod'].forEach(t=>S[t]=foto.T[t]||[]);ME=foto.yo;RED.off=RED.soloAct=true;superponer();$('#login').hidden=true;$('#app').hidden=false;go();pintaRed()}
   else{SB.tok=null;if(!e.red)SES.del();$('#lerr').textContent='No se pudo conectar. Revise su internet y recargue la página.'}}}
 if(!ME)avisoIngreso();
 document.documentElement.classList.remove('ses');
})();
}
