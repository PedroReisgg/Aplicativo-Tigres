"use client";

import { useMemo } from "react";
import { Check, Clock, RotateCcw } from "lucide-react";
import { AnexosLista } from "../anexos";
import { EspIcon, NivelBadge } from "../domain";
import { Requisitos } from "../requisitos";
import { Button, Sheet, Skeleton, cn } from "../ui";
import { carregarEspecialidade, type EspecialidadePorDentro, type Recado } from "@/lib/acompanhamento";
import { dataHora, diaEHora } from "@/lib/format";
import { useData } from "@/lib/use-data";
import type { Anexo } from "@/lib/types";

/** O recado de quem mandou refazer, com o que precisa ser arrumado. */
export function RecadoRefazer({ r }: { r: Recado | null | undefined }) {
  return (
    <div className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-900">
      <div className="text-xs font-semibold text-red-700">O que precisa arrumar</div>
      <p className="mt-0.5 whitespace-pre-line break-words">{r?.motivo || "Fale com o seu instrutor para saber o que precisa refazer."}</p>
      {r?.em && (
        <p className="mt-1 text-xs text-red-700/80">
          {r.por ? `${r.por}, ` : ""}
          {dataHora(r.em)}
        </p>
      )}
    </div>
  );
}

/** O caminho da especialidade: fez, o clube recebeu, o diretor aceitou. */
function Caminho({ r }: { r: NonNullable<EspecialidadePorDentro["registro"]> }) {
  const refazer = r.status === "refazer";
  const aceita = !refazer && r.validacao === "aprovada";
  const passos = refazer
    ? [
        { nome: "Refazer", texto: "Leia o recado e faça de novo", estado: "agora" as const, cor: "red" },
        { nome: "Entregar", texto: "Mostre para o seu instrutor de classe", estado: "falta" as const },
        { nome: "Aceita pelo diretor", texto: "O diretor confere o comprovante", estado: "falta" as const },
      ]
    : [
        { nome: "Feita", texto: diaEHora(r.concluida_em, r.concluida_hora), estado: "ok" as const },
        { nome: "Entregue ao clube", texto: `${dataHora(r.registrado_em)}${r.registrado_por ? `, por ${r.registrado_por}` : ""}`, estado: "ok" as const },
        aceita
          ? { nome: "Aceita pelo diretor", texto: r.validado_em ? `${dataHora(r.validado_em)}${r.validado_por ? `, por ${r.validado_por}` : ""}` : "Validada", estado: "ok" as const }
          : { nome: "Esperando o diretor", texto: "O diretor ainda vai conferir o comprovante", estado: "agora" as const },
      ];
  return (
    <ol className="space-y-0">
      {passos.map((p, i) => (
        <li key={p.nome} className="relative flex gap-3 pb-4 last:pb-0">
          {i < passos.length - 1 && <span className={cn("absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5", p.estado === "ok" ? "bg-emerald-300" : "bg-ink-200")} aria-hidden />}
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
              p.estado === "ok" ? "bg-emerald-600 text-white" : p.estado === "agora" ? (refazer ? "bg-red-600 text-white" : "bg-amber-400 text-ink-900") : "bg-ink-100 text-ink-500",
            )}
          >
            {p.estado === "ok" ? <Check className="size-4" strokeWidth={3} /> : p.estado === "agora" ? refazer ? <RotateCcw className="size-3.5" /> : <Clock className="size-3.5" /> : i + 1}
          </span>
          <div className="min-w-0 pt-0.5 text-sm">
            <div className={cn("font-semibold", p.estado === "falta" ? "text-ink-500" : "text-ink-900")}>{p.nome}</div>
            <div className="text-ink-500">{p.texto}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

const ACAO: Record<string, string> = {
  registrou: "registrou como feita",
  aprovou: "aceitou a especialidade",
  devolveu: "mandou refazer",
  removeu: "tirou a especialidade",
  anexou: "colocou um comprovante",
  editou: "mudou a data",
};

/** Uma especialidade por dentro (só leitura): situação, recado, comprovantes, requisitos e histórico. */
export function EspecialidadeSheet({ token, codigo, nome, onClose }: { token: string; codigo: string | null; nome?: string; onClose: () => void }) {
  const { data, loading, error, reload } = useData(async () => (codigo ? carregarEspecialidade(token, codigo) : null), [token, codigo]);
  const d = data && data.esp.codigo === codigo ? data : null;
  const prontos = useMemo(
    () => ({
      ver: new Map((d?.anexos || []).filter((a) => a.ver).map((a) => [a.tipo === "link" ? a.ver! : a.id, a.ver!])),
      baixar: new Map((d?.anexos || []).filter((a) => a.baixar).map((a) => [a.id, a.baixar!])),
    }),
    [d],
  );
  const anexos = useMemo<Anexo[]>(
    () =>
      (d?.anexos || []).map((a) => ({
        id: a.id,
        nome_arquivo: a.nome_arquivo,
        tipo: a.tipo,
        tamanho: a.tamanho,
        created_at: a.created_at,
        caminho: a.tipo === "link" ? a.ver || "" : a.id,
        desbravador_id: "",
        especialidade_codigo: d!.esp.codigo,
        enviado_por: null,
      })),
    [d],
  );
  if (!codigo) return null;
  const r = d?.registro;
  const devolvida = d?.historico.find((h) => h.acao === "devolveu");
  return (
    <Sheet open onClose={onClose} title={d?.esp.nome || nome || "Especialidade"} wide>
      {!d ? (
        loading || !error ? (
          <div className="space-y-4" role="status" aria-label="Carregando">
            <Skeleton className="h-20" />
            <Skeleton className="h-40" />
            <Skeleton className="h-60" />
          </div>
        ) : (
          <div className="py-10 text-center">
            <p className="text-sm text-ink-600">Não conseguimos abrir esta especialidade agora.</p>
            <Button className="mt-4" variant="secondary" onClick={() => reload()}>
              Tentar de novo
            </Button>
          </div>
        )
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <EspIcon esp={d.esp} size={76} />
            <div className="min-w-0 space-y-1 text-sm text-ink-500">
              <div className="font-mono">{d.esp.codigo}</div>
              <NivelBadge nivel={d.esp.nivel} />
              {!r && <div>Você ainda não fez esta especialidade.</div>}
            </div>
          </div>
          {r && (
            <>
              {r.status === "refazer" && <RecadoRefazer r={{ motivo: r.motivo, por: devolvida?.autor_nome || null, em: devolvida?.created_at || null }} />}
              <Caminho r={r} />
              <section>
                <h3 className="mb-2 font-display text-lg font-semibold uppercase tracking-wide">Comprovantes ({anexos.length})</h3>
                <AnexosLista anexos={anexos} prontos={prontos} />
              </section>
            </>
          )}
          <section>
            <h3 className="mb-3 font-display text-lg font-semibold uppercase tracking-wide">O que precisa fazer</h3>
            <Requisitos texto={d.esp.requisitos || ""} />
          </section>
          {d.historico.length > 0 && (
            <section>
              <h3 className="mb-2 font-display text-lg font-semibold uppercase tracking-wide">Histórico</h3>
              <ol className="divide-y divide-ink-100 rounded-2xl border border-ink-200">
                {d.historico.map((h) => (
                  <li key={h.id} className="px-4 py-2.5 text-sm">
                    <span className="font-semibold text-ink-800">{h.autor_nome || "O clube"}</span> <span className="text-ink-600">{ACAO[h.acao] || h.acao}</span>
                    {h.acao === "devolveu" && h.detalhe && <p className="mt-1 whitespace-pre-line rounded-lg bg-red-50 px-2 py-1 text-red-800">{h.detalhe}</p>}
                    {h.acao === "anexou" && h.detalhe && <p className="truncate text-xs text-ink-500">{h.detalhe}</p>}
                    <p className="text-xs text-ink-500">{dataHora(h.created_at)}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}
    </Sheet>
  );
}
