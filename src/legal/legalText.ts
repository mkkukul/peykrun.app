/** All legal copy lives here. Update the text and bump LEGAL_VERSION together. */

export const LEGAL_VERSION = "1.0";

/** KVKK contact address supplied by Kemal Kukul. */
export const CONTACT_EMAIL = "perkrapp@gmail.com";

export const CONSENT_KEY = "peykrun_legal_consent";

export const LEGAL_TITLE =
  "PEYKRUN ÖNEMLİ SAĞLIK UYARISI, SORUMLULUK REDDİ VE KULLANIM ŞARTLARI (Sürüm 1.0)";

export const LEGAL_INTRO =
  "Lütfen siteyi kullanmadan önce bu metnin tamamını dikkatle okuyun. Aşağıdaki kutucukları işaretleyip \u201cKabul ediyorum ve devam et\u201d düğmesine basmanız, bu şartları okuduğunuz, anladığınız ve özgür iradenizle kabul ettiğiniz anlamına gelir. Kabul etmiyorsanız siteyi kullanmayın.";

export const CHECKBOX_HEALTH =
  "Sağlık uyarısını ve kullanım şartlarını okudum, anladım ve kabul ediyorum. Programa başlamadan önce doktoruma danışacağımı, programı doktor ve profesyonel antrenör eşliğinde uygulayacağımı taahhüt ederim. Buradaki programların matematiksel formüllere dayandığını, kişiden kişiye değişebileceğini ve tüm sorumluluğun bana ait olduğunu kabul ederim.";

export const CHECKBOX_KVKK =
  "KVKK aydınlatma metnini okudum. Girdiğim sağlık bilgileri dahil verilerimin bu metne uygun işlenmesine açık rıza veriyorum.";

export const ACCEPT_LABEL = "Kabul ediyorum ve devam et";

export const KVKK_TITLE = "KVKK AYDINLATMA METNİ";

export interface LegalBlock {
  kind: "p" | "ul";
  text?: string;
  items?: string[];
}

export interface LegalSection {
  heading: string;
  blocks: LegalBlock[];
}

