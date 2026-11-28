"use client";

import { useEffect, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { createClientRecord, updateClientRecord } from "@/lib/data/queries";
import { clientSchema, firstIssue } from "@/lib/domain/validation";
import { friendlyError } from "@/lib/domain/errors";
import type { Client } from "@/lib/domain/types";
import { Sheet } from "../ui/Sheet";
import { useToast } from "../ui/Toast";
import { Button, Field, FormError, TextArea, TextInput, Toggle } from "../ui/primitives";

type Draft = { full_name: string; phone: string; email: string; notes: string; active: boolean };

export function ClientSheet({ open, client, onClose, onSaved }: { open: boolean; client: Client | null; onClose: () => void; onSaved: (c: Client | null) => void }) {
  const { membership } = useSite();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>({ full_name: "", phone: "", email: "", notes: "", active: true });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDraft(client ? { full_name: client.full_name, phone: client.phone ?? "", email: client.email ?? "", notes: client.notes ?? "", active: client.active } : { full_name: "", phone: "", email: "", notes: "", active: true });
  }, [open, client]);

  async function save() {
    setError(null);
    const parsed = clientSchema.safeParse(draft);
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setSaving(true);
    try {
      if (client) {
        await updateClientRecord(client.id, parsed.data);
        onSaved(null);
      } else {
        onSaved(await createClientRecord(membership.site_id, parsed.data));
      }
      toast.success("Cliente guardado.");
      onClose();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => !saving && onClose()}
      title={client ? "Editar cliente" : "Nuevo cliente"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={() => void save()} loading={saving}>Guardar</Button>
        </>
      }
    >
      <div className="stack">
        <Field label="Nombre completo">
          {(id) => <TextInput id={id} maxLength={80} autoComplete="off" value={draft.full_name} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} />}
        </Field>
        <Field label="Teléfono (opcional)" hint="No se puede repetir: evita registrar dos veces a la misma persona.">
          {(id) => <TextInput id={id} inputMode="tel" autoComplete="off" value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />}
        </Field>
        <Field label="Correo (opcional)">
          {(id) => <TextInput id={id} type="email" inputMode="email" autoComplete="off" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />}
        </Field>
        <Field label="Notas (preferencias, alergias…)">
          {(id) => <TextArea id={id} rows={3} maxLength={500} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />}
        </Field>
        {client && <Toggle label="Activo" description="Un cliente inactivo no aparece al registrar servicios, pero conserva su historial." checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />}
        <FormError message={error} />
      </div>
    </Sheet>
  );
}
