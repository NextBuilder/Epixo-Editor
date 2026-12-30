// Faults that pass by themselves, in the database's own words. An overloaded database is left alone: asking again makes it worse.
const PASSING = /network connection lost|object to be reset|reset because its code was updated|internal error|timed? ?out/i;
const READS = /^\s*(SELECT|WITH)\b(?![\s\S]*\b(INSERT|UPDATE|DELETE)\b)/i;

// Runs a question, and asks again up to twice after a short random wait. A change is never repeated: it may have been made
// even though the answer got lost.
export async function again<T>(sql: string, ask: () => Promise<T>): Promise<T> {
  for (let tries = 0; ; tries++) {
    try { return await ask(); } catch (e) {
      if (tries === 2 || !READS.test(sql) || !PASSING.test(String((e as Error)?.message))) throw e;
      await new Promise(r => setTimeout(r, 40 + Math.random() * 160));
    }
  }
}
