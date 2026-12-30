// El catálogo, la cuenta de espacio y el radio de muestra. COMPLEMENTOS lo escribe construir.js.
{
const $ = (id) => document.getElementById(id);
const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const INGLES = document.documentElement.lang === 'en';
const di = (es, en) => (INGLES ? en : es);
const IMG = di('img/', 'img/en/'); // las pantallas del radio en cada idioma
const CLAVE = 'complementos-elegidos';
const ESPACIO = 256 * 1024;
const POR_PAGINA = 9; // como el menú del radio
const ids = COMPLEMENTOS.map((c) => c.id);
const kb = (n) => Math.round(n / 1024) + ' KB';
const icono = (c) => `<i class="mascara" style="--i:url(img/icono-${c.icono ? escapar(c.id) : 'comun'}.png)"></i>`;

let elegidos = new Set(ids);
try {
  const guardado = JSON.parse(localStorage.getItem(CLAVE));
  if (Array.isArray(guardado)) elegidos = new Set(guardado.filter((id) => ids.includes(id)));
} catch (e) { /* ventana privada */ }

/* ---- catálogo ---- */
const grupos = [...new Set(COMPLEMENTOS.map((c) => c.grupo))];
$('lista').innerHTML = grupos.map((g) => `<fieldset><legend>${escapar(g)}</legend>${COMPLEMENTOS.filter((c) => c.grupo === g).map((c) => `
  <label class="fila"><span class="icono">${icono(c)}</span>
    <span><h3>${escapar(c.nombre)}</h3><p>${escapar(c.texto)}</p>${c.nota ? `<p class="nota">${escapar(c.nota)}.</p>` : ''}
      <small>${di(`Ocupa ${kb(c.ocupa)}. Abierto usa ${kb(c.ram)} de RAM.`, `Takes ${kb(c.ocupa)}. Uses ${kb(c.ram)} of RAM while open.`)}</small></span>
    <input type="checkbox" role="switch" id="c-${escapar(c.id)}" value="${escapar(c.id)}" aria-label="${escapar(c.nombre)}"></label>`).join('')}</fieldset>`).join('');
const cajas = [...$('lista').querySelectorAll('input')];

const RAPIDO = [[di('Todos', 'All'), () => ids], [di('Sin juegos', 'No games'), () => COMPLEMENTOS.filter((c) => c.grupo !== di('Juegos', 'Games')).map((c) => c.id)],
  [di('Para satélites', 'For satellites'), () => ['satellites', 'sstv', 'aprsqr']], [di('Ninguno', 'None'), () => []]];
$('rapido').innerHTML = RAPIDO.map(([n], i) => `<button type="button" data-i="${i}">${n}</button>`).join('');
const iguales = (lista) => lista.length === elegidos.size && lista.every((id) => elegidos.has(id));

/* ---- radio ---- */
let aqui = 0;
let abierto = null;
let tema = 'noche';
try { if (localStorage.getItem('tema-del-radio') === 'dia') tema = 'dia'; } catch (e) { /* ventana privada */ }
const puestos = () => COMPLEMENTOS.filter((c) => elegidos.has(c.id));

function pantalla() {
  const p = $('pantalla');
  p.className = `pantalla ${tema}`;
  document.querySelectorAll('#tema button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tema === tema));
  const lista = puestos();
  aqui = Math.max(0, Math.min(aqui, lista.length - 1));
  if (abierto && elegidos.has(abierto.id) && abierto.pantalla) {
    p.innerHTML = `<img class="foto" src="${IMG}${tema}/${escapar(abierto.id)}.png" width="240" height="320" alt="${escapar(abierto.nombre)} ${di('en la pantalla del radio', 'on the radio screen')}">`;
    return;
  }
  abierto = null;
  const desde = Math.floor(aqui / POR_PAGINA) * POR_PAGINA;
  p.innerHTML = `<div class="p-arriba">${di('Complementos', 'Add-ons')} <span>${lista.length ? `${aqui + 1}/${lista.length}` : '0'}</span></div>` + (lista.length
    ? `<div class="p-menu">${lista.slice(desde, desde + POR_PAGINA).map((c, i) => `<button type="button" data-n="${desde + i}"${desde + i === aqui ? ' class="aqui"' : ''}>${icono(c)}${escapar(c.corto ?? c.nombre)}</button>`).join('')}</div>`
    : `<div class="p-vacio">${di('Sin complementos. Enciende alguno en la lista.', 'No add-ons. Turn one on in the list.')}</div>`) +
    `<div class="p-abajo"><span>☰ ${di('Abrir', 'Open')}</span><span><b>1-9</b> ${di('Directo', 'Direct')}</span><b>${di('Volver', 'Back')}</b></div>`;
}
const abrir = (c) => { if (c) { abierto = c; pantalla(); } };
$('pantalla').addEventListener('click', (e) => {
  const b = e.target.closest('[data-n]');
  if (b) { aqui = Number(b.dataset.n); abrir(puestos()[aqui]); } else if (abierto) { abierto = null; pantalla(); }
});
const TECLAS = {menu: () => abrir(puestos()[aqui]), volver: () => { abierto = null; }, arriba: () => mover(-3), abajo: () => mover(3), izquierda: () => mover(-1), derecha: () => mover(1)};
function mover(n) {
  const total = puestos().length;
  if (abierto || !total) return;
  aqui = Math.max(0, Math.min(total - 1, aqui + n));
}
document.querySelector('.teclas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-t]');
  if (!b) return;
  const n = Number(b.dataset.t);
  if (!n) TECLAS[b.dataset.t]();
  else if (!abierto) {
    const cual = Math.floor(aqui / POR_PAGINA) * POR_PAGINA + n - 1;
    if (puestos()[cual]) { aqui = cual; abierto = puestos()[cual]; }
  }
  pantalla();
});

