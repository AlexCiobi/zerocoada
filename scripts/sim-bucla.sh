#!/bin/bash
# Ține festivalul viu cât jurizează: la 07:00 (sfârșitul nopții) repornește de la 16:00,
# derulează repede (x600) până la 22:00, apoi merge în timp real (x1). Oprire: pkill -f sim-bucla.sh
cd "$(dirname "$0")/../sim" && set -a && . ./.env && set +a
H=(-H "apikey: $SUPABASE_SERVICE_ROLE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" -H "Content-Type: application/json")
U="$SUPABASE_URL/rest/v1/sim_state?id=eq.1"
FF=0
while true; do
  T=$(curl -s -m 20 "$U&select=sim_time" "${H[@]}" | grep -o '"sim_time":"[^"]*' | cut -d'"' -f4 | cut -c12-16)
  if [ -n "$T" ]; then
    # ora UTC din sim: 04:00 UTC = 07:00 la festival, 19:00 UTC = 22:00
    if [[ "$T" > "03:59" && "$T" < "13:00" ]]; then
      curl -s -m 20 -X PATCH "$U" "${H[@]}" -d '{"reset_requested":true,"running":true,"speed":600}' >/dev/null; FF=1; echo "$(date) noaptea gata, de la capăt x600"
    elif [ $FF = 1 ] && [[ "$T" > "18:59" ]]; then
      curl -s -m 20 -X PATCH "$U" "${H[@]}" -d '{"speed":1}' >/dev/null; FF=0; echo "$(date) 22:00, viteză x1"
    fi
  fi
  sleep 30
done
