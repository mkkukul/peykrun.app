import { useState, type FormEvent, type ReactNode } from "react";
import { addDays, calendarToday, formatISODate } from "../domain/dates";
import type { CourseStats } from "../domain/gpx";
import { GUN_ADLARI } from "../domain/constants";
import type { FormValues, GecmisYaris, ItraProfil } from "../domain/types";
import { validate, type FieldErrors } from "../domain/validate";
import { ClockDuration } from "./anim/ClockDuration";
import { MountainGain } from "./anim/MountainGain";
import { TrailDistance } from "./anim/TrailDistance";
import { CourseUpload } from "./CourseUpload";
import { LivePreview } from "./LivePreview";
import { PastRaces } from "./PastRaces";
import { RacePicker } from "./RacePicker";
import { applyRace, type KatalogParkur } from "../domain/races2026";
import { parseDecimal } from "../domain/time";

const STEPS = ["Sporcu", "Hedef yarış", "Şu anki koşun", "Hafta düzeni"] as const;

const STEP_FIELDS: (keyof FormValues)[][] = [
  ["ad", "yas", "cinsiyet"],
  ["mesafe", "patikaKm", "digerKm", "ultra160Km", "zemin", "yukselti", "maxIrtifa", "yarisTarihi", "hedef", "hedefSure"],
  ["deneyim", "enUzunYaris", "haftalikKm", "enUzunKosu", "performansMesafe", "performansSure"],
  ["gunSayisi", "uzunGun", "yokusErisim", "gunlukSure", "saglik", "saglikNot", "kamp", "yalinAyak"],
];

interface Props {
  form: FormValues;
  errors: FieldErrors;
  gecmis: GecmisYaris[];
  parkur: CourseStats | null;
  savedAt: string;
  onChange: <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;
  onPatch: (partial: Partial<FormValues>) => void;
  onErrors: (errors: FieldErrors) => void;
  onGecmis: (races: GecmisYaris[]) => void;
  itra: ItraProfil;
  onItra: (profil: ItraProfil) => void;
  onParkur: (course: CourseStats | null) => void;
  onSubmit: (event: FormEvent) => void;
  onReset: () => void;
}

export function FormPanel(props: Props) {
  const { form, errors, onChange, onErrors, onSubmit } = props;
  const [step, setStep] = useState(0);
  const today = calendarToday();
  const minDate = formatISODate(addDays(today, 26));
  const maxDate = formatISODate(addDays(today, 52 * 7 + 3));

  function pickStepErrors(source: FieldErrors, index: number): FieldErrors {
    const local: FieldErrors = {};
    for (const key of STEP_FIELDS[index]) {
      if (source[key]) local[key] = source[key];
    }
    return local;
  }

  function next() {
    const result = validate(form, today);
    const local = pickStepErrors(result.errors, step);
    if (Object.keys(local).length) {
      onErrors(local);
      return;
    }
    onErrors({});
    setStep((current) => Math.min(STEPS.length - 1, current + 1));
  }

  function handleSubmit(event: FormEvent) {
    const result = validate(form, today);
    const idx = STEP_FIELDS.findIndex((fields) => fields.some((key) => result.errors[key]));
    if (idx >= 0) setStep(idx);
    onSubmit(event);
  }

  return (
    <form id="basla" className="panel" onSubmit={handleSubmit} noValidate>
      <div className="panel-head">
        <h2>Program formu</h2>
        <p>Dört kısa adım. Form ve program bu tarayıcıda kalır; sayfayı kapatsan da durur.</p>
      </div>
      <div className="stepper" aria-label="Form adımları">
        {STEPS.map((label, index) => (
          <button key={label} type="button" className={index === step ? "on" : ""} aria-current={index === step ? "step" : undefined} onClick={() => setStep(index)}>
            <em>{index + 1}</em>
            {label}
          </button>
        ))}
      </div>
      <div className="step-bar" aria-hidden="true">
        <span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>
      {Object.keys(errors).length > 0 && (
        <p className="form-error" role="alert">
          Birkaç alan düzeltilmeden program kurulamaz.
        </p>
      )}

      <div className="wizard">
        <div className="wizard-main" data-testid="form-step">
          {step === 0 && <StepAthlete form={form} errors={errors} onChange={onChange} />}
          {step === 1 && (
            <StepRace
              {...props}
              minDate={minDate}
              maxDate={maxDate}
              onPickRace={(race) => props.onPatch(applyRace(form, race))}
            />
          )}
          {step === 2 && <StepNow {...props} />}
          {step === 3 && <StepWeek form={form} errors={errors} onChange={onChange} />}
        </div>
        <LivePreview form={form} gecmis={props.gecmis} />
      </div>

      <div className="submit-row">
        {step > 0 && (
          <button type="button" className="ghost" onClick={() => setStep((current) => current - 1)}>
            Geri
          </button>
        )}
        {step < STEPS.length - 1 ? (
          <button type="button" className="go" onClick={next}>
            İleri
          </button>
        ) : (
          <button type="submit" className="go">
            Programımı oluştur
          </button>
        )}
        <button type="button" className="ghost" onClick={props.onReset}>
          Sıfırla
        </button>
        <p>
          Hesap bu cihazda yapılır.
          {props.savedAt ? ` Son kayıt bu tarayıcıda duruyor.` : ""}
        </p>
      </div>
    </form>
  );
}

