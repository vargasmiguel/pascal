// Muestra publico/ en http://localhost:3000 (el cable funciona en localhost o en https).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), 'publico');
const TIPOS = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8'};
const puerto = Number(process.env.PORT) || 3000;

http.createServer((req, res) => {
    let ruta;
    try {
        ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch (e) {
        res.writeHead(400).end();
        return;
    }
    let archivo = path.join(RAIZ, ruta);
    if (ruta.includes('\0') || (archivo !== RAIZ && !archivo.startsWith(RAIZ + path.sep))) {
        res.writeHead(403).end();
        return;
    }
    const es = (p) => fs.statSync(p, {throwIfNoEntry: false});
    if (es(archivo)?.isDirectory()) {
        if (!ruta.endsWith('/')) {
            res.writeHead(301, {Location: ruta.replace(/^\/+/, '/') + '/'}).end();
            return;
        }
        archivo = path.join(archivo, 'index.html');
    }
    const esta = es(archivo)?.isFile();
    if (!esta) {
        archivo = path.join(RAIZ, '404.html');
    }
    res.writeHead(esta ? 200 : 404, {'Content-Type': TIPOS[path.extname(archivo)] ?? 'application/octet-stream',
        'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff'});
    fs.createReadStream(archivo).pipe(res);
}).listen(puerto, () => console.log(`Abre http://localhost:${puerto}`));