export const LEGAL_SECTIONS: LegalSection[] = [
  {
    heading: "1. Taraflar ve kapsam",
    blocks: [
      {
        kind: "p",
        text: "Bu şartlar, peykrun.vercel.app adresindeki Peykrun sitesini (\u201cSite\u201d) kullanan herkes (\u201cKullanıcı\u201d) için geçerlidir. Site, Kemal Kukul tarafından hazırlanmıştır. Programlar, hesaplayıcılar, videolar, notlar, yarış listesi ve indirilebilir dosyalar dahil Site'deki tüm içerik ve araçlar bu şartlara tabidir.",
      },
    ],
  },
  {
    heading: "2. Tıbbi tavsiye değildir",
    blocks: [
      {
        kind: "p",
        text: "Site'deki antrenman programları, tempo ve nabız bölgeleri, beslenme ve sıvı önerileri, bitiş süresi tahminleri ve diğer bilgiler, Kemal Kukul'un kitaplarına ve deneyimine dayanan genel bilgilerdir. Kişiye özel tıbbi muayene sonucu hazırlanmamıştır. Hekim, diyetisyen, fizyoterapist veya antrenör tavsiyesi, teşhis ya da tedavi yerine geçmez. Site'deki bilgiler yüzünden profesyonel sağlık tavsiyesini ihmal etmeyin veya ertelemeyin.",
      },
    ],
  },
  {
    heading: "3. Doktora ve profesyonel antrenöre danışmak zorunludur",
    blocks: [
      {
        kind: "p",
        text: "Kullanıcı, herhangi bir programa başlamadan önce bir hekime danışmayı ve gerekli sağlık kontrollerinden (örneğin kardiyolojik değerlendirme ve efor testi) geçmeyi taahhüt eder. Ayrıca programı bir hekim ve profesyonel bir antrenör eşliğinde uygulamayı da taahhüt eder. Antrenmanların kişiye uyarlanması, takibi ve gerektiğinde değiştirilmesi hekim ve antrenörün sorumluluğundadır. Aşağıdaki durumlarda hekim onayı olmadan programa başlanmamalıdır:",
      },
      {
        kind: "ul",
        items: [
          "kalp-damar hastalığı, yüksek tansiyon, ritim bozukluğu ya da ailede ani ölüm öyküsü,",
          "diyabet, astım veya başka kronik bir hastalık,",
          "kas, eklem veya kemik sakatlığı ya da yakın zamanda geçirilmiş ameliyat,",
          "hamilelik veya doğum sonrası dönem,",
          "düzenli kullanılan ilaçlar,",
          "uzun süredir hareketsiz bir yaşam.",
        ],
      },
      {
        kind: "p",
        text: "Kullanıcı, sağlık durumunu en iyi kendisinin ve hekiminin bildiğini, Site'nin sağlık durumunu değerlendiremeyeceğini kabul eder.",
      },
    ],
  },
  {
    heading: "4. Risklerin bilinmesi ve kabulü",
    blocks: [
      {
        kind: "p",
        text: "Koşu, özellikle patika (trail), dağ ve ultra mesafe koşuları ciddi riskler taşır: düşme, kırık, burkulma, aşırı kullanım sakatlıkları, kalp krizi ve ani kalp durması, sıcak çarpması, hipotermi, sıvı ve elektrolit dengesizliği (hiponatremi dahil), kaybolma, hayvan saldırısı, kötü hava ve arazi koşulları, ve nadiren kalıcı sakatlık veya ölüm. Kullanıcı bu riskleri bildiğini ve programı kendi isteğiyle uyguladığını beyan eder.",
      },
    ],
  },
  {
    heading: "5. Belirti varsa hemen durun",
    blocks: [
      {
        kind: "p",
        text: "Göğüs ağrısı veya baskı, nefes darlığı, baş dönmesi, bayılma hissi, çarpıntı, olağan dışı yorgunluk ya da geçmeyen veya artan bir ağrı hissederseniz antrenmanı hemen bırakın ve tıbbi yardım alın. Acil durumda 112'yi arayın. Site'deki \u201cağrı bildirimi\u201d özelliği yükü azaltır, ama hekim muayenesinin yerini tutmaz.",
      },
    ],
  },
  {
    heading: "6. Programlar matematiksel formüllere dayanır, kişiden kişiye değişir",
    blocks: [
      {
        kind: "p",
        text: "Site'deki programlar, tempo ve nabız bölgeleri, bitiş süresi tahminleri, beslenme önerileri ve uyarlanan program; matematiksel verilere, genel kabul görmüş formüllere ve Kullanıcı'nın girdiği bilgilere dayanarak otomatik olarak hesaplanır. Her insanın fizyolojisi, sağlık durumu, yaşı, antrenman geçmişi, toparlanma kapasitesi ve ihtiyaçları farklı olduğu için bu sonuçların her kişi için doğru ve tutarlı olması mümkün değildir, sonuçlar kişiden kişiye önemli ölçüde değişebilir. Bu sonuçlar kesin bir reçete değil, hekim ve antrenörle birlikte değerlendirilecek bir başlangıç noktasıdır. Kesinlik, doğruluk ya da başarı garantisi verilmez. Yanlış veya eksik bilgi girilmesinden doğan sonuçlardan Kullanıcı sorumludur.",
      },
    ],
  },
  {
    heading: "7. Yarışlar ve üçüncü taraf içerik",
    blocks: [
      {
        kind: "p",
        text: "Site'deki 2026 yarış listesi sadece bilgi amaçlıdır. Tarih, mesafe ve kayıt bilgileri değişebilir, Kullanıcı bunları yarış organizatöründen kontrol etmelidir. Site'den bağlantı verilen veya Site'de gösterilen üçüncü taraf hizmetler (YouTube, Instagram, Google Takvim, WhatsApp, Strava, ITRA ve benzerleri) kendi kullanım şartlarına ve gizlilik politikalarına tabidir. Bu hizmetlerin içeriğinden ve işleyişinden Site sorumlu değildir.",
      },
    ],
  },
  {
    heading: "8. Sorumluluğun sınırlandırılması",
    blocks: [
      {
        kind: "p",
        text: "Programı uygulama kararı ve bunun bütün sonuçları Kullanıcı'ya aittir. Yürürlükteki mevzuatın izin verdiği en geniş ölçüde Kemal Kukul ve Peykrun; Site'nin kullanımından ya da kullanılamamasından, içerikteki hata veya eksikliklerden, teknik kesintilerden veya veri kaybından doğan doğrudan veya dolaylı, maddi veya manevi hiçbir zarardan sorumlu tutulamaz. Site \u201colduğu gibi\u201d sunulur ve kesintisiz ya da hatasız çalışacağı garanti edilmez.",
      },
    ],
  },
  {
    heading: "9. Kullanıcı beyanları",
    blocks: [
      {
        kind: "p",
        text: "Kullanıcı şunları beyan eder: 18 yaşından büyük olduğunu ya da veli veya vasisinin onayını aldığını, girdiği bilgilerin doğru olduğunu, programı hekim ve profesyonel antrenör eşliğinde kendi sağlık durumuna uygun hale getirmenin kendi sorumluluğunda olduğunu, ve Site'yi sadece kişisel amaçla kullanacağını.",
      },
    ],
  },
  {
    heading: "10. 18 yaş altı kullanıcılar",
    blocks: [
      {
        kind: "p",
        text: "18 yaşından küçükler Site'yi sadece veli veya vasi onayıyla, hekim kontrolünde ve antrenör gözetiminde kullanabilir. Bu onayın alınmasından veli veya vasi sorumludur.",
      },
    ],
  },
  {
    heading: "11. Fikri mülkiyet",
    blocks: [
      {
        kind: "p",
        text: "Site'deki programlar, metinler, görseller, videolar ve yöntemler Kemal Kukul'a ve \u201cUltra Başarılar Ne İster?\u201d kitabına dayanır ve telif hakkıyla korunur. Bunlar izin alınmadan kopyalanamaz, çoğaltılamaz veya ticari amaçla kullanılamaz.",
      },
    ],
  },
  {
    heading: "12. Değişiklikler",
    blocks: [
      {
        kind: "p",
        text: "Bu şartlar gerektiğinde güncellenebilir. Güncellenen sürüm Site'ye girişte yeniden gösterilir, Site'yi kullanmaya devam etmek için yeniden kabul edilmesi gerekir.",
      },
    ],
  },
  {
    heading: "13. Uygulanacak hukuk ve yetkili yer",
    blocks: [
      {
        kind: "p",
        text: "Bu şartlara Türkiye Cumhuriyeti hukuku uygulanır. Uyuşmazlıklarda, tüketici mevzuatından doğan haklar saklı kalmak kaydıyla, Ankara mahkemeleri ve icra daireleri yetkilidir.",
      },
    ],
  },
  {
    heading: "14. Kabul ve kayıt",
    blocks: [
      {
        kind: "p",
        text: "Kullanıcı'nın onay tarihi ve kabul ettiği metnin sürümü Kullanıcı'nın kendi cihazında kaydedilir. Kullanıcı bu kaydın onay beyanının delili olduğunu kabul eder.",
      },
    ],
  },
];

