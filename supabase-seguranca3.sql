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

-- 2) Trigger de proteção de `is_admin` (defesa extra).
--    O UPDATE de licença direto já está bloqueado pelo REVOKE acima. Não
--    colocamos plan/features no trigger porque resgatar_chave/admin_* são
--    SECURITY DEFINER e um trigger que dependesse de role/contexto poderia
--    bloquear a redenção legítima de chave. `is_admin` não é alterado por
--    resgate; só admin/service_role mexem nele.
-- SECURITY INVOKER de propósito: current_user precisa ser o role da requisição
-- direta (authenticated/anon). Se fosse SECURITY DEFINER, current_user seria o
-- dono e a condição nunca pegaria UPDATE direto.
create or replace function public.proteger_admin()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is not null
     and current_user in ('authenticated', 'anon')
     and not public.sou_admin()
     and new.is_admin is distinct from old.is_admin then
    raise exception 'permissao negada para alterar admin';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protege_entitlement on public.profiles;
drop trigger if exists profiles_protege_admin on public.profiles;
create trigger profiles_protege_admin
before update on public.profiles
for each row execute function public.proteger_admin();

-- 3) Garante a RLS ligada (não desliga policies existentes).
alter table public.profiles enable row level security;

-- 4) Conferência: nenhuma policy deve ser de UPDATE/DELETE para authenticated.
--    (rode só a consulta e confira; não retorna segredo)
select schemaname, tablename, policyname, cmd, roles
  from pg_policies
 where schemaname = 'public' and tablename = 'profiles'
 order by policyname;
