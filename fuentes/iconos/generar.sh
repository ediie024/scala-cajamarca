#!/bin/sh
# Genera los íconos PNG y la imagen para compartir a partir del logotipo.
#   sh fuentes/iconos/generar.sh
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
TMP="$(mktemp -d)"
"$CHROME" --headless --hide-scrollbars --default-background-color=00000000 --window-size=512,512 \
  --screenshot="$TMP/icono-512.png" "file://$PWD/icono.html" 2>/dev/null
# iPhone pone sus propias esquinas redondeadas y pinta de negro lo transparente: va cuadrado y lleno
"$CHROME" --headless --hide-scrollbars --window-size=512,512 \
  --screenshot="$TMP/icono-cuadrado-512.png" "file://$PWD/icono.html?cuadrado" 2>/dev/null
"$CHROME" --headless --hide-scrollbars --window-size=1200,630 --virtual-time-budget=8000 \
  --screenshot=../../assets/scala-compartir.png "file://$PWD/compartir.html" 2>/dev/null
sips -z 180 180 "$TMP/icono-cuadrado-512.png" --out ../../assets/apple-touch-icon.png >/dev/null
sips -z 64 64 "$TMP/icono-512.png" --out ../../assets/favicon.png >/dev/null
rm -rf "$TMP"
echo "Listo: favicon.png, apple-touch-icon.png y scala-compartir.png"
