import { Fragment, type ReactNode } from "react";
import type { RichDoc, RichNode } from "@/lib/domain/types";
import { safeUrl } from "@/lib/domain/richtext";
import { sanitizeCustomHtml } from "@/lib/domain/custom-html";

const attrText = (node: RichNode, key: string): string =>
  typeof node.attrs?.[key] === "string" ? String(node.attrs[key]) : "";

function renderChildren(node: RichNode): ReactNode {
  return node.content?.map((child, index) => render(child, index));
}

function render(node: RichNode, key: number): ReactNode {
  if (node.type === "articleLayout") return null;

  if (node.type === "text") {
    let text: ReactNode = node.text;
    for (const mark of node.marks ?? []) {
      if (mark.type === "bold") text = <strong>{text}</strong>;
      if (mark.type === "italic") text = <em>{text}</em>;
      if (mark.type === "underline") text = <u>{text}</u>;
      if (mark.type === "strike") text = <s>{text}</s>;
      if (mark.type === "link") {
        const href = safeUrl(mark.attrs?.href);
        if (href)
          text = (
            <a
              href={href}
              {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {text}
            </a>
          );
      }
    }
    return <Fragment key={key}>{text}</Fragment>;
  }

  const children = renderChildren(node);
  const dir = node.attrs?.dir === "rtl" ? "rtl" : node.attrs?.dir === "ltr" ? "ltr" : undefined;
  const variant = attrText(node, "variant");

  switch (node.type) {
    case "heading": {
      const id = typeof node.attrs?.id === "string" ? node.attrs.id : undefined;
      const level = Number(node.attrs?.level);
      if (level === 3)
        return (
          <h3 key={key} id={id} dir={dir}>
            {children}
          </h3>
        );
      if (level === 4)
        return (
          <h4 key={key} id={id} dir={dir}>
            {children}
          </h4>
        );
      return (
        <h2 key={key} id={id} dir={dir}>
          {children}
        </h2>
      );
    }
    case "paragraph": {
      const plain = (node.content ?? []).map((c) => c.text ?? "").join("").trim();
      if (/^(المصدر|Source)\s*[:：]/.test(plain)) return null;
      const captionMatch = plain.match(/^(?:تعليق الصورة|Caption)\s*[:：]\s*(.+)$/s);
      if (captionMatch)
        return (
          <p key={key} dir={dir} className="ap-photo-detail">
            {captionMatch[1]}
          </p>
        );
      const className =
        variant === "lead"
          ? "ap-lead"
          : variant === "small"
            ? "ap-small"
            : variant === "fineprint"
              ? "ap-fineprint"
              : variant === "year"
                ? "ap-year"
                : variant === "tag"
                  ? "ap-tag"
                  : undefined;
      return (
        <p key={key} dir={dir} className={className}>
          {children}
        </p>
      );
    }
    case "image": {
      const src = safeUrl(node.attrs?.src);
      const alt = attrText(node, "alt");
      const caption = attrText(node, "caption")?.replace(/^\s*(تعليق الصورة|Caption)\s*[:：\-]\s*/i, "");
      const source = attrText(node, "source");
      if (!src) return null;
      return (
        <figure key={key} className="ap-photo-figure">
          <img src={src} alt={alt} loading="lazy" />
          {caption && (
            <figcaption>
              {caption && <span className="ap-photo-caption">{caption}</span>}
              
            </figcaption>
          )}
        </figure>
      );
    }
    case "aporiaHtml": {
      const html = sanitizeCustomHtml(attrText(node, "html"));
      if (!html.trim()) return null;
      return (
        <div
          key={key}
          className="ap-custom-html"
          dir={dir}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
    case "blockquote": {
      const citation = attrText(node, "citation");
      return (
        <blockquote key={key} dir={dir} className="ap-quote">
          {children}
          {citation && <cite>{citation}</cite>}
        </blockquote>
      );
    }
    case "bulletList":
      return (
        <ul key={key} className={variant === "sources" ? "ap-source-list" : undefined}>
          {children}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} className={variant === "sources" ? "ap-source-list" : undefined}>
          {children}
        </ol>
      );
    case "listItem":
      return <li key={key}>{children}</li>;
    case "horizontalRule":
      return <hr key={key} />;
    case "hardBreak":
      return <br key={key} />;
    case "aporiaCallout": {
      const kind = attrText(node, "kind") || "callout";
      return (
        <aside key={key} className={`ap-callout ap-callout-${kind}`}>
          {children}
        </aside>
      );
    }
    case "aporiaTimeline":
      return (
        <ol key={key} className="ap-timeline">
          {children}
        </ol>
      );
    case "aporiaTimelineItem":
      return (
        <li key={key} className="ap-timeline-item">
          {children}
        </li>
      );
    case "aporiaTwo":
      return (
        <div key={key} className="ap-two">
          {children}
        </div>
      );
    case "aporiaComparison":
      return (
        <div key={key} className="ap-comparison">
          {children}
        </div>
      );
    case "aporiaPanel":
      return (
        <div key={key} className="ap-panel">
          {children}
        </div>
      );
    case "aporiaEvidenceGrid":
      return (
        <div key={key} className="ap-evidence-grid">
          {children}
        </div>
      );
    case "aporiaEvidenceCard":
      return (
        <article key={key} className="ap-evidence-card">
          {children}
        </article>
      );
    case "aporiaGlossary":
      return (
        <dl key={key} className="ap-glossary">
          {children}
        </dl>
      );
    case "aporiaGlossaryItem": {
      const [term, ...definition] = node.content ?? [];
      return (
        <div key={key} className="ap-glossary-item">
          <dt>{term ? renderChildren(term) : null}</dt>
          <dd>{definition.map((child, index) => render(child, index))}</dd>
        </div>
      );
    }
    case "aporiaBookGallery": {
      const eyebrow = attrText(node, "eyebrow");
      const title = attrText(node, "title");
      const intro = attrText(node, "intro");
      const note = attrText(node, "note");
      return (
        <section key={key} className="ap-book-gallery">
          {eyebrow && <div className="ap-eyebrow">{eyebrow}</div>}
          {title && <h2>{title}</h2>}
          {intro && <p className="ap-book-intro">{intro}</p>}
          <div className="ap-book-grid">{children}</div>
          {note && <p className="ap-book-note">{note}</p>}
        </section>
      );
    }
    case "aporiaBookCard": {
      const href = safeUrl(node.attrs?.href);
      const src = safeUrl(node.attrs?.src);
      const alt = attrText(node, "alt");
      const title = attrText(node, "title");
      const author = attrText(node, "author");
      const note = attrText(node, "note");
      const body = (
        <>
          {src && <img src={src} alt={alt} loading="lazy" />}
          <span className="ap-book-meta">
            {title && <strong>{title}</strong>}
            {author && <span>{author}</span>}
            {note && <small>{note}</small>}
          </span>
        </>
      );
      return href ? (
        <a
          key={key}
          className="ap-book-card"
          href={href}
          {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {body}
        </a>
      ) : (
        <article key={key} className="ap-book-card">
          {body}
        </article>
      );
    }
    case "aporiaTable":
      return (
        <div key={key} className="ap-tablewrap">
          <table>
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case "aporiaTableRow":
      return <tr key={key}>{children}</tr>;
    case "aporiaTableCell":
      return node.attrs?.header ? <th key={key}>{children}</th> : <td key={key}>{children}</td>;
    default:
      return (
        <p key={key} dir={dir}>
          {children}
        </p>
      );
  }
}

export function RichContent({ doc }: { doc: RichDoc }) {
  return <>{doc.content?.map((node, index) => render(node, index))}</>;
}

export function RichNodes({ nodes }: { nodes: RichNode[] }) {
  return <>{nodes.map((node, index) => render(node, index))}</>;
}