$('tema').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tema]');
  if (!b) return;
  tema = b.dataset.tema;
  try { localStorage.setItem('tema-del-radio', tema); } catch (err) { /* ventana privada */ }
  pantalla();
});

/* ---- todo junto ---- */
function mostrar() {
  for (const c of cajas) {
    c.checked = elegidos.has(c.value);
    c.closest('.fila').classList.toggle('si', c.checked);
  }
  document.querySelectorAll('#rapido button').forEach((b) => b.setAttribute('aria-pressed', iguales(RAPIDO[b.dataset.i][1]())));
  const lista = puestos();
  const usa = lista.reduce((n, c) => n + c.ocupa, 0);
  $('cuantos').textContent = `${lista.length} ${lista.length === 1 ? di('complemento', 'add-on') : di('complementos', 'add-ons')}`;
  $('espacio').textContent = usa > ESPACIO ? di(`Sobran ${kb(usa - ESPACIO)}: quita alguno`, `${kb(usa - ESPACIO)} too many: remove one`) : di(`${kb(usa)} de 256 KB`, `${kb(usa)} of 256 KB`);
  $('medidor').setAttribute('aria-valuenow', Math.round(usa / 1024));
  $('medidor').firstElementChild.style.width = Math.min(100, 100 * usa / ESPACIO) + '%';
  const destino = `cps/index.html?lang=${di('es', 'en')}#instalar` + lista.map((c) => '-' + c.id).join('');
  $('irInstalar').href = $('irInstalar2').href = destino;
  $('irInstalar').textContent = lista.length ? di('Instalar', 'Install') : di('Solo el firmware', 'Firmware only');
  pantalla();
  try { localStorage.setItem(CLAVE, JSON.stringify([...elegidos])); } catch (e) { /* ventana privada */ }
}
$('lista').addEventListener('submit', (e) => e.preventDefault());
$('lista').addEventListener('change', (e) => {
  const {value, checked} = e.target;
  elegidos[checked ? 'add' : 'delete'](value);
  if (checked) aqui = puestos().findIndex((c) => c.id === value);
  abierto = null;
  mostrar();
});
$('rapido').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (b) { elegidos = new Set(RAPIDO[b.dataset.i][1]().filter((id) => ids.includes(id))); aqui = 0; abierto = null; mostrar(); }
});

if (!('serial' in navigator)) {
  $('navegador').hidden = false;
  $('navegador').textContent = di('Este navegador no puede hablar con el radio. Puedes elegir aquí, pero para instalar abre la página en Chrome o Edge, en un computador.',
    'This browser cannot talk to the radio. You can choose here, but to install, open the page in Chrome or Edge on a computer.');
}
mostrar();

// El CPS instala siempre la última versión publicada: el pie dice cuál es. Sin respuesta queda la de cuando se armó la página
fetch('https://raw.githubusercontent.com/vargasmiguel/OpenDMR/publicado/paquete.json', {cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer'})
  .then((r) => (r.ok ? r.json() : null)).then((p) => {
    if (!/^[0-9a-f]{7,40}$/.test(p?.commit)) return;
    const fecha = /^\d{4}-\d\d-\d\d/.exec(p.compilado)?.[0];
    $('version').textContent = di('Versión ', 'Version ') + p.commit.slice(0, 7) + (fecha ? di(', del ', ', ') + fecha : '');
  }).catch(() => { /* sin internet */ });
}
