#!/bin/bash
# Fonksiyonlar, dönüş kodları ve yerel değişkenler
asal_mi() {
  local n=$1 d
  (( n < 2 )) && return 1
  for (( d = 2; d * d <= n; d++ )); do
    (( n % d == 0 )) && return 1
  done
  return 0
}
faktoriyel() {
  if [ "$1" -le 1 ]; then echo 1; return; fi
  echo $(( $1 * $(faktoriyel $(( $1 - 1 ))) ))
}
asallar=()
for i in {1..20}; do
  if asal_mi "$i"; then asallar+=("$i"); fi
done
echo "asallar: ${asallar[*]} (${#asallar[@]} tane)"
echo "5! = $(faktoriyel 5)"
kontrol() { [ -f "$1" ] && echo "$1 var" || { echo "$1 yok" >&2; return 2; }; }
kontrol metin.txt
kontrol yok.txt 2>/dev/null
echo "son kod: $?"
