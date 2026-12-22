"use client";

import { supabaseBrowser } from "./supabase/client";
import { getMembros } from "./api";
import type { InspecaoUniforme, Marcacoes, ModeloUniforme } from "./uniforme";
import { funcoesTexto } from "./types";

export type TipoPessoa = "desbravador" | "diretoria";
export interface PessoaUniforme {
  id: string;
  tipo: TipoPessoa;
  nome: string;
  sexo: "M" | "F" | null;
  /** classe do desbravador ou função na diretoria */
  detalhe: string | null;
  cor: string | null;
  unidade: string | null;
  unidade_cor: string | null;
}

const COLS = "id,desbravador_id,membro_id,modelo,itens,comentario,feita_em,autor_id,autor_nome,alterado_em,alterado_por_nome";

function erro(m: string) {
  if (/uniforme_|does not exist|schema cache/i.test(m)) return new Error("A inspeção de uniforme ainda não foi ativada no banco. Peça ao diretor para rodar o SQL 0009.");
  if (/row-level|permission/i.test(m)) return new Error("Só quem fez a inspeção ou o diretor pode mudar esta folha.");
  return new Error(m);
}

export async function getPessoasUniforme(): Promise<PessoaUniforme[]> {
  const [d, membros] = await Promise.all([supabaseBrowser().rpc("uniforme_desbravadores"), getMembros().catch(() => [])]);
  if (d.error) throw erro(d.error.message);
  type Linha = { id: string; nome: string; sexo: "M" | "F" | null; classe: string | null; classe_cor: string | null; unidade: string | null; unidade_cor: string | null };
  return [
    ...((d.data || []) as Linha[]).map((x) => ({ id: x.id, tipo: "desbravador" as const, nome: x.nome, sexo: x.sexo, detalhe: x.classe, cor: x.classe_cor, unidade: x.unidade, unidade_cor: x.unidade_cor })),
    ...membros
      .filter((m) => m.status === "ativo")
      .map((m) => ({ id: m.id, tipo: "diretoria" as const, nome: m.nome, sexo: null, detalhe: funcoesTexto(m), cor: "#F26B1D", unidade: null, unidade_cor: null })),
  ];
}

const coluna = (t: TipoPessoa) => (t === "desbravador" ? "desbravador_id" : "membro_id");

/** Todas as inspeções, da mais nova para a mais antiga (a API devolve 1000 por vez). */
export async function getInspecoes(): Promise<InspecaoUniforme[]> {
  const todas: InspecaoUniforme[] = [];
  for (let de = 0; ; de += 1000) {
    const r = await supabaseBrowser().from("uniforme_inspecoes").select(COLS).order("feita_em", { ascending: false }).order("id").range(de, de + 999);
    if (r.error) throw erro(r.error.message);
    todas.push(...(r.data as InspecaoUniforme[]));
    if (r.data.length < 1000) return todas;
  }
}

export async function getInspecoesDe(tipo: TipoPessoa, id: string): Promise<InspecaoUniforme[]> {
  const r = await supabaseBrowser().from("uniforme_inspecoes").select(COLS).eq(coluna(tipo), id).order("feita_em", { ascending: false });
  if (r.error) throw erro(r.error.message);
  return r.data as InspecaoUniforme[];
}

export async function salvarInspecao(p: { tipo: TipoPessoa; pessoaId: string; inspecaoId?: string; modelo: ModeloUniforme; itens: Marcacoes; comentario: string }) {
  const sb = supabaseBrowser();
  const linha = { modelo: p.modelo, itens: p.itens, comentario: p.comentario.trim() || null };
  const r = p.inspecaoId
    ? await sb.from("uniforme_inspecoes").update(linha).eq("id", p.inspecaoId).select("id")
    : await sb.from("uniforme_inspecoes").insert({ ...linha, [coluna(p.tipo)]: p.pessoaId }).select("id");
  if (r.error) throw erro(r.error.message);
  if (!r.data?.length) throw new Error("Só quem fez a inspeção ou o diretor pode mudar esta folha.");
}

export async function apagarInspecao(id: string) {
  const r = await supabaseBrowser().from("uniforme_inspecoes").delete().eq("id", id).select("id");
  if (r.error) throw erro(r.error.message);
  if (!r.data?.length) throw new Error("Só o diretor pode apagar uma inspeção.");
}
