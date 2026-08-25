import { Fragment, type ReactNode } from "react";

/**
 * A deliberately small markdown renderer for essay bodies.
 *
 * Handles exactly what the essays use — headings, paragraphs, blockquotes,
 * bullet lists, pipe tables, bold and italic — and nothing else. A full
 * markdown library would be four hundred kilobytes to render text we author
 * ourselves and control completely, and it would happily render HTML we do not
 * want in a page that is otherwise entirely static.
 */

type Block =
  | { kind: "h2"; text: string }
  | { kind: "p"; text: string }
  | { kind: "quote"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "table"; head: string[]; rows: string[][] };

function parse(markdown: string): Block[] {
  const blocks: Block[] = [];
  const lines = markdown.split("\n");
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      index++;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push({ kind: "h2", text: trimmed.slice(3) });
      index++;
      continue;
    }

    if (trimmed.startsWith("> ")) {
      const parts: string[] = [];
      while (index < lines.length && (lines[index] ?? "").trim().startsWith("> ")) {
        parts.push((lines[index] ?? "").trim().slice(2));
        index++;
      }
      blocks.push({ kind: "quote", text: parts.join(" ") });
      continue;
    }

    if (trimmed.startsWith("- ")) {
      const items: string[] = [];
      while (index < lines.length && (lines[index] ?? "").trim().startsWith("- ")) {
        items.push((lines[index] ?? "").trim().slice(2));
        index++;
      }
      blocks.push({ kind: "ul", items });
      continue;
    }

    if (trimmed.startsWith("|")) {
      const rows: string[][] = [];
      while (index < lines.length && (lines[index] ?? "").trim().startsWith("|")) {
        const cells = (lines[index] ?? "")
          .trim()
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim());
        // The |---|---| separator row carries no content.
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        index++;
      }
      const [head, ...body] = rows;
      if (head) blocks.push({ kind: "table", head, rows: body });
      continue;
    }

    const parts: string[] = [];
    while (index < lines.length) {
      const current = (lines[index] ?? "").trim();
      if (
        !current ||
        current.startsWith("## ") ||
        current.startsWith("> ") ||
        current.startsWith("- ") ||
        current.startsWith("|")
      ) {
        break;
      }
      parts.push(current);
      index++;
    }
    if (parts.length) blocks.push({ kind: "p", text: parts.join(" ") });
  }

  return blocks;
}

/** Inline bold and italic. Runs on authored copy only, never on user input. */
function inline(text: string, keyPrefix = ""): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(<strong key={`${keyPrefix}b${key++}`}>{token.slice(2, -2)}</strong>);
    } else {
      nodes.push(<em key={`${keyPrefix}i${key++}`}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function Prose({ markdown }: { markdown: string }) {
  const blocks = parse(markdown);
  return (
    <div className="reading">
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "h2":
            return <h2 key={index}>{inline(block.text, `h${index}`)}</h2>;
          case "quote":
            return <blockquote key={index}>{inline(block.text, `q${index}`)}</blockquote>;
          case "ul":
            return (
              <ul key={index} className="list-disc pl-6 mb-[1.35em] space-y-2">
                {block.items.map((item, i) => (
                  <li key={i}>{inline(item, `u${index}-${i}`)}</li>
                ))}
              </ul>
            );
          case "table":
            return (
              <div key={index} className="overflow-x-auto">
                <table>
                  <thead>
                    <tr>
                      {block.head.map((cell, i) => (
                        <th key={i}>{inline(cell, `th${index}-${i}`)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>
                        {row.map((cell, c) => (
                          <td key={c}>{inline(cell, `td${index}-${r}-${c}`)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          default:
            return <p key={index}>{inline(block.text, `p${index}`)}</p>;
        }
      })}
    </div>
  );
}

export { inline as renderInline, Fragment };
