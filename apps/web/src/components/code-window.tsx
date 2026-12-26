const COLOURS = { keyword: "text-[#FF7AB2]", call: "text-[#67B7FF]", type: "text-[#5DD8FF]", comment: "text-[#7F8C98]", text: "text-[#FF8170]", number: "text-[#D9C97C]", plain: "" };
type Kind = keyof typeof COLOURS;

// How each kind of file is coloured, by its ending. The first pattern that fits wins.
// In C, `named` is a variable right after its type, which would otherwise look like a call.
const C = /(?<comment>\/\/.*)|(?<keyword>#include|\b(?:void|int|float|bool|const|return|if|else)\b)|(?<text>"[^"\n]*"|(?<=#include )<[^>\n]+>)|(?<plain>epx::font::\w+)|(?<type>epx::[A-Z]\w*|\blv_\w+_t\b)|(?<named>(?<=epx::[A-Z]\w*(?:<>)? )\w+)|(?<call>(?:epx::)?\b[a-z]\w*(?=\())|(?<number>\b\d+\b)/g;
const PARTS: Record<string, RegExp> = {
  py: /(?<comment>#.*)|(?<keyword>\b(?:import|from|def|return|if|else|for|in)\b)|(?<text>"[^"\n]*")|(?<call>\b[a-z]\w*(?=\())|(?<number>\b\d+\b)/g,
  yaml: /(?<comment>#.*)|(?<type>^ *[\w-]+(?=:))|(?<keyword>!\w+)|(?<text>(?<=!include )\S+)/gm,
  txt: /(?<keyword>^[A-Z]\b)|(?<type><[^>\n]+>|\[\w+\])/gm,
};

function colour(code: string, parts: RegExp) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of code.matchAll(parts)) {
    const kind = Object.keys(m.groups!).find(k => m.groups![k] !== undefined) as Kind;
    if (!COLOURS[kind]) continue;
    out.push(code.slice(at, m.index), <span key={m.index} className={COLOURS[kind]}>{m[0]}</span>);
    at = m.index + m[0].length;
  }
  return [...out, code.slice(at)];
}

export function CodeWindow({ name, code }: { name: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-[22px] bg-[#1C1C1E] shadow-[0_0_0_0.5px_rgb(255_255_255/0.12),0_30px_60px_-30px_rgb(0_0_0/0.5)]">
      <div className="flex items-center gap-2 px-4 py-3 shadow-[inset_0_-0.5px_0_rgb(255_255_255/0.1)]">
        <span className="size-3 rounded-full bg-[#FF5F57]" /><span className="size-3 rounded-full bg-[#FEBC2E]" /><span className="size-3 rounded-full bg-[#28C840]" />
        <span className="ml-3 [font-family:ui-monospace,Menlo,Consolas,monospace] text-[12px] text-[#98989D]">{name}</span>
      </div>
      <pre tabIndex={0} aria-label={name} className="overflow-x-auto p-5 [font-family:ui-monospace,Menlo,Consolas,monospace] text-[13px] leading-[1.7] text-[#E5E5EA] sm:text-[14px]"><code className="[font-family:inherit]">{colour(code, PARTS[name.split(".").pop()!] ?? C)}</code></pre>
    </div>
  );
}
