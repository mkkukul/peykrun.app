import { LegalDocument } from "./LegalDocument";
import type { LegalConsent } from "../legal/legalText";

export function LegalPage({ consent }: { consent: LegalConsent | null }) {
  return (
    <section className="panel legal-page">
      <LegalDocument titleAs="h1" />
      <p className="legal-record" data-testid="legal-record">
        {consentLine(consent)}
      </p>
    </section>
  );
}

function consentLine(consent: LegalConsent | null): string {
  if (!consent) return "Bu cihazda kayıtlı bir onay yok.";
  const date = new Date(consent.acceptedAt);
  const when = Number.isNaN(date.getTime())
    ? consent.acceptedAt
    : date.toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short" });
  return `Bu cihazda kayıtlı onay: sürüm ${consent.version}, ${when}.`;
}
