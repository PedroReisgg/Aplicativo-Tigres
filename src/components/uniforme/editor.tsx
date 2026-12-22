"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, CheckCheck, Minus, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, Textarea, cn } from "@/components/ui";
import { CorpoUniforme, FiguraItem, FolhaUniforme } from "./folha";
import { FOLHAS, TEXTO_MARCA, marcarRestante, modelosDe, proximaMarca, resumoUniforme, type InspecaoUniforme, type ItemUniforme, type Marcacao, type Marcacoes, type ModeloUniforme } from "@/lib/uniforme";
import { salvarInspecao, type PessoaUniforme } from "@/lib/uniforme-api";
import { dataHora, plural } from "@/lib/format";

type Rascunho = { modelo: ModeloUniforme; itens: Marcacoes; comentario: string };

function lerRascunho(chave: string): Rascunho | null {
  try {
    const r = JSON.parse(localStorage.getItem(chave) || "null") as Rascunho | null;
    return r && FOLHAS[r.modelo] ? r : null;
  } catch {
    return null;
  }
}

/** Marcações de itens que não existem no modelo escolhido não são gravadas. */
function soDoModelo(modelo: ModeloUniforme, itens: Marcacoes): Marcacoes {
  return Object.fromEntries(FOLHAS[modelo].itens.filter((i) => itens[i.id]).map((i) => [i.id, itens[i.id]]));
}

export function EditorUniforme({
  pessoa,
  avaliador,
  corrigir,
  ultimoModelo,
  onSalvo,
  onCancelar,
}: {
  pessoa: PessoaUniforme;
  avaliador?: string | null;
  /** inspeção que está sendo corrigida; sem ela é uma nova */
  corrigir?: InspecaoUniforme | null;
  ultimoModelo?: ModeloUniforme | null;
  onSalvo: () => void;
  onCancelar?: () => void;
}) {
  const opcoes = modelosDe(pessoa.tipo);
  const chave = `tigres-uniforme:${corrigir?.id || `${pessoa.tipo}-${pessoa.id}`}`;
  const [modelo, setModelo] = useState<ModeloUniforme | null>(corrigir?.modelo || (pessoa.sexo ? opcoes[pessoa.sexo === "F" ? 1 : 0] : ultimoModelo || null));
  const [itens, setItens] = useState<Marcacoes>(corrigir?.itens || {});
  const [comentario, setComentario] = useState(corrigir?.comentario || "");
  const [ultimo, setUltimo] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [mexeu, setMexeu] = useState(false);
  const [recuperado, setRecuperado] = useState(false);

  // sair sem querer no meio da vistoria não perde as marcações
  useEffect(() => {
    const r = lerRascunho(chave);
    if (!r) return;
    setModelo(r.modelo);
    setItens(r.itens || {});
    setComentario(r.comentario || "");
    setMexeu(true);
    setRecuperado(true);
  }, [chave]);
  useEffect(() => {
    if (!mexeu || !modelo) return;
    try {
      localStorage.setItem(chave, JSON.stringify({ modelo, itens, comentario }));
    } catch {}
  }, [chave, mexeu, modelo, itens, comentario]);
  const limparRascunho = () => {
    try {
      localStorage.removeItem(chave);
    } catch {}
  };

  const f = modelo ? FOLHAS[modelo] : null;
  const r = useMemo(() => (modelo ? resumoUniforme(modelo, itens) : null), [modelo, itens]);

  function marcar(id: string, m?: Marcacao) {
    setMexeu(true);
    setUltimo(id);
    setItens((a) => {
      const n = { ...a };
      if (m) n[id] = m;
      else delete n[id];
      return n;
    });
  }
  const tocar = (id: string) => marcar(id, proximaMarca(itens[id]));

  async function salvar() {
    if (!modelo) return;
    setSalvando(true);
    try {
      await salvarInspecao({ tipo: pessoa.tipo, pessoaId: pessoa.id, inspecaoId: corrigir?.id, modelo, itens: soDoModelo(modelo, itens), comentario });
      limparRascunho();
      toast.success(corrigir ? "Correção salva." : `Inspeção de ${pessoa.nome.split(" ")[0]} salva.`);
      onSalvo();
    } catch (e) {
      toast.error((e as Error).message);
      setSalvando(false);
    }
  }

  const escolher = (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-ink-800">Modelo do uniforme</legend>
      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        {opcoes.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={modelo === o}
            onClick={() => (setModelo(o), setMexeu(true))}
            className={cn("flex items-center gap-3 rounded-2xl border-2 bg-white p-2.5 text-left text-sm font-semibold leading-tight", modelo === o ? "border-tiger-500 text-tiger-800" : "border-ink-200 text-ink-700 hover:border-ink-300")}
          >
            <CorpoUniforme modelo={o} itens={{}} className="h-16 w-9 shrink-0" />
            {o.endsWith("_m") ? "Masculino, com calça" : "Feminino, com saia"}
          </button>
        ))}
      </div>
    </fieldset>
  );
  if (!modelo || !f || !r) return <Card className="p-5">{escolher}</Card>;

  const tocado = ultimo ? f.itens.find((i) => i.id === ultimo) : null;
  const obrigatorios = f.itens.filter((i) => !i.opcional);
  const opcionais = f.itens.filter((i) => i.opcional);

  return (
    <div className="space-y-5">
      {recuperado && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-tiger-50 px-4 py-3 text-sm text-tiger-900">
          Recuperamos as marcações que você não tinha salvado.
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => {
              limparRascunho();
              setItens(corrigir?.itens || {});
              setComentario(corrigir?.comentario || "");
              setMexeu(false);
              setRecuperado(false);
            }}
          >
            Descartar
          </button>
        </div>
      )}
      {escolher}

      <Card className="hidden p-3 lg:block">
        <FolhaUniforme modelo={modelo} itens={itens} onTocar={tocar} nome={pessoa.nome} data={dataHora(corrigir?.feita_em || new Date().toISOString())} avaliador={corrigir ? corrigir.autor_nome : avaliador} className="w-full select-none" />
      </Card>
      <p className="hidden text-sm text-ink-600 lg:block">Clique no item da folha: uma vez marca como certo, duas vezes circula como falta, três vezes limpa.</p>

      <div className="grid gap-5 sm:grid-cols-[minmax(0,240px)_1fr] lg:grid-cols-1">
        <div className="lg:hidden">
          <Card className="p-3 sm:sticky sm:top-20">
            <CorpoUniforme modelo={modelo} itens={itens} onTocar={tocar} className="mx-auto w-full max-w-[260px] select-none" />
            <p className="mt-2 min-h-10 text-center text-sm text-ink-600" aria-live="polite">
              {tocado ? (
                <>
                  <b className="text-ink-900">{tocado.nome}</b>: {itens[tocado.id] ? TEXTO_MARCA[itens[tocado.id]].toLowerCase() : "sem marcar"}
                </>
              ) : (
                "Toque nos pontos ou marque na lista."
              )}
            </p>
          </Card>
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" icon={<CheckCheck className="size-4" />} onClick={() => (setItens(marcarRestante(modelo, itens)), setMexeu(true))} disabled={!r.semMarcar.length}>
              {r.certos.length || r.faltas.length ? "Marcar o resto como certo" : "Marcar tudo certo"}
            </Button>
            {Object.keys(itens).length > 0 && (
              <Button type="button" variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => (setItens({}), setMexeu(true))}>
                Limpar
              </Button>
            )}
          </div>
          <Lista titulo="Itens do uniforme" modelo={modelo} lista={obrigatorios} itens={itens} marcar={marcar} />
          <Lista titulo="Itens opcionais" modelo={modelo} lista={opcionais} itens={itens} marcar={marcar} />
        </div>
      </div>

      <Textarea
        label="Comentários"
        rows={4}
        maxLength={2000}
        value={comentario}
        onChange={(e) => (setComentario(e.target.value), setMexeu(true))}
        hint={pessoa.tipo === "desbravador" ? "Os pais e o desbravador leem este texto na página de acompanhar." : undefined}
      />

      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex flex-wrap items-center gap-3 border-t border-ink-200 bg-white/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border lg:bottom-4">
        <div className="min-w-0 flex-1 text-sm">
          <div className={cn("font-semibold", r.faltas.length ? "text-red-700" : r.completo ? "text-emerald-700" : "text-ink-800")}>
            {r.faltas.length ? plural(r.faltas.length, "item faltando", "itens faltando") : r.completo ? "Tudo certo" : "Nada faltando até aqui"}
          </div>
          {r.semMarcar.length > 0 && <div className="text-xs text-ink-500">{plural(r.semMarcar.length, "item sem marcar", "itens sem marcar")}</div>}
        </div>
        {onCancelar && (
          <Button type="button" variant="ghost" onClick={() => (limparRascunho(), onCancelar())}>
            Cancelar
          </Button>
        )}
        <Button type="button" onClick={salvar} loading={salvando} disabled={!Object.keys(soDoModelo(modelo, itens)).length}>
          Salvar inspeção
        </Button>
      </div>
    </div>
  );
}

