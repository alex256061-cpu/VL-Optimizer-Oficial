-- ═══════════════════════════════════════════════════════════════════════════
-- PAINEL DO REVENDEDOR (/parceiro) — função read-only por e-mail do login.
--
-- Rodar no Supabase → SQL Editor → New query → colar tudo → Run.
-- Rode também o `supabase-revendedores.sql` (se ainda não rodou); este script
-- só adiciona a função do painel do parceiro.
--
-- O revendedor entra com a conta cujo e-mail está em public.revendedores.email.
-- A função identifica o usuário pelo JWT (auth.uid()), nunca por um código que
-- o navegador mande, e devolve somente as vendas dele.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.revendedor_painel()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  rev public.revendedores%rowtype;
  saida jsonb;
begin
  if auth.uid() is null then
    raise exception 'sem acesso de revendedor';
  end if;

  select lower(trim(u.email)) into v_email
    from auth.users u
   where u.id = auth.uid();

  select * into rev
    from public.revendedores r
   where lower(trim(r.email)) = v_email
     and r.ativo = true
   order by r.id
   limit 1;

  if rev.id is null then
    raise exception 'sem acesso de revendedor';
  end if;

  select jsonb_build_object(
    'ok', true,
    'revendedor', jsonb_build_object(
      'id', rev.id,
      'codigo', rev.codigo,
      'nome', rev.nome,
      'email', rev.email,
      'comissao_percent', rev.comissao_percent
    ),
    'resumo', jsonb_build_object(
      'vendas', count(*),
      'total_vendido', coalesce(sum(v.valor), 0),
      'comissao_total', coalesce(sum(v.comissao_valor), 0),
      'comissao_paga', coalesce(sum(v.comissao_valor) filter (where v.comissao_paga), 0),
      'comissao_pendente', coalesce(sum(v.comissao_valor) filter (where not v.comissao_paga), 0)
    ),
    'vendas', coalesce((
      select jsonb_agg(x)
      from (
        select
          v.id,
          v.criado_em,
          v.plano,
          v.valor,
          v.comissao_valor,
          v.comissao_paga,
          v.metodo,
          case when position('@' in v.email) > 1
               then left(v.email, 1) || '***' || substring(v.email from position('@' in v.email))
               else '***' end as cliente
        from public.vendas v
        where v.revendedor_id = rev.id
        order by v.criado_em desc, v.id desc
        limit 100
      ) x
    ), '[]'::jsonb)
  ) into saida
  from public.vendas v
  where v.revendedor_id = rev.id;

  return saida;
end;
$$;

revoke all on function public.revendedor_painel() from public, anon;
grant execute on function public.revendedor_painel() to authenticated;

notify pgrst, 'reload schema';
