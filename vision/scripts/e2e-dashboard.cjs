// E2E de Dispositivos, Análisis y Controlador contra la base real.
// Uso: node scripts/e2e-dashboard.cjs <carpeta> <archivo-contraseña> <correo> [mobile|desktop]
// La cuenta debe ser propietario o administrador. Restaura todo lo que cambia.
const { chromium, devices } = require("playwright");
const fs = require("fs");
const [OUT, PWFILE, EMAIL, MODE = "mobile"] = process.argv.slice(2);
const APP = process.env.APP_URL || "https://smart-business-vision.netlify.app";
const ok = (m) => console.log(`  ✔ [${MODE}] ${m}`);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined });
  const ctx = await browser.newContext({ ...(MODE === "mobile" ? devices["iPhone 14"] : { viewport: { width: 1366, height: 900 } }), ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource.*(401|403|404|409)/.test(m.text()) && errors.push(m.text()));
  const toast = (t) => page.locator(".toast").filter({ hasText: t }).first().waitFor({ timeout: 20000 });
  const noOverflow = async (w) => { const o = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o > 1) throw new Error(`${w}: desborde ${o}px`); };
  let n = 0;
  const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${MODE}-${String(++n).padStart(2, "0")}-${name}.png` }); };
  try {
    await page.goto(APP + "/login/");
    await page.fill("input[type=email]", EMAIL);
    await page.fill("input[type=password]", fs.readFileSync(PWFILE, "utf8").trim());
    await page.click("button[type=submit]");
    await page.waitForURL("**/inicio/", { timeout: 30000 });
    await page.locator(".quick-grid").waitFor({ timeout: 30000 });
    ok("inicio con accesos rápidos");

    // Dispositivos: 2 cámaras + 4 estaciones reales, filtros y búsqueda
    await page.locator("nav.nav").getByRole("link", { name: "Dispositivos" }).click();
    await page.locator("h1", { hasText: "Mis Cámaras" }).waitFor();
    await page.locator(".dev-card", { hasText: "Silla 1" }).waitFor({ timeout: 20000 });
    const names = await page.locator(".dev-card h3").allInnerTexts();
    for (const x of ["Cámara Good Barber", "Cámara Glamour Studio", "Silla 1", "Silla 2", "Mesa 1", "Mesa 2"]) if (!names.includes(x)) throw new Error(`falta ${x}: ${names}`);
    if ((await page.getByText("En línea").count()) > 0) throw new Error("dice «En línea» sin conexión real");
    if ((await page.locator(".dev-card .state-dot", { hasText: "Sin datos aún" }).count()) !== 4) throw new Error("las estaciones deberían decir «Sin datos aún»");
    await noOverflow("Dispositivos"); await shot("dispositivos");
    await page.locator(".pills").getByRole("button", { name: "Glamour Studio" }).click();
    const gs = await page.locator(".dev-card h3").allInnerTexts();
    if (gs.some((x) => /Silla|Good Barber/.test(x))) throw new Error(`filtro Glamour muestra Good Barber: ${gs}`);
    await page.locator(".pills").getByRole("button", { name: "Todos" }).click();
    await page.getByRole("button", { name: "Buscar" }).click();
    await page.getByLabel("Buscar cámara o estación").fill("mesa");
    if ((await page.locator(".dev-card h3").allInnerTexts()).join() !== "Mesa 1,Mesa 2") throw new Error("la búsqueda no filtra");
    await page.getByRole("button", { name: "Buscar" }).click();
    ok("2 cámaras y 4 estaciones reales; estados honestos («Sin conexión», «Sin datos aún»); filtro por negocio y búsqueda");

    // Interruptor de análisis (se restaura)
    const sw = page.getByRole("switch", { name: "Análisis de Cámara Good Barber" });
    const before = await sw.getAttribute("aria-checked");
    await sw.click();
    await toast(before === "true" ? "Análisis desactivado" : "Análisis activado");
    await page.waitForTimeout(800);
    if ((await sw.getAttribute("aria-checked")) === before) throw new Error("el interruptor no cambió");
    await page.reload();
    await page.locator(".dev-card", { hasText: "Silla 1" }).waitFor();
    if ((await sw.getAttribute("aria-checked")) === before) throw new Error("el cambio no se guardó en la base");
    await sw.click();
    await page.waitForTimeout(1500);
    await page.reload();
    await page.locator(".dev-card", { hasText: "Silla 1" }).waitFor();
    if ((await sw.getAttribute("aria-checked")) !== before) throw new Error("no se restauró el interruptor");
    ok("interruptor «Análisis» guarda en la base y se restauró");

    // Controlador: aplicar y restaurar
    await page.locator(".dev-card", { hasText: "Silla 2" }).click();
    await page.waitForURL("**/dispositivos/estacion/**");
    await page.locator(".apply-btn").waitFor();
    if (!(await page.locator(".apply-btn").isDisabled())) throw new Error("Aplicar debería estar desactivado sin cambios");
    await page.getByLabel("Permanencia mínima en segundos").fill("90");
    await page.getByLabel("Tolerancia de salida en segundos").fill("20");
    await page.locator(".apply-btn").click();
    await toast("Ajustes de Silla 2 aplicados");
    await page.getByText("Personalizado").waitFor();
    await page.reload();
    await page.locator(".ctl-state", { hasText: "90 s" }).waitFor({ timeout: 20000 });
    await page.locator(".ctl-state", { hasText: "20 s" }).waitFor();
    await noOverflow("Controlador"); await shot("controlador-personalizado");
    await page.getByRole("button", { name: "Volver a los valores predeterminados" }).click();
    await page.locator(".apply-btn").click();
    await toast("Ajustes de Silla 2 aplicados");
    await page.getByText("Predeterminado").waitFor();
    await page.locator(".ctl-state", { hasText: "15 s" }).waitFor();
    const nocturno = await page.locator(".ctl-row", { hasText: "Modo nocturno" }).innerText();
    ok(`controlador: «Aplicar ajustes» guarda permanencia 90 s y tolerancia 20 s, se restauró a predeterminado; modo nocturno: ${/On/.test(nocturno) ? "On" : "Off"}`);

    // Servicio con estación → Análisis
    await page.goto(APP + "/servicios/?registrar=1");
    await page.locator(".sheet").waitFor({ timeout: 20000 });
    await page.locator(".sheet").getByRole("radio", { name: "Good Barber" }).click().catch(() => {});
    await page.locator(".sheet").getByLabel("Estación").selectOption({ label: "Silla 1" });
    await page.locator(".sheet").getByLabel("Precio cobrado ($)").fill("1");
    await page.locator(".sheet").getByLabel("Notas").fill("E2E prueba de estación");
    await page.locator(".sheet").getByRole("button", { name: "Guardar", exact: true }).click();
    await toast("Servicio registrado");
    await page.locator("nav.nav").getByRole("link", { name: "Análisis" }).click();
    await page.locator(".bars").waitFor({ timeout: 20000 });
    await page.locator(".use-row", { hasText: "Silla 1" }).locator(".use-val", { hasText: "1" }).waitFor({ timeout: 20000 });
    const hero = await page.locator(".hero-num").innerText();
    if (!/^1(?!\d)/.test(hero.trim())) throw new Error(`el número grande debería ser 1: ${hero}`);
    await page.locator(".pills").getByRole("button", { name: "Glamour Studio" }).click();
    await page.waitForTimeout(1500);
    await page.locator(".hero-num").filter({ hasText: /^0/ }).waitFor({ timeout: 20000 });
    for (const k of ["Semanal", "Diario"]) { await page.getByLabel("Periodo").selectOption({ label: k }); await page.locator(".bars").waitFor(); await page.waitForTimeout(600); }
    await noOverflow("Análisis");
    await page.locator(".pills").getByRole("button", { name: "Ambos" }).click();
    await page.waitForTimeout(1200);
    await shot("analisis-con-servicio");
    ok("Análisis: el servicio cuenta en el número grande, en la barra actual y en «Silla 1»; Glamour Studio queda en 0; vistas mensual, semanal y diaria");

    // Vista de ejemplo marcada
    await page.goto(APP + "/analisis/?ejemplo=1");
    await page.getByText("Datos de ejemplo: no son de tu negocio.").waitFor();
    await page.goto(APP + "/dispositivos/?ejemplo=1");
    await page.getByText("Datos de ejemplo: no son de tu negocio.").waitFor();
    if (!(await page.getByRole("switch", { name: "Análisis de Cámara Good Barber" }).isDisabled())) throw new Error("en el ejemplo no se debe poder guardar");
    ok("la vista de ejemplo siempre muestra el aviso y no permite guardar");

    // Limpieza: borrar el servicio de prueba
    await page.goto(APP + "/servicios/");
    await page.locator(".list-row", { hasText: "E2E prueba de estación" }).first().click();
    await page.locator(".sheet").getByRole("button", { name: "Eliminar" }).click();
    await page.locator(".sheet").getByRole("button", { name: "Eliminar", exact: true }).last().click();
    await toast("Servicio eliminado");
    await page.waitForTimeout(1500);
    if (await page.locator(".list-row", { hasText: "E2E prueba de estación" }).count()) throw new Error("no se borró el servicio de prueba");
    ok("limpieza: servicio de prueba eliminado");
    if (errors.length) throw new Error("errores en consola: " + errors.join(" | "));
    console.log(`RESULTADO [${MODE}]: todo correcto`);
  } catch (e) {
    await page.screenshot({ path: `${OUT}/${MODE}-FALLO.png`, fullPage: true }).catch(() => {});
    console.log(`FALLO [${MODE}]: ${e.message.split("\n")[0]}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
