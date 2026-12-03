import * as data from "./data.js";
import { toast, friendlyError, showLoading, confirmDialog, openModal, escapeHtml, animateNumberText } from "./ui.js";
import { formatCents, toCents, fromCents } from "./money.js";
import { dayTotalCents, groupRecordsByDate, weekTotalCents, settlementBreakdown, recordLineTotalCents } from "./calc.js";
import { startOfWeek, endOfWeek, toISODate, todayISO, weekLabel, formatDateText, formatDateLong, DIAS, dayNameFromDate, parseISODate } from "./dates.js";
import { updatePassword } from "./auth.js";
import { tarjetaPushHTML, montarTarjetaPush } from "./push-ui.js";
import { barraVentaRapidaHTML, montarBarraVentaRapida, railVentaRapidaHTML, montarRailVentaRapida } from "./venta-rapida.js";
import { icono } from "./iconos.js";

const NAV_ITEMS = [
  { id: "home", label: "Inicio", icon: "inicio" },
  { id: "agenda", label: "Agenda", icon: "agenda" },
  { id: "services", label: "Servicios", icon: "servicios" },
  { id: "clients", label: "Clientes", icon: "clientes" },
  { id: "history", label: "Historial", icon: "historial" },
  { id: "profile", label: "Perfil", icon: "perfil" },
];

export function barberNavItems() {
  return NAV_ITEMS;
}

// ---------- Inicio ----------
export async function renderBarberHome(container, ctx) {
  container.innerHTML = `<div class="text-center mt-16"><div class="spinner" style="margin:40px auto"></div></div>`;

  const barberId = ctx.barber.id;
  const today = todayISO();
  const weekStart = toISODate(startOfWeek());
  const weekEnd = toISODate(endOfWeek());

  try {
    const [todayRecords, weekRecords, weekPromos, todayPromo] = await Promise.all([
      data.listRecordsForDay(barberId, today),
      data.listRecordsForRange(barberId, weekStart, weekEnd),
      data.listPromotionsForRange(barberId, weekStart, weekEnd),
      data.getDailyPromotion(barberId, today),
    ]);

    const promoMap = {};
    weekPromos.forEach((p) => (promoMap[p.record_date] = p.discount_cents));
    const byDate = groupRecordsByDate(weekRecords);
    const weekTotal = weekTotalCents(byDate, promoMap);
    const todayTotal = dayTotalCents(todayRecords, todayPromo?.discount_cents || 0);
    const completedToday = todayRecords.filter((r) => r.status === "completed");
    const clientsToday = new Set(completedToday.map((r) => r.client_id).filter(Boolean)).size;
    const { barberShare, businessShare } = settlementBreakdown({
      totalCents: weekTotal,
      barberPercentage: ctx.barber.default_percentage,
    });


    container.innerHTML = `
      <div class="portada">

        <!-- EL ANUNCIO. Lo que la referencia hace con la fotografía del
             modelo y el titular encima, aquí lo hace el dinero del día: es
             la única cifra que el barbero busca al abrir. -->
        <section class="anuncio">
          <p class="anuncio-kicker">Hoy · ${escapeHtml(formatDateLong(new Date()))}</p>
          <p class="anuncio-cifra" id="dash-today-total">${formatCents(0)}</p>
          <span class="regla-dorada"></span>
          <p class="anuncio-sub">
            <strong id="dash-today-count">0</strong> servicio${completedToday.length === 1 ? "" : "s"}
            · <strong id="dash-today-clients">0</strong> cliente${clientsToday === 1 ? "" : "s"}
          </p>
          <button type="button" class="btn btn-primary btn-anuncio" id="quick-register-home">
            Registrar venta
            <span class="btn-flecha" aria-hidden="true">→</span>
          </button>
        </section>

        ${railVentaRapidaHTML()}

        <!-- LO DE HOY. El equivalente de «Best Sellers»: la lista corta de
             lo que ya pasó, con salida a la pantalla completa. -->
        <section class="bloque">
          <header class="bloque-cabecera">
            <h3 class="bloque-titulo">Lo de hoy</h3>
            <button type="button" class="bloque-vertodo" data-ir="services">Ver todo <span aria-hidden="true">→</span></button>
          </header>
          <div id="dash-hoy-lista"></div>
        </section>

        <!-- LA TIRA. Cuatro columnas de dato duro al pie, como la tira de
             «FREE SHIPPING / EASY RETURNS» de la referencia. -->
        <section class="tira" aria-label="Resumen de la semana">
          <p class="tira-titulo">Esta semana · ${escapeHtml(weekLabel(weekStart))}</p>
          <div class="tira-cols">
            <div class="tira-col">
              <span class="tira-dato" id="dash-week-count">0</span>
              <span class="tira-etiqueta">Servicios</span>
            </div>
            <div class="tira-col">
              <span class="tira-dato" id="dash-week-total">${formatCents(0)}</span>
              <span class="tira-etiqueta">Vendido</span>
            </div>
            <div class="tira-col">
              <span class="tira-dato acento" id="dash-barber-share">${formatCents(0)}</span>
              <span class="tira-etiqueta">Tu parte · ${ctx.barber.default_percentage}%</span>
            </div>
            <div class="tira-col">
              <span class="tira-dato" id="dash-business-share">${formatCents(0)}</span>
              <span class="tira-etiqueta">Good Barber</span>
            </div>
          </div>
        </section>
      </div>
    `;

    // La lista corta de hoy: las tres últimas, que es lo que cabe sin
    // empujar la tira de la semana fuera de la pantalla.
    const lista = container.querySelector("#dash-hoy-lista");
    const pintarHoy = (registros) => {
      const ultimas = [...registros].reverse().slice(0, 3);
      lista.innerHTML = ultimas.length === 0
        ? `<p class="bloque-vacio">Todavía no hay ventas hoy. Toca un servicio aquí arriba y queda registrada.</p>`
        : ultimas.map((r) => `
            <div class="renglon">
              <span class="renglon-nombre">${escapeHtml(r.service_name)}${r.quantity > 1 ? ` ×${r.quantity}` : ""}</span>
              <span class="renglon-sub">${r.clients?.name ? escapeHtml(r.clients.name) : "Sin cliente"} · ${r.record_time?.slice(0, 5) || ""}</span>
              <span class="renglon-importe">${formatCents(recordLineTotalCents(r))}</span>
            </div>`).join("");
    };
    pintarHoy(completedToday);

    container.querySelector("[data-ir]")?.addEventListener("click", () => ctx.irA?.("services"));

    await montarRailVentaRapida(container, {
      barberId,
      onRegistrada: () => renderBarberHome(container, ctx),
    });

    animateNumberText(container.querySelector("#dash-today-total"), 0, todayTotal, formatCents);
    animateNumberText(container.querySelector("#dash-today-count"), 0, completedToday.length, (v) => String(Math.round(v)));
    animateNumberText(container.querySelector("#dash-today-clients"), 0, clientsToday, (v) => String(Math.round(v)));
    animateNumberText(container.querySelector("#dash-week-count"), 0, weekRecords.filter((r) => r.status === "completed").length, (v) => String(Math.round(v)));
    animateNumberText(container.querySelector("#dash-week-total"), 0, weekTotal, formatCents);
    animateNumberText(container.querySelector("#dash-barber-share"), 0, barberShare, formatCents);
    animateNumberText(container.querySelector("#dash-business-share"), 0, businessShare, formatCents);

    container.querySelector("#quick-register-home").addEventListener("click", () => openQuickRegister(ctx, () => renderBarberHome(container, ctx)));
  } catch (error) {
    container.innerHTML = `<div class="card text-danger">${escapeHtml(friendlyError(error))}</div>`;
  }
}

