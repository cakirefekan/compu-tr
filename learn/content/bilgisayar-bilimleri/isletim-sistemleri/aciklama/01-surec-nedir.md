---
title: Süreç nedir?
summary: Program ile süreç arasındaki fark, işlemcinin paylaştırılması ve sinyaller.
---
Bir **program** diskte duran bir dosyadır. Onu çalıştırdığınızda işletim sistemi bir **süreç** (process) yaratır: programın kodu, kendine ait bir bellek alanı, açık dosyaları ve "şu an hangi komuttayım" bilgisi. Aynı programdan aynı anda birçok süreç çalışabilir.

## İşlemciyi paylaştırmak

Çekirdek sayısından çok süreç olduğu için işletim sistemi her birine sırayla çok kısa süreler verir. Bir süreç bir şey beklemeye geçtiğinde (diskten veri, kullanıcıdan girdi, `sleep`'in süresi) işlemciyi başkasına bırakır. Saniyede binlerce kez yapılan bu geçişler, her şeyin aynı anda çalışıyormuş gibi görünmesini sağlar.

## Sinyaller

Sinyal, bir sürece dışarıdan gönderilen kısa bir bildirimdir. Ctrl+C `INT` gönderir, `kill` varsayılan olarak `TERM`. Süreç çoğu sinyali yakalayıp kendi işini toparlayabilir (dosyalarını kapatmak gibi); `KILL` ise yakalanamaz ve süreci hemen bitirir.

## Sayfadaki terminalde

compu.tr'nin terminali tarayıcıda küçük bir çekirdek çalıştırır: süreçler, borular, işler ve sinyaller orada gerçekten vardır. Programlar ayrı Web Worker'larda çalışır, çekirdek onların beklemelerini ve sinyallerini yönetir.
