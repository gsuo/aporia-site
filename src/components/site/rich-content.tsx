import { Fragment, type ReactNode } from 'react';
import type { RichDoc, RichNode } from '@/lib/domain/types';
export function safeUrl(value: unknown): string | undefined { return typeof value === 'string' && /^(https?:\/\/|\/|#)/i.test(value) ? value : undefined; }
function render(node: RichNode, key: number): ReactNode {
  const children = node.content?.map(render);
  if (node.type === 'text') { let text: ReactNode = node.text; for (const mark of node.marks ?? []) { if (mark.type === 'bold') text = <strong>{text}</strong>; if (mark.type === 'italic') text = <em>{text}</em>; if (mark.type === 'underline') text = <u>{text}</u>; if (mark.type === 'strike') text = <s>{text}</s>; if (mark.type === 'link') text = <a href={safeUrl(mark.attrs?.href)} rel="noopener noreferrer">{text}</a>; } return <Fragment key={key}>{text}</Fragment>; }
  const dir = node.attrs?.dir === 'rtl' ? 'rtl' : node.attrs?.dir === 'ltr' ? 'ltr' : undefined;
  if (node.type === 'heading') { const id = typeof node.attrs?.id === 'string' ? node.attrs.id : undefined; const level = Number(node.attrs?.level); return level === 3 ? <h3 key={key} id={id} dir={dir}>{children}</h3> : level === 4 ? <h4 key={key} id={id} dir={dir}>{children}</h4> : <h2 key={key} id={id} dir={dir}>{children}</h2>; }
  if (node.type === 'image') return <img key={key} src={safeUrl(node.attrs?.src)} alt={String(node.attrs?.alt ?? '')} loading="lazy" />;
  if (node.type === 'blockquote') return <blockquote key={key} dir={dir}>{children}</blockquote>;
  if (node.type === 'bulletList') return <ul key={key}>{children}</ul>;
  if (node.type === 'orderedList') return <ol key={key}>{children}</ol>;
  if (node.type === 'listItem') return <li key={key}>{children}</li>;
  if (node.type === 'horizontalRule') return <hr key={key}/>;
  if (node.type === 'hardBreak') return <br key={key}/>;
  return <p key={key} dir={dir}>{children}</p>;
}
export function RichContent({doc}: {doc: RichDoc}) { return <>{doc.content?.map(render)}</>; }