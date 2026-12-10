import { useState, type FormEvent } from "react";
import { About } from "./components/About";
import { FormPanel } from "./components/FormPanel";
import { PlanView } from "./components/PlanView";
import { calendarToday } from "./domain/dates";
import { generatePlan } from "./domain/generate";
import type { FormValues, Plan } from "./domain/types";
import { emptyForm, validate, type FieldErrors } from "./domain/validate";

export function App() {
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [plan, setPlan] = useState<Plan | null>(null);

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const today = calendarToday();
    const result = validate(form, today);
    setErrors(result.errors);
    if (!result.value) {
      requestAnimationFrame(() => {
        document.querySelector(".field.bad")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    setPlan(generatePlan(result.value, { today }));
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

        <FormPanel form={form} errors={errors} onChange={update} onSubmit={onSubmit} />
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

function Elevation() {
  return (
    <svg className="profile" viewBox="0 0 360 140" role="img" aria-label="Bir parkur profili">
      <path d="M8 112 L48 96 L78 104 L120 62 L156 78 L190 40 L230 58 L268 28 L310 48 L352 22" />
      <circle cx="268" cy="28" r="5" />
    </svg>
  );
}
