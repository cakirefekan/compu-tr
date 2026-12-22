#!/bin/sh
# En sık geçen kelimeler: boru hattı ile
cat metin.txt | tr ' ' '\n' | grep -v '^$' | sort | uniq -c | sort -rn | head -n 3
echo "farklı kelime: $(tr ' ' '\n' < metin.txt | grep -v '^$' | sort -u | wc -l)"
