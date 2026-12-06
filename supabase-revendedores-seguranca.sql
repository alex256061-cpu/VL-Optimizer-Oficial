-- ═══════════════════════════════════════════════════════════════════════════
-- SEGURANÇA DOS REVENDEDORES — autoindicação + e-mail único + role
-- Rodar depois do supabase-revendedores.sql.
-- ═══════════════════════════════════════════════════════════════════════════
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

-- Só depois da função: se houver e-mail duplicado legado, o índice falha e o
-- operador vê o erro (em vez de abortar no meio com a função antiga).
create unique index if not exists revendedores_email_ci_idx
  on public.revendedores (lower(email)) where email is not null;

notify pgrst, 'reload schema';