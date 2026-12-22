import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { admin } from "./auth";

export const SEM_CACHE = { "Cache-Control": "no-store" };
export const linkInvalido = () => NextResponse.json({ error: "Link inválido." }, { status: 404, headers: SEM_CACHE });

/** Confere o link secreto de /acompanhar/<token>. Só vale para desbravador ativo. */
export async function desbravadorDoLink(token: string): Promise<{ db: SupabaseClient; id: string } | null> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token)) return null;
  const db = admin();
  const { data } = await db.from("acompanhamento_links").select("desbravador_id, desbravadores!inner(ativo)").eq("token", token).maybeSingle();
  const d = (data as { desbravadores?: { ativo?: boolean } | { ativo?: boolean }[] } | null)?.desbravadores;
  const ativo = Array.isArray(d) ? d[0]?.ativo : d?.ativo;
  return data && ativo ? { db, id: data.desbravador_id as string } : null;
}

/** "Maria Clara de Souza" -> "Maria Souza": na página sem login aparece só o nome curto. */
export function nomeCurto(nome?: string | null) {
  const p = (nome || "").trim().split(/\s+/).filter(Boolean);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1]}` : p[0] || null;
}

/** Nomes curtos de quem registrou, validou ou devolveu. */
export async function nomesDe(db: SupabaseClient, ids: (string | null | undefined)[]) {
  const unicos = [...new Set(ids.filter(Boolean))] as string[];
  if (!unicos.length) return new Map<string, string>();
  const { data } = await db.from("profiles").select("id, nome").in("id", unicos);
  return new Map((data || []).map((p) => [p.id as string, nomeCurto(p.nome as string) || ""]));
}
