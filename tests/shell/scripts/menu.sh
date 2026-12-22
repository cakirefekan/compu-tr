#!/bin/bash
# case ve read ile menü
bakiye=100
while true; do
  echo "1) bakiye  2) yatır  3) çek  q) çıkış"
  read -r -p "Seçim: " secim || break
  case "$secim" in
    1) echo "bakiye: $bakiye" ;;
    2) read -r -p "Tutar: " t; bakiye=$((bakiye + t)) ;;
    3) read -r -p "Tutar: " t
       if (( t > bakiye )); then echo "yetersiz bakiye"; else bakiye=$((bakiye - t)); fi ;;
    q|Q) echo "güle güle"; break ;;
    *) echo "geçersiz seçim: $secim" ;;
  esac
done
