// Reads Cryppit's TEX table (docs/research/cryppit-tex-send-*.md) into rows.
// Used only by the test, which checks that tex-research.ts matches the file,
// and to regenerate tex-research.ts when Cryppit refreshes the table.

export type TexResult = "pays" | "partly" | "refuses";

export interface TexRow {
  name: string;
  kind: string;
  result: TexResult;
  /** ISO date the row was re-checked. */
  checked: string;
  evidence: string;
  /** The row's note, as written; `code` spans keep their backticks. */
  note: string;
  source: { label: string; url: string };
}

const MARKS: Record<string, TexResult> = { "✅": "pays", "⚠": "partly", "❌": "refuses" };
const HEADER = "| Wallet / Product | Type | Pays tex1 | Checked | Evidence | Notes | Source |";

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

export function parseTexTable(md: string): TexRow[] {
  const lines = md.split("\n");
  const start = lines.findIndex((l) => l.trim() === HEADER);
  if (start < 0) throw new Error("TEX table header not found");
  const rows: TexRow[] = [];
  for (const line of lines.slice(start + 2)) {
    if (!line.trim().startsWith("|")) break;
    const c = cells(line);
    if (c.length !== 7) throw new Error(`TEX row has ${c.length} cells: ${line.slice(0, 60)}`);
    const [name, kind, mark, checked, evidence, note, source] = c;
    const result = MARKS[mark.replace("️", "")];
    if (!result) throw new Error(`Unknown mark "${mark}" for ${name}`);
    const link = /^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/.exec(source);
    if (!link) throw new Error(`Source is not one link for ${name}`);
    rows.push({
      name: name.replace(/^\*\*(.+)\*\*$/, "$1"),
      kind,
      result,
      checked,
      evidence,
      note,
      source: { label: link[1], url: link[2] },
    });
  }
  return rows;
}
