# Peykrun

Peykrun, Kemal Kukul'un yöntemiyle 5K'dan ultraya kişisel koşu programı kuran statik bir sitedir. Program tarayıcıda hesaplanır; form, antrenman defteri ve yasal onay aynı cihazda kalır.

Canlı site: https://peykrun.vercel.app

## Yerelde çalıştırma

```bash
npm install
npm test
npm run dev
```

Geliştirme adresi: http://127.0.0.1:5173

Üretim derlemesi:

```bash
npm run build
npm run preview
```

`dist/` içindeki statik dosyalar site köküne konur (`base: "/"`).

## Yığın

Vite, React ve TypeScript. Ayrı bir uygulama sunucusu yoktur. Site Vercel üzerinde yayınlanır. Strava için isteğe bağlı Cloudflare Worker `strava-worker/` klasöründedir; istemci sırrı depoya yazılmaz.

## Telif

Sitedeki içerik ve kitaplar Kemal Kukul'a aittir. Tüm hakları saklıdır. *Ultra Başarılar Ne İster?* ve *Ultra Yorgunlukları Sevmek* izin alınmadan kopyalanamaz, çoğaltılamaz veya ticari amaçla kullanılamaz.
