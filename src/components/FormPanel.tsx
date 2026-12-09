import type { FormEvent, ReactNode } from "react";
import { addDays, calendarToday, formatISODate } from "../domain/dates";
import { GUN_ADLARI } from "../domain/constants";
import type { FormValues } from "../domain/types";
import type { FieldErrors } from "../domain/validate";

interface Props {
  form: FormValues;
  errors: FieldErrors;
  onChange: <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;
  onSubmit: (event: FormEvent) => void;
}

export function FormPanel({ form, errors, onChange, onSubmit }: Props) {
  const today = calendarToday();
  const minDate = formatISODate(addDays(today, 26));
  const maxDate = formatISODate(addDays(today, 52 * 7 + 3));
  const errorCount = Object.keys(errors).length;

  return (
    <form id="basla" className="panel" onSubmit={onSubmit} noValidate>
      <div className="panel-head">
        <h2>Program formu</h2>
        <p>Zorunlu alanlar işaretli. İsteğe bağlıları boş bırakabilirsin; program varsayılanla devam eder.</p>
      </div>
      {errorCount > 0 && (
        <p className="form-error" role="alert">
          {errorCount} alan düzeltilmeden program kurulamaz.
        </p>
      )}

      <fieldset>
        <legend>Sporcu</legend>
        <div className="grid">
          <Field label="Ad soyad" required error={errors.ad}>
            <input value={form.ad} maxLength={60} autoComplete="name" onChange={(e) => onChange("ad", e.target.value)} />
          </Field>
          <Field label="Yaş" required error={errors.yas}>
            <input inputMode="numeric" value={form.yas} onChange={(e) => onChange("yas", e.target.value)} />
          </Field>
          <Field label="Cinsiyet" hint="İsteğe bağlı. Yalnızca beslenme notundaki referans için." error={errors.cinsiyet}>
            <select value={form.cinsiyet} onChange={(e) => onChange("cinsiyet", e.target.value as FormValues["cinsiyet"])}>
              <option value="">Belirtmek istemiyorum</option>
              <option value="kadin">Kadın</option>
              <option value="erkek">Erkek</option>
              <option value="belirtme">Belirtmek istemiyorum</option>
            </select>
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Hedef yarış</legend>
        <div className="grid">
          <Field label="Hedef yarış mesafesi" required error={errors.mesafe}>
            <select value={form.mesafe} onChange={(e) => onChange("mesafe", e.target.value as FormValues["mesafe"])}>
              <option value="">Seç</option>
              <option value="5K">5K</option>
              <option value="10K">10K</option>
              <option value="21K">Yarı maraton (21K)</option>
              <option value="30K">30K</option>
              <option value="42K">Maraton (42K)</option>
              <option value="patika-15-30">Patika 15–30K</option>
              <option value="50K">Ultra 50K</option>
              <option value="60-70K">Ultra 60–70K</option>
              <option value="100K">Ultra 100K</option>
              <option value="120K">Ultra 120K</option>
              <option value="160K+">Ultra 160K+</option>
              <option value="diger">Diğer</option>
            </select>
          </Field>
          {form.mesafe === "patika-15-30" && (
            <Field label="Patika mesafesi (km)" required error={errors.patikaKm}>
              <input inputMode="decimal" value={form.patikaKm} onChange={(e) => onChange("patikaKm", e.target.value)} />
            </Field>
          )}
          {form.mesafe === "diger" && (
            <Field label="Mesafe (km)" required error={errors.digerKm}>
              <input inputMode="decimal" value={form.digerKm} onChange={(e) => onChange("digerKm", e.target.value)} />
            </Field>
          )}
          {form.mesafe === "160K+" && (
            <Field label="Mesafe (km)" hint="160–400. Boş bırakırsan 160 sayılır." error={errors.ultra160Km}>
              <input inputMode="decimal" value={form.ultra160Km} onChange={(e) => onChange("ultra160Km", e.target.value)} />
            </Field>
          )}
          <Field label="Parkur türü" required error={errors.zemin}>
            <select value={form.zemin} onChange={(e) => onChange("zemin", e.target.value as FormValues["zemin"])}>
              <option value="">Seç</option>
              <option value="asfalt">Asfalt</option>
              <option value="patika">Patika</option>
              <option value="dag">Dağ / Sky</option>
            </select>
          </Field>
          <Field label="Parkur yükselti kazancı (m)" hint="İsteğe bağlı. 0–12000." error={errors.yukselti}>
            <input inputMode="numeric" value={form.yukselti} onChange={(e) => onChange("yukselti", e.target.value)} />
          </Field>
          <Field label="Yarışın en yüksek irtifası (m)" hint="İsteğe bağlı. 2000 m üzerinde irtifa notu eklenir." error={errors.maxIrtifa}>
            <input inputMode="numeric" value={form.maxIrtifa} onChange={(e) => onChange("maxIrtifa", e.target.value)} />
          </Field>
          <Field label="Yarış tarihi" required error={errors.yarisTarihi} hint="En az 4, en fazla 52 hafta sonra.">
            <input type="date" min={minDate} max={maxDate} value={form.yarisTarihi} onChange={(e) => onChange("yarisTarihi", e.target.value)} />
          </Field>
          <Field label="Hedef" error={errors.hedef}>
            <select value={form.hedef} onChange={(e) => onChange("hedef", e.target.value as FormValues["hedef"])}>
              <option value="bitirmek">Bitirmek</option>
              <option value="sure">Süre hedefi</option>
            </select>
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Şu anki koşun</legend>
        <div className="grid">
          <Field label="Koşu deneyimi" required error={errors.deneyim}>
            <select value={form.deneyim} onChange={(e) => onChange("deneyim", e.target.value as FormValues["deneyim"])}>
              <option value="">Seç</option>
              <option value="hic">Hiç koşmadım</option>
              <option value="0-6">0–6 ay</option>
              <option value="6-24">6–24 ay</option>
              <option value="2+">2+ yıl</option>
              <option value="yarisci">Yarışçı</option>
            </select>
          </Field>
          <Field label="Bitirdiğin en uzun yarış (km)" hint="İsteğe bağlı. Hiç yarış yoksa boş bırak." error={errors.enUzunYaris}>
            <input inputMode="decimal" value={form.enUzunYaris} onChange={(e) => onChange("enUzunYaris", e.target.value)} />
          </Field>
          <Field label="Son 4 hafta ortalama km" required error={errors.haftalikKm}>
            <input inputMode="decimal" value={form.haftalikKm} onChange={(e) => onChange("haftalikKm", e.target.value)} />
          </Field>
          <Field label="Son 8 haftada en uzun koşu (km)" required error={errors.enUzunKosu}>
            <input inputMode="decimal" value={form.enUzunKosu} onChange={(e) => onChange("enUzunKosu", e.target.value)} />
          </Field>
          <Field label="Güncel yarış mesafesi (km)" hint="İsteğe bağlı. İkisi birlikte doluysa tempo tahmini yapılır." error={errors.performansMesafe}>
            <input inputMode="decimal" value={form.performansMesafe} onChange={(e) => onChange("performansMesafe", e.target.value)} />
          </Field>
          <Field label="O yarışın süresi" hint="Örnek: 55:00 veya 3:45:00 ya da dakika." error={errors.performansSure}>
            <input value={form.performansSure} placeholder="55:00" onChange={(e) => onChange("performansSure", e.target.value)} />
          </Field>
        </div>
      </fieldset>

      <fieldset>
        <legend>Haftanın nasıl kurulsun</legend>
        <div className="grid">
          <Field label="Haftada koşabileceğin gün" required error={errors.gunSayisi}>
            <select value={form.gunSayisi} onChange={(e) => onChange("gunSayisi", e.target.value as FormValues["gunSayisi"])}>
              <option value="">Seç</option>
              <option value="3">3 gün</option>
              <option value="4">4 gün</option>
              <option value="5">5 gün</option>
              <option value="6">6 gün</option>
              <option value="7">7 gün (1 gün yine dinlenme)</option>
            </select>
          </Field>
          <Field label="Uzun koşu günü" error={errors.uzunGun}>
            <select value={form.uzunGun} onChange={(e) => onChange("uzunGun", e.target.value as FormValues["uzunGun"])}>
              {GUN_ADLARI.map((gun, index) => (
                <option key={gun} value={String(index)}>
                  {gun}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Yokuş veya patika erişimin var mı" hint="Boş bırakırsan patika ve dağda var sayılır." error={errors.yokusErisim}>
            <select value={form.yokusErisim} onChange={(e) => onChange("yokusErisim", e.target.value as FormValues["yokusErisim"])}>
              <option value="">Fark etmez</option>
              <option value="evet">Evet</option>
              <option value="hayir">Hayır</option>
            </select>
          </Field>
          <Field label="Hafta içi antrenman süresi" error={errors.gunlukSure}>
            <select value={form.gunlukSure} onChange={(e) => onChange("gunlukSure", e.target.value as FormValues["gunlukSure"])}>
              <option value="45">45 dk</option>
              <option value="60">60 dk</option>
              <option value="90">90 dk</option>
              <option value="120">120 dk</option>
            </select>
          </Field>
          <Field label="Son 6 ayda sakatlık veya sağlık sorunu" error={errors.saglik}>
            <select value={form.saglik} onChange={(e) => onChange("saglik", e.target.value as FormValues["saglik"])}>
              <option value="">Hayır</option>
              <option value="hayir">Hayır</option>
              <option value="evet">Evet</option>
            </select>
          </Field>
          {form.saglik === "evet" && (
            <Field label="Kısa not" error={errors.saglikNot} hint="Tanı değil, hatırlatma. 300 karakter.">
              <input value={form.saglikNot} maxLength={300} onChange={(e) => onChange("saglikNot", e.target.value)} />
            </Field>
          )}
          <Field label="Yüksek irtifa kampı yapabilir misin" error={errors.kamp}>
            <select value={form.kamp} onChange={(e) => onChange("kamp", e.target.value as FormValues["kamp"])}>
              <option value="">Hayır</option>
              <option value="hayir">Hayır</option>
              <option value="evet">Evet</option>
            </select>
          </Field>
          <Field label="Yalın ayak çalışması ister misin" error={errors.yalinAyak}>
            <select value={form.yalinAyak} onChange={(e) => onChange("yalinAyak", e.target.value as FormValues["yalinAyak"])}>
              <option value="">Hayır</option>
              <option value="hayir">Hayır</option>
              <option value="evet">Evet</option>
            </select>
          </Field>
        </div>
      </fieldset>

      <div className="submit-row">
        <button type="submit" className="go">
          Programımı oluştur
        </button>
        <p>Hesap bu cihazda yapılır. Sunucuya veri gitmez.</p>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className={error ? "field bad" : "field"}>
      <span>
        {label}
        {required ? <i> zorunlu</i> : null}
      </span>
      {children}
      {hint && !error ? <small>{hint}</small> : null}
      {error ? <em role="alert">{error}</em> : null}
    </label>
  );
}
