/** Requisitos (itens) de uma especialidade, numerados como no manual. */
export function Requisitos({ texto }: { texto: string }) {
  const linhas = texto.split("\n").filter((l) => l.trim());
  if (!linhas.length) return <p className="text-ink-500">Os requisitos desta especialidade ainda não foram cadastrados.</p>;
  return (
    <div className="space-y-2 text-[15px] leading-relaxed text-ink-800">
      {linhas.map((l, i) => {
        const nivel = (l.match(/^ */)?.[0].length || 0) / 2;
        const t = l.trim();
        if (t.startsWith("## "))
          return (
            <h3 key={i} className="pt-3 font-display text-base font-semibold uppercase tracking-wide text-tiger-700">
              {t.slice(3)}
            </h3>
          );
        const m = /^(\d+\.|[a-z]\)|•)\s+(.*)$/.exec(t);
        if (!m)
          return (
            <p key={i} className="text-ink-600" style={{ marginLeft: nivel * 20 }}>
              {t}
            </p>
          );
        return (
          <div key={i} className="flex gap-2.5" style={{ marginLeft: nivel * 22 }}>
            <span
              className={
                nivel === 0 ? "mt-px grid size-6 shrink-0 place-items-center rounded-full bg-tiger-100 text-xs font-bold text-tiger-800" : "w-5 shrink-0 text-right text-sm font-semibold text-ink-400"
              }
            >
              {m[1] === "•" ? "•" : m[1].replace(".", "")}
            </span>
            <span className="min-w-0">{m[2]}</span>
          </div>
        );
      })}
    </div>
  );
}
