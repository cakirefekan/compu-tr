#!/bin/sh
# Arka plan işleri: & ile başlat, wait ile bekle, kill ile durdur
sleep 2 &
uzun=$!
( sleep 0.2; echo "kısa iş bitti" ) &
kisa=$!
wait "$kisa"
echo "kısa işin kodu: $?"
kill "$uzun"
wait "$uzun"
echo "uzun işin kodu: $? (143 = SIGTERM)"
trap 'echo "INT yakalandı"' INT
kill -INT $$
echo "betik sürüyor"