// ---------- Registro rápido (uno o varios servicios en una sola operación) ----------
async function openQuickRegister(ctx, onDone) {
  let services = [];
  let selectedClient = null;
  const cart = []; // { service, quantity, discountCents }

  try {
    services = await data.listServices(true);
  } catch (error) {
    toast(friendlyError(error), "error");
    return;
  }

  const { overlay, close } = openModal(`
    <button class="btn btn-ghost btn-icon modal-close" data-close-modal aria-label="Cerrar">✕</button>
    <h3>Registrar servicio</h3>

    <div class="qr-layout mt-16">
      <div class="qr-col-left">
        <div class="field">
          <label>Cliente</label>
          <input id="qr-client-search" placeholder="Buscar cliente por nombre…" autocomplete="off">
          <div id="qr-client-results" class="mt-8"></div>
          <div id="qr-client-selected" class="badge badge-info mt-8 hidden"></div>
          <button type="button" class="btn btn-ghost btn-sm mt-8" id="qr-new-client">+ Nuevo cliente</button>
        </div>

        <div class="field">
          <label>Servicios (toca para agregar; puedes elegir varios)</label>
          <div class="service-picker" id="qr-service-picker">
            ${services
              .map(
                (s) => `
              <button type="button" class="service-pick" data-service-id="${s.id}">
                <div class="service-pick-icon">✂️</div>
                <div class="service-pick-name">${escapeHtml(s.name)}</div>
                <div class="service-pick-meta">
                  <span class="service-pick-price">${formatCents(s.price_cents)}</span>
                  ${s.duration_minutes ? `<span class="service-pick-duration">${s.duration_minutes} min</span>` : ""}
                </div>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="qr-col-right">
        <div class="field">
          <label>Servicios seleccionados</label>
          <div id="qr-cart" class="card card-flush"></div>
        </div>

        <div class="qr-sticky-footer">
          <div class="card dash-hero qr-total-card">
            <div class="dash-hero-label">Total</div>
            <div class="dash-hero-value" id="qr-total">$0.00</div>
          <div class="regla-dorada"></div>
          </div>
          <button type="button" class="btn btn-primary btn-block qr-confirm-cta" id="qr-confirm" disabled>Guardar servicio(s)</button>
        </div>
      </div>
    </div>
  `);

  overlay.querySelector(".modal-box").classList.add("qr-modal-box");

  const cartBox = overlay.querySelector("#qr-cart");
  const totalEl = overlay.querySelector("#qr-total");
  const confirmBtn = overlay.querySelector("#qr-confirm");
  let lastTotalCents = 0;

  function lineTotal(item) {
    return Math.max(0, item.service.price_cents * item.quantity - item.discountCents);
  }

  function renderCart() {
    if (cart.length === 0) {
      cartBox.innerHTML = `<div class="empty-state"><div class="icon">🧺</div>Todavía no agregas ningún servicio.</div>`;
    } else {
      cartBox.innerHTML = cart
        .map(
          (item, idx) => `
        <div class="card-row qr-cart-row">
          <div class="qr-cart-row-main">
            <div class="qr-cart-row-name">${escapeHtml(item.service.name)}</div>
            <div class="qr-cart-row-price">${formatCents(item.service.price_cents)} c/u${item.discountCents ? ` · −${formatCents(item.discountCents)}` : ""}</div>
            <div class="qr-cart-row-controls">
              <div class="qr-qty-stepper">
                <button type="button" class="qr-qty-btn" data-qty-minus="${idx}" aria-label="Menos">−</button>
                <span class="qr-qty-value">${item.quantity}</span>
                <button type="button" class="qr-qty-btn" data-qty-plus="${idx}" aria-label="Más">+</button>
              </div>
              <input type="number" min="0" step="0.01" placeholder="Descuento" value="${item.discountCents ? fromCents(item.discountCents) : ""}" data-discount="${idx}" class="qr-discount-input">
            </div>
          </div>
          <div class="qr-cart-row-total">
            <strong>${formatCents(lineTotal(item))}</strong>
            <button type="button" class="qr-remove-btn" data-remove="${idx}" aria-label="Quitar">✕</button>
          </div>
        </div>
      `
        )
        .join("");

      cartBox.querySelectorAll("[data-qty-minus]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.qtyMinus);
          if (cart[i].quantity > 1) cart[i].quantity--;
          renderCart();
        })
      );
      cartBox.querySelectorAll("[data-qty-plus]").forEach((btn) =>
        btn.addEventListener("click", () => {
          cart[Number(btn.dataset.qtyPlus)].quantity++;
          renderCart();
        })
      );
      cartBox.querySelectorAll("[data-remove]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const item = cart[Number(btn.dataset.remove)];
          const row = btn.closest(".card-row");
          let removed = false;
          const removeNow = () => {
            if (removed) return;
            removed = true;
            const i = cart.indexOf(item); // por identidad: sigue siendo correcto aunque el carrito haya cambiado mientras animaba
            if (i !== -1) cart.splice(i, 1);
            renderCart();
          };
          if (row && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
            row.classList.add("cart-row-leaving");
            row.addEventListener("animationend", removeNow, { once: true });
            setTimeout(removeNow, 250); // respaldo
          } else {
            removeNow();
          }
        })
      );
      cartBox.querySelectorAll("[data-discount]").forEach((inp) =>
        inp.addEventListener("input", () => {
          cart[Number(inp.dataset.discount)].discountCents = Math.max(0, toCents(inp.value));
          updateTotal();
        })
      );
    }
    updateTotal();
    syncServicePicker();
  }

  function updateTotal() {
    const total = cart.reduce((sum, item) => sum + lineTotal(item), 0);
    animateNumberText(totalEl, lastTotalCents, total, formatCents);
    lastTotalCents = total;
    confirmBtn.disabled = cart.length === 0;
  }

  // Puramente visual: refleja en el selector cuántas unidades de cada
  // servicio ya están en el carrito (borde/glow + contador). No toca el
  // array `cart` ni la lógica de qué botón agrega o incrementa una línea.
  function syncServicePicker() {
    overlay.querySelectorAll(".service-pick").forEach((btn) => {
      const id = btn.dataset.serviceId;
      const totalQty = cart.filter((item) => item.service.id === id).reduce((sum, item) => sum + item.quantity, 0);
      btn.classList.toggle("service-pick-selected", totalQty > 0);
      let badge = btn.querySelector(".service-pick-qty");
      if (totalQty > 0) {
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "service-pick-qty";
          btn.appendChild(badge);
        }
        badge.textContent = String(totalQty);
      } else if (badge) {
        badge.remove();
      }
    });
  }

  overlay.querySelectorAll(".service-pick").forEach((btn) => {
    btn.addEventListener("click", () => {
      const service = services.find((s) => s.id === btn.dataset.serviceId);
      const existing = cart.find((item) => item.service.id === service.id && item.discountCents === 0);
      if (existing) {
        existing.quantity++;
      } else {
        cart.push({ service, quantity: 1, discountCents: 0 });
      }
      btn.classList.remove("just-added");
      // eslint-disable-next-line no-unused-expressions
      void btn.offsetWidth; // reinicia la animación si se toca el mismo servicio dos veces seguidas
      btn.classList.add("just-added");
      renderCart();
    });
  });

  renderCart();

  const searchInput = overlay.querySelector("#qr-client-search");
  const resultsBox = overlay.querySelector("#qr-client-results");
  const selectedBox = overlay.querySelector("#qr-client-selected");
  let searchTimer;

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    const term = searchInput.value.trim();
    if (!term) {
      resultsBox.innerHTML = "";
      return;
    }
    searchTimer = setTimeout(async () => {
      try {
        const results = await data.searchClients(ctx.barber.id, term);
        resultsBox.innerHTML = results
          .map((c) => `<div class="list-item qr-client-result" data-client-id="${c.id}" data-client-name="${escapeHtml(c.name)}">
            <div class="list-item-title">${escapeHtml(c.name)}</div>
          </div>`)
          .join("") || `<div class="text-muted" style="padding:8px 0">Sin resultados.</div>`;
        resultsBox.querySelectorAll("[data-client-id]").forEach((row) => {
          row.addEventListener("click", () => {
            selectedClient = { id: row.dataset.clientId, name: row.dataset.clientName };
            selectedBox.textContent = `Cliente: ${selectedClient.name}`;
            selectedBox.classList.remove("hidden");
            resultsBox.innerHTML = "";
            searchInput.value = "";
          });
        });
      } catch (error) {
        toast(friendlyError(error), "error");
      }
    }, 250);
  });

  overlay.querySelector("#qr-new-client").addEventListener("click", () => {
    const { overlay: nc, close: closeNc } = openModal(`
      <button type="button" class="btn btn-ghost btn-icon modal-close" data-close-modal aria-label="Cerrar">✕</button>
      <h3>Nuevo cliente</h3>
      <div class="field mt-16">
        <label for="nc-name">Nombre</label>
        <input id="nc-name" autocomplete="off">
      </div>
      <div id="nc-error" class="text-danger mt-8 hidden"></div>
      <button type="button" class="btn btn-primary btn-block mt-16" id="nc-save">Agregar cliente</button>
    `);
    const input = nc.querySelector("#nc-name");
    input.focus();
    nc.querySelector("#nc-save").addEventListener("click", async () => {
      const name = input.value.trim();
      const errorBox = nc.querySelector("#nc-error");
      if (!name) {
        errorBox.textContent = "El nombre es obligatorio.";
        errorBox.classList.remove("hidden");
        return;
      }
      try {
        const client = await data.createClient({ barberId: ctx.barber.id, name });
        selectedClient = client;
        selectedBox.textContent = `Cliente: ${client.name}`;
        selectedBox.classList.remove("hidden");
        toast("Cliente agregado.", "success");
        closeNc();
      } catch (error) {
        errorBox.textContent = friendlyError(error);
        errorBox.classList.remove("hidden");
      }
    });
  });

  // Protección contra doble clic/doble envío. `saving` es un cerrojo
  // síncrono adicional a `confirmBtn.disabled` (que ya por sí solo evita que
  // el navegador dispare un segundo click en un botón deshabilitado, pero
  // este flag cubre además cualquier otra forma de re-disparar el handler).
  // `saleId` se genera UNA sola vez para toda esta operación y se reutiliza
  // en cada reintento: así, si algo llega a duplicar la llamada de red, el
  // RPC del servidor (idempotente por sale_id) devuelve las mismas filas en
  // vez de crear un segundo cobro.
  let saving = false;
  let saleId = null;

  confirmBtn.addEventListener("click", async () => {
    if (cart.length === 0 || saving) return;
    saving = true;
    confirmBtn.disabled = true;
    confirmBtn.textContent = "Guardando…";
      confirmBtn.classList.add("cargando");
    try {
      if (!saleId) saleId = crypto.randomUUID();
      await data.createServiceRecordsBatch({
        barberId: ctx.barber.id,
        clientId: selectedClient?.id || null,
        items: cart.map((item) => ({ service: item.service, quantity: item.quantity, discountCents: item.discountCents })),
        saleId,
      });
      toast(cart.length > 1 ? "Servicios guardados correctamente." : "Servicio guardado correctamente.", "success");
      confirmBtn.textContent = "✓ Guardado";
      confirmBtn.classList.add("btn-success-state", "pulse-success");
      setTimeout(() => {
        close();
        onDone();
      }, 480);
    } catch (error) {
      toast(friendlyError(error), "error");
      saving = false;
      confirmBtn.disabled = false;
      confirmBtn.classList.remove("cargando");
      confirmBtn.textContent = "Guardar servicio(s)";
    }
  });
}

// ---------- Servicios (registro rápido + lista del día) ----------
export async function renderBarberServices(container, ctx, opciones = {}) {
  const state = { date: todayISO(), totalDelDia: 0 };

  // La estructura se pinta UNA vez; después solo se refresca el día. Si se
  // volviera a pintar todo, los botoncitos flotantes se reconstruirían
  // debajo del dedo y el «Deshacer» desaparecería a media acción.
  function pintarEstructura() {
    container.innerHTML = `
      <div class="services-view services-view-con-barra">
        <h2 class="view-title">Servicios</h2>
        <button type="button" class="dash-quick-action" id="new-service-btn">
          <span class="dash-quick-action-icon">${icono("servicios", 22)}</span>
          <span class="dash-quick-action-text">
            <span class="dash-quick-action-title">Registrar servicio</span>
            <span class="dash-quick-action-sub">Nueva venta rápida para un cliente</span>
          </span>
          <span class="dash-quick-action-arrow">→</span>
        </button>

        <div class="selector-dia mt-16">
          <label for="services-date">Ver día</label>
          <input type="date" id="services-date" value="${state.date}">
        </div>

        <div class="card dash-hero" id="services-day-total">
          <div class="dash-hero-label">Total del día</div>
          <div class="dash-hero-value" id="services-day-total-value">$0.00</div>
          <div class="regla-dorada"></div>
        </div>

        <div class="card card-flush" id="services-list"><div class="text-center" style="padding:30px"><div class="spinner" style="margin:auto"></div></div></div>
      </div>
      ${barraVentaRapidaHTML()}
    `;

    container.querySelector("#new-service-btn").addEventListener("click", () => openQuickRegister(ctx, refrescarDia));
    container.querySelector("#services-date").addEventListener("change", (e) => {
      state.date = e.target.value;
      refrescarDia();
    });
  }

  async function refrescarDia() {
    try {
      const [records, promo] = await Promise.all([
        data.listRecordsForDay(ctx.barber.id, state.date),
        data.getDailyPromotion(ctx.barber.id, state.date),
      ]);
      const total = dayTotalCents(records, promo?.discount_cents || 0);
      animateNumberText(container.querySelector("#services-day-total-value"), 0, total, formatCents);
      state.totalDelDia = total;

      const listBox = container.querySelector("#services-list");
      if (records.length === 0) {
        listBox.innerHTML = `<div class="empty-state"><div class="icon">✂️</div>No hay servicios registrados este día.</div>`;
      } else {
        listBox.innerHTML = records
          .map(
            (r) => `
          <div class="card-row svc-record-row">
            <div class="list-item-main">
              <div class="list-item-title">${escapeHtml(r.service_name)}${r.quantity > 1 ? ` ×${r.quantity}` : ""} ${r.status === "cancelled" ? '<span class="badge badge-danger">Cancelado</span>' : ""}</div>
              <div class="list-item-sub">${r.clients?.name ? escapeHtml(r.clients.name) : "Sin cliente"} · ${r.record_time?.slice(0, 5) || ""}</div>
            </div>
            <div class="flex gap-8" style="align-items:center;flex-wrap:wrap">
              <strong>${formatCents(recordLineTotalCents(r))}</strong>
              <button class="btn btn-ghost btn-sm" data-edit="${r.id}">Editar</button>
              ${
                r.status === "completed"
                  ? `<button class="btn btn-ghost btn-sm" data-cancel="${r.id}">Cancelar</button>`
                  : `<button class="btn btn-ghost btn-sm" data-reopen="${r.id}">Reabrir</button>`
              }
            </div>
          </div>
        `
          )
          .join("");

        listBox.querySelectorAll("[data-edit]").forEach((btn) => {
          const record = records.find((r) => r.id === btn.dataset.edit);
          btn.addEventListener("click", () => openEditRecordForm(record, refrescarDia));
        });
        listBox.querySelectorAll("[data-cancel]").forEach((btn) =>
          btn.addEventListener("click", async () => {
            const ok = await confirmDialog({ title: "Cancelar servicio", message: "¿Cancelar este servicio? Se conservará en el historial como cancelado.", confirmLabel: "Cancelar servicio", danger: true });
            if (!ok) return;
            showLoading(true, "Cancelando…");
            try {
              await data.cancelServiceRecord(btn.dataset.cancel);
              toast("Servicio cancelado.", "success");
              refrescarDia();
            } catch (error) {
              toast(friendlyError(error), "error");
            } finally {
              showLoading(false);
            }
          })
        );
        listBox.querySelectorAll("[data-reopen]").forEach((btn) =>
          btn.addEventListener("click", async () => {
            showLoading(true, "Reabriendo…");
            try {
              await data.reopenServiceRecord(btn.dataset.reopen);
              toast("Servicio reactivado.", "success");
              refrescarDia();
            } catch (error) {
              toast(friendlyError(error), "error");
            } finally {
              showLoading(false);
            }
          })
        );
      }
    } catch (error) {
      container.querySelector("#services-list").innerHTML = `<div class="empty-state text-danger">${escapeHtml(friendlyError(error))}</div>`;
    }
  }

  pintarEstructura();
  await refrescarDia();

  // Los botoncitos flotantes se montan DESPUÉS del primer refresco, para que
  // su contador arranque con el total que ya lleva el día.
  await montarBarraVentaRapida(container, {
    barberId: ctx.barber.id,
    totalDelDia: state.totalDelDia,
    // La venta rápida siempre queda en el día de hoy. Si el barbero estaba
    // mirando otro día, se vuelve a hoy: si no, acabaría de registrar algo
    // que no ve en la lista y parecería que no se guardó.
    onRegistrada: () => {
      const hoy = todayISO();
      if (state.date !== hoy) {
        state.date = hoy;
        const campo = container.querySelector("#services-date");
        if (campo) campo.value = hoy;
      }
      return refrescarDia();
    },
    // Llegó tocando el icono de «Venta rápida» del teléfono: la barra se
    // señala sola para que no haya que buscarla.
    destacar: Boolean(opciones.destacarVentaRapida),
  });
}

// Edición de un servicio ya registrado (propio del barbero, cualquier fecha
// pasada). El servidor (RLS + trigger) es quien realmente decide si se puede:
// esta pantalla solo intenta la operación y muestra el error si el backend
// la rechaza (p. ej. semana ya cerrada).
async function openEditRecordForm(record, onDone) {
  let services = [];
  try {
    services = await data.listServices(true);
    if (!services.some((s) => s.id === record.service_id)) {
      services = [...services, { id: record.service_id, name: record.service_name, price_cents: record.price_cents }];
    }
  } catch (error) {
    toast(friendlyError(error), "error");
    return;
  }

  const { overlay, close } = openModal(`
    <button class="btn btn-ghost btn-icon modal-close" data-close-modal aria-label="Cerrar">✕</button>
    <h3>Editar servicio</h3>
    <div class="field mt-16">
      <label for="er-date">Fecha</label>
      <input id="er-date" type="date" value="${record.record_date}">
    </div>
    <div class="field">
      <label for="er-service">Servicio</label>
      <select id="er-service">
        ${services
          .map((s) => `<option value="${s.id}" data-price="${s.price_cents}" ${s.id === record.service_id ? "selected" : ""}>${escapeHtml(s.name)} — ${formatCents(s.price_cents)}</option>`)
          .join("")}
      </select>
    </div>
    <div class="field">
      <label for="er-qty">Cantidad</label>
      <input id="er-qty" type="number" min="1" step="1" value="${record.quantity || 1}">
    </div>
    <div class="field">
      <label for="er-discount">Descuento</label>
      <input id="er-discount" type="number" min="0" step="0.01" value="${fromCents(record.discount_cents || 0)}">
    </div>
    <div class="field">
      <label for="er-notes">Nota (opcional)</label>
      <input id="er-notes" value="${escapeHtml(record.notes || "")}">
    </div>
    <div class="card dash-hero qr-total-card mt-16">
      <div class="dash-hero-label">Total</div>
      <div class="dash-hero-value" id="er-total">$0.00</div>
          <div class="regla-dorada"></div>
    </div>
    <div id="er-error" class="text-danger mt-8 hidden"></div>
    <button type="button" class="btn btn-primary btn-block mt-16 qr-confirm-cta" id="er-save">Guardar cambios</button>
  `);

  const serviceSelect = overlay.querySelector("#er-service");
  const qtyInput = overlay.querySelector("#er-qty");
  const discountInput = overlay.querySelector("#er-discount");
  const totalEl = overlay.querySelector("#er-total");
  const errorBox = overlay.querySelector("#er-error");
  let lastTotalCents = record.price_cents * (record.quantity || 1) - (record.discount_cents || 0);
  totalEl.textContent = formatCents(lastTotalCents);

  function updateTotal() {
    const price = Number(serviceSelect.selectedOptions[0]?.dataset.price || 0);
    const qty = Math.max(1, Number(qtyInput.value || 1));
    const discountCents = Math.max(0, toCents(discountInput.value));
    const total = Math.max(0, price * qty - discountCents);
    animateNumberText(totalEl, lastTotalCents, total, formatCents);
    lastTotalCents = total;
  }
  serviceSelect.addEventListener("change", updateTotal);
  qtyInput.addEventListener("input", updateTotal);
  discountInput.addEventListener("input", updateTotal);
  updateTotal();

  overlay.querySelector("#er-save").addEventListener("click", async () => {
    errorBox.classList.add("hidden");
    const service = services.find((s) => s.id === serviceSelect.value);
    const quantity = Math.max(1, Number(qtyInput.value || 1));
    const discountCents = Math.max(0, toCents(discountInput.value));
    const recordDate = overlay.querySelector("#er-date").value;
    const notes = overlay.querySelector("#er-notes").value.trim() || null;

    if (!recordDate || !service) {
      errorBox.textContent = "Completa la fecha y el servicio.";
      errorBox.classList.remove("hidden");
      return;
    }

    const btn = overlay.querySelector("#er-save");
    btn.disabled = true;
    btn.textContent = "Guardando…";
    btn.classList.add("cargando");
    try {
      await data.updateServiceRecord(record.id, {
        record_date: recordDate,
        service_id: service.id,
        service_name: service.name,
        price_cents: service.price_cents,
        quantity,
        discount_cents: discountCents,
        notes,
      });
      toast("Servicio actualizado.", "success");
      btn.textContent = "✓ Guardado";
      btn.classList.add("btn-success-state", "pulse-success");
      setTimeout(() => {
        close();
        onDone();
      }, 480);
    } catch (error) {
      errorBox.textContent = friendlyError(error);
      errorBox.classList.remove("hidden");
      btn.disabled = false;
      btn.classList.remove("cargando");
      btn.textContent = "Guardar cambios";
    }
  });
}

// ---------- Clientes ----------
export async function renderBarberClients(container, ctx) {
  async function draw() {
    container.innerHTML = `
      <h2 class="view-title">Clientes</h2>
      <div class="flex gap-8">
        <input id="client-search" placeholder="Buscar cliente…" style="flex:1">
        <button class="btn btn-primary" id="add-client-btn">+ Agregar</button>
      </div>
      <div class="card card-flush mt-16" id="clients-list"><div class="text-center" style="padding:30px"><div class="spinner" style="margin:auto"></div></div></div>
    `;

    async function loadList(term = "") {
      const listBox = container.querySelector("#clients-list");
      try {
        const clients = term ? await data.searchClients(ctx.barber.id, term) : await data.listClients(ctx.barber.id);
        if (clients.length === 0) {
          listBox.innerHTML = `<div class="empty-state"><div class="icon">👥</div>No hay clientes todavía.</div>`;
          return;
        }
        listBox.innerHTML = clients
          .map(
            (c) => `
          <div class="card-row">
            <div class="list-item-main">
              <div class="list-item-title">${escapeHtml(c.name)}</div>
              <div class="list-item-sub">${c.phone ? escapeHtml(c.phone) : "Sin teléfono"}</div>
            </div>
            <button class="btn btn-ghost btn-sm" data-edit="${c.id}">Editar</button>
          </div>
        `
          )
          .join("");
        listBox.querySelectorAll("[data-edit]").forEach((btn) => {
          const client = clients.find((c) => c.id === btn.dataset.edit);
          btn.addEventListener("click", () => openClientForm(ctx, client, () => loadList(term)));
        });
      } catch (error) {
        listBox.innerHTML = `<div class="empty-state text-danger">${escapeHtml(friendlyError(error))}</div>`;
      }
    }

    let timer;
    container.querySelector("#client-search").addEventListener("input", (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => loadList(e.target.value.trim()), 250);
    });
    container.querySelector("#add-client-btn").addEventListener("click", () => openClientForm(ctx, null, () => loadList()));

    loadList();
  }
  draw();
}

function openClientForm(ctx, client, onDone) {
  const isEdit = !!client;
  const { overlay, close } = openModal(`
    <button class="btn btn-ghost btn-icon modal-close" data-close-modal aria-label="Cerrar">✕</button>
    <h3>${isEdit ? "Editar cliente" : "Nuevo cliente"}</h3>
    <div class="field mt-16">
      <label for="cf-name">Nombre</label>
      <input id="cf-name" value="${isEdit ? escapeHtml(client.name) : ""}" required>
    </div>
    <div class="field">
      <label for="cf-phone">Teléfono</label>
      <input id="cf-phone" value="${isEdit ? escapeHtml(client.phone || "") : ""}">
    </div>
    <div class="field">
      <label for="cf-notes">Notas</label>
      <textarea id="cf-notes">${isEdit ? escapeHtml(client.notes || "") : ""}</textarea>
    </div>
    <button type="button" class="btn btn-primary btn-block" id="cf-save">Guardar</button>
    ${isEdit ? `<button type="button" class="btn btn-ghost btn-block mt-8" id="cf-deactivate">Desactivar cliente</button>` : ""}
  `);

  overlay.querySelector("#cf-save").addEventListener("click", async () => {
    const name = overlay.querySelector("#cf-name").value.trim();
    if (!name) {
      toast("El nombre es obligatorio.", "error");
      return;
    }
    const payload = {
      name,
      phone: overlay.querySelector("#cf-phone").value.trim() || null,
      notes: overlay.querySelector("#cf-notes").value.trim() || null,
    };
    showLoading(true, "Guardando…");
    try {
      if (isEdit) {
        await data.updateClient(client.id, payload);
      } else {
        await data.createClient({ barberId: ctx.barber.id, ...payload });
      }
      toast("Cliente guardado.", "success");
      close();
      onDone();
    } catch (error) {
      if (error.code === "DUPLICATE_PHONE") {
        toast(
          error.existingClient
            ? `Este número ya está registrado a nombre de "${error.existingClient.name}".`
            : "Este número ya está registrado.",
          "error"
        );
      } else {
        toast(friendlyError(error), "error");
      }
    } finally {
      showLoading(false);
    }
  });

  if (isEdit) {
    overlay.querySelector("#cf-deactivate").addEventListener("click", async () => {
      const ok = await confirmDialog({ title: "Desactivar cliente", message: `¿Desactivar a ${client.name}? Dejará de aparecer en tu lista.`, confirmLabel: "Desactivar", danger: true });
      if (!ok) return;
      showLoading(true, "Desactivando…");
      try {
        await data.deactivateClient(client.id);
        toast("Cliente desactivado.", "success");
        close();
        onDone();
      } catch (error) {
        toast(friendlyError(error), "error");
      } finally {
        showLoading(false);
      }
    });
  }
}

// ---------- Historial ----------
export async function renderBarberHistory(container, ctx) {
  container.innerHTML = `<h2 class="view-title">Historial</h2><div class="text-center mt-16"><div class="spinner" style="margin:auto"></div></div>`;
  try {
    const [periods, settlements] = await Promise.all([
      data.listWeeklyPeriods(ctx.barber.id),
      data.listSettlements(ctx.barber.id),
    ]);

    const map = {};
    for (const p of periods) {
      map[p.week_start_date] = { weekStart: p.week_start_date, status: p.status, source: "period" };
    }

    for (const s of settlements) {
      map[s.week_start_date] = {
        weekStart: s.week_start_date,
        status: s.status === "cancelled" ? "cancelled" : "closed",
        total: s.total_cents,
        barberShare: s.barber_share_cents,
        businessShare: s.business_share_cents,
        source: "settlement",
      };
    }

    const rows = Object.values(map).sort((a, b) => b.weekStart.localeCompare(a.weekStart));

    if (rows.length === 0) {
      container.innerHTML = `<h2 class="view-title">Historial</h2><div class="card empty-state"><div class="icon">📅</div>No hay semanas registradas todavía.</div>`;
      return;
    }

    container.innerHTML = `
      <h2 class="view-title">Historial</h2>
      ${rows
        .map(
          (r) => `
        <div class="card">
          <div class="flex-between">
            <h3>Semana del ${weekLabel(r.weekStart)}</h3>
            <span class="badge ${r.status === "closed" ? "badge-success" : r.status === "cancelled" ? "badge-danger" : "badge-warning"}">${
            r.status === "closed" ? "Cerrada" : r.status === "cancelled" ? "Cancelada" : "Abierta"
          }</span>
          </div>
          ${
            r.source === "settlement"
              ? `<div class="stat-grid mt-8">
                  <div class="stat-box"><div class="stat-label">Total</div><div class="stat-value">${formatCents(r.total)}</div></div>
                  <div class="stat-box"><div class="stat-label">Tu parte</div><div class="stat-value text-success">${formatCents(r.barberShare)}</div></div>
                  <div class="stat-box"><div class="stat-label">Good Barber</div><div class="stat-value">${formatCents(r.businessShare)}</div></div>
                </div>`
              : `<p class="text-muted mt-8">Semana en curso, todavía sin cerrar.</p>`
          }
        </div>
      `
        )
        .join("")}
    `;
  } catch (error) {
    container.innerHTML = `<div class="card text-danger">${escapeHtml(friendlyError(error))}</div>`;
  }
}

// ---------- Perfil ----------
export function renderBarberProfile(container, ctx) {
  container.innerHTML = `
    <h2 class="view-title">Perfil</h2>
    <div class="card">
      <div class="stat-label">Nombre</div>
      <p class="mt-8" style="font-weight:700">${escapeHtml(ctx.barber.name)}</p>
      <div class="stat-label mt-16">Correo</div>
      <p class="mt-8">${escapeHtml(ctx.profile.email)}</p>
      <div class="stat-label mt-16">Reparto</div>
      <p class="mt-8">${ctx.barber.default_percentage}% para ti / ${(100 - ctx.barber.default_percentage).toFixed(2)}% Good Barber</p>
    </div>

    ${tarjetaPushHTML()}

    <div class="card">
      <h3>Cambiar contraseña</h3>
      <div class="field mt-16">
        <label for="new-password">Nueva contraseña</label>
        <input id="new-password" type="password" minlength="8" autocomplete="new-password">
      </div>
      <button class="btn btn-primary btn-block" id="change-password-btn">Actualizar contraseña</button>
    </div>
  `;

  montarTarjetaPush(container, { barberId: ctx.barber.id });

  container.querySelector("#change-password-btn").addEventListener("click", async () => {
    const value = container.querySelector("#new-password").value;
    if (!value || value.length < 8) {
      toast("La contraseña debe tener al menos 8 caracteres.", "error");
      return;
    }
    showLoading(true, "Actualizando…");
    try {
      await updatePassword(value);
      toast("Contraseña actualizada.", "success");
      container.querySelector("#new-password").value = "";
    } catch (error) {
      toast(friendlyError(error), "error");
    } finally {
      showLoading(false);
    }
  });
}
