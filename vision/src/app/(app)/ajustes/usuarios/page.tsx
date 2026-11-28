"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync } from "@/lib/hooks/useAsync";
import { addMemberByEmail, createAccount, fetchMembers, setTemporaryPassword, updateMember } from "@/lib/data/queries";
import { firstIssue, memberSchema, newAccountSchema } from "@/lib/domain/validation";
import { friendlyError } from "@/lib/domain/errors";
import type { Member, Role } from "@/lib/domain/types";
import { ROLE_LABELS, ROLE_PERMISSIONS } from "@/lib/domain/types";
import { BackToSettings } from "@/components/settings/common";
import { Sheet } from "@/components/ui/Sheet";
import { useToast } from "@/components/ui/Toast";
import { Badge, Button, Card, ErrorBlock, Field, FormError, LoadingBlock, Notice, PageHeader, Section, Segmented, Select, TextInput, Toggle } from "@/components/ui/primitives";
import { IconPlus, IconUser } from "@/components/ui/icons";

const ROLES = Object.keys(ROLE_LABELS) as Role[];

type Draft =
  | { mode: "new"; how: "create" | "existing"; email: string; role: Role; display_name: string; password: string }
  | { mode: "edit"; user_id: string; email: string; role: Role; display_name: string; active: boolean };

/** Contraseña temporal aleatoria (el propietario se la comunica en persona). */
function randomPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(14);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

const PERMS: Array<[string, Record<Role, boolean>]> = [
  ["Ver dashboard, clientes y reportes", { owner: true, admin: true, staff: true, viewer: true }],
  ["Registrar servicios y clientes", { owner: true, admin: true, staff: true, viewer: false }],
  ["Corregir servicios de otros", { owner: true, admin: true, staff: false, viewer: false }],
  ["Catálogo, empleados, horarios, cámaras y estaciones", { owner: true, admin: true, staff: false, viewer: false }],
  ["Eliminar clientes", { owner: true, admin: true, staff: false, viewer: false }],
  ["Crear cuentas y cambiar roles", { owner: true, admin: false, staff: false, viewer: false }],
];

