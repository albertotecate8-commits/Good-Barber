# Dashboard — KPIs y jerarquía (skill kpi-dashboard-design, 29 nov 2026)

Público: el propietario, desde su iPhone, varias veces al día (nivel
**operativo**, diario) y al cierre de semana o mes (nivel **táctico**).
Regla de la skill: 5–7 KPIs, cada uno con contexto (comparación o tendencia),
metodología visible y sin métricas de vanidad.

## KPIs elegidos

| # | KPI | Cálculo (visible en la app) | Contexto | Fuente hoy | Calidad |
|---|---|---|---|---|---|
| 1 | Clientes atendidos (día, semana o mes) | Servicios registrados en el periodo | % contra el mismo tramo del periodo anterior (p. ej. 1–29 nov contra 1–29 oct) | `service_logs` | Manual |
| 2 | Tendencia de clientes | Los mismos conteos de los últimos 5 periodos | Barra del periodo actual resaltada | `service_logs` | Manual |
| 3 | Uso por estación (Silla 1, Silla 2, Mesa 1, Mesa 2) | Servicios registrados con esa estación | Ranking dentro del periodo | `service_logs.station_id` | Manual |
| 4 | Ocupación por estación | Segundos ocupados ÷ segundos observados | Hoy | `station_occupancy_daily` (motor de visión) | Real, **Fase 2**: hoy «Sin datos aún» |
| 5 | Estado de cada cámara y estación | Último latido de la cámara; estado libre/ocupada | En vivo | `camera_overview`, `station_live_state` | Real, **Fase 2**: hoy «Sin conexión» / «Sin datos aún» |
| 6 | Modo nocturno | Fuera del horario confirmado de cada negocio | Arco del día: horario abierto vs. cerrado y hora actual | `business_hours` | Configuración real |

Ingresos, ticket, comisiones y productividad por empleado siguen en
Inicio y Reportes (ya entregados); el dashboard nuevo no los duplica.

## Jerarquía

```
Inicio (resumen ejecutivo: hoy, semana, mes, comparativo por negocio)
├── Dispositivos  → cámaras y estaciones, filtros por negocio
│     └── Controlador de una estación → ajustes reales de detección
├── Análisis      → KPI 1 + tendencia + uso por estación (drill-down)
│     └── Reportes completos (ingresos, empleados, CSV)
└── Perfil        → ajustes, usuarios, seguridad, cuenta
```

## Reglas de datos

- Sin datos reales: se muestra 0 y «Sin datos aún». Nunca cifras inventadas.
- Vista de ejemplo solo con `?ejemplo=1`, con aviso fijo «Datos de ejemplo:
  no son de tu negocio»; no se guarda nada.
- La cámara mide estaciones; nunca identifica personas. Clientes y
  productividad vienen del registro manual.
