// Arma la página en publico/ con: sitio.json (nombre y enlaces), complementos.json (textos), pagina/ (la página),
// cps/ + cps-web/ (el CPS y lo que lo une a la página) y paquete/ (firmware y complementos).
//   node construir.js
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.join(RAIZ, 'publico');
const en = (...p) => path.join(RAIZ, ...p);
const texto = (p) => fs.readFileSync(p, 'utf8');
const escapar = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

if (!fs.existsSync(en('paquete')) || !fs.existsSync(en('cps'))) { // el repositorio no los guarda: se bajan
    await import('./actualizar.js');
}

const sitio = JSON.parse(texto(en('sitio.json')));
sitio.direccion = (process.env.DIRECCION || sitio.direccion).replace(/\/+$/, ''); // GitHub Pages da la suya al publicar
if (sitio.contador && !/^[a-z0-9][a-z0-9-]*$/.test(sitio.contador)) {
    throw new Error('contador, en sitio.json, es solo el código: "pascal", no la dirección completa');
}
const base = sitio.direccion ? new URL(sitio.direccion + '/').pathname : '/';
const fichas = JSON.parse(texto(en('complementos.json')));

function archivos(dir, base = dir) {
    return fs.readdirSync(dir, {withFileTypes: true}).filter((d) => !d.name.startsWith('.')).flatMap((d) => {
        const p = path.join(dir, d.name);
        return d.isDirectory() ? archivos(p, base) : [path.relative(base, p).split(path.sep).join('/')];
    }).sort();
}

/* ---- los complementos: tamaño, RAM, versión e icono salen del propio .mod ---- */

function crc32(b) {
    let c = ~0;
    for (const x of b) {
        c ^= x;
        for (let i = 0; i < 8; i++) {
            c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
        }
    }
    return ~c >>> 0;
}

function png(lado, alfa) { // blanco con transparencia
    const trozo = (tipo, datos) => {
        const cuerpo = Buffer.concat([Buffer.from(tipo, 'latin1'), datos]);
        const largo = Buffer.alloc(4);
        const suma = Buffer.alloc(4);
        largo.writeUInt32BE(datos.length);
        suma.writeUInt32BE(crc32(cuerpo));
        return Buffer.concat([largo, cuerpo, suma]);
    };
    const cabeza = Buffer.alloc(13);
    cabeza.writeUInt32BE(lado, 0);
    cabeza.writeUInt32BE(lado, 4);
    cabeza.set([8, 6, 0, 0, 0], 8);
    const filas = [];
    for (let y = 0; y < lado; y++) {
        filas.push(0);
        for (let x = 0; x < lado; x++) {
            filas.push(255, 255, 255, alfa[y * lado + x]);
        }
    }
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', cabeza),
        trozo('IDAT', zlib.deflateSync(Buffer.from(filas), {level: 9})), trozo('IEND', Buffer.alloc(0))]);
}

function leerMod(archivo) {
    const b = fs.readFileSync(archivo);
    if (b.length < 128 || b.toString('latin1', 0, 8) !== 'HAMADD01' || crc32(b.subarray(0, 124)) !== b.readUInt32LE(124)) {
        throw new Error(`${archivo}: no es un complemento o está dañado`);
    }
    const cadena = (a, z) => b.toString('utf8', a, z).split('\0')[0];
    const icono = b.readUInt32LE(88);
    let alfa = null;
    if (icono) {
        const d = b.subarray(128 + icono, 128 + icono + 800); // 40 x 40, dos puntos por byte
        alfa = [...d].flatMap((x) => [(x >> 4) * 17, (x & 15) * 17]);
    }
    return {id: cadena(36, 48), nombre: cadena(48, 72), version: cadena(72, 84), ram: b.readUInt32LE(24),
        ocupa: Math.ceil(b.length / 4096) * 4096, alfa};
}

/* ---- armar ---- */

fs.rmSync(SALIDA, {recursive: true, force: true});
fs.mkdirSync(path.join(SALIDA, 'paquete'), {recursive: true});
fs.cpSync(en('pagina'), SALIDA, {recursive: true});
fs.cpSync(en('paquete', 'licencias'), path.join(SALIDA, 'paquete', 'licencias'), {recursive: true}); // el firmware lo baja el CPS
fs.cpSync(en('cps'), path.join(SALIDA, 'cps'), {recursive: true});

const mods = archivos(en('paquete', 'addons')).map((f) => leerMod(en('paquete', 'addons', f)));
const orden = (id) => (fichas.findIndex((f) => f.id === id) + 1) || 99;
const lista = mods.sort((a, b) => orden(a.id) - orden(b.id)).map(({alfa, ...m}) => {
    const ficha = fichas.find((f) => f.id === m.id) ?? {nombre: m.nombre, grupo: 'Otros', texto: '', en: {nombre: m.nombre, grupo: 'Other', texto: ''}};
    if (alfa) {
        fs.writeFileSync(path.join(SALIDA, 'img', `icono-${m.id}.png`), png(40, alfa));
    }
    return {...m, ...ficha, icono: !!alfa, pantalla: fs.existsSync(en('pagina', 'img', 'noche', `${m.id}.png`))};
});
for (const f of fichas.filter((x) => !mods.some((m) => m.id === x.id))) {
    console.warn(`Aviso: ${f.id} está en complementos.json pero no en paquete/addons; no sale en la página.`);
}

