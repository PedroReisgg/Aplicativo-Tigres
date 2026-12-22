"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Clock, RotateCcw } from "lucide-react";
import { Avatar, Button, Checkbox, SearchInput, Sheet, Textarea, cn } from "./ui";
import { AnexosPicker } from "./anexos";
import { QuandoFez, quandoValido } from "./quando-fez";
import { hojeLocal, normalize } from "@/lib/format";
import type { Desbravador } from "@/lib/types";

export type { Marca } from "@/lib/lancamentos";
import type { Marca } from "@/lib/lancamentos";

/**
 * Folha para marcar quais desbravadores concluíram algo (item do caderno ou especialidade).
 * Quem pode mandar refazer escreve o que precisa ser arrumado; o desbravador lê na página de acompanhar.
 */
export function StatusSheet({
  open,
  onClose,
  title,
  description,
  header,
  desbravadores,
  initial,
  isAdmin,
  podeRefazer = isAdmin,
  onSave,
  comAnexos,
  pendentes,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  header?: ReactNode;
  desbravadores: Desbravador[];
  initial: Map<string, Marca>;
  isAdmin: boolean;
  /** Mostra o botão "Refazer" com a mensagem (padrão: só o diretor). */
  podeRefazer?: boolean;
  onSave: (estado: Map<string, Marca | null>, mensagem: string, files: File[], quando: { dia: string; hora: string }, links: string[]) => Promise<void>;
  /** Pede comprovantes para quem foi marcado agora (especialidades). */
  comAnexos?: boolean;
  /** Desbravadores com lançamento aguardando a validação do diretor. */
  pendentes?: Set<string>;
}) {
  const [estado, setEstado] = useState<Map<string, Marca | null>>(new Map());
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [links, setLinks] = useState<string[]>([]);
  const [dia, setDia] = useState(hojeLocal());
  const [hora, setHora] = useState("");

  useEffect(() => {
    if (open) {
      setEstado(new Map(initial));
      setMsg("");
      setQ("");
      setFiles([]);
      setLinks([]);
      setDia(hojeLocal());
      setHora("");
    }
  }, [open, initial]);

  const list = useMemo(() => desbravadores.filter((d) => normalize(d.nome).includes(normalize(q))), [desbravadores, q]);
  const get = (id: string) => estado.get(id) ?? null;
  const set = (id: string, v: Marca | null) => setEstado((m) => new Map(m).set(id, v));
  const feitos = [...estado.values()].filter((v) => v === "feito").length;
  const novosRefazer = [...estado.entries()].filter(([id, v]) => v === "refazer" && initial.get(id) !== "refazer").length;
  const all = list.length > 0 && list.every((d) => get(d.id) === "feito");
  const novosFeitos = [...estado.entries()].filter(([id, v]) => v === "feito" && initial.get(id) !== "feito").length;
  const pedeAnexo = !!comAnexos && novosFeitos > 0;
  const faltaAnexo = pedeAnexo && !isAdmin && !files.length && !links.length;

  async function salvar() {
    setSaving(true);
    try {
      await onSave(estado, msg.trim(), files, { dia, hora }, links);
      onClose();
    } catch {
      /* a tela de origem já mostrou o erro; a folha fica aberta para tentar de novo */
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={salvar} loading={saving} disabled={(novosRefazer > 0 && !msg.trim()) || faltaAnexo || (pedeAnexo && !quandoValido(dia))}>
            {pedeAnexo && !isAdmin ? "Enviar para validação" : "Salvar"}
          </Button>
        </>
      }
    >
      {header}
      <div className="space-y-3">
        {desbravadores.length > 6 && <SearchInput value={q} onChange={setQ} placeholder="Buscar desbravador…" />}
        <div className="flex items-center justify-between px-1 text-sm">
          <span className="text-ink-500">
            {feitos} de {desbravadores.length} {desbravadores.length === 1 ? "concluído" : "concluídos"}
          </span>
          {list.length > 0 && (
            <button className="font-semibold text-tiger-700 hover:underline" onClick={() => list.forEach((d) => set(d.id, all ? null : "feito"))}>
              {all ? "Desmarcar todos" : "Marcar todos"}
            </button>
          )}
        </div>
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-200">
          {list.map((d) => {
            const v = get(d.id);
            return (
              <li key={d.id} className={cn("flex items-center gap-3 px-3 py-2.5", v === "feito" && "bg-tiger-50/60", v === "refazer" && "bg-red-50")}>
                <Checkbox checked={v === "feito"} onChange={(c) => set(d.id, c ? "feito" : null)} />
                <Avatar nome={d.nome} color={d.classe_cor} size={32} />
                <button className="min-w-0 flex-1 text-left" onClick={() => set(d.id, v === "feito" ? null : "feito")}>
                  <div className="truncate text-sm font-medium text-ink-900">{d.nome}</div>
                  <div className="text-xs text-ink-500">
                    {v === "refazer" ? (
                      "Devolvido para refazer"
                    ) : v === "feito" && pendentes?.has(d.id) && initial.get(d.id) === "feito" ? (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                        <Clock className="size-3" /> Aguardando validação do diretor
                      </span>
                    ) : (
                      d.unidade || (d.idade != null ? `${d.idade} anos` : "")
                    )}
                  </div>
                </button>
                {podeRefazer && (v === "feito" || v === "refazer" || initial.get(d.id)) && (
                  <button
                    onClick={() => set(d.id, v === "refazer" ? "feito" : "refazer")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                      v === "refazer" ? "bg-red-600 text-white" : "bg-ink-100 text-ink-600 hover:bg-red-100 hover:text-red-700",
                    )}
                    aria-pressed={v === "refazer"}
                  >
                    <RotateCcw className="size-3" /> Refazer
                  </button>
                )}
              </li>
            );
          })}
          {!list.length && <li className="px-3 py-6 text-center text-sm text-ink-500">Nenhum desbravador nesta classe ainda.</li>}
        </ul>
        {pedeAnexo && (
          <div className="rounded-2xl border border-ink-200 bg-ink-50/60 p-3">
            <QuandoFez dia={dia} hora={hora} onDia={setDia} onHora={setHora} titulo={novosFeitos === 1 ? "Dia em que fez" : "Dia em que fizeram"} />
          </div>
        )}
        {pedeAnexo && (
          <div className="rounded-2xl border border-ink-200 bg-ink-50/60 p-3">
            <AnexosPicker files={files} onChange={setFiles} links={links} onLinks={setLinks} obrigatorio={!isAdmin} />
            {faltaAnexo && (
              <p className="mt-2 text-xs font-medium text-amber-800">
                Anexe o comprovante para enviar {novosFeitos === 1 ? "o desbravador marcado" : `os ${novosFeitos} desbravadores marcados`} para a validação do diretor.
              </p>
            )}
            {novosFeitos > 1 && <p className="mt-2 text-xs text-ink-500">O mesmo comprovante fica guardado para todos os marcados agora.</p>}
          </div>
        )}
        {podeRefazer && (isAdmin || [...estado.values()].includes("refazer")) && (
          <Textarea
            label={novosRefazer ? "O que precisa refazer? (obrigatório)" : "Mensagem (opcional)"}
            placeholder="Ex.: Você escreveu 7 qualidades e o item pede 10. Faltam 3."
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            hint="O desbravador e os pais leem na página de acompanhar. A equipe da classe também recebe."
          />
        )}
      </div>
    </Sheet>
  );
}
