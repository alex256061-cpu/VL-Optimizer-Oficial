-- ═══════════════════════════════════════════════════════════════════════════
-- RENOVAÇÃO / UPGRADE — corrige dois bugs do fluxo pago:
--   1. quem já era pro nunca tinha liberar_plano chamado (pagava e não recebia);
--   2. renovar antes do vencimento fazia now()+dias e ENCURTAVA a licença.
--
-- Rodar no SQL Editor. Não apaga dados.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.liberar_plano(
  email_alvo text,
  dias int default null,
  recursos text[] default array['*'],
  pcs int default 1
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  alvo uuid;
begin
  select id into alvo from auth.users where lower(email) = lower(trim(email_alvo));
  if alvo is null then
    return 'usuario nao encontrado: ' || email_alvo;
  end if;

  update public.profiles
     set plan = 'pro',
         features = recursos,
         lifetime = case when dias is null then true else coalesce(lifetime, false) end,
         max_devices = greatest(1, pcs),
         license_expires_at = case
           -- vitalício: sem prazo
           when dias is null then null
           -- já é vitalício: compra mensal não rebaixa
           when coalesce(lifetime, false) then license_expires_at
           -- renova somando a partir do maior entre agora e o vencimento atual
           else greatest(now(), coalesce(license_expires_at, now())) + (dias || ' days')::interval
         end
   where id = alvo;

  return 'plano liberado para ' || email_alvo;
end;
$$;


-- ── Painel: liberar manualmente também soma em vez de encurtar ──────────────
create or replace function public.admin_liberar(email_alvo text, dias int default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  alvo uuid;
begin
  if not public.sou_admin() then
    return jsonb_build_object('ok', false, 'erro', 'sem permissao');
  end if;

  select id into alvo from auth.users where lower(email) = lower(trim(email_alvo));
  if alvo is null then
    return jsonb_build_object('ok', false, 'erro', 'usuario nao encontrado');
  end if;

  update public.profiles
     set plan = 'pro',
         features = array['*']::text[],
         lifetime = case when dias is null then true else coalesce(lifetime, false) end,
         license_expires_at = case
           when dias is null then null
           when coalesce(lifetime, false) then license_expires_at
           else greatest(now(), coalesce(license_expires_at, now())) + (dias || ' days')::interval
         end
   where id = alvo;

  return jsonb_build_object('ok', true, 'email', email_alvo,
                            'tipo', case when dias is null then 'vitalicio' else dias || ' dias' end);
end;
$$;

notify pgrst, 'reload schema';
