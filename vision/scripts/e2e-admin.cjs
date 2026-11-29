// E2E de los módulos administrativos sobre el sitio PUBLICADO + Supabase real.
// Requiere Playwright (NODE_PATH=$(npm root -g)). APP_URL cambia el sitio probado.
// Crea datos con el prefijo «E2E » y los borra por la interfaz al final;
// si se interrumpe, scripts/limpieza-e2e.mjs elimina los restos.
// Uso: node e2e-admin.js <carpeta-capturas> <archivo-contraseña> <correo> [mobile|desktop]
const { chromium, devices } = require("playwright");
const fs = require("fs");
const [OUT, PWFILE, EMAIL, MODE = "mobile"] = process.argv.slice(2);
const APP = process.env.APP_URL || "https://smart-business-vision.netlify.app";
const pw = fs.readFileSync(PWFILE, "utf8").trim();
const stamp = Date.now().toString(36).slice(-5);
const N = { tipo: `E2E Corte ${stamp}`, tipoGS: `E2E Unas ${stamp}`, emp: `E2E Empleado ${stamp}`, cli: `E2E Cliente ${stamp}`, pos: `E2E Puesto ${stamp}` };
const STAFF_EMAIL = `prueba-empleado-ui-${MODE}-sbv@example.com`;
fs.mkdirSync(OUT, { recursive: true });
const ok = (m) => console.log(`  ✔ [${MODE}] ${m}`);
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined;
  const browser = await chromium.launch({ proxy });
  const ctxOpts = MODE === "mobile" ? { ...devices["iPhone 14"] } : { viewport: { width: 1366, height: 900 } };
  const ctx = await browser.newContext({ ...ctxOpts, ignoreHTTPSErrors: true, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource.*(401|403|404|409)/.test(m.text()) && errors.push(m.text()));
  const failed = [];
  page.on("response", (r) => { if (r.url().includes("supabase.co") && r.status() >= 500) failed.push(`${r.status()} ${r.url()}`); });
  let n = 0;
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${MODE}-${String(++n).padStart(2, "0")}-${name}.png`, fullPage: true }); };
  const noOverflow = async (where) => {
    const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (o > 1) throw new Error(`${where}: desbordamiento horizontal de ${o}px`);
  };
  const sheet = () => page.locator(".sheet");
  const saveSheet = async (label = "Guardar") => { await sheet().getByRole("button", { name: label, exact: true }).click(); };
  const toast = async (text) => page.locator(".toast").filter({ hasText: text }).first().waitFor({ timeout: 20000 });
  const go = async (path, heading) => {
    await page.goto(APP + path);
    await page.locator("h1").filter({ hasText: heading }).first().waitFor({ timeout: 30000 });
    await page.locator(".loading-block").first().waitFor({ state: "detached", timeout: 30000 }).catch(() => {});
  };
  const navClick = async (label) => { await page.locator("nav.nav").getByRole("link", { name: label }).click(); };

  try {
    // Inicio de sesión
    await page.goto(APP + "/login/");
    await page.fill("input[type=email]", EMAIL);
    await page.fill("input[type=password]", pw);
    await page.click("button[type=submit]");
    await page.waitForURL("**/inicio/", { timeout: 30000 });
    await page.locator("h2").filter({ hasText: "Hoy" }).first().waitFor({ timeout: 30000 });
    await noOverflow("Inicio"); await shot("inicio");
    ok("inicio de sesión y dashboard");

    // Navegación principal
    for (const [label, h] of [["Dispositivos", "Mis Cámaras"], ["Análisis", "Análisis del"], ["Perfil", "Perfil"], ["Inicio", "Inicio"]]) {
      await navClick(label);
      await page.locator("h1").filter({ hasText: h }).first().waitFor({ timeout: 20000 });
    }
    ok("la navegación flotante abre las 4 secciones");

    // Catálogo
    await go("/ajustes/servicios/", "Servicios y precios");
    await page.getByRole("button", { name: "Agregar" }).first().click();
    await sheet().getByLabel("Nombre del servicio").fill(N.tipo);
    await sheet().getByLabel("Precio ($)").fill("150");
    await sheet().getByLabel("Duración (min)").fill("30");
    await shot("catalogo-form");
    await saveSheet();
    await toast("Servicio guardado");
    await page.getByText(N.tipo).first().waitFor();
    await noOverflow("Catálogo"); await shot("catalogo");
    ok("alta en el catálogo con precio y duración");

    // Puesto y empleado
    await go("/ajustes/empleados/", "Empleados");
    await page.locator("section").filter({ hasText: "Puestos" }).getByRole("button", { name: "Agregar" }).click();
    await sheet().getByLabel("Nombre del puesto").fill(N.pos);
    await saveSheet();
    await toast("Puesto guardado");
    await page.getByRole("button", { name: "Agregar" }).first().click();
    await sheet().getByLabel("Nombre").first().fill(N.emp);
    await sheet().getByLabel("Negocio donde trabaja").selectOption({ label: "Good Barber" });
    await sheet().getByLabel("Puesto").selectOption({ label: N.pos });
    await sheet().getByLabel("Comisión (%)").fill("40");
    await shot("empleado-form");
    await saveSheet();
    await toast("Empleado guardado");
    const row = page.locator(".list-row").filter({ hasText: N.emp });
    await row.waitFor();
    await row.getByRole("button", { name: "Horario" }).click();
    const sab = sheet().locator(".day").filter({ hasText: "Sábado" });
    await sab.getByRole("radio", { name: "Trabaja" }).click();
    await sab.locator("input[type=time]").nth(0).fill("11:00");
    await sab.locator("input[type=time]").nth(1).fill("20:00");
    await sheet().locator(".day").filter({ hasText: "Domingo" }).getByRole("radio", { name: "Descansa" }).click();
    await shot("horario-form");
    await saveSheet();
    await toast("Horario de");
    await row.getByText("1 día(s) de trabajo").waitFor();
    await noOverflow("Empleados"); await shot("empleados");
    ok("puesto, empleado con comisión y horario semanal");

    // Cliente
    await go("/clientes/", "Clientes");
    await page.getByRole("button", { name: "Nuevo" }).click();
    await sheet().getByLabel("Nombre completo").fill(N.cli);
    await sheet().getByLabel("Teléfono (opcional)").fill(`618 ${String(Date.now()).slice(-7)}`);
    await saveSheet();
    await page.waitForURL("**/clientes/detalle/**", { timeout: 20000 });
    await page.locator("h1").filter({ hasText: N.cli }).waitFor();
    ok("alta de cliente y ficha");

    // Servicio registrado desde la ficha del cliente
    await page.getByRole("button", { name: "Registrar servicio" }).click();
    await sheet().getByLabel("Servicio").selectOption({ label: N.tipo });
    await sheet().getByLabel("Atendió").selectOption({ label: N.emp });
    const price = await sheet().getByLabel("Precio cobrado ($)").inputValue();
    if (price !== "150") throw new Error(`el precio no se propuso desde el catálogo (${price})`);
    await sheet().getByLabel("Propina ($)").fill("20");
    await shot("servicio-form");
    await saveSheet();
    await toast("Servicio registrado");
    await page.locator(".list-row").filter({ hasText: N.tipo }).first().waitFor();
    await page.locator(".metric").filter({ hasText: "Visitas" }).getByText("1", { exact: true }).waitFor();
    await noOverflow("Ficha de cliente"); await shot("cliente-ficha");
    ok("registro de servicio: precio propuesto por el catálogo; historial y resumen del cliente");

    // Servicios del día
    await go("/servicios/", "Servicios");
    await page.locator(".list-row").filter({ hasText: N.tipo }).first().waitFor({ timeout: 20000 });
    await noOverflow("Servicios"); await shot("servicios");
    ok("el servicio aparece en el registro del día");

    // Búsqueda de clientes
    await go("/clientes/", "Clientes");
    await page.getByLabel("Buscar cliente").fill(stamp);
    await page.locator(".list-row").filter({ hasText: N.cli }).waitFor({ timeout: 20000 });
    ok("búsqueda de clientes");

    // Reportes del mes
    await go(`/reportes/`, "Reportes");
    await page.locator("table").filter({ hasText: N.emp }).waitFor({ timeout: 20000 });
    const empRow = page.locator("tr").filter({ hasText: N.emp });
    const txt = await empRow.innerText();
    if (!/150/.test(txt) || !/60/.test(txt)) throw new Error(`fila de productividad inesperada: ${txt}`);
    await noOverflow("Reportes"); await shot("reportes-mes");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Exportar CSV" }).click()]);
    const csv = fs.readFileSync(await dl.path(), "utf8");
    if (!csv.includes(N.tipo) || !csv.includes(N.cli)) throw new Error("el CSV no contiene el servicio de prueba");
    for (const k of ["Semana", "Día"]) { await page.getByRole("radio", { name: k }).click(); await page.waitForTimeout(800); }
    await shot("reportes-dia");
    ok("reporte mensual con productividad (ingresos 150, comisión 60), CSV y vistas día/semana");

    // Inicio con datos
    await go("/inicio/", "Inicio");
    await page.locator(".list-row").filter({ hasText: N.tipo }).first().waitFor({ timeout: 20000 });
    await shot("inicio-con-datos");
    ok("el dashboard refleja el servicio");

    // Negocio
    await go("/negocio/?n=good-barber", "Good Barber");
    await page.locator(".list-row").filter({ hasText: N.tipo }).first().waitFor({ timeout: 20000 });
    await noOverflow("Negocio"); await shot("negocio");
    ok("página del negocio con sus indicadores");

    // Usuarios y permisos (solo lectura de la pantalla; las altas reales se prueban por API)
    await go("/ajustes/usuarios/", "Usuarios y permisos");
    await page.getByText("Qué puede hacer cada rol").waitFor();
    await noOverflow("Usuarios"); await shot("usuarios");
    ok("pantalla de usuarios con tabla de permisos");

    // Pantallas de configuración existentes
    for (const [p, h] of [["/ajustes/", "Perfil"], ["/ajustes/negocios/", "Negocios"], ["/ajustes/horarios/", "Horarios"], ["/ajustes/camaras/", "Cámaras"], ["/ajustes/estaciones/", "Estaciones"], ["/seguridad/", "Seguridad"], ["/ajustes/cuenta/", "Mi cuenta"]]) {
      await go(p, h); await noOverflow(h); await shot(h.toLowerCase().replace(/\s+/g, "-"));
    }
    ok("configuración, cámaras, estaciones, seguridad y cuenta sin desbordes");


    // ---- Separación de negocios: servicio de Glamour Studio
    await go("/ajustes/servicios/", "Servicios y precios");
    await page.locator("section").filter({ has: page.locator("h2", { hasText: "Glamour Studio" }) }).getByRole("button", { name: "Agregar" }).click();
    await sheet().getByLabel("Nombre del servicio").fill(N.tipoGS);
    await sheet().getByLabel("Precio ($)").fill("250");
    await saveSheet();
    await toast("Servicio guardado");
    await go("/servicios/", "Servicios");
    await page.getByRole("button", { name: "Registrar" }).click();
    await sheet().getByRole("radio", { name: "Glamour Studio" }).click();
    await sheet().getByLabel("Servicio").selectOption({ label: N.tipoGS });
    if ((await sheet().getByLabel("Precio cobrado ($)").inputValue()) !== "250") throw new Error("precio de Glamour no propuesto");
    const gbOnly = await sheet().getByLabel("Servicio").locator("option").allInnerTexts();
    if (gbOnly.some((t) => t.includes(N.tipo))) throw new Error("el catálogo de Good Barber aparece en Glamour Studio");
    await sheet().getByLabel("Forma de pago").selectOption({ label: "Tarjeta" });
    await saveSheet();
    await toast("Servicio registrado");
    await go("/reportes/", "Reportes");
    await page.getByRole("radio", { name: "Good Barber" }).click();
    await page.getByText(`${N.tipo} (1)`).waitFor({ timeout: 20000 });
    if (await page.getByText(N.tipoGS).count()) throw new Error("Glamour Studio aparece en el reporte de Good Barber");
    await page.getByRole("radio", { name: "Glamour Studio" }).click();
    await page.getByText(`${N.tipoGS} (1)`).waitFor({ timeout: 20000 });
    if (await page.getByText(N.tipo, { exact: false }).filter({ hasNotText: N.tipoGS }).count()) throw new Error("Good Barber aparece en el reporte de Glamour Studio");
    await shot("reportes-glamour");
    await go("/negocio/?n=glamour-studio", "Glamour Studio");
    await page.locator(".list-row").filter({ hasText: N.tipoGS }).first().waitFor({ timeout: 20000 });
    if (await page.locator(".list-row").filter({ hasText: N.tipo }).filter({ hasNotText: N.tipoGS }).count()) throw new Error("Good Barber aparece en la página de Glamour Studio");
    await go("/negocio/?n=good-barber", "Good Barber");
    await page.locator(".list-row").filter({ hasText: N.tipo }).first().waitFor({ timeout: 20000 });
    if (await page.locator(".list-row").filter({ hasText: N.tipoGS }).count()) throw new Error("Glamour Studio aparece en la página de Good Barber");
    ok("Good Barber y Glamour Studio separados: catálogo, reportes y página de cada negocio");

    // ---- Editar y desactivar empleado
    await go("/ajustes/empleados/", "Empleados");
    await page.locator(".list-row").filter({ hasText: N.emp }).getByRole("button", { name: "Editar" }).click();
    await sheet().getByLabel("Comisión (%)").fill("50");
    await saveSheet();
    await toast("Empleado guardado");
    await page.locator(".list-row").filter({ hasText: N.emp }).getByText("Comisión 50 %").waitFor();
    await page.locator(".list-row").filter({ hasText: N.emp }).getByRole("button", { name: "Editar" }).click();
    await sheet().getByRole("switch", { name: "Activo" }).click();
    await saveSheet();
    await toast("Empleado guardado");
    await page.locator(".list-row").filter({ hasText: N.emp }).getByText("Inactivo").waitFor();
    await go("/servicios/", "Servicios");
    await page.getByRole("button", { name: "Registrar" }).click();
    const staffOpts = await sheet().getByLabel("Atendió").locator("option").allInnerTexts();
    if (staffOpts.some((t) => t.includes(N.emp))) throw new Error("un empleado inactivo aparece al registrar");
    await sheet().getByRole("button", { name: "Cancelar" }).click();
    await go("/reportes/", "Reportes");
    const r50 = await page.locator("tr").filter({ hasText: N.emp }).innerText();
    if (!/75/.test(r50)) throw new Error(`la comisión no se recalculó al 50 %: ${r50}`);
    ok("editar empleado (comisión 50 %), desactivarlo; ya no se ofrece al registrar y su historial sigue en reportes");

    // ---- Crear usuario Empleado desde la app y entrar con él (solo propietario)
    if (!process.env.SKIP_OWNER) {
    await go("/ajustes/usuarios/", "Usuarios y permisos");
    await page.getByRole("button", { name: "Agregar" }).click();
    await sheet().getByLabel("Correo").fill(STAFF_EMAIL);
    await sheet().getByLabel("Nombre a mostrar (opcional)").fill("E2E Recepción");
    await sheet().getByLabel("Rol").selectOption({ label: "Empleado" });
    let staffPw = await sheet().getByLabel("Contraseña temporal").inputValue();
    await sheet().getByRole("button", { name: "Crear cuenta" }).click();
    const outcome = await Promise.race([
      page.getByText("Comunica estos datos en persona").waitFor({ timeout: 30000 }).then(() => "creada"),
      sheet().getByText("Ya existe una cuenta").waitFor({ timeout: 30000 }).then(() => "existe"),
    ]);
    if (outcome === "existe") {
      await sheet().getByRole("radio", { name: "Cuenta existente" }).click();
      await saveSheet();
      await toast("Usuario guardado");
      await page.locator(".list-row").filter({ hasText: STAFF_EMAIL }).getByRole("button", { name: "Contraseña" }).click();
      staffPw = await sheet().getByLabel("Contraseña temporal").inputValue();
      await sheet().getByRole("button", { name: "Guardar contraseña" }).click();
      await page.getByText("Comunica estos datos en persona").waitFor({ timeout: 30000 });
    }
    await page.locator(".list-row").filter({ hasText: STAFF_EMAIL }).getByText("Empleado", { exact: true }).waitFor();
    await shot("usuario-creado");
    const ctx2 = await browser.newContext({ ...ctxOpts, ignoreHTTPSErrors: true });
    const p2 = await ctx2.newPage();
    await p2.goto(APP + "/login/");
    await p2.fill("input[type=email]", STAFF_EMAIL);
    await p2.fill("input[type=password]", staffPw);
    await p2.click("button[type=submit]");
    await p2.waitForURL("**/inicio/", { timeout: 30000 });
    await p2.goto(APP + "/servicios/");
    await p2.getByRole("button", { name: "Registrar" }).waitFor({ timeout: 20000 });
    await p2.goto(APP + "/ajustes/servicios/");
    await p2.getByText("Tu rol es de solo lectura").waitFor({ timeout: 20000 });
    if (await p2.getByRole("button", { name: "Agregar" }).count()) throw new Error("el empleado ve el botón de agregar al catálogo");
    await p2.goto(APP + "/ajustes/usuarios/");
    await p2.getByText("Solo el propietario puede administrar usuarios.").waitFor({ timeout: 20000 });
    await p2.screenshot({ path: `${OUT}/${MODE}-staff-usuarios.png`, fullPage: true });
    await ctx2.close();
    await page.locator(".list-row").filter({ hasText: STAFF_EMAIL }).getByRole("button", { name: "Editar" }).click();
    await sheet().getByRole("switch", { name: "Acceso activo" }).click();
    await saveSheet();
    await toast("Usuario guardado");
    await page.locator(".list-row").filter({ hasText: STAFF_EMAIL }).getByText("Sin acceso").waitFor();
    ok("el propietario crea una cuenta «Empleado», esta entra y solo registra (sin configurar); después se le quita el acceso");
    }

    // Limpieza por la interfaz: servicio, cliente, catálogo, empleado, puesto
    await go("/servicios/", "Servicios");
    for (let i = 0; i < 2; i++) {
      await page.locator(".list-row").filter({ hasText: stamp }).first().click();
      await sheet().getByRole("button", { name: "Eliminar" }).click();
      await page.locator(".sheet").getByRole("button", { name: "Eliminar", exact: true }).last().click();
      await page.locator(".toast").filter({ hasText: "Servicio eliminado" }).first().waitFor({ timeout: 20000 });
      await page.locator(".loading-block").first().waitFor({ state: "detached", timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1500);
    }
    await go("/clientes/", "Clientes");
    await page.getByLabel("Buscar cliente").fill(stamp);
    await page.locator(".list-row").filter({ hasText: N.cli }).click();
    await page.getByRole("button", { name: "Eliminar cliente" }).click();
    await page.locator(".sheet").getByRole("button", { name: "Eliminar", exact: true }).click();
    await page.waitForURL("**/clientes/", { timeout: 20000 });
    await page.getByLabel("Buscar cliente").fill(stamp);
    await page.getByText("Ningún cliente coincide").waitFor({ timeout: 20000 });
    await go("/ajustes/servicios/", "Servicios y precios");
    await page.locator(".list-row").filter({ hasText: N.tipo }).getByRole("button", { name: "Editar" }).click();
    await sheet().getByRole("button", { name: "Eliminar" }).click();
    await page.locator(".sheet").getByRole("button", { name: "Eliminar", exact: true }).last().click();
    await page.locator(".list-row").filter({ hasText: N.tipo }).waitFor({ state: "detached", timeout: 20000 });
    await page.locator(".list-row").filter({ hasText: N.tipoGS }).getByRole("button", { name: "Editar" }).click();
    await sheet().getByRole("button", { name: "Eliminar" }).click();
    await page.locator(".sheet").getByRole("button", { name: "Eliminar", exact: true }).last().click();
    await page.locator(".list-row").filter({ hasText: N.tipoGS }).waitFor({ state: "detached", timeout: 20000 });
    await go("/ajustes/empleados/", "Empleados");
    await page.locator(".list-row").filter({ hasText: N.emp }).getByRole("button", { name: "Editar" }).click();
    await sheet().getByRole("button", { name: "Eliminar" }).click();
    await page.locator(".sheet").getByRole("button", { name: "Eliminar", exact: true }).last().click();
    await toast("Empleado eliminado");
    await page.locator(".list-row").filter({ hasText: N.emp }).waitFor({ state: "detached", timeout: 20000 });
    await page.locator(".list-row").filter({ hasText: N.pos }).getByRole("button", { name: "Editar" }).click();
    await sheet().getByRole("button", { name: "Eliminar" }).click();
    await page.locator(".list-row").filter({ hasText: N.pos }).waitFor({ state: "detached", timeout: 20000 });
    await go("/servicios/", "Servicios");
    if (await page.locator(".list-row").filter({ hasText: stamp }).count()) throw new Error("quedó un servicio de prueba");
    ok("eliminación por la interfaz de servicio, cliente, catálogo, empleado y puesto (sin datos de prueba)");

    // Cierre de sesión
    await go("/ajustes/cuenta/", "Mi cuenta");
    await page.getByRole("button", { name: /Cerrar sesión/ }).click();
    await page.waitForURL("**/login/", { timeout: 20000 });
    ok("cierre de sesión");
    if (errors.length) throw new Error("errores en consola: " + errors.join(" | "));
    if (failed.length) throw new Error("respuestas 5xx: " + failed.join(" | "));
    console.log(`RESULTADO [${MODE}]: todo correcto`);
  } catch (e) {
    await page.screenshot({ path: `${OUT}/${MODE}-FALLO.png`, fullPage: true }).catch(() => {});
    console.log(`FALLO [${MODE}]: ${e.message}`);
    console.log("errores:", errors.join(" | "));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