function StepAthlete({
  form,
  errors,
  onChange,
}: {
  form: FormValues;
  errors: FieldErrors;
  onChange: Props["onChange"];
}) {
  return (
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
  );
}

function StepRace({
  form,
  errors,
  parkur,
  onChange,
  onPatch,
  onParkur,
  onPickRace,
  minDate,
  maxDate,
}: Props & { minDate: string; maxDate: string; onPickRace: (race: KatalogParkur) => void }) {
  return (
    <div>
      <fieldset>
        <legend>Hedef yarış</legend>
        <ChoiceCards
          label="Hedef mesafe"
          required
          error={errors.mesafe}
          value={form.mesafe}
          onPick={(value) => onChange("mesafe", value as FormValues["mesafe"])}
          options={[
            { value: "5K", title: "5K", hint: "5 km" },
            { value: "10K", title: "10K", hint: "10 km" },
            { value: "21K", title: "21K", hint: "Yarı maraton" },
            { value: "30K", title: "30K", hint: "30 km" },
            { value: "42K", title: "42K", hint: "Maraton" },
            { value: "patika-15-30", title: "Patika", hint: "15–30 km" },
            { value: "50K", title: "50K", hint: "Ultra" },
            { value: "60-70K", title: "60–70K", hint: "Ultra" },
            { value: "100K", title: "100K", hint: "Ultra" },
            { value: "120K", title: "120K", hint: "Ultra" },
            { value: "160K+", title: "160K+", hint: "Uzun ultra" },
            { value: "diger", title: "Diğer", hint: "Km'yi sen yaz" },
          ]}
        />
        {form.mesafe === "patika-15-30" && (
          <TrailDistance id="patika-km" label="Patika mesafesi" required value={form.patikaKm} error={errors.patikaKm} max={30} onChange={(value) => onChange("patikaKm", value)} />
        )}
        {form.mesafe === "diger" && (
          <TrailDistance id="diger-km" label="Mesafe" required value={form.digerKm} error={errors.digerKm} hint="5 ile 250 km." onChange={(value) => onChange("digerKm", value)} />
        )}
        {form.mesafe === "160K+" && (
          <TrailDistance id="ultra-km" label="Mesafe" value={form.ultra160Km} error={errors.ultra160Km} hint="160–400. Boş bırakırsan 160 sayılır." max={400} onChange={(value) => onChange("ultra160Km", value)} />
        )}
        <ChoiceCards
          label="Parkur türü"
          required
          error={errors.zemin}
          value={form.zemin}
          onPick={(value) => onChange("zemin", value as FormValues["zemin"])}
          options={[
            { value: "asfalt", title: "Asfalt", hint: "Yol" },
            { value: "patika", title: "Patika", hint: "Trail" },
            { value: "dag", title: "Dağ", hint: "Sky" },
          ]}
        />
      </fieldset>

      <RacePicker selectedId={form.seciliYarisId} onPick={onPickRace} />
      <CourseUpload form={form} parkur={parkur} onParkur={onParkur} onApply={onPatch} />

      <MountainGain id="yukselti" label="Parkur yükselti kazancı D+" value={form.yukselti} error={errors.yukselti} onChange={(value) => onChange("yukselti", value)} />
      <div className="grid">
        <Field label="En yüksek irtifa (m)" hint="İsteğe bağlı. 2000 m üzerinde irtifa notu eklenir." error={errors.maxIrtifa}>
          <input inputMode="numeric" value={form.maxIrtifa} onChange={(e) => onChange("maxIrtifa", e.target.value)} />
        </Field>
        <Field label="Senin yarış tarihin" required error={errors.yarisTarihi} hint="En az 4, en fazla 52 hafta sonra. Listedeki 2026 günü otomatik yazılmaz.">
          <input type="date" min={minDate} max={maxDate} value={form.yarisTarihi} onChange={(e) => onChange("yarisTarihi", e.target.value)} />
        </Field>
      </div>
      <ChoiceCards
        label="Hedef"
        value={form.hedef}
        error={errors.hedef}
        onPick={(value) => onChange("hedef", value as FormValues["hedef"])}
        options={[
          { value: "bitirmek", title: "Bitirmek", hint: "Sağ salim" },
          { value: "sure", title: "Süre", hint: "Bir saat hedefi" },
        ]}
      />
      {form.hedef === "sure" && (
        <ClockDuration
          id="hedef-sure"
          label="Hedef bitiş süren"
          value={form.hedefSure}
          error={errors.hedefSure}
          km={guessKm(form)}
          hint="55:00, 3:45:00 veya 5:30:00. Tahminle karşılaştırılır."
          onChange={(value) => onChange("hedefSure", value)}
        />
      )}
    </div>
  );
}

