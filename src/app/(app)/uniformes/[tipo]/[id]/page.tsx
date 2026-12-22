"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ClipboardCheck, Pencil, Shirt, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Avatar, Button, Card, Confirm, EmptyState, Skeleton, cn } from "@/components/ui";
import { EditorUniforme } from "@/components/uniforme/editor";
import { ResultadoUniforme, SeloUniforme } from "@/components/uniforme/resultado";
import { useData } from "@/lib/use-data";
import { apagarInspecao, getInspecoesDe, getPessoasUniforme, type TipoPessoa } from "@/lib/uniforme-api";
import type { InspecaoUniforme } from "@/lib/uniforme";
import { dataHora } from "@/lib/format";

/** Folha de uma pessoa: a última inspeção, o histórico e a inspeção nova. */
export default function UniformePessoaPage() {
  const { tipo: t, id } = useParams<{ tipo: string; id: string }>();
  const tipo: TipoPessoa = t === "diretoria" ? "diretoria" : "desbravador";
  const auth = useAuth();
  const [modo, setModo] = useState<"ver" | "nova" | InspecaoUniforme>("ver");
  const [aberta, setAberta] = useState<string | null>(null);
  const [apagar, setApagar] = useState<InspecaoUniforme | null>(null);
  const { data, loading, error, reload } = useData(async () => {
    const [pessoas, inspecoes] = await Promise.all([getPessoasUniforme(), getInspecoesDe(tipo, id)]);
    return { pessoa: pessoas.find((p) => p.tipo === tipo && p.id === id) || null, inspecoes };
  }, [tipo, id]);

  const voltar = (
    <Link href="/uniformes" className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900">
      <ArrowLeft className="size-4" aria-hidden /> Uniformes
    </Link>
  );
  if (loading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-16" />
        <Skeleton className="h-96" />
      </div>
    );
  if (error || !data?.pessoa)
    return (
      <div>
        {voltar}
        <EmptyState icon={<Shirt className="size-6" />} title={error ? "Não foi possível abrir a folha" : "Pessoa não encontrada"} description={error || "O cadastro pode ter sido desativado."} action={error ? <Button onClick={() => reload()}>Tentar de novo</Button> : undefined} />
      </div>
    );

  const { pessoa: p, inspecoes } = data;
  const editando = modo !== "ver" || !inspecoes.length;
  const corrigindo = typeof modo === "object" ? modo : null;
  const atual = inspecoes.find((i) => i.id === aberta) || inspecoes[0];
  const podeMexer = atual && (auth.isAdmin || atual.autor_id === auth.userId);
  const salvo = () => {
    setModo("ver");
    if (!corrigindo) setAberta(null);
    reload(true);
    window.scrollTo({ top: 0 });
  };

  return (
    <div>
      {voltar}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Avatar nome={p.nome} color={p.unidade_cor || p.cor} size={48} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-semibold uppercase leading-tight tracking-wide text-ink-900 sm:text-3xl">{p.nome}</h1>
          <p className="text-sm text-ink-500">{[p.unidade && (/^unidade\b/i.test(p.unidade) ? p.unidade : `Unidade ${p.unidade}`), p.detalhe].filter(Boolean).join(" · ")}</p>
        </div>
        {!editando && (
          <Button icon={<ClipboardCheck className="size-4" />} onClick={() => setModo("nova")} className="w-full sm:w-auto">
            Fazer nova inspeção
          </Button>
        )}
      </div>

      {editando ? (
        <EditorUniforme
          key={corrigindo?.id || "nova"}
          pessoa={p}
          avaliador={auth.profile?.nome}
          corrigir={corrigindo}
          ultimoModelo={inspecoes[0]?.modelo}
          onSalvo={salvo}
          onCancelar={inspecoes.length ? () => setModo("ver") : undefined}
        />
      ) : (
        <div className="space-y-6">
          <ResultadoUniforme i={atual} nome={p.nome} />
          {podeMexer && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setModo(atual)}>
                Corrigir esta inspeção
              </Button>
              {auth.isAdmin && (
                <Button variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setApagar(atual)}>
                  Apagar
                </Button>
              )}
            </div>
          )}
          {inspecoes.length > 1 && (
            <section>
              <h2 className="mb-2 font-display text-lg font-semibold uppercase tracking-wide">Todas as inspeções</h2>
              <Card className="overflow-hidden">
                <ul className="divide-y divide-ink-100">
                  {inspecoes.map((i) => (
                    <li key={i.id}>
                      <button
                        onClick={() => (setAberta(i.id), window.scrollTo({ top: 0, behavior: "smooth" }))}
                        aria-current={i.id === atual.id}
                        className={cn("flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-left text-sm hover:bg-ink-50", i.id === atual.id && "bg-tiger-50")}
                      >
                        <span className="text-ink-800">
                          {dataHora(i.feita_em)}
                          {i.autor_nome && <span className="text-ink-500">, por {i.autor_nome}</span>}
                        </span>
                        <SeloUniforme i={i} />
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          )}
        </div>
      )}
      <Confirm
        open={!!apagar}
        title="Apagar inspeção"
        message={`A inspeção de ${p.nome} feita em ${dataHora(apagar?.feita_em)} será apagada e não dá para recuperar.`}
        confirmLabel="Apagar inspeção"
        danger
        onClose={() => setApagar(null)}
        onConfirm={async () => {
          try {
            await apagarInspecao(apagar!.id);
            toast.success("Inspeção apagada.");
            setAberta(null);
            setApagar(null);
            reload(true);
          } catch (e) {
            toast.error((e as Error).message);
          }
        }}
      />
    </div>
  );
}