const version = texto(en('paquete', 'VERSION.txt'));
const kb = (n) => String(Math.round(n / 1024));
const valores = {...sitio, base, cantidad: lista.length, total_kb: kb(lista.reduce((n, m) => n + m.ocupa, 0)),
    version: (version.match(/^commit (\w{7})/m) ?? [, ''])[1], fecha: (version.match(/\d{4}-\d\d-\d\d/) ?? [''])[0]};
const valoresEn = {...valores, ...sitio.en};
const llenar = (t, valores_ = valores) => t
    .replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, k, dentro) => (valores_[k] ? dentro : ''))
    .replace(/\{\{(\w+)\}\}/g, (_, k) => {
        if (!(k in valores_)) {
            throw new Error(`{{${k}}} no está en sitio.json`);
        }
        return escapar(valores_[k]);
    });
const enIngles = lista.map(({en: ingles, corto, nota, ...m}) => ({...m, ...ingles}));
for (const [f, v, l] of [['index.html', valores, lista.map(({en: _, ...m}) => m)], ['en.html', valoresEn, enIngles], ['404.html', valores, []]]) {
    fs.writeFileSync(path.join(SALIDA, f), llenar(texto(en('pagina', f)), v)
        .replace('/*COMPLEMENTOS*/[]', () => JSON.stringify(l).replaceAll('<', '\\u003c')));
}

fs.copyFileSync(en('pagina', ...sitio.icono.split('/')), path.join(SALIDA, 'img', 'icono.svg'));   // el de la pestaña

/* ---- el CPS: su código sin cambios; al final de dos archivos se agrega una puerta para la página ---- */

const cps = (...p) => path.join(SALIDA, 'cps', ...p);
const idiomas = fs.readdirSync(cps('js', 'lang')).filter((f) => f.endsWith('.js') && f !== 'index.js')
    .map((f) => f.slice(0, -3)).sort((a, b) => (b === 'en') - (a === 'en') || a.localeCompare(b));
const nombre = (c) => 'lang_' + c.replace(/\W/g, '_');
fs.writeFileSync(cps('js', 'lang', 'index.js'), idiomas.map((c) => `import {LANG as ${nombre(c)}} from './${c}.js';\n`).join('') +
    `export const LANGS = [${idiomas.map(nombre).join(', ')}];\n`);
for (const [f, ...ruta] of [['addons.js', 'pages'], ['release.js']]) {
    fs.appendFileSync(cps('js', 'ui', ...ruta, f), '\n' + texto(en('cps-web', `agregado-${f}`)));
}
function cambiar(html, busca, pone) {
    if (html.split(busca).length !== 2) {
        throw new Error(`cps/index.html cambió: no encuentro "${busca}" una sola vez`);
    }
    return html.replace(busca, () => pone);
}
let html = texto(cps('index.html'));
html = cambiar(html, '[/* the codes of js/lang/ */]', JSON.stringify(idiomas));
html = cambiar(html, '<head>', '<head>\n    <script>try { const l = new URLSearchParams(location.search).get(\'lang\'); if (l || !localStorage.getItem(\'lang\')) localStorage.setItem(\'lang\', l === \'en\' ? \'en\' : \'es\'); if (l) history.replaceState(null, \'\', location.pathname + location.hash); } catch (e) { /* ventana privada */ }</script>');
html = cambiar(html, '<link rel="stylesheet" href="css/app.css">', '<link rel="stylesheet" href="css/app.css">\n    <link rel="stylesheet" href="sitio.css">');
html = cambiar(html, '<body>', '<body>\n' + llenar(texto(en('cps-web', 'barra.html'))));
html = cambiar(html, '<script type="module" src="js/app.js"></script>', '<script type="module" src="js/app.js"></script>\n<script type="module" src="js/sitio.js"></script>');
fs.writeFileSync(cps('index.html'), html);
fs.copyFileSync(en('cps-web', 'sitio.css'), cps('sitio.css'));
fs.copyFileSync(en('cps-web', 'sitio.js'), cps('js', 'sitio.js'));

// el sello cambia solo si cambia algo de la página: así se sabe si hay que publicarla otra vez
const sello = crypto.createHash('sha256');
for (const f of archivos(SALIDA)) {
    sello.update(f + '\0').update(fs.readFileSync(path.join(SALIDA, f)));
}
fs.writeFileSync(path.join(SALIDA, 'sello.txt'), sello.digest('hex') + '\n');

console.log(`Lista en publico/: ${sitio.nombre}, ${lista.length} complementos, firmware ${valores.version}.`);