function StepNow({ form, errors, gecmis, itra, onChange, onGecmis, onItra }: Props) {
  return (
    <div>
      <fieldset>
        <legend>Şu anki koşun</legend>
        <ChoiceCards
          label="Koşu deneyimi"
          required
          error={errors.deneyim}
          value={form.deneyim}
          onPick={(value) => onChange("deneyim", value as FormValues["deneyim"])}
          options={[
            { value: "hic", title: "Hiç", hint: "Yeni başlıyorum" },
            { value: "0-6", title: "0–6 ay", hint: "Yeni düzen" },
            { value: "6-24", title: "6–24 ay", hint: "Sürüyor" },
            { value: "2+", title: "2+ yıl", hint: "Yerleşmiş" },
            { value: "yarisci", title: "Yarışçı", hint: "Düzenli yarış" },
          ]}
        />
        <div className="grid">
          <TrailDistance id="en-uzun-yaris" label="Bitirdiğin en uzun yarış" value={form.enUzunYaris} error={errors.enUzunYaris} hint="İsteğe bağlı. Geçmiş yarışların daha uzunsa o esas alınır." max={200} onChange={(value) => onChange("enUzunYaris", value)} />
          <TrailDistance id="haftalik-km" label="Son 4 hafta ortalama km" required value={form.haftalikKm} error={errors.haftalikKm} max={120} onChange={(value) => onChange("haftalikKm", value)} />
          <TrailDistance id="en-uzun-kosu" label="Son 8 haftada en uzun koşu" required value={form.enUzunKosu} error={errors.enUzunKosu} max={80} onChange={(value) => onChange("enUzunKosu", value)} />
          <TrailDistance id="perf-km" label="Güncel yarış mesafesi" value={form.performansMesafe} error={errors.performansMesafe} hint="İsteğe bağlı. Süreyle birlikte tempo tahmini yapılır." max={100} onChange={(value) => onChange("performansMesafe", value)} />
          <ClockDuration
            id="perf-sure"
            label="O yarışın süresi"
            value={form.performansSure}
            error={errors.performansSure}
            km={parseDecimal(form.performansMesafe)}
            hint="55:00 on dakikalık bir 10K içindir. 5:30:00 beş buçuk saattir."
            onChange={(value) => onChange("performansSure", value)}
          />
        </div>
      </fieldset>
      <PastRaces races={gecmis} itra={itra} onChange={onGecmis} onItra={onItra} />
    </div>
  );
}

