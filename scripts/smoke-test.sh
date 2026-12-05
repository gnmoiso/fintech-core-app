#!/usr/bin/env bash
# Prueba rápida del flujo completo contra la API: registro -> login -> cuentas -> depósito -> retiro -> transferencia.
# Uso: ./scripts/smoke-test.sh [URL_BACKEND]     (por defecto http://localhost:3000)
set -euo pipefail
B="${1:-http://localhost:3000}"
J='Content-Type: application/json'
SUF=$(date +%s)
jget() { python3 -c "import sys,json;print(json.load(sys.stdin)$1)"; }

echo "health:        $(curl -fsS "$B/health")"
curl -fsS -X POST "$B/api/auth/register" -H "$J" -d "{\"name\":\"Ana Test\",\"email\":\"ana$SUF@example.com\",\"password\":\"secret123\"}" >/dev/null && echo "registro A:    ok"
curl -fsS -X POST "$B/api/auth/register" -H "$J" -d "{\"name\":\"Beto Test\",\"email\":\"beto$SUF@example.com\",\"password\":\"secret123\"}" >/dev/null && echo "registro B:    ok"
TA=$(curl -fsS -X POST "$B/api/auth/login" -H "$J" -d "{\"email\":\"ana$SUF@example.com\",\"password\":\"secret123\"}" | jget '["data"]["token"]')
TB=$(curl -fsS -X POST "$B/api/auth/login" -H "$J" -d "{\"email\":\"beto$SUF@example.com\",\"password\":\"secret123\"}" | jget '["data"]["token"]')
echo "login A y B:   ok"
A=$(curl -fsS -X POST "$B/api/accounts" -H "$J" -H "Authorization: Bearer $TA" -d '{"initialBalance":100}')
C=$(curl -fsS -X POST "$B/api/accounts" -H "$J" -H "Authorization: Bearer $TB" -d '{}')
IDA=$(echo "$A" | jget '["data"]["id"]'); NUMB=$(echo "$C" | jget '["data"]["accountNumber"]'); IDB=$(echo "$C" | jget '["data"]["id"]')
curl -fsS -X POST "$B/api/transactions/deposit"  -H "$J" -H "Authorization: Bearer $TA" -d "{\"accountId\":\"$IDA\",\"amount\":50}" >/dev/null && echo "depósito +50:  ok"
curl -fsS -X POST "$B/api/transactions/withdraw" -H "$J" -H "Authorization: Bearer $TA" -d "{\"accountId\":\"$IDA\",\"amount\":30}" >/dev/null && echo "retiro -30:    ok"
curl -fsS -X POST "$B/api/transactions/transfer" -H "$J" -H "Authorization: Bearer $TA" -d "{\"sourceAccountId\":\"$IDA\",\"destinationAccountNumber\":\"$NUMB\",\"amount\":70}" >/dev/null && echo "transfer 70:   ok"
BA=$(curl -fsS "$B/api/accounts/$IDA" -H "Authorization: Bearer $TA" | jget '["data"]["balance"]')
BB=$(curl -fsS "$B/api/accounts/$IDB" -H "Authorization: Bearer $TB" | jget '["data"]["balance"]')
echo "saldo A=$BA (esperado 50)  saldo B=$BB (esperado 70)"
[ "$BA" = "50" ] && [ "$BB" = "70" ] && echo "SMOKE TEST OK" || { echo "SMOKE TEST FALLÓ"; exit 1; }
