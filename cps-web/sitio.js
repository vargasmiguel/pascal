// Une el CPS con la página: le pide la última versión publicada, marca los complementos que se eligieron en la página
// y lleva a cada paso. El resto es el CPS tal cual; la descarga y su revisión son suyas (radio/latest.js).
import {language} from './i18n.js';
import {marcarElegidos} from './ui/pages/addons.js';
import {currentRelease} from './radio/assets.js';
import {RadioLink} from './radio/link.js';
import {autoLatest, descarga} from './ui/release.js';
import {app, render} from './ui/state.js';

const aviso = document.getElementById('sitioAviso');
const pasos = [...document.querySelectorAll('[data-paso]')];

// La barra va en español, y en inglés cuando el CPS está en cualquier otro idioma
const di = ({es, en}) => (language() === 'es' ? es : en);
let ultimo = {es: 'Descargando la última versión…', en: 'Downloading the latest version…'};
let malo = false;
let enlace = false;

function pintar() {
    document.querySelectorAll('.sitio [data-es]').forEach((el) => {
        el.textContent = di(el.dataset);
    });
    document.getElementById('sitioMarca').href = di({es: '../index.html', en: '../en.html'});
    aviso.textContent = di(ultimo);
    aviso.classList.toggle('mal', malo);
    if (enlace) {
        const a = document.createElement('a');
        a.href = location.href;
        a.target = '_blank';
        a.textContent = di({es: 'Abrir', en: 'Open'});
        aviso.append(' ', a);
    }
}
function decir(texto, mal = false, conEnlace = false) {
    [ultimo, malo, enlace] = [texto, mal, conEnlace];
    pintar();
}
pintar();
new MutationObserver(pintar).observe(document.documentElement, {attributeFilter: ['lang']}); // cambió el idioma del CPS

const elegidos = (() => { // null: se abrió el CPS sin elegir nada
    const m = /^#instalar(?:-([a-z0-9-]*))?$/.exec(location.hash);
    return m ? (m[1] ?? '').split('-').filter(Boolean) : null;
})();

function ir(paso) {
    if (paso === 'conectar') {
        if (!app.link?.connected) {
            document.getElementById('btnConnect').click();
        }
        return;
    }
    if (app.busy || app.flasher.isBusy()) {
        return;
    }
    if (paso === 'copia') {
        app.flasher.showTask('backup');
    }
    app.tab = {copia: 'flasher', complementos: 'addons', idioma: 'languages'}[paso];
    render();
}
pasos.forEach((b) => b.addEventListener('click', () => ir(b.dataset.paso)));

// render() rehace #content en cada cambio: ahí se ve en qué paso va y si ya hay un paquete cargado
new MutationObserver(() => {
    const actual = {flasher: 'copia', addons: 'complementos', languages: 'idioma'}[app.tab];
    pasos.forEach((b) => b.toggleAttribute('aria-current', b.dataset.paso === actual));
    revisarPaquete();
}).observe(document.getElementById('content'), {childList: true});

// La primera vez que se leen los complementos del radio, los que ya tiene quedan marcados
function conservarLosDelRadio() {
    let valor = app.radioAddons;
    let hecho = false;
    Object.defineProperty(app, 'radioAddons', {configurable: true, enumerable: true, get: () => valor, set: (v) => {
        valor = v;
        if (v?.found && !hecho) {
            hecho = true;
            marcarElegidos(elegidos);
        }
    }});
}

let paquete = null; // el que ya se atendió
let fallo = false;

function revisarPaquete() {
    const actual = currentRelease();
    if (actual && actual !== paquete) { // la última versión o una carpeta: las marcas empiezan otra vez
        paquete = actual;
        if (elegidos) {
            marcarElegidos(elegidos);
            queueMicrotask(render);
        }
        avisarListo();
    } else if (!actual && descarga.state === 'failed' && !fallo) {
        fallo = true;
        decir({es: 'No se pudo descargar la última versión. En Instalar puedes intentar otra vez o usar una carpeta.',
            en: 'The latest version could not be downloaded. Under Install you can try again or use a folder.'}, true);
    } else if (!actual && descarga.state === 'loading' && fallo) {
        fallo = false;
        decir({es: 'Descargando la última versión…', en: 'Downloading the latest version…'});
    }
}

function avisarListo() {
    if (window.top !== window) {
        decir({es: 'Para conectar el radio, abre esta página en su propia pestaña.', en: 'To connect the radio, open this page in its own tab.'}, true, true);
    } else if (!RadioLink.supported()) {
        decir({es: 'Este navegador no puede usar el cable. Abre la página en Chrome o Edge, en un computador.',
            en: 'This browser cannot use the cable. Open the page in Chrome or Edge on a computer.'}, true);
    } else {
        decir({es: 'Firmware cargado. Haz la copia antes de instalar: guarda la calibración de tu radio.',
            en: 'Firmware loaded. Back up before installing: the backup keeps your radio\'s calibration.'});
    }
}

if (elegidos) {
    conservarLosDelRadio();
    app.tab = 'addons';
}
autoLatest();
render();
setInterval(revisarPaquete, 400); // la portada del CPS no se rehace al terminar la descarga
