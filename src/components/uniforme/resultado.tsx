"use client";

import { AlertCircle, Check, CircleDashed, MessageSquareText } from "lucide-react";
import { Card, cn } from "@/components/ui";
import { CorpoUniforme, FiguraItem, FolhaUniforme } from "./folha";
import { FOLHAS, resumoUniforme, type InspecaoUniforme } from "@/lib/uniforme";
import { dataHora, plural } from "@/lib/format";

export type ResultadoDados = Pick<InspecaoUniforme, "modelo" | "itens" | "comentario" | "feita_em" | "autor_nome" | "alterado_em" | "alterado_por_nome">;

/** Selo curto usado nas listas. */
export function SeloUniforme({ i, className }: { i?: Pick<InspecaoUniforme, "modelo" | "itens"> | null; className?: string }) {
  if (!i) return <span className={cn("text-xs text-ink-500", className)}>Sem inspeção</span>;
  const r = resumoUniforme(i.modelo, i.itens);
  return r.faltas.length ? (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700", className)}>
      <AlertCircle className="size-3.5" aria-hidden /> {r.faltas.length === 1 ? "Falta 1 item" : `Faltam ${r.faltas.length} itens`}
    </span>
  ) : r.completo ? (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700", className)}>
      <Check className="size-3.5" aria-hidden /> Tudo certo
    </span>
  ) : (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800", className)}>
      <CircleDashed className="size-3.5" aria-hidden /> {plural(r.semMarcar.length, "item sem conferir", "itens sem conferir")}
    </span>
  );
}

/** Leitura de uma inspeção: o que falta, o comentário e o uniforme marcado. */
export function ResultadoUniforme({ i, nome }: { i: ResultadoDados; nome?: string }) {
  const f = FOLHAS[i.modelo];
  const r = resumoUniforme(i.modelo, i.itens);
  const naoUsa = f.itens.filter((x) => i.itens[x.id] === "na");
  return (
    <div className="space-y-4">
      <Card className={cn("flex items-center gap-3 p-4", r.completo && "border-emerald-200 bg-emerald-50")}>
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-full text-white", r.faltas.length ? "bg-red-600" : r.completo ? "bg-emerald-600" : "bg-amber-500")}>
          {r.faltas.length ? <span className="font-display text-xl font-semibold">{r.faltas.length}</span> : r.completo ? <Check className="size-6" strokeWidth={3} aria-hidden /> : <CircleDashed className="size-6" aria-hidden />}
        </span>
        <div className="min-w-0 text-sm">
          <div className="text-base font-semibold text-ink-900">
            {r.faltas.length ? (r.faltas.length === 1 ? "Falta 1 item no uniforme" : `Faltam ${r.faltas.length} itens no uniforme`) : r.completo ? "Uniforme completo, tudo certo" : "A conferência não terminou"}
          </div>
          <div className="text-ink-600">
            Conferido {i.autor_nome ? `por ${i.autor_nome} ` : ""}em {dataHora(i.feita_em)}
            {i.alterado_em && `. Corrigido ${i.alterado_por_nome ? `por ${i.alterado_por_nome} ` : ""}em ${dataHora(i.alterado_em)}`}
          </div>
        </div>
      </Card>

      {i.comentario && (
        <Card className="p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            <MessageSquareText className="size-4 text-tiger-600" aria-hidden /> Comentário de quem conferiu
          </h3>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] text-ink-800">{i.comentario}</p>
        </Card>
      )}

      <Card className="hidden p-3 lg:block">
        <FolhaUniforme modelo={i.modelo} itens={i.itens} nome={nome} data={dataHora(i.feita_em)} avaliador={i.autor_nome} className="w-full" />
      </Card>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,240px)_1fr] lg:grid-cols-1">
        <Card className="p-4 lg:hidden">
          <CorpoUniforme modelo={i.modelo} itens={i.itens} className="mx-auto w-full max-w-[240px]" />
        </Card>
        <div className="min-w-0 space-y-4">
          {r.faltas.length > 0 && <Grupo titulo="O que falta" cor="text-red-700" modelo={i.modelo} itens={r.faltas} />}
          {r.semMarcar.length > 0 && <Grupo titulo="Ainda não foi conferido" cor="text-amber-800" modelo={i.modelo} itens={r.semMarcar} />}
          {r.certos.length > 0 && (
            <details className="group rounded-2xl border border-ink-200/80 bg-white shadow-card" open={!r.faltas.length && r.completo}>
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-emerald-700">{plural(r.certos.length, "item certo", "itens certos")}</summary>
              <Lista modelo={i.modelo} itens={r.certos} />
            </details>
          )}
          <details className="rounded-2xl border border-ink-200/80 bg-white shadow-card lg:hidden">
            <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-ink-800">Ver a folha completa</summary>
            <div className="overflow-x-auto border-t border-ink-100 p-2" tabIndex={0} role="region" aria-label="Folha completa, arraste para o lado">
              <FolhaUniforme modelo={i.modelo} itens={i.itens} nome={nome} data={dataHora(i.feita_em)} avaliador={i.autor_nome} className="w-[960px] max-w-none" />
            </div>
          </details>
          {naoUsa.length > 0 && <p className="px-1 text-sm text-ink-500">Não usa: {naoUsa.map((x) => x.nome).join(", ")}.</p>}
        </div>
      </div>
    </div>
  );
}

type Itens = ReturnType<typeof resumoUniforme>["faltas"];
function Grupo({ titulo, cor, modelo, itens }: { titulo: string; cor: string; modelo: InspecaoUniforme["modelo"]; itens: Itens }) {
  return (
    <Card className="overflow-hidden">
      <h3 className={cn("px-4 py-3 text-sm font-semibold", cor)}>{titulo}</h3>
      <Lista modelo={modelo} itens={itens} />
    </Card>
  );
}
function Lista({ modelo, itens }: { modelo: InspecaoUniforme["modelo"]; itens: Itens }) {
  return (
    <ul className="divide-y divide-ink-100 border-t border-ink-100 lg:columns-2 lg:gap-0 lg:divide-y-0">
      {itens.map((x) => (
        <li key={x.id} className="flex break-inside-avoid items-center gap-3 px-4 py-2 text-[15px] text-ink-800">
          <FiguraItem modelo={modelo} item={x} className="h-10 w-16 shrink-0" />
          <span className="min-w-0">
            {x.nome}
            {x.opcional && <span className="ml-1.5 text-xs text-ink-500">opcional</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
