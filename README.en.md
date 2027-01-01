# The Pascal web page

[Español](README.md)

This page presents Pascal, HJ6MVV's firmware for the Baofeng DM-32, lets you choose the add-ons and installs them over the cable from the browser. The CPS is part of the page and downloads the last published firmware by itself.

The cable needs Chrome or Edge on a computer, and `https` or `localhost`.

## Run it on your computer

With [Node.js](https://nodejs.org) 18 or later, `npm start` downloads the CPS and the last package, builds the page and serves it at `http://localhost:3000`.

## How it stays up to date

- **Firmware:** the CPS downloads whatever is on the `publicado` branch of [OpenDMR](https://github.com/vargasmiguel/OpenDMR/tree/publicado) each time the page is opened, and checks the size and SHA-256 of every file.
- **Add-on list and CPS:** several times a day GitHub Actions gets the last package and the last CPS, and publishes the page again only if something changed.

## What is in it

| Folder or file | What it is |
|---|---|
| `pagina/` | The page in Spanish (`index.html`) and English (`en.html`), styles and images |
| `cps-web/` | The green bar on top of the CPS, and the code that ticks the chosen add-ons |
| `complementos.json`, `sitio.json` | Texts, names and links, in both languages |
| `construir.js` | Builds everything into `publico/` |
| `actualizar.js` | Downloads the CPS and the last package |

## Licence

Pascal is a separate project, based on OpenDMR. It is not made, endorsed or supported by OpenDMR.

The firmware and the CPS come from OpenDMR (VA3BPF / BG8AM) and Peperina (LU8HPA): non-commercial use, keeping the credits and without using their authors' names to promote this version. The page must therefore carry no advertising and charge nothing. The fonts are free (`pagina/fuentes/LICENCIA.txt`).
