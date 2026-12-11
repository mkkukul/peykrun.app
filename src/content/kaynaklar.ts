/** Shown on the about page. Book items and planning defaults stay separate. */

export interface KaynakSatir {
  id: string;
  metin: string;
}

export const KITAP_KURALLARI: KaynakSatir[] = [
  { id: "B1", metin: "Uzun soluklu hazırlık için en az 12 hafta; bazen bir yıl. Daha kısa sürede program sıkışır ve bunu açıkça söyler." },
  { id: "B2", metin: "Üç etap: 1. ay dayanıklılık %80 / tempo %10 / güç %10, 2. ay %65 / %15 / %20, 3. ay %30 / %60 / %10. Üçüncü ayda toplam mesafe azalır." },
  { id: "B7", metin: "Haftada en az bir tam dinlenme günü. Yeni başlayan, 50 yaş üstü veya sağlık notu olanlarda iki dinlenme günü." },
  { id: "B10", metin: "Mesafeyi etap etap büyüt. İlk ultra için 40K'dan 120K'ya atlama." },
  { id: "B12", metin: "Yarışa bir hafta kala uzun koşu kısalır: 38K'lık uzunların yerine 21K." },
  { id: "T1", metin: "Uzun koşu rahat konuşma temposunda. Ultra ölçeğindeki merdiven 38, 32, 28 ve 21K'dır; kısa mesafede bu tavan aşağı çekilir." },
  { id: "T2", metin: "Tempolu koşu: 20 dk veya 12/10/8/6K, ya da 5×1000 m / 3×2000 m. Yoğunluk maksimum hızın %70–80'i, hız haftalarında %90." },
  { id: "T3", metin: "Güç: 8×200 m yokuş, %70–80. Başlangıç: 8×50 m veya 6×100 m, kapasitenin yaklaşık %50'si." },
  { id: "T6", metin: "Beş haftalık yokuş örneği: 3×400, 4×600, 6×800, 4×1000, ardından inişli çıkışlı uzun koşu." },
  { id: "T10", metin: "Isınma 15–20 dk, soğuma 10–15 dk." },
  { id: "G1", metin: "Squat 3×12, lunge 3×12 (her bacak), ardından kısa soğuma." },
  { id: "G2", metin: "Denge seti: ip atlama, seksek, tek ayak denge, makas, zıplama ve benzeri hareketler. Tam liste programın ekindedir." },
  { id: "Yalin", metin: "İstenirse yalın ayak alışması yumuşak zeminde, dört haftalık dizilimle. Ultra yarışa en az 2–3 hafta kala bırakılır." },
  { id: "I", metin: "2000 m üzeri yarışta tempo yaklaşık %20 daha yavaştır. Kamp: en az 2–3 gün, 2500 m'de 3 gün 3 gece, ideali yarıştan 2–3 hafta önce." },
  { id: "N", metin: "Yarış içi karbonhidrat 60–80 g/saat. Yükleme son 3–4 gün ve kalorinin yaklaşık %70–75'i. Susamadan, küçük yudumlarla su." },
  { id: "T14", metin: "Kaçan seans ertesi güne eklenmez. Sonraki antrenman plana göre yapılır." },
  { id: "S5", metin: "Ağrı veya sakatlıkta antrenman kesilir, dinlenilir, bir uzmana danışılır." },
];

export const VARSAYILAN_KURALLAR: KaynakSatir[] = [
  { id: "pace", metin: "Dakika/km karşılıkları Riegel formülü ve RPE ile türetilir. Kitaplarda bölge tablosu yok; yalnızca rahat konuşma ve %70–90 efor vardır." },
  { id: "hacim", metin: "Seviye ve mesafeye göre pik kilometre tablosu (örneğin 21K için 35–65, 42K için 50–90, 50K için 60–100, 100K ve üzeri için 80–130) kitaplarda yoktur." },
  { id: "artis", metin: "Haftalık artış en fazla yaklaşık %10. Kitap 'kademeli' der, yüzde vermez." },
  { id: "toparlanma", metin: "Her 4. hafta toparlanma için hacim yaklaşık %25 düşer. Bu yüzde kitapta yoktur." },
  { id: "taper", metin: "Yarış öncesi kısaltma: 5–21K için yaklaşık 1 hafta, maraton ve ultra için 2–3 hafta. Kitap yönü verir, gün sayısı vermez." },
  { id: "yurukos", metin: "Hiç koşmamış sporcu için yürü-koş başlangıcı. Kitaplarda bu dizilim yok; yokuş başlangıcı ve yalın ayak alışması vardır." },
  { id: "olcek", metin: "5K, 10K ve ara mesafelerin seans uzunlukları, ultra merdiveninden aşağı ölçeklenir. Kitaplar bu mesafeleri ayrı işlemez." },
  { id: "irtifaHedef", metin: "Haftalık irtifa kazanımı hedefi, parkur yükseltisine ve seviyeye göre ölçeklenir: başlangıçta daha alçak, ileri seviyede daha yüksek. Kitap ölçmeyi söyler, haftalık metre kotası vermez." },
  { id: "efor", metin: "Bitiş süresi tahmini, mesafeye her 100 m tırmanış için yaklaşık 1 km ekleyen efor mesafesi ve Riegel ölçeğidir. Tahmindir. Kitaplarda bu formül yoktur." },
  { id: "saglikHacim", metin: "50 yaş üstü veya sağlık notunda hacmin yaklaşık %20 azaltılması bir güvenlik uygulamasıdır." },
];
