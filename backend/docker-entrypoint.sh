#!/bin/sh
set -e

# prisma.config.ts usa DIRECT_URL para migrate deploy si está definida (Neon).
echo "Aplicando migraciones de Prisma (prisma migrate deploy)..."
i=1
while [ "$i" -le 8 ]; do
  if ./node_modules/.bin/prisma migrate deploy; then
    break
  fi
  echo "La base de datos aún no responde (intento $i/8). Reintentando en 5s..."
  i=$((i + 1))
  sleep 5
  if [ "$i" -gt 8 ]; then
    echo "No se pudieron aplicar las migraciones."
    exit 1
  fi
done

echo "Iniciando la API..."
exec "$@"
