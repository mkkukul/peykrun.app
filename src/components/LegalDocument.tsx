import { CONTACT_EMAIL, KVKK_TITLE, LEGAL_INTRO, LEGAL_SECTIONS, LEGAL_TITLE, contactMailto, kvkkBlocks, type LegalBlock } from "../legal/legalText";

export function LegalDocument({ titleAs = "h2", titleId }: { titleAs?: "h1" | "h2"; titleId?: string }) {
  const Title = titleAs;
  return (
    <article className="legal-doc">
      <Title id={titleId} className="legal-title">
        {LEGAL_TITLE}
      </Title>
      <p>{LEGAL_INTRO}</p>
      {LEGAL_SECTIONS.map((section) => (
        <section key={section.heading}>
          <h3>{section.heading}</h3>
          {section.blocks.map((block, index) => (
            <BlockView key={`${section.heading}-${index}`} block={block} />
          ))}
        </section>
      ))}
      <section>
        <h3>{KVKK_TITLE}</h3>
        {kvkkBlocks().map((block, index) => (
          <BlockView key={`kvkk-${index}`} block={block} />
        ))}
      </section>
    </article>
  );
}

function BlockView({ block }: { block: LegalBlock }) {
  if (block.kind === "ul") {
    return (
      <ul>
        {block.items?.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return <p>{linkEmail(block.text ?? "")}</p>;
}

function linkEmail(text: string) {
  const email = CONTACT_EMAIL.trim();
  const href = contactMailto(email);
  if (!email || !href || !text.includes(email)) return text;
  const parts = text.split(email);
  return parts.map((part, index) => (
    <span key={`${index}-${part.slice(0, 12)}`}>
      {index > 0 && (
        <a href={href} data-testid="legal-email">
          {email}
        </a>
      )}
      {part}
    </span>
  ));
}