function StepWeek({
  form,
  errors,
  onChange,
}: {
  form: FormValues;
  errors: FieldErrors;
  onChange: Props["onChange"];
}) {
  return (
    <fieldset>
      <legend>Haftanın nasıl kurulsun</legend>
      <ChoiceCards
        label="Haftada koşabileceğin gün"
        required
        error={errors.gunSayisi}
        value={form.gunSayisi}
        onPick={(value) => onChange("gunSayisi", value as FormValues["gunSayisi"])}
        options={[
          { value: "3", title: "3 gün" },
          { value: "4", title: "4 gün" },
          { value: "5", title: "5 gün" },
          { value: "6", title: "6 gün" },
          { value: "7", title: "7 gün", hint: "1 gün yine dinlenme" },
        ]}
      />
      <div className="grid">
        <Field label="Uzun koşu günü" error={errors.uzunGun}>
          <select value={form.uzunGun} onChange={(e) => onChange("uzunGun", e.target.value as FormValues["uzunGun"])}>
            {GUN_ADLARI.map((gun, index) => (
              <option key={gun} value={String(index)}>
                {gun}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <ChoiceCards
        label="Yokuş veya patika erişimin var mı"
        hint="Boş bırakırsan patika ve dağda var sayılır."
        error={errors.yokusErisim}
        value={form.yokusErisim}
        onPick={(value) => onChange("yokusErisim", value as FormValues["yokusErisim"])}
        options={[
          { value: "", title: "Fark etmez" },
          { value: "evet", title: "Evet" },
          { value: "hayir", title: "Hayır" },
        ]}
      />
      <ChoiceCards
        label="Hafta içi antrenman süresi"
        value={form.gunlukSure}
        error={errors.gunlukSure}
        onPick={(value) => onChange("gunlukSure", value as FormValues["gunlukSure"])}
        options={[
          { value: "45", title: "45 dk" },
          { value: "60", title: "60 dk" },
          { value: "90", title: "90 dk" },
          { value: "120", title: "120 dk" },
        ]}
      />
      <ChoiceCards
        label="Son 6 ayda sakatlık veya sağlık sorunu"
        value={form.saglik === "hayir" ? "" : form.saglik}
        error={errors.saglik}
        onPick={(value) => onChange("saglik", value as FormValues["saglik"])}
        options={[
          { value: "", title: "Hayır" },
          { value: "evet", title: "Evet" },
        ]}
      />
      {form.saglik === "evet" && (
        <Field label="Kısa not" error={errors.saglikNot} hint="Tanı değil, hatırlatma. Ağrı olursa kes, dinlen, uzmana danış.">
          <input value={form.saglikNot} maxLength={300} onChange={(e) => onChange("saglikNot", e.target.value)} />
        </Field>
      )}
      <ChoiceCards
        label="Yüksek irtifa kampı yapabilir misin"
        value={form.kamp === "hayir" ? "" : form.kamp}
        onPick={(value) => onChange("kamp", value as FormValues["kamp"])}
        options={[
          { value: "", title: "Hayır" },
          { value: "evet", title: "Evet" },
        ]}
      />
      <ChoiceCards
        label="Yalın ayak çalışması ister misin"
        value={form.yalinAyak === "hayir" ? "" : form.yalinAyak}
        onPick={(value) => onChange("yalinAyak", value as FormValues["yalinAyak"])}
        options={[
          { value: "", title: "Hayır" },
          { value: "evet", title: "Evet" },
        ]}
      />
    </fieldset>
  );
}

function ChoiceCards({
  label,
  value,
  options,
  onPick,
  error,
  required,
  hint,
}: {
  label: string;
  value: string;
  options: { value: string; title: string; hint?: string }[];
  onPick: (value: string) => void;
  error?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <fieldset className={error ? "cards bad" : "cards"}>
      <legend>
        {label}
        {required ? <i> zorunlu</i> : null}
      </legend>
      {hint ? <p className="fine">{hint}</p> : null}
      <div className="card-row" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button key={option.title + option.value} type="button" role="radio" aria-checked={value === option.value} className={value === option.value ? "pick on" : "pick"} onClick={() => onPick(option.value)}>
            <strong>{option.title}</strong>
            {option.hint ? <small>{option.hint}</small> : null}
          </button>
        ))}
      </div>
      {error ? <em role="alert">{error}</em> : null}
    </fieldset>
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

function guessKm(form: FormValues): number | null {
  if (form.mesafe === "5K") return 5;
  if (form.mesafe === "10K") return 10;
  if (form.mesafe === "21K") return 21.1;
  if (form.mesafe === "30K") return 30;
  if (form.mesafe === "42K") return 42.2;
  if (form.mesafe === "50K") return 50;
  if (form.mesafe === "60-70K") return 65;
  if (form.mesafe === "100K") return 100;
  if (form.mesafe === "120K") return 120;
  if (form.mesafe === "patika-15-30") return parseDecimal(form.patikaKm);
  if (form.mesafe === "160K+") return parseDecimal(form.ultra160Km) ?? 160;
  if (form.mesafe === "diger") return parseDecimal(form.digerKm);
  return null;
}