const BOTOES: { m: Marcacao; icon: typeof Check; ativo: string }[] = [
  { m: "ok", icon: Check, ativo: "border-emerald-700 bg-emerald-700 text-white" },
  { m: "falta", icon: X, ativo: "border-red-600 bg-red-600 text-white" },
  { m: "na", icon: Minus, ativo: "border-ink-600 bg-ink-600 text-white" },
];

function Lista({ titulo, modelo, lista, itens, marcar }: { titulo: string; modelo: ModeloUniforme; lista: ItemUniforme[]; itens: Marcacoes; marcar: (id: string, m?: Marcacao) => void }) {
  return (
    <section>
      <h2 className="mb-2 font-display text-lg font-semibold uppercase tracking-wide text-ink-900">{titulo}</h2>
      <Card className="overflow-hidden">
        <ul className="grid lg:grid-cols-2">
          {lista.map((i) => {
            const m = itens[i.id];
            return (
              <li key={i.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-ink-100 px-3 py-2.5 sm:px-4", m === "falta" && "bg-red-50")}>
                <FiguraItem modelo={modelo} item={i} className="h-10 w-14 shrink-0" />
                <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug text-ink-900">{i.nome}</span>
                <div className="flex w-full gap-1.5 min-[480px]:w-auto sm:w-full md:w-auto" role="group" aria-label={i.nome}>
                  {BOTOES.map((b) => (
                    <button
                      key={b.m}
                      type="button"
                      aria-pressed={m === b.m}
                      onClick={() => marcar(i.id, m === b.m ? undefined : b.m)}
                      className={cn(
                        "inline-flex h-10 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border px-2.5 text-[13px] font-semibold transition-colors",
                        m === b.m ? b.ativo : "border-ink-200 bg-white text-ink-700 hover:bg-ink-50",
                      )}
                    >
                      <b.icon className="size-4" aria-hidden /> {TEXTO_MARCA[b.m]}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
