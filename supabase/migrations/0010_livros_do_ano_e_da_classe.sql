-- =====================================================================
-- 0010 · Biblioteca: marcar o livro do ano e as classes de cada livro
-- Rode depois da 0005. Pode rodar de novo sem problema.
-- =====================================================================

-- ano em que é o livro do ano (vazio = não é livro do ano)
alter table public.livros add column if not exists livro_do_ano int check (livro_do_ano between 1950 and 2100);
-- classes que usam o livro (vazio = não é de uma classe)
alter table public.livros add column if not exists classes int[] not null default '{}';

-- o histórico também mostra quando essas marcações mudam
create or replace function public.log_livro()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  quem text := public.nome_do_usuario();
  mud text[] := '{}';
  tam text;
begin
  if tg_op = 'INSERT' then
    insert into livro_historico (livro_id, livro_titulo, acao, detalhe, autor_id, autor_nome)
    values (new.id, new.titulo, 'cadastrou o livro',
            nullif(concat_ws(' · ',
              case when new.pdf_path is not null then 'com o PDF ' || coalesce(new.pdf_nome, '') end,
              case when new.exemplares > 0 then new.exemplares || ' exemplar(es) físico(s)' end), ''),
            auth.uid(), quem);
    return new;
  elsif tg_op = 'DELETE' then
    insert into livro_historico (livro_id, livro_titulo, acao, detalhe, autor_id, autor_nome)
    values (null, old.titulo, 'excluiu o livro', null, auth.uid(), quem);
    return old;
  end if;

  if new.pdf_path is distinct from old.pdf_path then
    tam := case when new.pdf_tamanho is not null then ' (' || round(new.pdf_tamanho / 1048576.0, 1) || ' MB)' else '' end;
    insert into livro_historico (livro_id, livro_titulo, acao, detalhe, autor_id, autor_nome)
    values (new.id, new.titulo,
            case when old.pdf_path is null then 'enviou o PDF' when new.pdf_path is null then 'removeu o PDF' else 'trocou o PDF (versão nova)' end,
            case when new.pdf_path is not null then coalesce(new.pdf_nome, '') || tam
                 else 'Arquivo anterior: ' || coalesce(old.pdf_nome, '') end,
            auth.uid(), quem);
  end if;
  if new.capa_path is distinct from old.capa_path then
    insert into livro_historico (livro_id, livro_titulo, acao, detalhe, autor_id, autor_nome)
    values (new.id, new.titulo, case when new.capa_path is null then 'removeu a capa' when old.capa_path is null then 'colocou a capa' else 'trocou a capa' end,
            null, auth.uid(), quem);
  end if;
  if new.titulo is distinct from old.titulo then mud := mud || ('título: "' || old.titulo || '" → "' || new.titulo || '"'); end if;
  if new.autor is distinct from old.autor then mud := mud || ('autor: ' || coalesce(new.autor, '—')); end if;
  if new.categoria is distinct from old.categoria then mud := mud || ('categoria: ' || coalesce(new.categoria, '—')); end if;
  if new.descricao is distinct from old.descricao then mud := mud || 'descrição'::text; end if;
  if new.exemplares is distinct from old.exemplares then mud := mud || ('exemplares: ' || old.exemplares || ' → ' || new.exemplares); end if;
  if new.livro_do_ano is distinct from old.livro_do_ano then mud := mud || ('livro do ano: ' || coalesce(new.livro_do_ano::text, 'não')); end if;
  if new.classes is distinct from old.classes then
    mud := mud || ('classes: ' || coalesce((select string_agg(c.nome, ', ' order by c.id) from classes c where c.id = any(new.classes)), 'nenhuma'));
  end if;
  if array_length(mud, 1) > 0 then
    insert into livro_historico (livro_id, livro_titulo, acao, detalhe, autor_id, autor_nome)
    values (new.id, new.titulo, 'editou os dados', array_to_string(mud, ' · '), auth.uid(), quem);
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