export default function UsuariosSettingsPage() {
  const auth = useAuth();
  const { membership, isOwner } = useSite();
  const toast = useToast();
  const members = useAsync(() => fetchMembers(membership.site_id), [membership.site_id]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reset, setReset] = useState<{ member: Member; password: string } | null>(null);
  const [shownPassword, setShownPassword] = useState<{ email: string; password: string } | null>(null);
  const myId = auth.status === "signed_in" ? auth.session.user.id : "";

  async function save() {
    if (!draft) return;
    setError(null);
    setSaving(true);
    try {
      if (draft.mode === "new" && draft.how === "create") {
        const parsed = newAccountSchema.safeParse(draft);
        if (!parsed.success) throw new Error(firstIssue(parsed.error));
        await createAccount(membership.site_id, parsed.data);
        setShownPassword({ email: parsed.data.email, password: parsed.data.password });
      } else {
        const parsed = memberSchema.safeParse(draft);
        if (!parsed.success) throw new Error(firstIssue(parsed.error));
        if (draft.mode === "new") {
          await addMemberByEmail(membership.site_id, parsed.data.email, parsed.data.role, parsed.data.display_name);
        } else {
          await updateMember(membership.site_id, draft.user_id, { role: parsed.data.role, display_name: parsed.data.display_name, active: draft.active });
        }
      }
      toast.success("Usuario guardado.");
      setDraft(null);
      await members.reload();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  async function doReset() {
    if (!reset) return;
    setError(null);
    if (reset.password.length < 10) return setError("La contraseña temporal debe tener al menos 10 caracteres.");
    setSaving(true);
    try {
      await setTemporaryPassword(membership.site_id, reset.member.user_id, reset.password);
      setShownPassword({ email: reset.member.email, password: reset.password });
      setReset(null);
      toast.success("Contraseña temporal guardada.");
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <BackToSettings />
      <PageHeader
        title="Usuarios y permisos"
        action={isOwner ? <Button size="sm" icon={<IconPlus size={18} />} onClick={() => { setError(null); setDraft({ mode: "new", how: "create", email: "", role: "staff", display_name: "", password: randomPassword() }); }}>Agregar</Button> : undefined}
      />
      {!isOwner && <Notice tone="info">Solo el propietario puede administrar usuarios.</Notice>}

      {shownPassword && (
        <Notice tone="success" title="Comunica estos datos en persona" action={<Button variant="secondary" size="sm" onClick={() => setShownPassword(null)}>Listo</Button>}>
          Correo: <strong className="break">{shownPassword.email}</strong><br />
          Contraseña temporal: <code>{shownPassword.password}</code><br />
          Pídele que la cambie en Ajustes → Mi cuenta al entrar. No se vuelve a mostrar.
        </Notice>
      )}

      <Section title="Con acceso">
        {members.error ? (
          <ErrorBlock message={members.error} onRetry={() => void members.reload()} />
        ) : !members.data ? (
          <LoadingBlock />
        ) : (
          <div className="list">
            {members.data.map((m) => (
              <div className="list-row" key={m.user_id}>
                <span className="list-icon"><IconUser size={18} /></span>
                <div className="list-main">
                  <strong>{m.display_name || m.email}</strong>
                  {m.display_name && <small className="muted break">{m.email}</small>}
                  <div className="badges">
                    <Badge tone="accent">{ROLE_LABELS[m.role]}</Badge>
                    {!m.active && <Badge tone="neutral">Sin acceso</Badge>}
                    {m.user_id === myId && <Badge tone="info">Tú</Badge>}
                  </div>
                </div>
                {isOwner && (
                  <div className="row-actions">
                    {m.user_id !== myId && m.role !== "owner" && (
                      <Button variant="ghost" size="sm" onClick={() => { setError(null); setReset({ member: m, password: randomPassword() }); }}>Contraseña</Button>
                    )}
                    <Button variant="secondary" size="sm" onClick={() => { setError(null); setDraft({ mode: "edit", user_id: m.user_id, email: m.email, role: m.role, display_name: m.display_name ?? "", active: m.active }); }}>Editar</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Qué puede hacer cada rol">
        <Card className="table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Permiso</th>{ROLES.map((r) => <th key={r}>{ROLE_LABELS[r]}</th>)}</tr></thead>
              <tbody>
                {PERMS.map(([label, by]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    {ROLES.map((r) => <td key={r} aria-label={by[r] ? "Sí" : "No"}>{by[r] ? "✓" : "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <p className="field-hint" style={{ marginTop: 8 }}>Las reglas las aplica la base de datos (Row Level Security); la app no puede saltárselas.</p>
      </Section>

      <Sheet
        open={!!draft}
        onClose={() => !saving && setDraft(null)}
        title={draft?.mode === "edit" ? "Editar acceso" : "Agregar usuario"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDraft(null)} disabled={saving}>Cancelar</Button>
            <Button onClick={() => void save()} loading={saving}>{draft?.mode === "new" && draft.how === "create" ? "Crear cuenta" : "Guardar"}</Button>
          </>
        }
      >
        {draft && (
          <div className="stack">
            {draft.mode === "new" && (
              <Segmented
                label="Tipo de alta"
                value={draft.how}
                onChange={(how) => setDraft({ ...draft, how })}
                options={[{ value: "create", label: "Crear cuenta nueva" }, { value: "existing", label: "Cuenta existente" }]}
              />
            )}
            <Field label="Correo">
              {(id) => <TextInput id={id} type="email" inputMode="email" autoComplete="off" value={draft.email} disabled={draft.mode === "edit"} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />}
            </Field>
            <Field label="Nombre a mostrar (opcional)">
              {(id) => <TextInput id={id} maxLength={60} value={draft.display_name} onChange={(e) => setDraft({ ...draft, display_name: e.target.value })} />}
            </Field>
            <Field label="Rol" hint={ROLE_PERMISSIONS[draft.role]}>
              {(id) => (
                <Select id={id} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value as Role })}>
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </Select>
              )}
            </Field>
            {draft.mode === "new" && draft.how === "create" && (
              <Field label="Contraseña temporal" hint="Generada al azar. Puedes cambiarla. Mínimo 10 caracteres.">
                {(id) => <TextInput id={id} autoComplete="off" spellCheck={false} value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} />}
              </Field>
            )}
            {draft.mode === "edit" && (
              <Toggle label="Acceso activo" description="Desactivar quita el acceso sin borrar la cuenta. Siempre debe quedar al menos un propietario activo." checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} />
            )}
            <FormError message={error} />
          </div>
        )}
      </Sheet>

      <Sheet
        open={!!reset}
        onClose={() => !saving && setReset(null)}
        title="Nueva contraseña temporal"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReset(null)} disabled={saving}>Cancelar</Button>
            <Button onClick={() => void doReset()} loading={saving}>Guardar contraseña</Button>
          </>
        }
      >
        {reset && (
          <div className="stack">
            <p className="confirm-text">Para <strong>{reset.member.display_name || reset.member.email}</strong>. Su contraseña anterior dejará de funcionar.</p>
            <Field label="Contraseña temporal">
              {(id) => <TextInput id={id} autoComplete="off" spellCheck={false} value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} />}
            </Field>
            <FormError message={error} />
          </div>
        )}
      </Sheet>
    </>
  );
}
