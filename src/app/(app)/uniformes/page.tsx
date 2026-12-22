"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Shirt } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Avatar, Button, Card, EmptyState, PageHeader, SearchInput, Select, Skeleton, Tabs, cn } from "@/components/ui";
import { SeloUniforme } from "@/components/uniforme/resultado";
import { useData } from "@/lib/use-data";
import { getInspecoes, getPessoasUniforme, type TipoPessoa } from "@/lib/uniforme-api";
import { resumoUniforme, type InspecaoUniforme } from "@/lib/uniforme";
import { dataHora, normalize } from "@/lib/format";

type Filtro = "todos" | "sem" | "falta" | "ok";

/** Vistoria do uniforme de gala: escolhe a pessoa e abre a folha dela. */
export default function UniformesPage() {
  const auth = useAuth();
  const [tipo, setTipo] = useState<TipoPessoa>("desbravador");
  const [q, setQ] = useState("");
  const [unidade, setUnidade] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const { data, loading, error, reload } = useData(async () => {
    const [pessoas, inspecoes] = await Promise.all([getPessoasUniforme(), getInspecoes()]);
    const ultima = new Map<string, InspecaoUniforme>();
    inspecoes.forEach((i) => {
      const k = (i.desbravador_id || i.membro_id)!;
      if (!ultima.has(k)) ultima.set(k, i);
    });
    return { pessoas, ultima };
  }, [auth.isActive]);

  const doTipo = useMemo(() => (data?.pessoas || []).filter((p) => p.tipo === tipo), [data, tipo]);
  const unidades = useMemo(() => [...new Set((data?.pessoas || []).map((p) => p.unidade).filter(Boolean) as string[])].sort(), [data]);
  const situacao = (id: string): Filtro => {
    const i = data?.ultima.get(id);
    if (!i) return "sem";
    const r = resumoUniforme(i.modelo, i.itens);
    return r.faltas.length ? "falta" : r.completo ? "ok" : "sem";
  };
  const base = doTipo.filter((p) => (tipo === "diretoria" || !unidade || p.unidade === unidade) && (!q || normalize(p.nome).includes(normalize(q))));
  const lista = base.filter((p) => filtro === "todos" || situacao(p.id) === filtro);
  const conta = (f: Filtro) => (f === "todos" ? base.length : base.filter((p) => situacao(p.id) === f).length);

  if (!auth.isActive) return <EmptyState icon={<Shirt className="size-6" />} title="Acesso pendente" description="Quando o diretor liberar seu acesso, você poderá conferir os uniformes." />;

  return (
    <div>
      <PageHeader eyebrow="Vistoria" title="Uniforme de gala" description="Escolha a pessoa e marque na folha o que está certo e o que falta. Fica registrado quem conferiu, e os pais veem o resultado na página de acompanhar." />
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-11" />
          <Skeleton className="h-64" />
        </div>
      ) : error || !data ? (
        <EmptyState icon={<Shirt className="size-6" />} title="Não foi possível abrir os uniformes" description={error || "Tente de novo em alguns instantes."} action={<Button onClick={() => reload()}>Tentar de novo</Button>} />
      ) : (
        <div className="space-y-4">
          <Tabs
            value={tipo}
            onChange={(t) => (setTipo(t), setFiltro("todos"))}
            items={[
              { value: "desbravador", label: "Desbravadores", count: data.pessoas.filter((p) => p.tipo === "desbravador").length },
              { value: "diretoria", label: "Diretoria", count: data.pessoas.filter((p) => p.tipo === "diretoria").length },
            ]}
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput value={q} onChange={setQ} placeholder="Buscar pelo nome…" className="sm:flex-1" />
            {tipo === "desbravador" && unidades.length > 0 && (
              <Select aria-label="Unidade" value={unidade} onChange={(e) => setUnidade(e.target.value)} className="sm:w-52">
                <option value="">Todas as unidades</option>
                {unidades.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </Select>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["todos", "Todos"],
                ["sem", "A conferir"],
                ["falta", "Com falta"],
                ["ok", "Tudo certo"],
              ] as [Filtro, string][]
            ).map(([f, t]) => (
              <button
                key={f}
                aria-pressed={filtro === f}
                onClick={() => setFiltro(f)}
                className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium", filtro === f ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-ink-300")}
              >
                {t} <span className={cn("rounded-full px-1.5 text-xs", filtro === f ? "bg-white/20" : "bg-ink-100 text-ink-600")}>{conta(f)}</span>
              </button>
            ))}
          </div>
          {!lista.length ? (
            <EmptyState
              icon={<Shirt className="size-6" />}
              title={doTipo.length ? "Ninguém com esse filtro" : "Ninguém cadastrado ainda"}
              description={doTipo.length ? "Mude a busca, a unidade ou a situação." : undefined}
              action={
                doTipo.length ? (
                  <Button variant="secondary" onClick={() => (setQ(""), setUnidade(""), setFiltro("todos"))}>
                    Mostrar todos
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <Card className="overflow-hidden">
              <ul className="divide-y divide-ink-100">
                {lista.map((p) => {
                  const i = data.ultima.get(p.id);
                  return (
                    <li key={p.id}>
                      <Link href={`/uniformes/${p.tipo}/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-ink-50">
                        <Avatar nome={p.nome} color={p.unidade_cor || p.cor} size={42} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-ink-900">{p.nome}</div>
                          <div className="truncate text-xs text-ink-500">{[p.unidade, p.detalhe].filter(Boolean).join(" · ") || "Sem classe"}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                            <SeloUniforme i={i} />
                            {i && (
                              <span className="text-xs text-ink-500">
                                {dataHora(i.feita_em).split(" às ")[0]}
                                {i.autor_nome && `, por ${i.autor_nome.split(" ")[0]}`}
                              </span>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="size-4 shrink-0 text-ink-400" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
