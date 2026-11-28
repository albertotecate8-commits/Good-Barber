"use client";

import { useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync } from "@/lib/hooks/useAsync";
import { createServiceType, deleteServiceType, fetchServiceTypes, updateServiceType } from "@/lib/data/queries";
import { firstIssue, serviceTypeSchema } from "@/lib/domain/validation";
import { centsToInput, formatMoney, parseMoneyToCents } from "@/lib/domain/money";
import { friendlyError } from "@/lib/domain/errors";
import type { ServiceType } from "@/lib/domain/types";
import { BackToSettings, ReadOnlyNotice } from "@/components/settings/common";
import { BusinessMark } from "@/components/layout/BusinessMark";
import { ConfirmSheet, Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { Badge, Button, EmptyState, ErrorBlock, Field, FormError, LoadingBlock, PageHeader, Section, Select, TextInput, Toggle } from "@/components/ui/primitives";
import { IconPlus } from "@/components/ui/icons";

type Draft = { id: string | null; business_id: string; name: string; price: string; default_duration_minutes: string; active: boolean };

export default function CatalogoPage() {
  const { businesses, canManage } = useSite();
  const toast = useToast();
  const ids = businesses.map((b) => b.id);
  const types = useAsync(() => fetchServiceTypes(ids), [ids.join(",")]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function open(t: ServiceType | null, businessId?: string) {
    setError(null);
    setDraft(
      t
        ? { id: t.id, business_id: t.business_id, name: t.name, price: centsToInput(t.default_price_cents), default_duration_minutes: t.default_duration_minutes ? String(t.default_duration_minutes) : "", active: t.active }
        : { id: null, business_id: businessId ?? businesses[0]?.id ?? "", name: "", price: "", default_duration_minutes: "", active: true },
    );
  }

  async function save() {
    if (!draft) return;
    setError(null);
    const parsed = serviceTypeSchema.safeParse(draft);
    if (!parsed.success) return setError(firstIssue(parsed.error));
    const price = parseMoneyToCents(draft.price);
    if (Number.isNaN(price)) return setError("Precio: escribe una cantidad como 150 o 150.50 (o déjalo vacío si varía).");
    setSaving(true);
    try {
      const input = { ...parsed.data, default_price_cents: price };
      if (draft.id) await updateServiceType(draft.id, input);
      else await createServiceType(input);
      toast.success("Servicio guardado en el catálogo.");
      setDraft(null);
      await types.reload();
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
      await deleteServiceType(draft.id);
      toast.success("Servicio eliminado del catálogo.");
      setConfirmDelete(false);
      setDraft(null);
      await types.reload();
    } catch (e) {
      setConfirmDelete(false);
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <BackToSettings />
      <PageHeader title="Servicios y precios" subtitle="Catálogo de cada negocio" action={canManage ? <Button size="sm" icon={<IconPlus size={18} />} onClick={() => open(null)}>Agregar</Button> : undefined} />
      {!canManage && <ReadOnlyNotice />}
      {types.error ? (
        <ErrorBlock message={types.error} onRetry={() => void types.reload()} />
      ) : !types.data ? (
        <LoadingBlock />
      ) : (
        businesses.map((b) => {
          const list = types.data!.filter((t) => t.business_id === b.id);
          return (
            <Section key={b.id} title={b.name} action={canManage ? <Button variant="ghost" size="sm" icon={<IconPlus size={16} />} onClick={() => open(null, b.id)}>Agregar</Button> : undefined}>
              {list.length === 0 ? (
                <EmptyState title="Sin servicios en el catálogo">Agrega cada servicio con su precio y duración habituales. Al registrar, se proponen automáticamente.</EmptyState>
              ) : (
                <div className="list">
                  {list.map((t) => (
                    <div className="list-row" key={t.id}>
                      <BusinessMark name={b.name} color={b.accent_color} small />
                      <div className="list-main">
                        <strong>{t.name}</strong>
                        <small className="muted">{t.default_price_cents !== null ? formatMoney(t.default_price_cents) : "Precio variable"} · {t.default_duration_minutes ? `${t.default_duration_minutes} min` : "Duración variable"}</small>
                        {!t.active && <div className="badges"><Badge tone="neutral">Inactivo</Badge></div>}
                      </div>
                      {canManage && <Button variant="secondary" size="sm" onClick={() => open(t)}>Editar</Button>}
                    </div>
                  ))}
                </div>
              )}
            </Section>
          );
        })
      )}

      <Sheet
        open={!!draft && !confirmDelete}
        onClose={() => !saving && setDraft(null)}
        title={draft?.id ? "Editar servicio" : "Nuevo servicio"}
        footer={
          <>
            {draft?.id && <Button variant="ghost" onClick={() => setConfirmDelete(true)} disabled={saving}>Eliminar</Button>}
            <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving}>Cancelar</Button>
            <Button onClick={() => void save()} loading={saving}>Guardar</Button>
          </>
        }
      >
        {draft && (
          <div className="stack">
            <Field label="Negocio">
              {(id) => (
                <Select id={id} value={draft.business_id} disabled={!!draft.id} onChange={(e) => setDraft({ ...draft, business_id: e.target.value })}>
                  {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              )}
            </Field>
            <Field label="Nombre del servicio">{(id) => <TextInput id={id} maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}</Field>
            <div className="two-cols">
              <Field label="Precio ($)" hint="Vacío si varía.">{(id) => <TextInput id={id} inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />}</Field>
              <Field label="Duración (min)" hint="Vacío si varía.">{(id) => <TextInput id={id} inputMode="numeric" value={draft.default_duration_minutes} onChange={(e) => setDraft({ ...draft, default_duration_minutes: e.target.value })} />}</Field>
            </div>
            <Toggle label="Activo" description="Un servicio inactivo no se ofrece al registrar, pero sus ventas siguen en los reportes." checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />
            <FormError message={error} />
          </div>
        )}
      </Sheet>
      <ConfirmSheet
        open={confirmDelete}
        title="Eliminar del catálogo"
        message="Solo se puede eliminar si nunca se ha registrado. Si ya tiene ventas, desactívalo para conservar el historial."
        confirmLabel="Eliminar"
        danger
        loading={saving}
        onConfirm={() => void remove()}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
