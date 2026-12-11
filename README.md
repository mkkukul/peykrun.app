# Peykrun

Kemal Kukul'un yöntemiyle kişisel koşu programı. 5K'dan ultraya, tek formdan hafta hafta plan. Hesap tarayıcıda yapılır; PDF de tarayıcıda üretilir. Sunucu veya yapay zekâ API'si yoktur.

Yöntemin omurgası Kemal Kukul'un *Ultra Başarılar Ne İster?* ve *Ultra Yorgunlukları Sevmek* kitaplarındadır. Kitaplarda sayı olmayan yerler arayüzde kitap kuralı gibi gösterilmez. Ayrım, sitedeki Hakkında bölümünde ve aşağıda durur.

## Çalıştırma

```bash
npm install
npm test
npm run dev
```

Geliştirme adresi: [http://127.0.0.1:5173](http://127.0.0.1:5173)

Üretim derlemesi:

```bash
npm run build
npm run preview
```

`dist/` klasörü statiktir ve site kökü için derlenir (`base: "/"`). Cloudflare Pages’e `peykrun.pages.dev` olarak yüklenebilir. Ortam değişkeni gerekmez. PDF fontları `/fonts/` altından okunur.

## Kitaplardan gelen kurallar

- En az 12 hafta tercih edilir; daha kısası uyarılı ve sıkıştırılmış kurulur. En kısa süre yaklaşık 4 haftadır.
- Üç etap: dayanıklılık / tempo / güç oranları 80/10/10, 65/15/20, 30/60/10. Üçüncü etapta mesafe azalır.
- Haftada en az bir tam dinlenme. Yeni başlayan, 50 yaş üstü veya sağlık notunda iki dinlenme.
- Uzun koşu rahat konuşma temposunda. Ultra ölçeğinde tavan 38 / 32 / 28 / 21K. Yarışa bir hafta kala uzun koşu, bu tavan kullanıldıysa 21K'yı geçmez.
- Tempolu koşu: 20 dk veya 12/10/8/6K, 5×1000 m, 3×2000 m. Efor maks. hızın %70–90'ı.
- Yokuş: 8×200 m, %70–80. Başlangıç: 8×50 m veya 6×100 m, yaklaşık %50. Beş haftalık iniş-çıkış örneği uygun planlara girer.
- Isınma 15–20 dk, soğuma 10–15 dk.
- Squat 3×12, lunge 3×12 (her bacak), denge föyü.
- İstenirse yalın ayak dizisi; yarıştan en az 2–3 hafta önce bırakılır.
- 2000 m üzerinde tempo yaklaşık %20 daha yavaş. Kamp: en az 2–3 gün, 2500 m'de 3 gün 3 gece, ideali yarıştan 2–3 hafta önce.
- Yarış içi karbonhidrat 60–80 g/saat. Yükleme son 3–4 gün. Su susamadan, küçük yudumlarla.
- Kaçan seans ertesi güne eklenmez.
- Ağrı veya sakatlıkta antrenman kesilir, dinlenilir, uzmana danışılır. Ağrı kesici önerisi yoktur.

## Kitaplarda olmayan varsayılanlar

Bunlar Kemal Kukul'un kitaplarından alınmış tempo tablosu veya hacim listesi değildir:

- Dakika/km için Riegel ve RPE.
- Seviye × mesafe pik kilometre tablosu (21K 35–65, 42K 50–90, 50K 60–100, 100K+ 80–130 ve kısa mesafelere ölçek).
- Haftalık artış tavanı yaklaşık %10.
- Her 4. hafta yaklaşık %25 toparlanma.
- Yarıya kadar yaklaşık 1 hafta, maraton ve ultrada 2–3 hafta yarışa iniş.
- Hiç koşmamışlar için yürü-koş dizisi.
- 5K, 10K ve ara mesafelerin seans uzunlukları.
- Haftalık irtifa kazanımı hedefi.
- 50 yaş üstü veya sağlık notunda hacmi yaklaşık %20 düşürmek.

## Telefon, takvim ve çevrimdışı

Üretim derlemesi bir manifest ve servis worker taşır. Site bir kez açıldıktan sonra telefona eklenebilir ve önceden açılmış sayfalar çevrimdışı durur. Program `.ics` dosyasıyla takvime gider; her seansın Google Takvim bağlantısı vardır. Garmin, Apple ve Coros için önce bu takvim kullanılır. Seans kartındaki TCX dosyası Garmin Connect antrenman içe aktarması içindir, koordinat uydurmaz.

## Strava

Buton, `public/strava.json` içinde hem `workerUrl` hem `clientId` dolu olana kadar **Yakında** kalır. Gizli anahtar sitede durmaz. Kurulum adımları `strava-worker/README.md` içindedir. Kısaca:

1. Cloudflare'de bu klasörü `npx wrangler deploy` ile yayınla. Vercel Hobby bu iş için kullanılmaz.
2. [Strava API başvurusu](https://www.strava.com/settings/api) aç. Authorization Callback Domain yalnızca worker'ın hostu olsun (`*.workers.dev`).
3. `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` ve `ALLOWED_ORIGIN` değerlerini `npx wrangler secret put` ile worker'a yaz. `ALLOWED_ORIGIN` sitenin adresi, örneğin `https://peykrun.vercel.app`.
4. `public/strava.json` dosyasına worker adresini ve sayısal Client ID'yi yaz, siteyi yeniden derle.

ITRA sayfası çekilmez. Koşucu profil bağlantısını ve performans puanını kendisi yapıştırır.

## Test

```bash
npm test
```

Plan üreticisi; başlangıç 5K, orta 21K, ileri 100K patika, 4 ve 52 hafta, 7 gün, yaş/sağlık, yalın ayak ve PDF fontu dahil senaryoları kapsar.
