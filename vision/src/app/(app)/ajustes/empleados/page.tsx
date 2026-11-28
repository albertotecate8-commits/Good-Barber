"use client";

import Link from "next/link";
import { useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync } from "@/lib/hooks/useAsync";
import { useCatalog } from "@/lib/hooks/useCatalog";
import {
  createEmployee,
  createPosition,
  deleteEmployee,
  deletePosition,
  fetchMembers,
  saveEmployeeWeek,
  updateEmployee,
  updatePosition,
} from "@/lib/data/queries";
import { draftFromRows, validateDrafts, WEEKDAY_LABELS, describeDay, WEEK_ORDER, type DayDraft } from "@/lib/domain/schedule";
import { employeeSchema, firstIssue, positionSchema } from "@/lib/domain/validation";
import { friendlyError } from "@/lib/domain/errors";
import { localDateISO } from "@/lib/domain/time";
import type { Employee, EmployeeHoursRow, Position } from "@/lib/domain/types";
import { ROLE_LABELS } from "@/lib/domain/types";
import { BackToSettings, ReadOnlyNotice } from "@/components/settings/common";
import { BusinessMark } from "@/components/layout/BusinessMark";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { Badge, Button, EmptyState, ErrorBlock, Field, FormError, LoadingBlock, Notice, PageHeader, Section, Segmented, Select, TextArea, TextInput, Toggle } from "@/components/ui/primitives";
import { IconChart, IconPlus, IconUser, IconUsers } from "@/components/ui/icons";

type Draft = {
  id: string | null;
  display_name: string;
  business_id: string;
  position_id: string;
  phone: string;
  commission_percent: string;
  hired_on: string;
  user_id: string;
  notes: string;
  active: boolean;
};

const toDraft = (e: Employee | null): Draft =>
  e
    ? {
        id: e.id,
        display_name: e.display_name,
        business_id: e.business_id ?? "",
        position_id: e.position_id ?? "",
        phone: e.phone ?? "",
        commission_percent: e.commission_percent === null ? "" : String(e.commission_percent),
        hired_on: e.hired_on ?? "",
        user_id: e.user_id ?? "",
        notes: e.notes ?? "",
        active: e.active,
      }
    : { id: null, display_name: "", business_id: "", position_id: "", phone: "", commission_percent: "", hired_on: "", user_id: "", notes: "", active: true };

const asBusinessRows = (rows: EmployeeHoursRow[]) =>
  rows.map((r) => ({ business_id: r.employee_id, weekday: r.weekday, is_closed: r.is_off, opens_at: r.starts_at, closes_at: r.ends_at }));

