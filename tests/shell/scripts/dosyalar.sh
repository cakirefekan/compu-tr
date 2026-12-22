#!/bin/sh
# Bir klasördeki .txt dosyaları için satır ve kelime sayıları
toplam=0
for f in notlar/*.txt; do
  [ -f "$f" ] || continue
  satir=$(wc -l < "$f")
  toplam=$((toplam + satir))
  printf '%-16s %3d satır\n' "$(basename "$f")" "$satir"
done
echo "toplam: $toplam satır"