export function veriSorumlusuSatiri(email = CONTACT_EMAIL): string {
  const trimmed = email.trim();
  if (!trimmed) return "Veri sorumlusu: Kemal Kukul";
  return `Veri sorumlusu: Kemal Kukul, iletişim: ${trimmed}`;
}

export function kvkkBasvuruSatiri(email = CONTACT_EMAIL): string {
  if (!email.trim()) return "Başvurularınız için iletişim adresi yakında bu sayfaya eklenecektir.";
  return "Başvurularınızı yukarıdaki e-posta adresine yapabilirsiniz.";
}

export function contactMailto(email = CONTACT_EMAIL): string | null {
  const trimmed = email.trim();
  if (!trimmed) return null;
  return `mailto:${trimmed}`;
}

export function kvkkBlocks(email = CONTACT_EMAIL): LegalBlock[] {
  return [
    {
      kind: "p",
      text: "6698 sayılı Kişisel Verilerin Korunması Kanunu'nun (\u201cKVKK\u201d) 10. maddesi gereğince bilgilerinize sunulur.",
    },
    { kind: "p", text: veriSorumlusuSatiri(email) },
    {
      kind: "p",
      text: "İşlenen veriler: Program oluşturmak için girdiğiniz yaş, cinsiyet, kilo, koşu geçmişi, hedef yarış ve süre bilgileri; antrenman kayıtlarınız, ağrı bildirimleriniz ve yüklediğiniz GPX, KML veya FIT dosyalarındaki konum ve performans verileri; isteğe bağlı olarak eklediğiniz ITRA profil bağlantınız. Ağrı bildirimleri sağlıkla ilgili bilgi içerebilir.",
    },
    {
      kind: "p",
      text: "Nerede saklanır: Bu bilgilerin hepsi sadece kendi cihazınızdaki tarayıcı hafızasında saklanır ve işlenir. Peykrun'un sunucusuna gönderilmez, Peykrun tarafından görülmez ve üçüncü kişilere aktarılmaz.",
    },
    {
      kind: "p",
      text: "Amaç ve hukuki sebep: Bu bilgiler sadece size özel antrenman programını oluşturmak, göstermek ve uyarlamak için kullanılır. Hukuki sebep, bilgileri kendi isteğinizle girmeniz ve KVKK md. 5 ve 6 kapsamında açık rızanızdır.",
    },
    {
      kind: "p",
      text: "Üçüncü taraf hizmetler: Videoları izlediğinizde, Google Takvim veya WhatsApp ile paylaştığınızda ya da Strava'ya bağlandığınızda, bu hizmetlere gönderilen bilgiler onların kendi gizlilik politikalarına tabidir.",
    },
    {
      kind: "p",
      text: "Saklama ve silme: Bilgileriniz siz silene kadar cihazınızda kalır. Tarayıcı verilerini temizleyerek ya da sitedeki \u201cSıfırla\u201d düğmesiyle istediğiniz zaman silebilirsiniz.",
    },
    {
      kind: "p",
      text: `Haklarınız (KVKK md. 11): Kişisel verinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini veya silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. ${kvkkBasvuruSatiri(email)}`,
    },
  ];
}

