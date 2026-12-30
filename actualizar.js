// Trae de GitHub el último paquete (firmware y complementos) y el CPS de la misma rama.
//   npm run actualizar
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const sitio = JSON.parse(fs.readFileSync(path.join(RAIZ, 'sitio.json'), 'utf8'));

async function bajar(url) {
    const r = await fetch(url);
    if (!r.ok) {
        throw new Error(`${url}: HTTP ${r.status}`);
    }
    return Buffer.from(await r.arrayBuffer());
}

function abrirZip(b) { // Map ruta -> bytes, sin la carpeta de arriba
    let fin = b.length - 22;
    while (fin >= 0 && b.readUInt32LE(fin) !== 0x06054B50) {
        fin--;
    }
    if (fin < 0) {
        throw new Error('El .zip llegó dañado');
    }
    const salida = new Map();
    let en = b.readUInt32LE(fin + 16);
    for (let i = b.readUInt16LE(fin + 10); i > 0; i--) {
        const metodo = b.readUInt16LE(en + 10);
        const largo = b.readUInt32LE(en + 20);
        const [n, x, c] = [28, 30, 32].map((k) => b.readUInt16LE(en + k));
        const local = b.readUInt32LE(en + 42);
        const nombre = b.toString('utf8', en + 46, en + 46 + n);
        const desde = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
        const datos = b.subarray(desde, desde + largo);
        const ruta = nombre.split('/').slice(1).join('/');
        if (ruta && !nombre.endsWith('/')) {
            if (ruta.split('/').includes('..')) {
                throw new Error(`Ruta no válida en el .zip: ${nombre}`);
            }
            salida.set(ruta, metodo === 8 ? zlib.inflateRawSync(datos) : datos);
        }
        en += 46 + n + x + c;
    }
    return salida;
}

function reemplazar(carpeta, archivos) {
    const nueva = path.join(RAIZ, carpeta + '.nueva');
    fs.rmSync(nueva, {recursive: true, force: true});
    for (const [ruta, datos] of archivos) {
        fs.mkdirSync(path.dirname(path.join(nueva, ruta)), {recursive: true});
        fs.writeFileSync(path.join(nueva, ruta), datos);
    }
    fs.rmSync(path.join(RAIZ, carpeta), {recursive: true, force: true});
    fs.renameSync(nueva, path.join(RAIZ, carpeta));
}

const cps = abrirZip(await bajar(`${sitio.repo_cps.replace('github.com', 'codeload.github.com')}/zip/refs/heads/${sitio.rama}`));
for (const ruta of ['index.html', 'js/app.js', 'js/radio/latest.js']) {
    if (!cps.has(ruta)) {
        throw new Error(`Falta ${ruta} en el CPS descargado; no cambié nada.`);
    }
}
// El paquete sale de donde lo baja el CPS al instalar, con su mismo código: revisa el tamaño y el SHA-256 de cada archivo
const {fetchLatest} = await import('data:text/javascript;base64,' + cps.get('js/radio/latest.js').toString('base64'));
const paquete = new Map((await fetchLatest()).map(({path: p, data}) => [p.split('/').slice(1).join('/'), Buffer.from(data)]));
for (const ruta of ['opendmr.bin', 'opendmr_data.bin', 'VERSION.txt', 'licencias/OpenDMR.txt']) {
    if (!paquete.has(ruta)) {
        throw new Error(`Falta ${ruta} en el paquete publicado; no cambié nada.`);
    }
}
reemplazar('paquete', paquete);
reemplazar('cps', [...cps].filter(([ruta]) => /^(index\.html|LICENSE|css\/|js\/)/.test(ruta)));
console.log(paquete.get('VERSION.txt').toString().trim());
