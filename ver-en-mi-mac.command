#!/bin/bash
# Doble clic: abre la página en http://localhost:3000. Para cerrarla, cierra esta ventana.
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
(sleep 2; open -a "Google Chrome" http://localhost:3000 || open http://localhost:3000) &
if command -v node >/dev/null; then
    node construir.js && node servidor.js
else
    python3 -m http.server 3000 --bind 127.0.0.1 --directory publico
fi
