-- =====================================================================
-- SMART BUSINESS VISION AI — MÓDULOS ADMINISTRATIVOS (FASE 1)
-- Migración: 20261128120000_vision_administracion.sql
-- =====================================================================
-- Decisión del propietario (28 nov 2026): la Fase 1 entrega la aplicación
-- administrativa completa; las cámaras pasan a la Fase 2.
--
--   1. Rol nuevo `staff` (Empleado): ve todo lo que ve «Solo lectura» y
--      además registra servicios y clientes. Solo edita/borra los servicios
--      que él mismo capturó. No cambia configuración.
--   2. Puestos (`positions`) del establecimiento.
--   3. Empleados: puesto, teléfono, % de comisión, fecha de ingreso, cuenta
--      de acceso vinculada y notas.
--   4. Horario semanal por empleado (`employee_hours`).
--   5. Clientes (`clients`), compartidos por los negocios del establecimiento.
--   6. Servicios realizados: cliente, propina y forma de pago. El tipo de
--      servicio y el empleado ya no se pueden borrar si tienen historial
--      (antes se perdía el dato con ON DELETE SET NULL); se desactivan.
--   7. Integridad: las referencias de un servicio deben ser del mismo
--      negocio / establecimiento.
-- Idempotente. No inserta datos: catálogos, empleados y clientes los
-- captura el propietario.
-- =====================================================================

-- ---------------------------------------------------------------- 1. rol staff
alter table vision.members drop constraint if exists members_role_check;
alter table vision.members add constraint members_role_check
  check (role in ('owner', 'admin', 'staff', 'viewer'));

