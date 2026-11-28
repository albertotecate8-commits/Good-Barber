-- =====================================================================
-- SMART BUSINESS VISION AI — ALTA DE CUENTAS DESDE LA APP
-- Migración: 20261128130000_vision_alta_cuentas.sql
-- =====================================================================
-- Hallazgo (prueba real, 28 nov 2026): la API de administración de Supabase
-- Auth inserta el usuario SIN app_metadata y lo agrega después, así que el
-- bloqueo de registro público (vision.guard_auth_user_insert) rechazaba
-- también las cuentas que crea el propietario desde la app.
--
-- Solución: lista de altas autorizadas de UN SOLO USO y con caducidad de
-- 10 minutos. Solo la Edge Function «vision-usuarios» (clave secreta, después
-- de comprobar que quien llama es propietario) puede escribir en ella; nadie
-- desde la app ni desde el registro público. El registro público sigue
-- bloqueado. Idempotente.
-- =====================================================================

create table if not exists vision.account_provisioning (
  email text primary key check (email = lower(email) and char_length(email) <= 120),
  site_id uuid not null references vision.sites(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '10 minutes',
  created_at timestamptz not null default now()
);

alter table vision.account_provisioning enable row level security;
-- Sin políticas: authenticated/anon no ven ni escriben nada.
revoke all on vision.account_provisioning from public, anon, authenticated;
grant select, insert, update, delete on vision.account_provisioning to service_role;
create index if not exists account_provisioning_site_idx on vision.account_provisioning(site_id);
create index if not exists account_provisioning_requested_by_idx on vision.account_provisioning(requested_by);

create or replace function vision.guard_auth_user_insert()
returns trigger
language plpgsql
-- NUNCA security definer: current_user dejaría de ser supabase_auth_admin y
-- el registro público quedaría abierto (detectado y corregido el 28 nov).
security invoker
set search_path = ''
as $$
begin
  if current_user <> 'supabase_auth_admin' then
    return new;
  end if;
  if coalesce(new.raw_app_meta_data ->> 'vision_provisioned', '') = 'true' then
    return new;
  end if;
  -- Alta autorizada por el propietario: se consume (un solo uso).
  delete from vision.account_provisioning p
  where p.email = lower(new.email) and p.expires_at > now();
  if found then
    return new;
  end if;
  raise exception 'Registro público desactivado en Smart Business Vision.'
    using errcode = '42501';
end;
$$;

revoke all on function vision.guard_auth_user_insert() from public, anon, authenticated;

-- El guardián corre como supabase_auth_admin: solo puede leer y consumir altas.
grant usage on schema vision to supabase_auth_admin;
grant select, delete on vision.account_provisioning to supabase_auth_admin;
drop policy if exists account_provisioning_auth_admin on vision.account_provisioning;
create policy account_provisioning_auth_admin on vision.account_provisioning
  for all to supabase_auth_admin using (true) with check (false);

notify pgrst, 'reload schema';
