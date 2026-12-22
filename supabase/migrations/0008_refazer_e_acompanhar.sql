-- =====================================================================
-- 0008 · Refazer com comentário e secretaria registrando especialidades
--   * Secretário(a) também registra especialidades com comprovante
--     (continua dependendo da validação do diretor)
--   * conselheiro da unidade e secretário(a) podem mandar refazer um item
--     do caderno com comentário (marcar como feito continua com o instrutor
--     da classe e o diretor)
--   * mudar o comentário do "refazer" também fica no histórico
-- Rode depois da 0007. Pode rodar de novo sem problema.
-- =====================================================================

-- ---------- Quem registra especialidades ----------
create or replace function public.can_registrar_especialidade(did uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.can_manage_desbravador(did)
      or exists (select 1 from desbravadores d where d.id = did and public.is_unidade_staff(d.unidade_id))
      or (public.is_ativo() and (public.tem_funcao('Capelão') or public.tem_funcao('Secretário(a)'))
          and exists (select 1 from desbravadores d where d.id = did))
$$;

-- ---------- Quem manda refazer um item do caderno ----------
create or replace function public.can_pedir_refazer(did uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.can_manage_desbravador(did)
      or exists (select 1 from desbravadores d where d.id = did and public.is_unidade_staff(d.unidade_id))
      or (public.is_ativo() and public.tem_funcao('Secretário(a)') and exists (select 1 from desbravadores d where d.id = did))
$$;

drop policy if exists prog_write on public.caderno_progresso;
create policy prog_write on public.caderno_progresso for insert to authenticated
  with check (public.can_manage_desbravador(desbravador_id)
              or (status = 'refazer' and public.can_pedir_refazer(desbravador_id)));
drop policy if exists prog_update on public.caderno_progresso;
create policy prog_update on public.caderno_progresso for update to authenticated
  using (public.can_pedir_refazer(desbravador_id))
  with check (public.can_manage_desbravador(desbravador_id)
              or (status = 'refazer' and public.can_pedir_refazer(desbravador_id)));

-- ---------- Histórico: comentário novo num item que já estava para refazer ----------
create or replace function public.log_refazer_comentario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  vcod text;
  vnome text;
begin
  if tg_table_name = 'caderno_progresso' then
    select i.codigo, c.nome || ' · ' || i.codigo || ' ' || left(i.texto, 140) into vcod, vnome
    from caderno_itens i join classes c on c.id = i.class_id where i.id = new.item_id;
    perform public.registrar_atividade('devolveu', 'caderno', new.desbravador_id, vcod, vnome, new.observacao);
  else
    select e.codigo, e.nome into vcod, vnome from especialidades e where e.codigo = new.especialidade_codigo;
    perform public.registrar_atividade('devolveu', 'especialidade', new.desbravador_id, vcod, vnome, new.observacao);
  end if;
  return null;
end $$;
drop trigger if exists prog_log_comentario on public.caderno_progresso;
create trigger prog_log_comentario after update on public.caderno_progresso
  for each row when (old.status = 'refazer' and new.status = 'refazer' and new.observacao is not null and new.observacao is distinct from old.observacao)
  execute function public.log_refazer_comentario();
drop trigger if exists desb_esp_log_comentario on public.desbravador_especialidades;
create trigger desb_esp_log_comentario after update on public.desbravador_especialidades
  for each row when (old.status = 'refazer' and new.status = 'refazer' and new.observacao is not null and new.observacao is distinct from old.observacao)
  execute function public.log_refazer_comentario();
