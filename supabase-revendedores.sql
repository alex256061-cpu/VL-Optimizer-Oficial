-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
-- REVENDEDORES / AFILIADOS â€” atribuiÃ§Ã£o de venda e comissÃ£o
--
-- Rodar no Supabase â†’ SQL Editor â†’ New query â†’ colar tudo â†’ Run.
-- Ã‰ idempotente: pode rodar de novo sem duplicar o Victor nem apagar vendas.
--
-- Como funciona:
--   1. Cada revendedor tem um cÃ³digo (ex.: victor). O link fica /r/victor.
--   2. O checkout guarda o cÃ³digo e manda no PIX (metadata.ref).
--   3. Webhook/pix-status confirmam o pagamento e processarAprovado() chama
--      registrar_venda(p_ref). O banco grava revendedor_id, comissÃ£o % e valor.
--   4. O painel admin lÃª tudo por RPC (admin_revendedores), marca comissÃ£o paga
--      e edita percentual/status. Nenhum cliente comum lÃª a tabela.
-- â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

-- â”€â”€ 1. Tabela de revendedores â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table if not exists public.revendedores (
  id               bigserial primary key,
  codigo           text not null unique,          -- victor (slug do link)
  user_id          uuid unique references auth.users(id) on delete set null,
  nome             text not null,
  email            text,                          -- opcional, para contato/PIX da comissÃ£o
  comissao_percent numeric(5,2) not null default 20 check (comissao_percent >= 0 and comissao_percent <= 100),
  ativo            boolean not null default true,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now()
);

create unique index if not exists revendedores_codigo_ci_idx on public.revendedores (lower(codigo));
create index if not exists revendedores_ativo_idx on public.revendedores (ativo);
create unique index if not exists revendedores_email_ci_idx on public.revendedores (lower(email)) where email is not null;

alter table public.revendedores enable row level security;
-- Nenhuma policy: cliente comum nÃ£o lÃª nem escreve. Tudo via funÃ§Ãµes SECURITY DEFINER.
revoke all on table public.revendedores from anon, authenticated;

-- â”€â”€ 2. VÃ­nculo da venda com o revendedor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
alter table public.vendas add column if not exists revendedor_id bigint references public.revendedores(id) on delete set null;
alter table public.vendas add column if not exists ref_codigo text;
alter table public.vendas add column if not exists comissao_percent numeric(5,2) not null default 0;
alter table public.vendas add column if not exists comissao_valor numeric(10,2) not null default 0;
alter table public.vendas add column if not exists comissao_paga boolean not null default false;

create index if not exists vendas_revendedor_idx on public.vendas (revendedor_id);
create index if not exists vendas_ref_idx on public.vendas (ref_codigo);
create index if not exists vendas_comissao_paga_idx on public.vendas (comissao_paga) where revendedor_id is not null;

-- â”€â”€ 3. Registro de venda com atribuiÃ§Ã£o â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
drop function if exists public.registrar_venda(text, text, text, numeric, int, text);
drop function if exists public.registrar_venda(text, text, text, numeric, int, text, text);

