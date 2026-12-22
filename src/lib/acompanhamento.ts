"use client";

import { supabaseBrowser } from "./supabase/client";
import type { Categoria, Especialidade } from "./types";
import type { InspecaoUniforme } from "./uniforme";

/** Endereço da página que os responsáveis abrem (sem login). */
export function urlAcompanhamento(token: string) {
  const base = typeof window !== "undefined" ? window.location.origin : "https://tigresapp.vercel.app";
  return `${base}/acompanhar/${token}`;
}

/** Devolve o link do desbravador, criando na primeira vez. */
export async function obterLink(desbravadorId: string, userId: string | null): Promise<string> {
  const sb = supabaseBrowser();
  const { data, error } = await sb.from("acompanhamento_links").select("token").eq("desbravador_id", desbravadorId).maybeSingle();
  if (error) throw new Error(/acompanhamento_links/.test(error.message) ? "O link dos responsáveis ainda não foi ativado no banco." : error.message);
  if (data?.token) return data.token as string;
  const r = await sb.from("acompanhamento_links").insert({ desbravador_id: desbravadorId, criado_por: userId }).select("token").single();
  if (r.error) throw new Error(/row-level|permission/i.test(r.error.message) ? "Só a equipe do desbravador pode gerar o link." : r.error.message);
  return r.data.token as string;
}

/** Troca o link: o anterior para de funcionar. */
export async function trocarLink(desbravadorId: string, userId: string | null): Promise<string> {
  const sb = supabaseBrowser();
  const { error } = await sb.from("acompanhamento_links").delete().eq("desbravador_id", desbravadorId);
  if (error) throw new Error(error.message);
  return obterLink(desbravadorId, userId);
}

export function mensagemWhatsApp(nomeDesbravador: string, nomeResponsavel: string | null, url: string) {
  const primeiro = nomeDesbravador.split(" ")[0];
  const ola = nomeResponsavel ? `Olá, ${nomeResponsavel.split(" ")[0]}!` : "Olá!";
  return `${ola} Este é o link para acompanhar o progresso de ${primeiro} no Clube Tigres do Riacho (caderno, especialidades, uniforme e o que precisa refazer). Pelo mesmo link dá para ver o calendário de atividades do clube e os requisitos de todas as especialidades, baixar os livros do ano e da classe e ver as vaquinhas: ${url}`;
}

export interface AcompanhamentoDados {
  nome: string;
  classe: string | null;
  classe_cor: string | null;
  unidade: string | null;
  unidade_cor: string | null;
  itens: { id: number; codigo: string; secao: string; texto: string; avancada: boolean; status: "feito" | "refazer" | null; validacao: "pendente" | "aprovada" | null }[];
  especialidades: {
    codigo: string;
    nome: string;
    imagem: string | null;
    categoria: string;
    cor: string;
    status: "concluida" | "refazer";
    validacao: "pendente" | "aprovada";
    concluida_em: string;
  }[];
  escolhas: { item_id: number; codigo: string; nome: string }[];
}

export async function carregarAcompanhamento(token: string): Promise<AcompanhamentoDados | null> {
  if (!/^[0-9a-f-]{36}$/i.test(token)) return null;
  const { data, error } = await supabaseBrowser().rpc("acompanhamento", { p_token: token });
  if (error) throw new Error(error.message);
  return (data as AcompanhamentoDados | null) || null;
}

export interface Recado {
  /** o comentário de quem mandou refazer */
  motivo: string | null;
  por: string | null;
  em: string | null;
}
export interface AcompanhamentoExtras {
  especialidades: Record<string, Recado>;
  itens: Record<string, Recado>;
  comprovantes: Record<string, number>;
  /** última inspeção do uniforme de gala */
  uniforme?: Pick<InspecaoUniforme, "modelo" | "itens" | "comentario" | "feita_em" | "autor_nome" | "alterado_em" | "alterado_por_nome"> | null;
}

export interface EspecialidadePorDentro {
  esp: { codigo: string; nome: string; categoria_slug: string; nivel: number | null; ano: number | null; origem: string | null; imagem: string | null; requisitos: string | null };
  registro: {
    status: "concluida" | "refazer";
    validacao: "pendente" | "aprovada";
    motivo: string | null;
    concluida_em: string;
    concluida_hora: string | null;
    registrado_em: string | null;
    registrado_por: string | null;
    validado_em: string | null;
    validado_por: string | null;
  } | null;
  anexos: { id: string; nome_arquivo: string; tipo: string | null; tamanho: number | null; created_at: string; ver: string | null; baixar: string | null }[];
  historico: { id: number; acao: string; autor_nome: string | null; detalhe: string | null; created_at: string }[];
}

export interface Catalogo {
  categorias: Categoria[];
  especialidades: Pick<Especialidade, "codigo" | "nome" | "categoria_slug" | "tipo" | "nivel" | "imagem">[];
}

async function buscar<T>(caminho: string, cache: RequestCache = "no-store"): Promise<T> {
  const r = await fetch(`/api/acompanhar/${caminho}`, { cache });
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error || "Não foi possível carregar agora.");
  return (await r.json()) as T;
}

export const carregarExtras = (token: string) => buscar<AcompanhamentoExtras>(encodeURIComponent(token));
export const carregarEspecialidade = (token: string, codigo: string) => buscar<EspecialidadePorDentro>(`${encodeURIComponent(token)}/especialidade/${encodeURIComponent(codigo)}`);

export interface LivroDoLink {
  id: string;
  titulo: string;
  autor: string | null;
  descricao: string | null;
  livro_do_ano: number | null;
  capa: string | null;
  /** link temporário para baixar (vazio = só o livro físico) */
  pdf: string | null;
  pdf_tamanho: number | null;
}
export interface BibliotecaDoLink {
  classe: string | null;
  ano: LivroDoLink[];
  daClasse: LivroDoLink[];
  outros: LivroDoLink[];
}
export const carregarBiblioteca = (token: string) => buscar<BibliotecaDoLink>(`${encodeURIComponent(token)}/biblioteca`);

let catalogo: { token: string; dados: Promise<Catalogo> } | null = null;
/** Todas as especialidades (guarda em memória enquanto a página está aberta). */
export function carregarCatalogo(token: string): Promise<Catalogo> {
  if (catalogo?.token !== token) {
    const dados = buscar<Catalogo>(`${encodeURIComponent(token)}/catalogo`, "default");
    catalogo = { token, dados };
    dados.catch(() => (catalogo = null));
  }
  return catalogo!.dados;
}
