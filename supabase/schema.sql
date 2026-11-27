begin;

create table public.emprestimos_livros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  titulo_livro text not null,
  leitor_nome text not null,
  data_devolucao date not null,
  foto_capa text
);

alter table public.emprestimos_livros enable row level security;
revoke all on table public.emprestimos_livros from anon, authenticated;
grant select, insert, update, delete on table public.emprestimos_livros to authenticated;

create index emprestimos_livros_user_id_idx on public.emprestimos_livros (user_id);

create policy "Ler os próprios empréstimos"
  on public.emprestimos_livros for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Registrar os próprios empréstimos"
  on public.emprestimos_livros for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Editar os próprios empréstimos"
  on public.emprestimos_livros for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Excluir os próprios empréstimos"
  on public.emprestimos_livros for delete to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('capas-livros', 'capas-livros', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Gerenciar as próprias capas"
  on storage.objects for all to authenticated
  using (
    bucket_id = 'capas-livros'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'capas-livros'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