-- Puede operar el día a día (registrar servicios y clientes).
create or replace function vision.can_operate(p_site uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(vision.member_role(p_site) in ('owner', 'admin', 'staff'), false)
$$;

create or replace function vision.add_member_by_email(
  p_site uuid,
  p_email text,
  p_role text,
  p_display_name text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if not vision.is_owner(p_site) then
    raise exception 'Solo el propietario puede administrar usuarios.' using errcode = '42501';
  end if;
  if p_role not in ('owner', 'admin', 'staff', 'viewer') then
    raise exception 'Rol no válido.' using errcode = '22023';
  end if;
  select u.id into v_user
  from auth.users u
  where lower(u.email) = lower(btrim(p_email))
  limit 1;
  if v_user is null then
    raise exception 'No existe una cuenta con ese correo. Usa «Crear cuenta» para darla de alta.'
      using errcode = 'P0002';
  end if;
  insert into vision.members (site_id, user_id, role, display_name, active)
  values (p_site, v_user, p_role, nullif(btrim(coalesce(p_display_name, '')), ''), true)
  on conflict (site_id, user_id) do update
    set role = excluded.role,
        display_name = coalesce(excluded.display_name, vision.members.display_name),
        active = true;
  return v_user;
end;
$$;

-- ---------------------------------------------------------------- 2. puestos
create table if not exists vision.positions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references vision.sites(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, name)
);

drop trigger if exists trg_positions_updated_at on vision.positions;
create trigger trg_positions_updated_at before update on vision.positions
  for each row execute function vision.set_updated_at();

-- ---------------------------------------------------------------- 3. empleados
alter table vision.employees
  add column if not exists position_id uuid references vision.positions(id) on delete set null,
  add column if not exists phone text check (phone is null or phone ~ '^[0-9+() -]{7,20}$'),
  add column if not exists commission_percent numeric(5,2) check (commission_percent is null or commission_percent between 0 and 100),
  add column if not exists hired_on date,
  add column if not exists user_id uuid references auth.users(id) on delete set null,
  add column if not exists notes text check (notes is null or char_length(notes) <= 500),
  add column if not exists sort_order integer not null default 0;

create index if not exists employees_position_idx on vision.employees(position_id);
create unique index if not exists employees_site_user_uidx on vision.employees(site_id, user_id) where user_id is not null;
create unique index if not exists employees_site_name_uidx on vision.employees(site_id, lower(btrim(display_name)));

-- Las referencias de un empleado deben ser de su establecimiento.
create or replace function vision.enforce_employee_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.business_id is not null and not exists (
    select 1 from vision.businesses b where b.id = new.business_id and b.site_id = new.site_id
  ) then
    raise exception 'El negocio no pertenece a este establecimiento.' using errcode = '23514';
  end if;
  if new.position_id is not null and not exists (
    select 1 from vision.positions p where p.id = new.position_id and p.site_id = new.site_id
  ) then
    raise exception 'El puesto no pertenece a este establecimiento.' using errcode = '23514';
  end if;
  if new.user_id is not null and not exists (
    select 1 from vision.members m where m.user_id = new.user_id and m.site_id = new.site_id
  ) then
    raise exception 'La cuenta vinculada no es usuaria de este establecimiento.' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_employees_refs on vision.employees;
create trigger trg_employees_refs before insert or update on vision.employees
  for each row execute function vision.enforce_employee_refs();

create or replace function vision.employee_site(p_employee uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select e.site_id from vision.employees e where e.id = p_employee
$$;

-- ---------------------------------------------------------------- 4. horario por empleado
-- weekday: 0 = domingo … 6 = sábado. Sin fila = día sin registrar.
create table if not exists vision.employee_hours (
  employee_id uuid not null references vision.employees(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  is_off boolean not null default false,
  starts_at time,
  ends_at time,
  updated_at timestamptz not null default now(),
  primary key (employee_id, weekday),
  constraint employee_hours_consistency check (
    (is_off and starts_at is null and ends_at is null)
    or (not is_off and starts_at is not null and ends_at is not null and starts_at < ends_at)
  )
);

drop trigger if exists trg_employee_hours_updated_at on vision.employee_hours;
create trigger trg_employee_hours_updated_at before update on vision.employee_hours
  for each row execute function vision.set_updated_at();

-- ---------------------------------------------------------------- 5. clientes
create table if not exists vision.clients (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references vision.sites(id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 80),
  phone text check (phone is null or phone ~ '^[0-9+() -]{7,20}$'),
  email text check (email is null or (char_length(email) <= 120 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  notes text check (notes is null or char_length(notes) <= 500),
  active boolean not null default true,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clients_site_name_idx on vision.clients(site_id, lower(full_name));
create index if not exists clients_created_by_idx on vision.clients(created_by);
-- Teléfono único por establecimiento (evita duplicar al mismo cliente).
create unique index if not exists clients_site_phone_uidx
  on vision.clients(site_id, regexp_replace(phone, '[^0-9]', '', 'g')) where phone is not null;

drop trigger if exists trg_clients_updated_at on vision.clients;
create trigger trg_clients_updated_at before update on vision.clients
  for each row execute function vision.set_updated_at();

-- ---------------------------------------------------------------- 6. servicios realizados
alter table vision.service_logs
  add column if not exists client_id uuid references vision.clients(id) on delete set null,
  add column if not exists tip_cents integer not null default 0 check (tip_cents >= 0),
  add column if not exists payment_method text check (payment_method is null or payment_method in ('efectivo', 'tarjeta', 'transferencia', 'otro'));

create index if not exists service_logs_client_idx on vision.service_logs(client_id);

-- Conservar el historial: no se borra un tipo de servicio ni un empleado con
-- servicios registrados (la app ofrece desactivarlos).
alter table vision.service_logs drop constraint if exists service_logs_service_type_id_fkey;
alter table vision.service_logs add constraint service_logs_service_type_id_fkey
  foreign key (service_type_id) references vision.service_types(id) on delete restrict;
alter table vision.service_logs drop constraint if exists service_logs_employee_id_fkey;
alter table vision.service_logs add constraint service_logs_employee_id_fkey
  foreign key (employee_id) references vision.employees(id) on delete restrict;

create or replace function vision.enforce_service_log_refs()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_site uuid;
begin
  select b.site_id into v_site from vision.businesses b where b.id = new.business_id;
  if new.service_type_id is not null and not exists (
    select 1 from vision.service_types t where t.id = new.service_type_id and t.business_id = new.business_id
  ) then
    raise exception 'El servicio elegido no pertenece a este negocio.' using errcode = '23514';
  end if;
  if new.employee_id is not null and not exists (
    select 1 from vision.employees e where e.id = new.employee_id and e.site_id = v_site
  ) then
    raise exception 'El empleado no pertenece a este establecimiento.' using errcode = '23514';
  end if;
  if new.client_id is not null and not exists (
    select 1 from vision.clients c where c.id = new.client_id and c.site_id = v_site
  ) then
    raise exception 'El cliente no pertenece a este establecimiento.' using errcode = '23514';
  end if;
  if new.station_id is not null and not exists (
    select 1 from vision.stations s where s.id = new.station_id and s.business_id = new.business_id
  ) then
    raise exception 'La estación no pertenece a este negocio.' using errcode = '23514';
  end if;
  -- Quien captura no puede atribuir el registro a otra cuenta.
  if tg_op = 'INSERT' and auth.uid() is not null then
    new.created_by := auth.uid();
  elsif tg_op = 'UPDATE' then
    new.created_by := old.created_by;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_service_logs_refs on vision.service_logs;
create trigger trg_service_logs_refs before insert or update on vision.service_logs
  for each row execute function vision.enforce_service_log_refs();

-- ---------------------------------------------------------------- 7. RLS
alter table vision.positions enable row level security;
alter table vision.employee_hours enable row level security;
alter table vision.clients enable row level security;

-- Puestos: lectura miembros; escritura owner/admin.
drop policy if exists positions_select on vision.positions;
create policy positions_select on vision.positions for select to authenticated
  using (vision.is_member(site_id));
drop policy if exists positions_insert on vision.positions;
create policy positions_insert on vision.positions for insert to authenticated
  with check (vision.can_manage(site_id));
drop policy if exists positions_update on vision.positions;
create policy positions_update on vision.positions for update to authenticated
  using (vision.can_manage(site_id)) with check (vision.can_manage(site_id));
drop policy if exists positions_delete on vision.positions;
create policy positions_delete on vision.positions for delete to authenticated
  using (vision.can_manage(site_id));

-- Horario de empleados: lectura miembros; escritura owner/admin.
drop policy if exists employee_hours_select on vision.employee_hours;
create policy employee_hours_select on vision.employee_hours for select to authenticated
  using (vision.is_member(vision.employee_site(employee_id)));
drop policy if exists employee_hours_insert on vision.employee_hours;
create policy employee_hours_insert on vision.employee_hours for insert to authenticated
  with check (vision.can_manage(vision.employee_site(employee_id)));
drop policy if exists employee_hours_update on vision.employee_hours;
create policy employee_hours_update on vision.employee_hours for update to authenticated
  using (vision.can_manage(vision.employee_site(employee_id)))
  with check (vision.can_manage(vision.employee_site(employee_id)));
drop policy if exists employee_hours_delete on vision.employee_hours;
create policy employee_hours_delete on vision.employee_hours for delete to authenticated
  using (vision.can_manage(vision.employee_site(employee_id)));

-- Clientes: lectura miembros; alta y edición owner/admin/staff; borrado owner/admin.
drop policy if exists clients_select on vision.clients;
create policy clients_select on vision.clients for select to authenticated
  using (vision.is_member(site_id));
drop policy if exists clients_insert on vision.clients;
create policy clients_insert on vision.clients for insert to authenticated
  with check (vision.can_operate(site_id));
drop policy if exists clients_update on vision.clients;
create policy clients_update on vision.clients for update to authenticated
  using (vision.can_operate(site_id)) with check (vision.can_operate(site_id));
drop policy if exists clients_delete on vision.clients;
create policy clients_delete on vision.clients for delete to authenticated
  using (vision.can_manage(site_id));

-- Servicios realizados: alta owner/admin/staff; edición y borrado owner/admin
-- o quien lo capturó.
drop policy if exists service_logs_insert on vision.service_logs;
create policy service_logs_insert on vision.service_logs for insert to authenticated
  with check (vision.can_operate(vision.business_site(business_id)));
drop policy if exists service_logs_update on vision.service_logs;
create policy service_logs_update on vision.service_logs for update to authenticated
  using (
    vision.can_manage(vision.business_site(business_id))
    or (vision.can_operate(vision.business_site(business_id)) and created_by = (select auth.uid()))
  )
  with check (
    vision.can_manage(vision.business_site(business_id))
    or (vision.can_operate(vision.business_site(business_id)) and created_by = (select auth.uid()))
  );
drop policy if exists service_logs_delete on vision.service_logs;
create policy service_logs_delete on vision.service_logs for delete to authenticated
  using (
    vision.can_manage(vision.business_site(business_id))
    or (vision.can_operate(vision.business_site(business_id)) and created_by = (select auth.uid()))
  );

-- ---------------------------------------------------------------- 8. permisos
revoke all on vision.positions, vision.employee_hours, vision.clients from public, anon;
grant select, insert, update, delete on vision.positions, vision.employee_hours, vision.clients to authenticated;
grant all on vision.positions, vision.employee_hours, vision.clients to service_role;

revoke all on function vision.can_operate(uuid), vision.employee_site(uuid) from public, anon;
grant execute on function vision.can_operate(uuid), vision.employee_site(uuid) to authenticated, service_role;
revoke all on function vision.enforce_employee_refs(), vision.enforce_service_log_refs() from public, anon, authenticated;

notify pgrst, 'reload schema';
