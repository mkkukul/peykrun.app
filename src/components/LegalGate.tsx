import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ACCEPT_LABEL,
  CHECKBOX_HEALTH,
  CHECKBOX_KVKK,
  canAccept,
  createConsent,
  saveConsent,
  scrollReachedEnd,
  type LegalConsent,
} from "../legal/legalText";
import { LegalDocument } from "./LegalDocument";

export function LegalGate({ onAccept }: { onAccept: (consent: LegalConsent) => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [health, setHealth] = useState(false);
  const [kvkk, setKvkk] = useState(false);
  const ready = canAccept(unlocked, health, kvkk);

  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const measure = () => {
      if (scrollReachedEnd(box.scrollTop, box.clientHeight, box.scrollHeight)) setUnlocked(true);
    };
    measure();
    box.addEventListener("scroll", measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => {
      box.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    scrollRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const items = focusable(dialog);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function onFocusIn(event: FocusEvent) {
      if (!dialog || dialog.contains(event.target as Node)) return;
      (scrollRef.current ?? focusable(dialog)[0])?.focus();
    }

    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, []);

  function accept() {
    if (!ready) return;
    const consent = createConsent();
    try {
      saveConsent(localStorage, consent);
    } catch {
      /* The gate still closes for this visit. The next visit asks again if nothing was stored. */
    }
    onAccept(consent);
  }

  return (
    <div
      className="legal-overlay"
      data-testid="legal-gate"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        scrollRef.current?.focus();
      }}
    >
      <div ref={dialogRef} className="legal-dialog" role="dialog" aria-modal="true" aria-labelledby="legal-gate-title">
        <div ref={scrollRef} className="legal-scroll" tabIndex={0} data-testid="legal-scroll" aria-label="Yasal metin">
          <LegalDocument titleId="legal-gate-title" />
        </div>
        <p className="legal-hint">{unlocked ? "İki kutuyu da işaretleyince devam edebilirsin." : "Kutucuklar, metnin sonuna inince açılır."}</p>
        <label className="legal-check">
          <input
            type="checkbox"
            data-testid="legal-health"
            disabled={!unlocked}
            checked={health}
            onChange={(event) => setHealth(event.target.checked)}
          />
          <span>{CHECKBOX_HEALTH}</span>
        </label>
        <label className="legal-check">
          <input
            type="checkbox"
            data-testid="legal-kvkk"
            disabled={!unlocked}
            checked={kvkk}
            onChange={(event) => setKvkk(event.target.checked)}
          />
          <span>{CHECKBOX_KVKK}</span>
        </label>
        <div className="legal-actions">
          <button type="button" className="go" data-testid="legal-accept" disabled={!ready} onClick={accept}>
            {ACCEPT_LABEL}
          </button>
          <a href="/yasal" target="_blank" rel="noopener noreferrer" data-testid="legal-open-page">
            Yasal
          </a>
        </div>
      </div>
    </div>
  );
}

function focusable(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])")].filter(
    (item) => !item.hasAttribute("disabled") && item.tabIndex >= 0,
  );
}
