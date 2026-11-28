"use client";

import { useEffect, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { createClientRecord, searchClients } from "@/lib/data/queries";
import { clientSchema, firstIssue } from "@/lib/domain/validation";
import { friendlyError } from "@/lib/domain/errors";
import type { Client } from "@/lib/domain/types";
import { Button, Field, Notice, TextInput } from "../ui/primitives";

/**
 * Elegir un cliente existente (búsqueda por nombre o teléfono), darlo de alta
 * en el momento, o dejar el servicio sin cliente registrado.
 */
export function ClientPicker({ value, onChange }: { value: Client | null; onChange: (c: Client | null) => void }) {
  const { membership, canOperate } = useSite();
  const [text, setText] = useState("");
  const [results, setResults] = useState<Client[]>([]);
  const [searching, setSearching] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (value || text.trim().length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const r = await searchClients(membership.site_id, text, 8);
        if (!cancelled) setResults(r.filter((c) => c.active));
      } catch (e) {
        if (!cancelled) setError(friendlyError(e));
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [text, value, membership.site_id]);

  async function quickCreate() {
    setError(null);
    const parsed = clientSchema.safeParse({ full_name: text, phone: newPhone, email: "", notes: "", active: true });
    if (!parsed.success) return setError(firstIssue(parsed.error));
    setSaving(true);
    try {
      const c = await createClientRecord(membership.site_id, parsed.data);
      onChange(c);
      setCreating(false);
      setText("");
      setNewPhone("");
    } catch (e) {
      const msg = friendlyError(e);
      setError(/teléfono/.test(msg) ? "Ya existe un cliente con ese teléfono. Búscalo por su teléfono." : msg);
    } finally {
      setSaving(false);
    }
  }

  if (value) {
    return (
      <div className="field">
        <span className="field-label">Cliente</span>
        <div className="picker-selected">
          <div>
            <strong>{value.full_name}</strong>
            {value.phone && <small className="muted"> · {value.phone}</small>}
          </div>
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>Cambiar</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <Field label="Cliente (opcional)" hint="Busca por nombre o teléfono. Déjalo vacío si el cliente no quiere registrarse.">
        {(id) => <TextInput id={id} value={text} autoComplete="off" placeholder="Nombre o teléfono" onChange={(e) => { setText(e.target.value); setCreating(false); }} />}
      </Field>
      {searching && <small className="muted">Buscando…</small>}
      {results.length > 0 && (
        <div className="picker-results" role="listbox" aria-label="Clientes encontrados">
          {results.map((c) => (
            <button type="button" key={c.id} className="picker-item" onClick={() => onChange(c)}>
              <strong>{c.full_name}</strong>
              {c.phone && <small className="muted"> · {c.phone}</small>}
            </button>
          ))}
        </div>
      )}
      {canOperate && text.trim().length >= 2 && !searching && !creating && (
        <Button variant="secondary" size="sm" onClick={() => setCreating(true)}>Registrar «{text.trim()}» como cliente nuevo</Button>
      )}
      {creating && (
        <div className="stack" style={{ gap: 8 }}>
          <Field label="Teléfono del cliente nuevo (opcional)">
            {(id) => <TextInput id={id} inputMode="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />}
          </Field>
          <Button size="sm" onClick={() => void quickCreate()} loading={saving}>Guardar cliente</Button>
        </div>
      )}
      {error && <Notice tone="danger">{error}</Notice>}
    </div>
  );
}
