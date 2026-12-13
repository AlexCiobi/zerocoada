#!/bin/bash
# Ține festivalul viu cât jurizează, fără stare: 16:00-20:00 derulează x600, 20:00-07:00 merge x60,
# la 07:00 (sfârșitul nopții) o ia de la capăt. Oprire: pkill -f sim-bucla.sh
cd "$(dirname "$0")/../sim" && set -a && . ./.env && set +a
H=(-H "apikey: $SUPABASE_SERVICE_ROLE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" -H "Content-Type: application/json")
U="$SUPABASE_URL/rest/v1/sim_state?id=eq.1"
patch() { curl -s -m 20 -X PATCH "$U" "${H[@]}" -d "$1" >/dev/null; echo "$(date +%T) sim $T -> $1"; }
while true; do
  R=$(curl -s -m 20 "$U&select=sim_time,speed" "${H[@]}")
  T=$(echo "$R" | grep -o '"sim_time":"[^"]*' | cut -d'"' -f4 | cut -c12-16)   # ora UTC; festival = UTC+3
  S=$(echo "$R" | grep -o '"speed":[0-9]*' | cut -d: -f2)
  if [ -n "$T" ]; then
    if [[ "$T" > "03:59" && "$T" < "12:59" ]]; then patch '{"reset_requested":true,"running":true,"speed":600}'; sleep 20
    elif [[ "$T" > "12:58" && "$T" < "17:00" && "$S" != "600" ]]; then patch '{"speed":600,"running":true}'
    elif [[ ( "$T" > "16:59" || "$T" < "04:00" ) && "$S" != "60" ]]; then patch '{"speed":60,"running":true}'
    fi
  fi
  sleep 15
done