function ScheduleSheet({ employee, rows, onClose, onSaved }: { employee: Employee | null; rows: EmployeeHoursRow[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const toast = useToast();
  const [drafts, setDrafts] = useState<DayDraft[]>(() => draftFromRows(asBusinessRows(rows)));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const errors = validateDrafts(drafts);
  const patch = (wd: number, p: Partial<DayDraft>) => setDrafts((ds) => ds.map((d) => (d.weekday === wd ? { ...d, ...p } : d)));

  async function save() {
    if (!employee) return;
    setError(null);
    if (errors.length) return setError("Corrige los días marcados.");
    setSaving(true);
    try {
      await saveEmployeeWeek(
        employee.id,
        drafts.filter((d) => d.state !== "unset").map((d) => ({ weekday: d.weekday, is_off: d.state === "closed", starts_at: d.state === "open" ? d.opensAt : null, ends_at: d.state === "open" ? d.closesAt : null })),
        drafts.filter((d) => d.state === "unset").map((d) => d.weekday),
      );
      toast.success(`Horario de ${employee.display_name} guardado.`);
      await onSaved();
      onClose();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={!!employee}
      onClose={() => !saving && onClose()}
      title={`Horario de ${employee?.display_name ?? ""}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={() => void save()} loading={saving}>Guardar</Button>
        </>
      }
    >
      <div className="week">
        {drafts.map((d) => {
          const err = errors.find((x) => x.weekday === d.weekday)?.message;
          return (
            <div key={d.weekday} className={err ? "day day-error" : "day"}>
              <div className="day-head">
                <strong>{WEEKDAY_LABELS[d.weekday]}</strong>
                <Segmented
                  label={`Estado del ${WEEKDAY_LABELS[d.weekday]}`}
                  value={d.state}
                  onChange={(v) => patch(d.weekday, { state: v, opensAt: v === "open" ? d.opensAt || "10:00" : "", closesAt: v === "open" ? d.closesAt || "19:00" : "" })}
                  options={[{ value: "open", label: "Trabaja" }, { value: "closed", label: "Descansa" }, { value: "unset", label: "Sin definir" }]}
                />
              </div>
              {d.state === "open" && (
                <div className="day-times">
                  <label><span>Entra</span><input className="input" type="time" step={900} value={d.opensAt} onChange={(e) => patch(d.weekday, { opensAt: e.target.value })} /></label>
                  <label><span>Sale</span><input className="input" type="time" step={900} value={d.closesAt} onChange={(e) => patch(d.weekday, { closesAt: e.target.value })} /></label>
                </div>
              )}
              {err && <p className="field-msg">{err}</p>}
            </div>
          );
        })}
      </div>
      <FormError message={error} />
    </Sheet>
  );
}

export default function EmpleadosPage() {
  const { membership, businesses, canManage } = useSite();
  const toast = useToast();
  const catalog = useCatalog();
  const members = useAsync(() => (canManage ? fetchMembers(membership.site_id) : Promise.resolve([])), [membership.site_id, canManage]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [schedule, setSchedule] = useState<Employee | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [posDraft, setPosDraft] = useState<{ id: string | null; name: string; active: boolean } | null>(null);
  const [posError, setPosError] = useState<string | null>(null);

  async function save() {
    if (!draft) return;
    setError(null);
    const parsed = employeeSchema.safeParse(draft);
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setSaving(true);
    try {
      if (draft.id) await updateEmployee(draft.id, parsed.data);
      else await createEmployee(membership.site_id, parsed.data, (catalog.data?.employees.length ?? 0) + 1);
      toast.success("Empleado guardado.");
      setDraft(null);
      await catalog.reload();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!draft?.id) return;
    setSaving(true);
    try {
      await deleteEmployee(draft.id);
      toast.success("Empleado eliminado.");
      setConfirmDelete(false);
      setDraft(null);
      await catalog.reload();
    } catch (e) {
      setConfirmDelete(false);
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  async function savePosition() {
    if (!posDraft) return;
    setPosError(null);
    const parsed = positionSchema.safeParse(posDraft);
    if (!parsed.success) return setPosError(firstIssue(parsed.error));
    setSaving(true);
    try {
      if (posDraft.id) await updatePosition(posDraft.id, { name: parsed.data.name, active: posDraft.active });
      else await createPosition(membership.site_id, parsed.data.name, (catalog.data?.positions.length ?? 0) + 1);
      toast.success("Puesto guardado.");
      setPosDraft(null);
      await catalog.reload();
    } catch (e) {
      setPosError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  async function removePosition() {
    if (!posDraft?.id) return;
    setSaving(true);
    try {
      await deletePosition(posDraft.id);
      toast.success("Puesto eliminado. Los empleados que lo tenían quedan sin puesto.");
      setPosDraft(null);
      await catalog.reload();
    } catch (e) {
      setPosError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  const c = catalog.data;
  const posName = (id: string | null) => c?.positions.find((p) => p.id === id)?.name;
  const linkable = (members.data ?? []).filter((m) => m.active);

  return (
    <>
      <BackToSettings />
      <PageHeader
        title="Empleados"
        subtitle="Personal, puestos, comisiones y horarios"
        action={canManage && c ? <Button size="sm" icon={<IconPlus size={18} />} onClick={() => { setError(null); setDraft({ ...toDraft(null), hired_on: localDateISO(new Date(), membership.timezone) }); }}>Agregar</Button> : undefined}
      />
      {!canManage && <ReadOnlyNotice />}
      {catalog.error ? (
        <ErrorBlock message={catalog.error} onRetry={() => void catalog.reload()} />
      ) : !c ? (
        <LoadingBlock />
      ) : (
        <>
          <Section title="Personal">
            {c.employees.length === 0 ? (
              <EmptyState icon={<IconUsers />} title="Aún no hay empleados">Agrega a cada persona que atiende clientes para medir su productividad.</EmptyState>
            ) : (
              <div className="list">
                {c.employees.map((e) => {
                  const biz = businesses.find((b) => b.id === e.business_id);
                  const rows = c.employeeHours.filter((h) => h.employee_id === e.id);
                  const days = WEEK_ORDER.filter((wd) => rows.some((r) => r.weekday === wd && !r.is_off)).length;
                  return (
                    <div className="list-row" key={e.id}>
                      {biz ? <BusinessMark name={biz.name} color={biz.accent_color} /> : <span className="list-icon"><IconUser size={18} /></span>}
                      <div className="list-main">
                        <strong>{e.display_name}</strong>
                        <small className="muted">
                          {[posName(e.position_id) ?? "Sin puesto", biz ? biz.name : "Ambos negocios", e.commission_percent !== null ? `Comisión ${e.commission_percent} %` : null].filter(Boolean).join(" · ")}
                        </small>
                        <div className="badges">
                          {!e.active && <Badge tone="neutral">Inactivo</Badge>}
                          <Badge tone={rows.length ? "info" : "warning"}>{rows.length ? `${days} día(s) de trabajo` : "Sin horario"}</Badge>
                          {e.user_id && <Badge tone="accent">Con cuenta</Badge>}
                        </div>
                      </div>
                      <div className="row-actions">
                        <Link className="btn btn-ghost btn-sm" href={`/reportes/?e=${e.id}`} aria-label={`Reportes de ${e.display_name}`}><IconChart size={16} /></Link>
                        {canManage && <Button variant="secondary" size="sm" onClick={() => setSchedule(e)}>Horario</Button>}
                        {canManage && <Button variant="secondary" size="sm" onClick={() => { setError(null); setDraft(toDraft(e)); }}>Editar</Button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          {c.employees.some((e) => c.employeeHours.some((h) => h.employee_id === e.id)) && (
            <Section title="Horarios de la semana">
              <div className="table-scroll card table-card">
                <table className="data-table">
                  <thead><tr><th>Empleado</th>{WEEK_ORDER.map((wd) => <th key={wd}>{WEEKDAY_LABELS[wd]!.slice(0, 3)}</th>)}</tr></thead>
                  <tbody>
                    {c.employees.filter((e) => e.active).map((e) => (
                      <tr key={e.id}>
                        <td>{e.display_name}</td>
                        {WEEK_ORDER.map((wd) => {
                          const r = c.employeeHours.find((h) => h.employee_id === e.id && h.weekday === wd);
                          return <td key={wd} className="num">{!r ? "—" : r.is_off ? "Descansa" : describeDay({ business_id: e.id, weekday: wd, is_closed: false, opens_at: r.starts_at, closes_at: r.ends_at }).replace(/ (a|p)\. m\./g, "$1")}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          <Section title="Puestos" action={canManage ? <Button variant="ghost" size="sm" icon={<IconPlus size={16} />} onClick={() => { setPosError(null); setPosDraft({ id: null, name: "", active: true }); }}>Agregar</Button> : undefined}>
            {c.positions.length === 0 ? (
              <EmptyState title="Sin puestos registrados">Por ejemplo: barbero, estilista, manicurista, recepción.</EmptyState>
            ) : (
              <div className="list">
                {c.positions.map((p: Position) => (
                  <div className="list-row" key={p.id}>
                    <div className="list-main">
                      <strong>{p.name}</strong>
                      <small className="muted">{c.employees.filter((e) => e.position_id === p.id).length} empleado(s)</small>
                      {!p.active && <div className="badges"><Badge tone="neutral">Inactivo</Badge></div>}
                    </div>
                    {canManage && <Button variant="secondary" size="sm" onClick={() => { setPosError(null); setPosDraft({ id: p.id, name: p.name, active: p.active }); }}>Editar</Button>}
                  </div>
                ))}
              </div>
            )}
          </Section>
        </>
      )}

      <Sheet
        open={!!draft && !confirmDelete}
        onClose={() => !saving && setDraft(null)}
        title={draft?.id ? "Editar empleado" : "Nuevo empleado"}
        footer={
          <>
            {draft?.id && <Button variant="ghost" onClick={() => setConfirmDelete(true)} disabled={saving}>Eliminar</Button>}
            <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving}>Cancelar</Button>
            <Button onClick={() => void save()} loading={saving}>Guardar</Button>
          </>
        }
      >
        {draft && c && (
          <div className="stack">
            <Field label="Nombre">{(id) => <TextInput id={id} maxLength={60} value={draft.display_name} onChange={(e) => setDraft({ ...draft, display_name: e.target.value })} />}</Field>
            <Field label="Negocio donde trabaja">
              {(id) => (
                <Select id={id} value={draft.business_id} onChange={(e) => setDraft({ ...draft, business_id: e.target.value })}>
                  <option value="">Ambos negocios</option>
                  {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              )}
            </Field>
            <Field label="Puesto" hint={c.positions.length === 0 ? "Crea los puestos en la sección «Puestos» de esta pantalla." : undefined}>
              {(id) => (
                <Select id={id} value={draft.position_id} onChange={(e) => setDraft({ ...draft, position_id: e.target.value })}>
                  <option value="">Sin puesto</option>
                  {c.positions.filter((p) => p.active || p.id === draft.position_id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              )}
            </Field>
            <div className="two-cols">
              <Field label="Comisión (%)" hint="Sobre el precio cobrado.">{(id) => <TextInput id={id} inputMode="decimal" placeholder="Opcional" value={draft.commission_percent} onChange={(e) => setDraft({ ...draft, commission_percent: e.target.value })} />}</Field>
              <Field label="Fecha de ingreso">{(id) => <TextInput id={id} type="date" value={draft.hired_on} onChange={(e) => setDraft({ ...draft, hired_on: e.target.value })} />}</Field>
            </div>
            <Field label="Teléfono">{(id) => <TextInput id={id} inputMode="tel" placeholder="Opcional" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />}</Field>
            <Field label="Cuenta de acceso vinculada" hint="Opcional. Las cuentas se crean en Ajustes → Usuarios; el rol «Empleado» le permite registrar sus servicios.">
              {(id) => (
                <Select id={id} value={draft.user_id} onChange={(e) => setDraft({ ...draft, user_id: e.target.value })}>
                  <option value="">Sin cuenta</option>
                  {linkable.map((m) => <option key={m.user_id} value={m.user_id}>{(m.display_name || m.email) + ` · ${ROLE_LABELS[m.role]}`}</option>)}
                </Select>
              )}
            </Field>
            <Field label="Notas">{(id) => <TextArea id={id} rows={2} maxLength={500} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />}</Field>
            <Toggle label="Activo" description="Un empleado inactivo no aparece al registrar servicios; su historial se conserva." checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />
            <FormError message={error} />
          </div>
        )}
      </Sheet>

      <ConfirmSheet
        open={confirmDelete}
        title="Eliminar empleado"
        message="Solo se puede eliminar si no tiene servicios registrados. Si ya atendió clientes, desactívalo para conservar su historial."
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      />

      {schedule && c && (
        <ScheduleSheet key={schedule.id} employee={schedule} rows={c.employeeHours.filter((h) => h.employee_id === schedule.id)} onClose={() => setSchedule(null)} onSaved={() => catalog.reload()} />
      )}

      <Sheet
        open={!!posDraft}
        onClose={() => !saving && setPosDraft(null)}
        title={posDraft?.id ? "Editar puesto" : "Nuevo puesto"}
        footer={
          <>
            {posDraft?.id && <Button variant="ghost" onClick={() => void removePosition()} disabled={saving}>Eliminar</Button>}
            <Button variant="secondary" onClick={() => setPosDraft(null)} disabled={saving}>Cancelar</Button>
            <Button onClick={() => void savePosition()} loading={saving}>Guardar</Button>
          </>
        }
      >
        {posDraft && (
          <div className="stack">
            <Field label="Nombre del puesto">{(id) => <TextInput id={id} maxLength={40} value={posDraft.name} onChange={(e) => setPosDraft({ ...posDraft, name: e.target.value })} />}</Field>
            {posDraft.id && <Toggle label="Activo" checked={posDraft.active} onChange={(v) => setPosDraft({ ...posDraft, active: v })} />}
            <FormError message={posError} />
          </div>
        )}
      </Sheet>
      {canManage && <Notice tone="info">Los empleados no necesitan cuenta para aparecer en los reportes. La identidad nunca se deduce con las cámaras.</Notice>}
    </>
  );
}
