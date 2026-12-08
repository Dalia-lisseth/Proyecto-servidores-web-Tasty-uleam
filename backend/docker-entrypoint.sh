#!/bin/sh
set -e

# La carpeta de salida puede ser dist/ o dist/src/ según la configuración de compilación
if [ -f dist/src/main.js ]; then BASE=dist/src; else BASE=dist; fi

echo "[1/2] Inicializando la base de datos (migraciones y administrador)..."
node "$BASE/database/init-db.js"

echo "[2/2] Iniciando la API..."
exec node "$BASE/main.js"
