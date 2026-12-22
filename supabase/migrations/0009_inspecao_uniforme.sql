-- =====================================================================
-- 0009 · Inspeção do uniforme de gala
--   * uma folha por inspeção, para desbravador ou membro da diretoria
--   * todo membro ativo da diretoria pode inspecionar; fica gravado quem fez
--   * quem fez (ou o diretor) pode corrigir; só o diretor apaga
--   * pais e desbravadores só leem, pelo link de acompanhar
-- Rode depois da 0008. Pode rodar de novo sem problema.
-- =====================================================================

create table if not exists public.uniforme_inspecoes (
  id uuid primary key default gen_random_uuid(),
  desbravador_id uuid references public.desbravadores(id) on delete cascade,
  membro_id uuid references public.profiles(id) on delete cascade,
  modelo text not null check (modelo in ('desbravador_m', 'desbravador_f', 'diretoria_m', 'diretoria_f')),
  itens jsonb not null default '{}'::jsonb check (jsonb_typeof(itens) = 'object'),
  comentario text check (char_length(comentario) <= 2000),
  feita_em timestamptz not null default now(),
  autor_id uuid references public.profiles(id) on delete set null,
  autor_nome text,
  alterado_em timestamptz,
  alterado_por_nome text,
  constraint uniforme_de_quem check (
    (desbravador_id is not null and membro_id is null and modelo like 'desbravador%')
    or (membro_id is not null and desbravador_id is null and modelo like 'diretoria%')
  )
);
create index if not exists uniforme_desb_idx on public.uniforme_inspecoes (desbravador_id, feita_em desc);
create index if not exists uniforme_membro_idx on public.uniforme_inspecoes (membro_id, feita_em desc);

-- ---------- Quem fez e quando (o app não consegue inventar) ----------
create or replace function public.carimbo_uniforme()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from jsonb_each(new.itens) e where e.value not in ('"ok"'::jsonb, '"falta"'::jsonb, '"na"'::jsonb)) then
    raise exception 'Marcação inválida na folha do uniforme.';
  end if;
  new.comentario := nullif(btrim(new.comentario), '');
  if tg_op = 'INSERT' then
    new.feita_em := now();
    new.autor_id := auth.uid();
    new.autor_nome := (select nome from profiles where id = auth.uid());
    new.alterado_em := null;
    new.alterado_por_nome := null;
  else
    new.desbravador_id := old.desbravador_id;
    new.membro_id := old.membro_id;
    new.feita_em := old.feita_em;
    new.autor_nome := old.autor_nome;
    -- só fica vazio quando a conta do autor é apagada (on delete set null)
    if new.autor_id is not null then new.autor_id := old.autor_id; end if;
    new.alterado_em := old.alterado_em;
    new.alterado_por_nome := old.alterado_por_nome;
    if (new.itens, new.comentario, new.modelo) is distinct from (old.itens, old.comentario, old.modelo) then
      new.alterado_em := now();
      new.alterado_por_nome := (select nome from profiles where id = auth.uid());
    end if;
  end if;
  return new;
end $$;
drop trigger if exists uniforme_carimbo on public.uniforme_inspecoes;
create trigger uniforme_carimbo before insert or update on public.uniforme_inspecoes
  for each row execute function public.carimbo_uniforme();

-- ---------- Permissões ----------
alter table public.uniforme_inspecoes enable row level security;
revoke all on public.uniforme_inspecoes from anon;
grant select, insert, update, delete on public.uniforme_inspecoes to authenticated;
grant all on public.uniforme_inspecoes to service_role;

drop policy if exists uniforme_select on public.uniforme_inspecoes;
create policy uniforme_select on public.uniforme_inspecoes for select to authenticated using (public.is_ativo());
drop policy if exists uniforme_insert on public.uniforme_inspecoes;
create policy uniforme_insert on public.uniforme_inspecoes for insert to authenticated with check (public.is_ativo());
drop policy if exists uniforme_update on public.uniforme_inspecoes;
create policy uniforme_update on public.uniforme_inspecoes for update to authenticated
  using (public.is_ativo() and (autor_id = auth.uid() or public.is_admin()))
  with check (public.is_ativo() and (autor_id = auth.uid() or public.is_admin()));
drop policy if exists uniforme_delete on public.uniforme_inspecoes;
create policy uniforme_delete on public.uniforme_inspecoes for delete to authenticated using (public.is_admin());

-- ---------- Lista de desbravadores para a inspeção ----------
-- Conselheiro e instrutor só enxergam a ficha da própria unidade/classe. Aqui todo
-- membro ativo recebe apenas o necessário para achar o desbravador na vistoria.
create or replace function public.uniforme_desbravadores()
returns table (id uuid, nome text, sexo text, classe text, classe_cor text, unidade text, unidade_cor text)
language sql stable security definer set search_path = public as $$
  select d.id, d.nome, d.sexo::text, c.nome, c.cor, u.nome, u.cor
  from desbravadores d
  left join classes c on c.id = d.class_id
  left join unidades u on u.id = d.unidade_id
  where d.ativo and public.is_ativo()
  order by d.nome
$$;
revoke all on function public.uniforme_desbravadores() from public, anon;
grant execute on function public.uniforme_desbravadores() to authenticated;

notify pgrst, 'reload schema';
