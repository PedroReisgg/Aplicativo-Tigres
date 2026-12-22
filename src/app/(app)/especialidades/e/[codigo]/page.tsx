"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, Plus, UserCheck, UserSearch } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Badge, Button, Card, EmptyState, Select, Skeleton } from "@/components/ui";
import { EspIcon, NivelBadge } from "@/components/domain";
import { Requisitos } from "@/components/requisitos";
import { AtribuirEspSheet } from "@/components/atribuir-especialidade";
import { StatusSheet, type Marca } from "@/components/status-sheet";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useData, must } from "@/lib/use-data";
import { getCategorias, getDesbEsp, getDesbravadores, getEspecialidade, getUnidades } from "@/lib/api";
import { salvarEspecialidade } from "@/lib/lancamentos";
import type { Desbravador } from "@/lib/types";

export default function EspecialidadePage() {
  const { codigo } = useParams<{ codigo: string }>();
  const auth = useAuth();
  const sb = supabaseBrowser();
  const gerenciaveis = auth.classes.filter((c) => auth.canManageClass(c.id));
  // capelão, secretaria e diretor registram para qualquer desbravador do clube
  const clubeTodo = auth.registraClubeTodo;
  const podeLancar = gerenciaveis.length > 0 || auth.unidadeIds.length > 0 || auth.registraClubeTodo;
  // turma = uma classe (instrutor/diretor), uma unidade (conselheiro) ou o clube todo (capelão/diretor)
  const [grupo, setGrupo] = useState<string>(gerenciaveis[0] ? `c:${gerenciaveis[0].id}` : auth.unidadeIds[0] ? `u:${auth.unidadeIds[0]}` : auth.registraClubeTodo ? "t:clube" : "");
  const classeSel = grupo.startsWith("c:") && auth.canManageClass(Number(grupo.slice(2))) ? Number(grupo.slice(2)) : "";
  const [aberto, setAberto] = useState(false);
  const [especificos, setEspecificos] = useState(false);

  const { data, loading, reload } = useData(async () => {
    const [esp, cats, vinc] = await Promise.all([
      getEspecialidade(decodeURIComponent(codigo)),
      getCategorias(),
      sb.from("class_especialidades").select("class_id, obrigatoria").eq("especialidade_codigo", decodeURIComponent(codigo)),
    ]);
    let desb: Desbravador[] = [];
    let feitos: Awaited<ReturnType<typeof getDesbEsp>> = [];
    let unidades: Awaited<ReturnType<typeof getUnidades>> = [];
    if (auth.isActive && (podeLancar || auth.veTudo)) {
      [desb, unidades] = await Promise.all([getDesbravadores(), getUnidades().catch(() => [])]);
      feitos = (must(await sb.from("desbravador_especialidades").select("*").eq("especialidade_codigo", decodeURIComponent(codigo))) as typeof feitos) || [];
    }
    return { esp, cat: cats.find((c) => c.slug === esp?.categoria_slug), vinc: (vinc.data || []) as { class_id: number; obrigatoria: boolean }[], desb, feitos, unidades };
  }, [codigo, auth.isActive]);

  const desbDaClasse = useMemo(
    () =>
      (data?.desb || []).filter((d) =>
        grupo === "t:clube" ? auth.canRegistrarEsp(d) : grupo.startsWith("c:") ? d.class_id === Number(grupo.slice(2)) : d.unidade_id === grupo.slice(2)
      ),
    [data, grupo, auth]
  );
  const registraveis = useMemo(() => (data?.desb || []).filter((d) => auth.canRegistrarEsp(d)), [data, auth]);
  const nomeUnidade = (id: string) => (data?.unidades || []).find((u) => u.id === id)?.nome || "";
  const grupos = [
    ...gerenciaveis.map((c) => ({ v: `c:${c.id}`, nome: `Classe ${c.nome}` })),
    ...auth.unidadeIds.map((id) => ({ v: `u:${id}`, nome: `Unidade ${nomeUnidade(id)}` })),
    ...(clubeTodo
      ? [
          { v: "t:clube", nome: "Todo o clube" },
          ...auth.classes.filter((c) => !gerenciaveis.includes(c)).map((c) => ({ v: `c:${c.id}`, nome: `Classe ${c.nome}` })),
          ...(data?.unidades || []).filter((u) => !auth.unidadeIds.includes(u.id)).map((u) => ({ v: `u:${u.id}`, nome: `Unidade ${u.nome}` })),
        ]
      : []),
  ];
  const pendentes = useMemo(() => new Set((data?.feitos || []).filter((f) => f.validacao === "pendente").map((f) => f.desbravador_id)), [data]);
  const initial = useMemo(() => {
    const m = new Map<string, Marca>();
    (data?.feitos || []).forEach((f) => m.set(f.desbravador_id, f.status === "concluida" ? "feito" : "refazer"));
    return m;
  }, [data]);

  if (loading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-40" />
        <Skeleton className="h-80" />
      </div>
    );
  if (!data?.esp)
    return (
      <EmptyState
        title="Especialidade não encontrada"
        action={
          <Link href="/especialidades" className="font-semibold text-tiger-700">
            Voltar
          </Link>
        }
      />
    );
  const esp = data.esp;
  const naClasse = (cid: number) => data.vinc.some((v) => v.class_id === cid);
  const concluiram = (data.feitos || []).filter((f) => f.status === "concluida");

  async function salvar(estado: Map<string, Marca | null>, mensagem: string, files: File[], quando: { dia: string; hora: string }, links: string[]) {
    const daTurma = new Map([...estado].filter(([id]) => desbDaClasse.some((d) => d.id === id)));
    try {
      const r = await salvarEspecialidade({ codigo: esp.codigo, nome: esp.nome, estado: daTurma, initial, mensagem, files, links, userId: auth.userId!, isAdmin: auth.isAdmin, desbravadores: desbDaClasse, quando });
      toast.success(r.pendentes ? "Enviado para a validação do diretor." : "Registro salvo.");
      reload(true);
    } catch (e) {
      toast.error((e as Error).message);
      throw e;
    }
  }

  async function addClasse() {
    if (!classeSel) return;
    const { error } = await sb.from("class_especialidades").insert({ class_id: classeSel, especialidade_codigo: esp.codigo, obrigatoria: false, adicionada_por: auth.userId });
    if (error) return toast.error(error.message);
    toast.success("Especialidade adicionada à classe.");
    reload(true);
  }

  return (
    <div>
      <Link href={data.cat ? `/especialidades/${data.cat.slug}` : "/especialidades"} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-800">
        <ArrowLeft className="size-4" /> {data.cat?.nome || "Especialidades"}
      </Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="relative overflow-hidden p-6 sm:p-8">
            <span className="absolute inset-x-0 top-0 h-1.5" style={{ background: data.cat?.cor || "#F26B1D" }} />
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <EspIcon esp={esp} size={120} />
              <div>
                <div className="text-xs font-semibold uppercase tracking-[.14em]" style={{ color: data.cat?.cor }}>
                  {data.cat?.nome}
                </div>
                <h1 className="mt-1 font-display text-3xl font-semibold uppercase leading-tight tracking-wide sm:text-4xl">{esp.nome}</h1>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-ink-500 sm:justify-start">
                  <span className="font-mono">{esp.codigo}</span>
                  <NivelBadge nivel={esp.nivel} />
                  {esp.ano && <span>Desde {esp.ano}</span>}
                  {esp.origem && <span>{esp.origem}</span>}
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6 sm:p-8">
            <h2 className="mb-4 font-display text-xl font-semibold uppercase tracking-wide">Requisitos</h2>
            <Requisitos texto={esp.requisitos || ""} />
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          {podeLancar ? (
            <Card className="space-y-4 p-5">
              <h2 className="font-display text-lg font-semibold uppercase tracking-wide">Registrar</h2>
              {grupos.length > 1 && (
                <Select label="Turma" value={grupo} onChange={(e) => setGrupo(e.target.value)}>
                  {grupos.map((g) => (
                    <option key={g.v} value={g.v}>
                      {g.nome}
                    </option>
                  ))}
                </Select>
              )}
              <Button className="w-full" icon={<UserCheck className="size-4" />} onClick={() => setAberto(true)} disabled={!desbDaClasse.length}>
                Marcar quem concluiu
              </Button>
              <Button variant="secondary" className="w-full" icon={<UserSearch className="size-4" />} onClick={() => setEspecificos(true)} disabled={!registraveis.length}>
                Escolher desbravadores pelo nome
              </Button>
              {!desbDaClasse.length && <p className="text-xs text-ink-500">Ainda não há desbravadores cadastrados aqui.</p>}
                            {!auth.isAdmin && <p className="text-xs text-ink-500">Você anexa o comprovante (foto, vídeo, arquivo ou link) e o diretor valida.</p>}
              {!classeSel ? null : naClasse(Number(classeSel)) ? (
                <p className="flex items-center gap-1.5 text-sm text-emerald-700">
                  <Check className="size-4" /> Já está nas especialidades da classe
                </p>
              ) : (
                <Button variant="secondary" className="w-full" icon={<Plus className="size-4" />} onClick={addClasse}>
                  Adicionar às especialidades da classe
                </Button>
              )}
            </Card>
          ) : (
            <Card className="p-5 text-sm text-ink-600">
              {auth.isPending
                ? "Quando o diretor liberar seu acesso, você poderá registrar esta especialidade para os desbravadores."
                : "Você pode consultar os requisitos. Quem registra é o instrutor da classe ou o conselheiro da unidade."}
            </Card>
          )}

          {data.vinc.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-2 text-sm font-semibold text-ink-800">Faz parte das classes</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.vinc.map((v) => {
                  const c = auth.classes.find((x) => x.id === v.class_id);
                  return c ? (
                    <Link key={v.class_id} href={`/classes/${c.slug}?aba=especialidades`}>
                      <Badge>
                        <span className="size-2 rounded-full" style={{ background: c.cor }} /> {c.nome} {v.obrigatoria ? "· caderno" : ""}
                      </Badge>
                    </Link>
                  ) : null;
                })}
              </div>
            </Card>
          )}

          {concluiram.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-2 text-sm font-semibold text-ink-800">Concluíram ({concluiram.length})</h3>
              <ul className="space-y-1.5 text-sm">
                {concluiram.slice(0, 12).map((f) => {
                  const d = data.desb.find((x) => x.id === f.desbravador_id);
                  return d ? (
                    <li key={f.desbravador_id}>
                      <Link href={`/desbravadores/${d.id}`} className="hover:text-tiger-700">
                        {d.nome} <span className="text-ink-400">· {d.classe_nome}</span>
                      </Link>
                    </li>
                  ) : null;
                })}
              </ul>
            </Card>
          )}
        </aside>
      </div>

      <StatusSheet
        open={aberto}
        onClose={() => setAberto(false)}
        title={esp.nome}
        description={grupos.find((g) => g.v === grupo)?.nome}
        desbravadores={desbDaClasse}
        initial={initial}
        isAdmin={auth.isAdmin}
        podeRefazer
        onSave={salvar}
        comAnexos
        pendentes={pendentes}
      />
      <AtribuirEspSheet open={especificos} onClose={() => setEspecificos(false)} esp={esp} desbravadores={registraveis} feitos={data.feitos} onSaved={() => reload(true)} />
    </div>
  );
}
