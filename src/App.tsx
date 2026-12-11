import { useEffect, useRef, useState, type FormEvent } from "react";
import { About } from "./components/About";
import { FormPanel } from "./components/FormPanel";
import { LegalGate } from "./components/LegalGate";
import { LegalPage } from "./components/LegalPage";
import { PlanView } from "./components/PlanView";
import { ToolsPanel } from "./components/ToolsPanel";
import { calendarToday } from "./domain/dates";
import { generatePlan } from "./domain/generate";
import type { CourseStats } from "./domain/gpx";
import { applyPastRaces } from "./domain/past";
import { decodeShare, shareTokenFromHash } from "./domain/share";
import { bosItra, clearKayit, loadKayit, saveKayit } from "./domain/storage";
import type { DefterSatir, FormValues, GecmisYaris, ItraProfil, Plan } from "./domain/types";
import type { StravaKosu } from "./domain/strava";
import { emptyForm, validate, type FieldErrors } from "./domain/validate";
import { loadConsent, needsGate, type LegalConsent } from "./legal/legalText";

export function App() {
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const [gecmis, setGecmis] = useState<GecmisYaris[]>([]);
  const [parkur, setParkur] = useState<CourseStats | null>(null);
  const [defter, setDefter] = useState<DefterSatir[]>([]);
  const [itra, setItra] = useState<ItraProfil>(bosItra());
  const [savedAt, setSavedAt] = useState("");
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"));
  const path = usePathname();
  const legalPage = path === "/yasal";
  const [consent, setConsent] = useState<LegalConsent | null>(() => loadConsent(safeStorage()));
  const gateOpen = needsGate(consent);
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = shareTokenFromHash(location.hash);
    const shared = token ? decodeShare(token) : null;
    if (shared) {
      setForm(shared.form);
      setGecmis(shared.gecmis);
      setItra(shared.itra);
      const today = calendarToday();
      const result = validate(shared.form, today);
      if (result.value) setPlan(generatePlan(applyPastRaces(result.value, shared.gecmis), { today }));
      history.replaceState(null, "", location.pathname + location.search);
    } else {
      const saved = loadKayit();
      if (saved) {
        setForm(saved.form);
        setPlan(saved.plan);
        setGecmis(saved.gecmis);
        setParkur(saved.parkur);
        setDefter(saved.defter);
        setItra(saved.itra);
        setSavedAt(saved.savedAt);
      }
    }
    const stored = localStorage.getItem("peykrun.tema");
    const dark = stored === "dark" || (stored !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    applyTheme(dark ? "dark" : "light");
    setTheme(dark ? "dark" : "light");
    setReady(true);
  }, []);

  useEffect(() => {
    const node = shellRef.current;
    if (!node) return;
    if (gateOpen) node.setAttribute("inert", "");
    else node.removeAttribute("inert");
  }, [gateOpen]);

  useEffect(() => {
    if (!ready) return;
    const blank = !plan && gecmis.length === 0 && !parkur && defter.length === 0 && !itra.url && itra.puan == null && sameForm(form, emptyForm());
    if (blank) {
      clearKayit();
      return;
    }
    saveKayit({ form, plan, gecmis, parkur, defter, itra });
    setSavedAt(new Date().toISOString());
  }, [ready, form, plan, gecmis, parkur, defter, itra]);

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
    setDefter([]);
    setItra(bosItra());
    clearKayit();
    setSavedAt("");
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
    localStorage.setItem("peykrun.tema", next);
  }

  function importStrava(runs: StravaKosu[]) {
    if (!plan) return;
    setDefter((prev) => {
      let next = prev.slice();
      for (const run of runs) {
        const seans = plan.haftalar.flatMap((week) => week.gunler).find((item) => item.tarih === run.tarih && item.tip !== "dinlenme");
        if (!seans) continue;
        const row: DefterSatir = {
          tarih: seans.tarih,
          tip: seans.tip,
          yapildi: true,
          km: run.km,
          dPlusM: run.dPlusM,
          sureDk: run.sureDk,
          his: null,
          agri: false,
          not: run.ad,
          kaynak: "strava",
        };
        const index = next.findIndex((item) => item.tarih === row.tarih && item.tip === row.tip);
        if (index < 0) next = [...next, row];
        else next = next.map((item, i) => (i === index ? { ...item, ...row, his: item.his } : item));
      }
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

  const programHref = legalPage ? "/#basla" : "#basla";
  const toolsHref = legalPage ? "/#araclar" : "#araclar";
  const aboutHref = legalPage ? "/#hakkinda" : "#hakkinda";

  return (
    <>
      <div ref={shellRef} aria-hidden={gateOpen || undefined}>
      <header className="top">
        <a className="brand" href={legalPage ? "/" : "#basla"}>
          <img className="brand-logo" src={`${import.meta.env.BASE_URL}brand/peykrun-header.png`} alt="" width="44" height="44" />
          <span className="wordmark">
            Peyk<span>run</span>
          </span>
        </a>
        <nav>
          <a href={programHref}>Program</a>
          <a href={toolsHref}>Araçlar</a>
          <a href={aboutHref}>Hakkında</a>
          <button type="button" className="theme-btn" data-testid="theme-toggle" onClick={toggleTheme}>
            {theme === "dark" ? "Aydınlık" : "Koyu"}
          </button>
        </nav>
      </header>

      <main>
        {legalPage ? (
          <LegalPage consent={consent} />
        ) : (
        <>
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
          itra={itra}
          onItra={setItra}
          onSubmit={onSubmit}
          onReset={reset}
        />
        {plan && (
          <PlanView
            plan={plan}
            form={form}
            gecmis={gecmis}
            itra={itra}
            defter={defter}
            onDefter={setDefter}
            onEdit={() => document.getElementById("basla")?.scrollIntoView({ behavior: "smooth" })}
          />
        )}
        <ToolsPanel plan={plan} onStrava={importStrava} />
        <About />
        </>
        )}
      </main>

      <footer className="foot">
        <strong>
          Peyk<span className="run">run</span>
        </strong>
        <span>Kemal Kukul'un yöntemiyle · Ultra Başarılar Ne İster? · Ultra Yorgunlukları Sevmek</span>
        <a href="/yasal" aria-current={legalPage ? "page" : undefined}>
          Yasal
        </a>
      </footer>
      </div>
      {gateOpen && <LegalGate onAccept={setConsent} />}
    </>
  );
}

function usePathname() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));
  useEffect(() => {
    const sync = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  return path;
}

function normalizePath(path: string) {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed || "/";
}

function safeStorage(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

function applyTheme(next: "light" | "dark") {
  document.documentElement.dataset.theme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", next === "dark" ? "#0b1220" : "#0A2A66");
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
