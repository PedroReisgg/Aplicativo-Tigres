"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Clock, RotateCcw } from "lucide-react";
import { Button, Card, SearchInput, Skeleton, cn } from "@/components/ui";
import { EspIcon, NivelBadge } from "@/components/domain";
import { EspecialidadeSheet } from "@/components/acompanhar/especialidade";
import { carregarAcompanhamento, carregarCatalogo, type AcompanhamentoDados, type Catalogo } from "@/lib/acompanhamento";
import { normalize } from "@/lib/format";
import { useData } from "@/lib/use-data";

type Esp = Catalogo["especialidades"][number];
type Minha = AcompanhamentoDados["especialidades"][number];

/** Todas as especialidades para o desbravador consultar (só leitura, sem login). */
export default function EspecialidadesAcompanharPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40" />}>
      <CatalogoEspecialidades />
    </Suspense>
  );
}

function CatalogoEspecialidades() {
  const { token } = useParams<{ token: string }>();
  const area = useSearchParams().get("area");
  const { data, loading, reload } = useData(async () => {
    const [cat, meu] = await Promise.all([carregarCatalogo(token), carregarAcompanhamento(token).catch(() => null)]);
    return { cat, minhas: new Map((meu?.especialidades || []).map((e) => [e.codigo, e])) };
  }, [token]);
  const [q, setQ] = useState("");
  const [nivel, setNivel] = useState<number | null>(null);
  const [aberta, setAberta] = useState<Esp | null>(null);
  const [limite, setLimite] = useState(60);
  // trocou de área: começa a busca e o filtro do zero
  useEffect(() => {
    setQ("");
    setNivel(null);
    setLimite(60);
  }, [area]);

  const categoria = data?.cat.categorias.find((c) => c.slug === area) || null;
  const lista = useMemo(() => {
    if (!data) return [];
    const n = normalize(q);
    return data.cat.especialidades
      .filter((e) => (!categoria || e.categoria_slug === categoria.slug) && (!n || normalize(e.nome).includes(n) || e.codigo.toLowerCase().includes(n)) && (!categoria || !nivel || e.nivel === nivel))
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [data, q, categoria, nivel]);

  if (loading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-36" />
        <Skeleton className="h-64" />
      </div>
    );
  if (!data)
    return (
      <Card className="p-6 text-center">
        <h1 className="font-display text-2xl font-semibold uppercase tracking-wide">Não abriu</h1>
        <p className="mt-2 text-sm text-ink-600">Não conseguimos carregar as especialidades. Confira a internet, ou peça o link novo ao clube se este foi trocado.</p>
        <Button className="mt-4" variant="secondary" onClick={() => reload()}>
          Tentar de novo
        </Button>
      </Card>
    );

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden p-5 sm:p-6">
        <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: categoria?.cor || "#F26B1D" }} />
        {categoria && (
          <Link href={`/acompanhar/${token}/especialidades`} className="mb-2 inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-800">
            <ArrowLeft className="size-4" /> Todas as áreas
          </Link>
        )}
        <h1 className="font-display text-3xl font-semibold uppercase leading-tight tracking-wide">{categoria?.nome || "Especialidades"}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {categoria ? `${data.cat.especialidades.filter((e) => e.categoria_slug === categoria.slug).length} para conhecer. ` : `São ${data.cat.especialidades.length} para conhecer. `}
          Toque em uma para ver o que precisa fazer.
        </p>
        <SearchInput value={q} onChange={(v) => {
            setQ(v);
            setLimite(60);
          }} placeholder={categoria ? "Buscar nesta área…" : "Buscar pelo nome…"} className="mt-4" />
        {categoria && categoria.slug !== "mestrados" && (
          <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-ink-100 p-1" role="group" aria-label="Filtrar por nível">
            {[null, 1, 2, 3].map((n) => (
              <button key={String(n)} onClick={() => setNivel(n)} aria-pressed={nivel === n} className={cn("h-10 rounded-lg text-sm font-semibold", nivel === n ? "bg-white shadow-card" : "text-ink-600 hover:text-ink-900")}>
                {n ? `Nível ${n}` : "Todos"}
              </button>
            ))}
          </div>
        )}
      </Card>

      {!categoria && !q ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.cat.categorias.map((c) => {
            const daArea = data.cat.especialidades.filter((e) => e.categoria_slug === c.slug);
            const feitas = daArea.filter((e) => data.minhas.get(e.codigo)?.status === "concluida").length;
            return (
              <Link key={c.slug} href={`/acompanhar/${token}/especialidades?area=${encodeURIComponent(c.slug)}`} className="group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tiger-500">
                <Card className="relative h-full overflow-hidden p-4 transition-shadow group-hover:shadow-lift">
                  <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: c.cor }} />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold uppercase leading-tight tracking-wide">{c.nome}</h2>
                      <p className="mt-0.5 text-sm text-ink-500">
                        {daArea.length} {c.slug === "mestrados" ? "mestrados" : "especialidades"}
                        {feitas > 0 && <span className="font-semibold text-emerald-700"> · você fez {feitas}</span>}
                      </p>
                    </div>
                    <ArrowRight className="mt-1 size-5 shrink-0 text-ink-300" />
                  </div>
                  <div className="mt-3 flex -space-x-2">
                    {daArea.slice(0, 6).map((e) => (
                      <span key={e.codigo} className="grid size-10 place-items-center rounded-full bg-white ring-2 ring-white">
                        <EspIcon esp={e} size={36} />
                      </span>
                    ))}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : !lista.length ? (
        <Card className="p-8 text-center text-sm text-ink-500">Nenhuma especialidade encontrada{q ? ` com “${q}”` : ""}.</Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {lista.slice(0, limite).map((e) => (
              <button key={e.codigo} onClick={() => setAberta(e)} className="group rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tiger-500">
                <Card className="flex h-full flex-col items-center p-4 text-center transition-shadow group-hover:shadow-lift">
                  <EspIcon esp={e} size={76} />
                  <div className="mt-3 line-clamp-3 text-sm font-semibold leading-snug">{e.nome}</div>
                  <div className="mt-auto pt-2">
                    <Situacao m={data.minhas.get(e.codigo)} />
                    {!data.minhas.has(e.codigo) && <NivelBadge nivel={e.nivel} />}
                  </div>
                </Card>
              </button>
            ))}
          </div>
          {lista.length > limite && (
            <Button variant="secondary" className="w-full" onClick={() => setLimite((l) => l + 60)}>
              Mostrar mais ({lista.length - limite})
            </Button>
          )}
        </>
      )}
      <EspecialidadeSheet token={token} codigo={aberta?.codigo || null} nome={aberta?.nome} onClose={() => setAberta(null)} />
    </div>
  );
}

function Situacao({ m }: { m?: Minha }) {
  if (!m) return null;
  if (m.status === "refazer")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
        <RotateCcw className="size-3" /> Refazer
      </span>
    );
  if (m.validacao === "pendente")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
        <Clock className="size-3" /> Esperando o diretor
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
      <Check className="size-3" /> Você já tem
    </span>
  );
}
