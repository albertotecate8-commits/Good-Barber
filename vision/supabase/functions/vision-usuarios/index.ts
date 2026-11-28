// =====================================================================
// SMART BUSINESS VISION AI — Edge Function «vision-usuarios»
// ---------------------------------------------------------------------
// Permite al PROPIETARIO, desde la app:
//   * create_user  → crear una cuenta (correo + contraseña temporal) y darle
//                    acceso al establecimiento con un rol.
//   * set_password → poner una contraseña temporal nueva a un usuario del
//                    establecimiento (p. ej. si la olvidó).
//
// Seguridad:
//   * La clave secreta solo existe aquí (variable por defecto de Supabase
//     Edge Functions); nunca llega al navegador.
//   * Cada llamada exige la sesión del usuario (JWT de Supabase Auth). Se
//     valida con Auth y se comprueba con las MISMAS funciones de la base
//     (my_memberships / list_members / add_member_by_email), que solo
//     permiten al propietario.
//   * No se puede cambiar la contraseña de OTRO propietario.
//   * verify_jwt = false porque la autorización se hace en este código
//     (recomendación de Supabase con las claves publishable/secret).
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;

function keyFrom(jsonVar: string, legacyVar: string): string {
  const raw = Deno.env.get(jsonVar);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed.default) return parsed.default;
    } catch {
      /* usar la variable heredada */
    }
  }
  const legacy = Deno.env.get(legacyVar);
  if (!legacy) throw new Error(`Falta ${jsonVar}`);
  return legacy;
}

const PUBLISHABLE = keyFrom("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
const SECRET = keyFrom("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");

const ALLOWED_ORIGINS = new Set([
  "https://smart-business-vision.netlify.app",
  "http://localhost:3000",
]);

const ROLES = new Set(["owner", "admin", "staff", "viewer"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function cors(origin: string | null): Record<string, string> {
  const allow = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://smart-business-vision.netlify.app";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

function reply(origin: string | null, status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function validPassword(p: unknown): p is string {
  return typeof p === "string" && p.length >= 10 && p.length <= 72;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return reply(origin, 405, { error: "Método no permitido." });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || token.startsWith("sb_")) return reply(origin, 401, { error: "Inicia sesión para continuar." });

  // Cliente con la sesión del usuario: respeta RLS y las funciones de la base.
  const asUser = createClient(SUPABASE_URL, PUBLISHABLE, {
    db: { schema: "vision" },
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: who, error: whoErr } = await asUser.auth.getUser(token);
  if (whoErr || !who?.user) return reply(origin, 401, { error: "Tu sesión expiró. Vuelve a iniciar sesión." });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply(origin, 400, { error: "Solicitud no válida." });
  }
  const action = body.action;
  const siteId = body.site_id;
  if (typeof siteId !== "string" || !UUID.test(siteId)) return reply(origin, 400, { error: "Establecimiento no válido." });

  const { data: memberships, error: mErr } = await asUser.rpc("my_memberships");
  if (mErr) return reply(origin, 500, { error: "No se pudo comprobar tu acceso." });
  const mine = (memberships as Array<{ site_id: string; role: string }>).find((m) => m.site_id === siteId);
  if (!mine || mine.role !== "owner") return reply(origin, 403, { error: "Solo el propietario puede administrar cuentas." });

  const admin = createClient(SUPABASE_URL, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });

  if (action === "create_user") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = body.role;
    const displayName = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 60) : "";
    if (!EMAIL.test(email) || email.length > 120) return reply(origin, 400, { error: "Escribe un correo válido." });
    if (typeof role !== "string" || !ROLES.has(role)) return reply(origin, 400, { error: "Rol no válido." });
    if (!validPassword(body.password)) return reply(origin, 400, { error: "La contraseña temporal debe tener entre 10 y 72 caracteres." });

    // Autoriza esta única alta (el guardián de registro la consume al crear la cuenta).
    const adminDb = createClient(SUPABASE_URL, SECRET, { db: { schema: "vision" }, auth: { persistSession: false, autoRefreshToken: false } });
    const { error: pErr } = await adminDb
      .from("account_provisioning")
      .upsert({ email, site_id: siteId, requested_by: who.user.id, expires_at: new Date(Date.now() + 10 * 60_000).toISOString() });
    if (pErr) return reply(origin, 500, { error: `No se pudo autorizar el alta: ${pErr.message}` });

    const { data: created, error: cErr } = await admin.auth.admin.createUser({
      email,
      password: body.password,
      email_confirm: true,
      app_metadata: { vision_provisioned: true },
      user_metadata: displayName ? { display_name: displayName } : {},
    });
    if (cErr || !created?.user) {
      await adminDb.from("account_provisioning").delete().eq("email", email);
      const exists = /already|registered|exists/i.test(cErr?.message ?? "");
      return reply(origin, exists ? 409 : 400, {
        error: exists
          ? "Ya existe una cuenta con ese correo. Usa «Dar acceso a una cuenta existente»."
          : `No se pudo crear la cuenta: ${cErr?.message ?? "error desconocido"}`,
      });
    }
    const { error: aErr } = await asUser.rpc("add_member_by_email", {
      p_site: siteId,
      p_email: email,
      p_role: role,
      p_display_name: displayName || null,
    });
    if (aErr) {
      await admin.auth.admin.deleteUser(created.user.id);
      return reply(origin, 400, { error: `No se pudo dar acceso: ${aErr.message}` });
    }
    return reply(origin, 200, { ok: true, user_id: created.user.id });
  }

  if (action === "set_password") {
    const userId = body.user_id;
    if (typeof userId !== "string" || !UUID.test(userId)) return reply(origin, 400, { error: "Usuario no válido." });
    if (!validPassword(body.password)) return reply(origin, 400, { error: "La contraseña temporal debe tener entre 10 y 72 caracteres." });
    const { data: members, error: lErr } = await asUser.rpc("list_members", { p_site: siteId });
    if (lErr) return reply(origin, 500, { error: "No se pudo leer la lista de usuarios." });
    const target = (members as Array<{ user_id: string; role: string }>).find((m) => m.user_id === userId);
    if (!target) return reply(origin, 404, { error: "Ese usuario no pertenece a este establecimiento." });
    if (target.role === "owner" && userId !== who.user.id) {
      return reply(origin, 403, { error: "No se puede cambiar la contraseña de otro propietario." });
    }
    const { error: uErr } = await admin.auth.admin.updateUserById(userId, { password: body.password });
    if (uErr) return reply(origin, 400, { error: `No se pudo cambiar la contraseña: ${uErr.message}` });
    return reply(origin, 200, { ok: true });
  }

  return reply(origin, 400, { error: "Acción no válida." });
});
