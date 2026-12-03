-- ─────────────────────────────────────────────────────────────────────────────
-- SEGURANÇA 3 — proteção da licença no banco (defesa em profundidade)
--
-- Rode este arquivo no SQL Editor do Supabase (produção) DEPOIS de conferir
-- `supabase-seguranca.sql` e `supabase-seguranca2.sql`.
--
-- Por que:
--   A RLS de profiles hoje só permite SELECT do próprio perfil. Mas uma policy
--   nova/errada ou um GRANT futuro pode abrir UPDATE para `authenticated`.
--   Este trigger fecha a coluna de licença mesmo que a RLS falhe:
--     - usuário comum NÃO altera plan/features/lifetime/license_expires_at/is_admin/max_devices;
--     - admin (sou_admin()) pode;
--     - service_role (auth.uid() null, usado por Functions/painel) pode.
--
-- Não remove o SELECT do próprio perfil (o app precisa ler nome/plano).
-- ─────────────────────────────────────────────────────────────────────────────

-- 1) Revoga escrita direta de perfis para o cliente. Funções SECURITY DEFINER
--    (resgatar_chave, admin_*, registrar_venda) rodam como owner e continuam.
revoke insert, update, delete on table public.profiles from anon, authenticated;

-- 2) Trigger de proteção das colunas de licença.
create or replace function public.proteger_entitlement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() é null em service_role (Functions/painel) e não há usuário a validar.
  -- current_user é o dono da função em resgatar_chave/admin_* (SECURITY DEFINER);
  -- esse caminho é legítimo e NÃO deve ser bloqueado. Só bloqueia escrita direta
  -- vinda do PostgREST como authenticated/anon.
  if auth.uid() is not null
     and current_user in ('authenticated', 'anon')
     and not public.sou_admin() then
    if (new.plan               is distinct from old.plan)
       or (new.features        is distinct from old.features)
       or (new.lifetime        is distinct from old.lifetime)
       or (new.license_expires_at is distinct from old.license_expires_at)
       or (new.is_admin        is distinct from old.is_admin)
       or (new.max_devices     is distinct from old.max_devices) then
      raise exception 'permissao negada para alterar licenca';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protege_entitlement on public.profiles;
create trigger profiles_protege_entitlement
before update on public.profiles
for each row execute function public.proteger_entitlement();

-- 3) Garante a RLS ligada (não desliga policies existentes).
alter table public.profiles enable row level security;

-- 4) Conferência: nenhuma policy deve ser de UPDATE/DELETE para authenticated.
--    (rode só a consulta e confira; não retorna segredo)
select schemaname, tablename, policyname, cmd, roles
  from pg_policies
 where schemaname = 'public' and tablename = 'profiles'
 order by policyname;
