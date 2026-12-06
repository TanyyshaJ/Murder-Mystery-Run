import { Fragment, type ReactNode } from "react";

/** Inline: **bold** and *italic*. */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}
const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/** Renders the markdown subset used by the case files. */
export function Doc({ body }: { body: string }) {
  const lines = body.split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (l.startsWith("## ")) { out.push(<h2 key={i}>{l.slice(3)}</h2>); i++; continue; }
    if (l.startsWith("### ")) { out.push(<h3 key={i}>{l.slice(4)}</h3>); i++; continue; }
    if (l.startsWith(">")) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) q.push(lines[i++].replace(/^>\s?/, ""));
      const paras = q.join("\n").split(/\n\s*\n/);
      out.push(<blockquote key={`q${i}`}>{paras.map((p, k) => <p key={k}>{p.split("\n").map((ln, j) => <Fragment key={j}>{j > 0 && <br />}{inline(ln)}</Fragment>)}</p>)}</blockquote>);
      continue;
    }
    if (l.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) items.push(lines[i++].slice(2));
      out.push(<ul key={`u${i}`}>{items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ul>);
      continue;
    }
    if (/^\d+\. /.test(l)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\d+\. /, ""));
      out.push(<ol key={`o${i}`} className="ml-5 list-decimal">{items.map((t, k) => <li key={k} className="!pl-1 before:!content-none">{inline(t)}</li>)}</ol>);
      continue;
    }
    if (l.startsWith("|")) {
      const rows: string[] = [];
      while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
      const [head, , ...rest] = rows;
      out.push(
        <div className="tbl" key={`t${i}`}>
          <table>
            <thead><tr>{cells(head).map((c, k) => <th key={k}>{inline(c)}</th>)}</tr></thead>
            <tbody>{rest.map((r, k) => <tr key={k}>{cells(r).map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    out.push(<p key={i}>{inline(l)}</p>);
    i++;
  }
  return <div className="doc">{out}</div>;
}
