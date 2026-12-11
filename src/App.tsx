import { useEffect, useState, type FormEvent } from "react";
import { About } from "./components/About";
import { FormPanel } from "./components/FormPanel";
import { PlanView } from "./components/PlanView";
import { calendarToday } from "./domain/dates";
import { generatePlan } from "./domain/generate";
import type { CourseStats } from "./domain/gpx";
import { applyPastRaces } from "./domain/past";
import { clearKayit, loadKayit, saveKayit } from "./domain/storage";
import type { FormValues, GecmisYaris, Plan } from "./domain/types";
import { emptyForm, validate, type FieldErrors } from "./domain/validate";

export function App() {
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [gecmis, setGecmis] = useState<GecmisYaris[]>([]);
  const [parkur, setParkur] = useState<CourseStats | null>(null);
  const [savedAt, setSavedAt] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = loadKayit();
    if (saved) {
      setForm(saved.form);
      setPlan(saved.plan);
      setGecmis(saved.gecmis);
      setParkur(saved.parkur);
      setSavedAt(saved.savedAt);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const blank = !plan && gecmis.length === 0 && !parkur && sameForm(form, emptyForm());
    if (blank) {
      clearKayit();
      return;
    }
    saveKayit({ form, plan, gecmis, parkur });
    setSavedAt(new Date().toISOString());
  }, [ready, form, plan, gecmis, parkur]);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function patch(partial: Partial<FormValues>) {
    setForm((prev) => ({ ...prev, ...partial }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(partial) as (keyof FormValues)[]) delete next[key];
      return next;
    });
  }

  function reset() {
    setForm(emptyForm());
    setErrors({});
    setPlan(null);
    setGecmis([]);
    setParkur(null);
    clearKayit();
    setSavedAt("");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const today = calendarToday();
    const result = validate(form, today);
    setErrors(result.errors);
    if (!result.value) {
      requestAnimationFrame(() => {
        document.querySelector(".field.bad, .cards.bad")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    const input = applyPastRaces(result.value, gecmis);
    setPlan(generatePlan(input, { today, inisM: parkur?.dMinusM }));
    requestAnimationFrame(() => {
      document.getElementById("program")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <>
      <header className="top">
        <a className="brand" href="#basla">
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}brand/peykrun-header.png`} alt="" width="44" height="44" />
          <span className="wordmark">
            Peyk<span>run</span>
          </span>
        </a>
        <nav>
          <a href="#basla">Program</a>
          <a href="#hakkinda">Hakkında</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div>
            <p className="eyebrow">5K'dan ultraya</p>
            <h1>
              Peyk<span className="run">run</span>
            </h1>
            <p className="lede">
              Kemal Kukul'un yöntemiyle kişisel koşu programı. Tek form, hafta hafta plan: doldur, ekranda gör, PDF olarak indir.
            </p>
          </div>
          <Elevation />
        </section>

        <FormPanel
          form={form}
          errors={errors}
          gecmis={gecmis}
          parkur={parkur}
          savedAt={savedAt}
          onChange={update}
          onPatch={patch}
          onErrors={setErrors}
          onGecmis={setGecmis}
          onParkur={setParkur}
          onSubmit={onSubmit}
          onReset={reset}
        />
        {plan && <PlanView plan={plan} onEdit={() => document.getElementById("basla")?.scrollIntoView({ behavior: "smooth" })} />}
        <About />
      </main>

      <footer className="foot">
        <strong>
          Peyk<span className="run">run</span>
        </strong>
        <span>Kemal Kukul'un yöntemiyle · Ultra Başarılar Ne İster? · Ultra Yorgunlukları Sevmek</span>
      </footer>
    </>
  );
}

function sameForm(a: FormValues, b: FormValues): boolean {
  return (Object.keys(b) as (keyof FormValues)[]).every((key) => a[key] === b[key]);
}

function Elevation() {
  return (
    <svg className="profile" viewBox="0 0 360 140" role="img" aria-label="Bir parkur profili">
      <path d="M8 112 L48 96 L78 104 L120 62 L156 78 L190 40 L230 58 L268 28 L310 48 L352 22" />
      <circle cx="268" cy="28" r="5" />
    </svg>
  );
}