export interface LegalConsent {
  version: string;
  acceptedAt: string;
  health: true;
  kvkk: true;
}

export function parseConsent(raw: string | null): LegalConsent | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<LegalConsent>;
    if (!data || typeof data.version !== "string" || typeof data.acceptedAt !== "string") return null;
    if (data.health !== true || data.kvkk !== true) return null;
    return { version: data.version, acceptedAt: data.acceptedAt, health: true, kvkk: true };
  } catch {
    return null;
  }
}

export function needsGate(consent: LegalConsent | null, version = LEGAL_VERSION): boolean {
  return !consent || consent.version !== version;
}

export function createConsent(now = new Date()): LegalConsent {
  return { version: LEGAL_VERSION, acceptedAt: now.toISOString(), health: true, kvkk: true };
}

export function scrollReachedEnd(scrollTop: number, clientHeight: number, scrollHeight: number): boolean {
  if (scrollHeight <= clientHeight + 1) return true;
  return scrollTop + clientHeight >= scrollHeight - 2;
}

export function canAccept(unlocked: boolean, health: boolean, kvkk: boolean): boolean {
  return unlocked && health && kvkk;
}

export function loadConsent(storage: Pick<Storage, "getItem"> | null): LegalConsent | null {
  if (!storage) return null;
  try {
    return parseConsent(storage.getItem(CONSENT_KEY));
  } catch {
    return null;
  }
}

export function saveConsent(storage: Pick<Storage, "setItem">, consent: LegalConsent): void {
  storage.setItem(CONSENT_KEY, JSON.stringify(consent));
}
