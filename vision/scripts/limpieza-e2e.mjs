// Borra los registros creados por las pruebas E2E (nombres que empiezan con «E2E »).
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { db: { schema: "vision" }, auth: { persistSession: false } });
const { error } = await sb.auth.signInWithPassword({ email: process.argv[3], password: readFileSync(process.argv[2], "utf8").trim() });
if (error) throw error;
const types = (await sb.from("service_types").select("id").like("name", "E2E %")).data ?? [];
const emps = (await sb.from("employees").select("id").like("display_name", "E2E %")).data ?? [];
const clis = (await sb.from("clients").select("id").like("full_name", "E2E %")).data ?? [];
const ids = (a) => (a.length ? a.map((x) => x.id) : ["00000000-0000-0000-0000-000000000000"]);
const r = [];
r.push(await sb.from("service_logs").delete().in("service_type_id", ids(types)).select("id"));
r.push(await sb.from("service_logs").delete().in("employee_id", ids(emps)).select("id"));
r.push(await sb.from("service_logs").delete().in("client_id", ids(clis)).select("id"));
r.push(await sb.from("clients").delete().like("full_name", "E2E %").select("id"));
r.push(await sb.from("service_types").delete().like("name", "E2E %").select("id"));
r.push(await sb.from("employees").delete().like("display_name", "E2E %").select("id"));
r.push(await sb.from("positions").delete().like("name", "E2E %").select("id"));
console.log("borrados:", r.map((x) => (x.error ? `ERR ${x.error.message}` : x.data.length)).join(", "));
