#!/bin/sh
set -e

echo "Aplicando migraciones de Prisma (prisma migrate deploy)..."
./node_modules/.bin/prisma migrate deploy

echo "Iniciando la API..."
exec "$@"