create or replace function public.registrar_venda(
  p_pagamento text,
  p_email text,
  p_plano text,
  p_valor numeric,
  p_dias int default null,
  p_metodo text default 'pix',
  p_ref text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  rev public.revendedores%rowtype;
  pct numeric(5,2) := 0;
  com numeric(10,2) := 0;
  cod text := lower(regexp_replace(trim(coalesce(p_ref, '')), '[^a-zA-Z0-9_-]', '', 'g'));
begin
  -- sÃ³ service_role (Cloudflare Functions) registra venda; cliente nunca chama direto
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'sem permissao';
  end if;

  if cod <> '' then
    select * into rev
      from public.revendedores
     where lower(codigo) = cod and ativo = true
     limit 1;
    -- Autoindicação: se o próprio revendedor comprar pelo link dele, não gera
    -- comissão. Sem isso ele teria desconto de 20% comprando para si.
    if rev.id is not null
       and lower(trim(coalesce(rev.email, ''))) <> ''
       and lower(trim(coalesce(rev.email, ''))) = lower(trim(coalesce(p_email, ''))) then
      rev.id := null;
      rev.codigo := null;
    end if;

    if rev.id is not null then
      pct := coalesce(rev.comissao_percent, 0);
      com := round(coalesce(p_valor, 0) * pct / 100.0, 2);
    end if;
  end if;

  insert into public.vendas
    (pagamento_id, email, plano, valor, dias, metodo,
     revendedor_id, ref_codigo, comissao_percent, comissao_valor)
  values
    (p_pagamento, p_email, p_plano, coalesce(p_valor, 0), p_dias, p_metodo,
     rev.id, rev.codigo, pct, com)
  on conflict (pagamento_id) do update set
    email        = excluded.email,
    plano        = excluded.plano,
    valor        = excluded.valor,
    dias         = excluded.dias,
    metodo       = excluded.metodo,
    -- primeira atribuiÃ§Ã£o vÃ¡lida vence; webhook e pix-status nÃ£o duplicam comissÃ£o
    revendedor_id = coalesce(vendas.revendedor_id, excluded.revendedor_id),
    ref_codigo    = coalesce(vendas.ref_codigo, excluded.ref_codigo),
    comissao_percent = case when vendas.revendedor_id is null
                            then excluded.comissao_percent else vendas.comissao_percent end,
    comissao_valor   = case when vendas.revendedor_id is null
                            then excluded.comissao_valor else vendas.comissao_valor end;

  return jsonb_build_object(
    'ok', true,
    'revendedor', rev.codigo,
    'comissao_percent', pct,
    'comissao_valor', com
  );
end;
$$;

revoke all on function public.registrar_venda(text, text, text, numeric, int, text, text) from public, anon, authenticated;
grant execute on function public.registrar_venda(text, text, text, numeric, int, text, text) to service_role;

-- â”€â”€ 4. Painel: lista revendedores + resumo â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create or replace function public.admin_revendedores()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  saida jsonb;
begin
  if not public.sou_admin() then
    raise exception 'sem permissao';
  end if;

  select jsonb_build_object(
    'resumo', (
      select jsonb_build_object(
        'total', count(*),
        'ativos', count(*) filter (where ativo),
        'vendas', coalesce((select count(*) from public.vendas where revendedor_id is not null), 0),
        'comissao_total', coalesce((select sum(comissao_valor) from public.vendas where revendedor_id is not null), 0),
        'comissao_pendente', coalesce((select sum(comissao_valor) from public.vendas where revendedor_id is not null and not comissao_paga), 0)
      )
      from public.revendedores
    ),
    'lista', coalesce((
      select jsonb_agg(x)
      from (
        select
          r.id, r.codigo, r.user_id, r.nome, r.email, r.comissao_percent, r.ativo, r.criado_em,
          count(v.id)::int as vendas,
          coalesce(sum(v.valor), 0) as vendido,
          coalesce(sum(v.comissao_valor), 0) as comissao_total,
          coalesce(sum(v.comissao_valor) filter (where not v.comissao_paga), 0) as comissao_pendente,
          max(v.criado_em) as ultima_venda
        from public.revendedores r
        left join public.vendas v on v.revendedor_id = r.id
        group by r.id
        order by r.codigo
      ) x
    ), '[]'::jsonb)
  ) into saida;

  return saida;
end;
$$;

-- â”€â”€ 5. Painel: criar/editar revendedor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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

-- â”€â”€ 6. Painel: marcar/desmarcar comissÃ£o como paga â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create or replace function public.admin_comissao_pagar(
  p_revendedor_id bigint,
  p_pago boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  qtd int;
  total numeric(10,2);
begin
  if not public.sou_admin() then
    raise exception 'sem permissao';
  end if;

  update public.vendas
     set comissao_paga = coalesce(p_pago, true)
   where revendedor_id = p_revendedor_id
     and comissao_valor > 0
     and not comissao_paga;
  get diagnostics qtd = row_count;

  select coalesce(sum(comissao_valor), 0) into total
    from public.vendas
   where revendedor_id = p_revendedor_id
     and comissao_paga = false
     and comissao_valor > 0;

  return jsonb_build_object('ok', true, 'linhas', qtd, 'pendente', total);
end;
$$;

-- â”€â”€ 7. PermissÃµes (admin logado pode chamar; funÃ§Ãµes checam sou_admin) â”€â”€â”€â”€â”€
revoke all on function public.admin_revendedores() from public, anon;
revoke all on function public.admin_revendedor_salvar(text, text, text, numeric, boolean) from public, anon;
revoke all on function public.admin_comissao_pagar(bigint, boolean) from public, anon;
grant execute on function public.admin_revendedores() to authenticated, service_role;
grant execute on function public.admin_revendedor_salvar(text, text, text, numeric, boolean) to authenticated, service_role;
grant execute on function public.admin_comissao_pagar(bigint, boolean) to authenticated, service_role;

-- â”€â”€ 8. Victor (sÃ³cio) â€” comissÃ£o inicial 20%, editÃ¡vel no painel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
insert into public.revendedores (codigo, nome, email, comissao_percent, ativo)
values ('victor', 'Victor', null, 20, true)
on conflict (codigo) do nothing;

-- â”€â”€ 9. ConferÃªncia â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
select codigo, nome, comissao_percent, ativo
  from public.revendedores
 order by codigo;

-- Recarrega o cache do PostgREST para as RPCs/tabela novas aparecerem na hora.
notify pgrst, 'reload schema';

-- ═══════════════════════════════════════════════════════════════════════════
-- PAINEL DO REVENDEDOR (/parceiro)
--
-- O revendedor entra com a conta cujo user_id está vinculado em
-- public.revendedores.user_id. A função identifica auth.uid() — o
-- cliente nunca manda código/e-mail — e devolve só as vendas dele.
-- ═══════════════════════════════════════════════════════════════════════════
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

revoke all on function public.revendedor_painel() from public, anon;
grant execute on function public.revendedor_painel() to authenticated;

notify pgrst, 'reload schema';