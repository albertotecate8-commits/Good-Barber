"use client";

import { useEffect, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { createServiceLog, deleteServiceLog, fetchClient, updateServiceLog } from "@/lib/data/queries";
import type { Catalog } from "@/lib/hooks/useCatalog";
import { employeesFor } from "@/lib/hooks/useCatalog";
import { centsToInput, parseMoneyToCents } from "@/lib/domain/money";
import { fromLocalInput, toLocalInput } from "@/lib/domain/period";
import { friendlyError } from "@/lib/domain/errors";
import type { Client, PaymentMethod, ServiceLog } from "@/lib/domain/types";
import { PAYMENT_LABELS } from "@/lib/domain/types";
import { ConfirmSheet, Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";
import { Button, Field, FormError, Segmented, Select, TextArea, TextInput } from "../ui/primitives";
import { ClientPicker } from "./ClientPicker";

type Draft = {
  id: string | null;
  business_id: string;
  service_type_id: string;
  employee_id: string;
  station_id: string;
  client: Client | null;
  started_at: string; // datetime-local
  duration: string; // minutos
  price: string;
  tip: string;
  payment_method: PaymentMethod | "";
  notes: string;
};

export type ServiceLogSheetProps = {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  catalog: Catalog;
  /** Servicio a editar; si no hay, es un registro nuevo. */
  log?: ServiceLog | null;
  defaultBusinessId?: string;
  defaultClient?: Client | null;
  defaultEmployeeId?: string;
};

export function ServiceLogSheet({ open, onClose, onSaved, catalog, log, defaultBusinessId, defaultClient, defaultEmployeeId }: ServiceLogSheetProps) {
  const { membership, activeBusinesses, businesses } = useSite();
  const tz = membership.timezone;
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (log) {
      const base: Draft = {
        id: log.id,
        business_id: log.business_id,
        service_type_id: log.service_type_id ?? "",
        employee_id: log.employee_id ?? "",
        station_id: log.station_id ?? "",
        client: null,
        started_at: toLocalInput(new Date(log.started_at), tz),
        duration: log.duration_seconds ? String(Math.round(log.duration_seconds / 60)) : "",
        price: centsToInput(log.price_cents),
        tip: log.tip_cents ? centsToInput(log.tip_cents) : "",
        payment_method: log.payment_method ?? "",
        notes: log.notes ?? "",
      };
      setDraft(base);
      if (log.client_id) {
        void fetchClient(log.client_id).then((c) => setDraft((d) => (d && d.id === log.id ? { ...d, client: c } : d))).catch(() => undefined);
      }
    } else {
      const businessId = defaultBusinessId ?? activeBusinesses[0]?.id ?? "";
      setDraft({
        id: null,
        business_id: businessId,
        service_type_id: "",
        employee_id: defaultEmployeeId ?? "",
        station_id: "",
        client: defaultClient ?? null,
        started_at: toLocalInput(new Date(), tz),
        duration: "",
        price: "",
        tip: "",
        payment_method: "efectivo",
        notes: "",
      });
    }
  }, [open, log, defaultBusinessId, defaultClient, defaultEmployeeId, activeBusinesses, tz]);

  if (!draft) return null;

  const types = catalog.serviceTypes.filter((t) => t.business_id === draft.business_id && (t.active || t.id === draft.service_type_id));
  const staff = employeesFor(catalog.employees, draft.business_id, draft.employee_id || null);
  const stations = (catalog.stations ?? []).filter((s) => s.business_id === draft.business_id && (s.active || s.id === draft.station_id));
  const bizOptions = (log ? businesses : activeBusinesses).map((b) => ({ value: b.id, label: b.name }));

  function pickType(id: string) {
    const t = catalog.serviceTypes.find((x) => x.id === id);
    setDraft((d) =>
      d && {
        ...d,
        service_type_id: id,
        price: t && t.default_price_cents !== null ? centsToInput(t.default_price_cents) : d.price,
        duration: t && t.default_duration_minutes ? String(t.default_duration_minutes) : d.duration,
      },
    );
  }

  async function save() {
    if (!draft) return;
    setError(null);
    const start = fromLocalInput(draft.started_at, tz);
    if (!start) return setError("Escribe la fecha y hora del servicio.");
    if (start.getTime() > Date.now() + 5 * 60_000) return setError("La hora del servicio no puede estar en el futuro.");
    let ended: string | null = null;
    if (draft.duration.trim() !== "") {
      if (!/^\d+$/.test(draft.duration.trim()) || Number(draft.duration) < 1 || Number(draft.duration) > 600) {
        return setError("Duración: minutos enteros entre 1 y 600.");
      }
      ended = new Date(start.getTime() + Number(draft.duration) * 60_000).toISOString();
    }
    const price = parseMoneyToCents(draft.price);
    if (price === null || Number.isNaN(price)) return setError("Precio cobrado: escribe una cantidad (por ejemplo 150 o 150.50). Usa 0 si fue cortesía.");
    const tip = parseMoneyToCents(draft.tip);
    if (Number.isNaN(tip)) return setError("Propina: escribe una cantidad válida o déjala vacía.");
    if (!draft.service_type_id && !draft.notes.trim()) return setError("Elige el servicio del catálogo o describe el servicio en las notas.");
    if (draft.notes.length > 500) return setError("Notas: máximo 500 caracteres.");
    const input = {
      business_id: draft.business_id,
      service_type_id: draft.service_type_id || null,
      employee_id: draft.employee_id || null,
      client_id: draft.client?.id ?? null,
      station_id: draft.station_id || null,
      started_at: start.toISOString(),
      ended_at: ended,
      price_cents: price,
      tip_cents: tip ?? 0,
      payment_method: draft.payment_method || null,
      notes: draft.notes.trim() || null,
    };
    setSaving(true);
    try {
      if (draft.id) await updateServiceLog(draft.id, input);
      else await createServiceLog(input);
      toast.success(draft.id ? "Servicio actualizado." : "Servicio registrado.");
      onSaved();
      onClose();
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
      await deleteServiceLog(draft.id);
      toast.success("Servicio eliminado.");
      setConfirmDelete(false);
      onSaved();
      onClose();
    } catch (e) {
      setConfirmDelete(false);
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Sheet
        open={open && !confirmDelete}
        onClose={() => !saving && onClose()}
        title={draft.id ? "Editar servicio" : "Registrar servicio"}
        footer={
          <>
            {draft.id && <Button variant="ghost" onClick={() => setConfirmDelete(true)} disabled={saving}>Eliminar</Button>}
            <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
            <Button onClick={() => void save()} loading={saving}>Guardar</Button>
          </>
        }
      >
        <div className="stack">
          {bizOptions.length > 1 && (
            <Field label="Negocio">
              {() => (
                <Segmented
                  label="Negocio"
                  value={draft.business_id}
                  options={bizOptions}
                  onChange={(v) => setDraft({ ...draft, business_id: v, service_type_id: "", station_id: "", employee_id: staff.some((e) => e.id === draft.employee_id && (e.business_id === null || e.business_id === v)) ? draft.employee_id : "" })}
                />
              )}
            </Field>
          )}
          <Field label="Servicio" hint={types.length === 0 ? "Este negocio aún no tiene catálogo: agrégalo en Ajustes → Servicios y precios, o describe el servicio en las notas." : undefined}>
            {(id) => (
              <Select id={id} value={draft.service_type_id} onChange={(e) => pickType(e.target.value)}>
                <option value="">— Sin catálogo (describir en notas) —</option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}{t.active ? "" : " (inactivo)"}</option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Atendió" hint={staff.length === 0 ? "No hay empleados activos para este negocio (Ajustes → Empleados)." : undefined}>
            {(id) => (
              <Select id={id} value={draft.employee_id} onChange={(e) => setDraft({ ...draft, employee_id: e.target.value })}>
                <option value="">— Sin asignar —</option>
                {staff.map((e) => (
                  <option key={e.id} value={e.id}>{e.display_name}{e.active ? "" : " (inactivo)"}</option>
                ))}
              </Select>
            )}
          </Field>
          {stations.length > 0 && (
            <Field label="Estación" hint="Para el uso por estación en Análisis.">
              {(id) => (
                <Select id={id} value={draft.station_id} onChange={(e) => setDraft({ ...draft, station_id: e.target.value })}>
                  <option value="">— Sin estación —</option>
                  {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              )}
            </Field>
          )}
          <ClientPicker value={draft.client} onChange={(c) => setDraft((d) => d && { ...d, client: c })} />
          <div className="two-cols">
            <Field label="Fecha y hora">
              {(id) => <TextInput id={id} type="datetime-local" value={draft.started_at} onChange={(e) => setDraft({ ...draft, started_at: e.target.value })} />}
            </Field>
            <Field label="Duración (min)">
              {(id) => <TextInput id={id} inputMode="numeric" placeholder="Opcional" value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: e.target.value })} />}
            </Field>
          </div>
          <div className="two-cols">
            <Field label="Precio cobrado ($)">
              {(id) => <TextInput id={id} inputMode="decimal" placeholder="0.00" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />}
            </Field>
            <Field label="Propina ($)">
              {(id) => <TextInput id={id} inputMode="decimal" placeholder="Opcional" value={draft.tip} onChange={(e) => setDraft({ ...draft, tip: e.target.value })} />}
            </Field>
          </div>
          <Field label="Forma de pago">
            {(id) => (
              <Select id={id} value={draft.payment_method} onChange={(e) => setDraft({ ...draft, payment_method: e.target.value as PaymentMethod | "" })}>
                <option value="">— Sin registrar —</option>
                {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((p) => <option key={p} value={p}>{PAYMENT_LABELS[p]}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Notas">
            {(id) => <TextArea id={id} rows={2} maxLength={500} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />}
          </Field>
          <FormError message={error} />
        </div>
      </Sheet>
      <ConfirmSheet
        open={confirmDelete}
        title="Eliminar servicio"
        message="Se borrará este registro y dejará de contar en reportes e ingresos. No se puede deshacer."
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
