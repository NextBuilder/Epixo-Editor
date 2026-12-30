// A database statement may hold up to 100 KB, so longer text is added in pieces.
const PIECE = 20_000;

const quote = (v: unknown) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`);

// Cuts text into pieces and says where each starts, counted the way the database counts: an emoji is one letter there and
// two here. Plain text, which is nearly all of it, is cut without looking at every letter.
function pieces(text: string): [at: number, piece: string][] {
  const chars = /[\ud800-\udfff]/.test(text) ? [...text] : null, out: [number, string][] = [];
  for (let at = 0; at < (chars ?? text).length; at += PIECE) out.push([at, chars ? chars.slice(at, at + PIECE).join("") : text.slice(at, at + PIECE)]);
  return out;
}

export function rowSql(table: string, row: Record<string, unknown>) {
  const names = Object.keys(row), long: [string, [number, string][]][] = [];
  const values = names.map(n => {
    const v = row[n];
    if (typeof v !== "string" || v.length <= PIECE) return quote(v);
    const [first, ...rest] = pieces(v);
    long.push([n, rest]);
    return quote(first[1]);
  });
  let sql = `INSERT OR IGNORE INTO "${table}" (${names.map(n => `"${n}"`).join(", ")}) VALUES (${values.join(", ")});\n`;
  // Each piece is added only where the text still ends at the piece before, so running a backup twice changes nothing.
  for (const [n, rest] of long) for (const [at, piece] of rest) sql += `UPDATE "${table}" SET "${n}" = "${n}" || ${quote(piece)} WHERE "id" = ${quote(row.id)} AND length("${n}") = ${at};\n`;
  return sql;
}
