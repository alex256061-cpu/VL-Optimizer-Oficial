-- ═══════════════════════════════════════════════════════════════════════════
-- ACESSO DO PARCEIRO — corrige a identidade do painel.
--
-- Antes o painel casava pelo e-mail do JWT. Com "Confirm email" desligado,
-- qualquer pessoa podia criar uma conta digitando o e-mail do revendedor e
-- ler as vendas dele. Agora o vínculo é pelo user_id real do auth.users,
-- definido pelo admin ao salvar o e-mail da conta do parceiro.
--
-- Rodar no SQL Editor. Não apaga vendas/revendedores.
-- Depois: Admin → Revendedores → Editar → e-mail da conta do Victor → Salvar.
-- A conta precisa existir no Auth; se não existir, crie primeiro.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.revendedores
  add column if not exists user_id uuid unique references auth.users(id) on delete set null;

create unique index if not exists revendedores_user_id_idx on public.revendedores(user_id);
create or replace function public.admin_revendedor_salvar(
  p_codigo text,
  p_nome text,
  p_email text default null,
  p_comissao numeric default 20,
  p_ativo boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  cod text;
  uid uuid;
  pct numeric(5,2);
  saida jsonb;
begin
  if not public.sou_admin() then
    raise exception 'sem permissao';
  end if;

  cod := lower(regexp_replace(trim(coalesce(p_codigo, '')), '[^a-zA-Z0-9_-]', '', 'g'));
  if cod !~ '^[a-z0-9_-]{3,30}$' then
    raise exception 'codigo invalido: use 3 a 30 letras/numeros/-/_';
  end if;
  if nullif(trim(coalesce(p_nome, '')), '') is null then
    raise exception 'nome do revendedor e obrigatorio';
  end if;

  -- O painel do parceiro usa auth.uid(), nunca o claim de e-mail. Para ligar,
  -- a conta do revendedor precisa existir no Auth com exatamente este e-mail.
  if nullif(trim(coalesce(p_email, '')), '') is not null then
    select u.id into uid from auth.users u
     where lower(trim(u.email)) = lower(trim(p_email))
     limit 1;
    if uid is null then
      raise exception 'conta do revendedor nao encontrada: crie a conta com este e-mail antes de vincular';
    end if;
  elsif coalesce(p_ativo, true) then
    raise exception 'e-mail do revendedor e obrigatorio para deixar o painel ativo';
  end if;

  pct := greatest(0, least(100, coalesce(p_comissao, 20)));

  insert into public.revendedores (codigo, user_id, nome, email, comissao_percent, ativo)
  values (cod, uid, left(trim(p_nome), 80), nullif(lower(trim(coalesce(p_email, ''))), ''), pct, coalesce(p_ativo, true))
  on conflict (codigo) do update set
    user_id = excluded.user_id,
    nome = excluded.nome,
    email = excluded.email,
    comissao_percent = excluded.comissao_percent,
    ativo = excluded.ativo,
    atualizado_em = now()
  returning to_jsonb(revendedores.*) into saida;

  return jsonb_build_object('ok', true, 'revendedor', saida);
end;
$$;

create or replace function public.revendedor_painel()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  rev public.revendedores%rowtype;
  saida jsonb;
begin
  if auth.uid() is null then
    raise exception 'sem acesso de revendedor';
  end if;


  select * into rev
    from public.revendedores r
   where r.user_id = auth.uid()
     and r.ativo = true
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
revoke all on function public.admin_revendedor_salvar(text, text, text, numeric, boolean) from public, anon;
grant execute on function public.admin_revendedor_salvar(text, text, text, numeric, boolean) to authenticated, service_role;
revoke all on function public.revendedor_painel() from public, anon;
grant execute on function public.revendedor_painel() to authenticated;

notify pgrst, 'reload schema';