// A database statement may hold up to 100 KB, so longer text is added in pieces.
const PIECE = 20_000;

const quote = (v: unknown) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`);

export function rowSql(table: string, row: Record<string, unknown>) {
  const names = Object.keys(row), long: [string, string[]][] = [];
  const values = names.map(n => {
    const v = row[n];
    if (typeof v !== "string" || v.length <= PIECE) return quote(v);
    const chars = [...v];
    long.push([n, chars]);
    return quote(chars.slice(0, PIECE).join(""));
  });
  let sql = `INSERT OR IGNORE INTO "${table}" (${names.map(n => `"${n}"`).join(", ")}) VALUES (${values.join(", ")});\n`;
  // Each piece is added only where the text still ends at the piece before, so running a backup twice changes nothing.
  for (const [n, chars] of long)
    for (let at = PIECE; at < chars.length; at += PIECE) sql += `UPDATE "${table}" SET "${n}" = "${n}" || ${quote(chars.slice(at, at + PIECE).join(""))} WHERE "id" = ${quote(row.id)} AND length("${n}") = ${at};\n`;
  return sql;
}
