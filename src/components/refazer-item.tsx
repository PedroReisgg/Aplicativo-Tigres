"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "./auth-provider";
import { Button, Sheet, Textarea } from "./ui";
import { supabaseBrowser } from "@/lib/supabase/client";
import { notificar, staffIdsDaClasse } from "@/lib/api";
import { erroDoBanco } from "@/lib/lancamentos";
import type { CadernoItem, Desbravador, Progresso } from "@/lib/types";

/** Manda refazer um item do caderno com um comentário. O desbravador lê na página de acompanhar. */
export function RefazerItemSheet({
  item,
  atual,
  desbravador,
  podeTirar,
  onClose,
  onSaved,
}: {
  item: CadernoItem | null;
  atual: Progresso | null;
  desbravador: Desbravador;
  /** instrutor da classe e diretor podem desfazer o pedido */
  podeTirar: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const auth = useAuth();
  const sb = supabaseBrowser();
  const [msg, setMsg] = useState("");
  const [salvando, setSalvando] = useState<"enviar" | "tirar" | null>(null);
  const jaRefazer = atual?.status === "refazer";
  const antes = jaRefazer ? atual?.observacao || "" : "";

  useEffect(() => {
    if (item) setMsg(antes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (!item) return null;

  async function enviar() {
    setSalvando("enviar");
    const { error } = await sb.from("caderno_progresso").upsert({
      desbravador_id: desbravador.id,
      item_id: item!.id,
      status: "refazer",
      observacao: msg.trim(),
      marcado_por: auth.userId,
      marcado_em: new Date().toISOString(),
      validacao: "pendente",
      validado_por: null,
      validado_em: null,
    });
    setSalvando(null);
    if (error) return toast.error(erroDoBanco(error.message));
    if (desbravador.class_id) {
      staffIdsDaClasse(desbravador.class_id)
        .then((ids) =>
          notificar(auth.userId!, ids, {
            tipo: "refazer",
            titulo: `Refazer item ${item!.codigo} do caderno`,
            mensagem: `${desbravador.nome}: ${msg.trim()}`,
            link: `/desbravadores/${desbravador.id}`,
          }),
        )
        .catch(() => {});
    }
    toast.success(`Pronto. ${desbravador.nome.split(" ")[0]} vai ver o comentário na página de acompanhar.`);
    onSaved();
    onClose();
  }

  async function tirar() {
    setSalvando("tirar");
    const { error } = await sb.from("caderno_progresso").delete().eq("desbravador_id", desbravador.id).eq("item_id", item!.id);
    setSalvando(null);
    if (error) return toast.error(erroDoBanco(error.message));
    toast.success("Pedido de refazer retirado. O item voltou a ficar em aberto.");
    onSaved();
    onClose();
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={jaRefazer ? "Mudar o comentário" : "Pedir para refazer"}
      description={desbravador.nome}
      footer={
        <>
          {jaRefazer && podeTirar && (
            <Button variant="ghost" className="mr-auto" loading={salvando === "tirar"} onClick={tirar}>
              Retirar pedido
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button icon={<RotateCcw className="size-4" />} loading={salvando === "enviar"} disabled={!msg.trim() || msg.trim() === antes} onClick={enviar}>
            {jaRefazer ? "Salvar comentário" : "Mandar refazer"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-ink-50 p-3 text-sm text-ink-800">
          <span className="mr-1.5 font-mono text-xs font-semibold text-ink-400">{item.codigo}</span>
          {item.texto}
        </div>
        <Textarea
          label="O que precisa refazer? (obrigatório)"
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          maxLength={1000}
          placeholder="Ex.: Você escreveu 7 qualidades e o item pede 10. Faltam 3."
          hint="Escreva como se estivesse falando com o desbravador. Aparece para ele e para os pais na página de acompanhar."
        />
      </div>
    </Sheet>
  );
}
