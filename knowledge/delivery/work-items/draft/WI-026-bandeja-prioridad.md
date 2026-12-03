# WI-026 — Bandejas: ajuste de opciones del menú, prioridad, orden por encabezado y filtro por tipo de producto

Aplica a dos pantallas:
- «Solicitudes en revisión», donde el Prof. Junior recibe la requisición.
- «Consulta de solicitudes» (atajo «Solicitudes pendientes», Ctrl+D), con las mismas columnas, orden y filtro.

El módulo «Requisiciones» se conserva (WI-027); este WI solo ajusta sus opciones existentes en el menú cuando duplican pantallas de Suministros.

## Cambios
- Columna **Prioridad** (Crítico, Alto, Medio, Bajo) y columna **Tipo de producto**.
- **Orden por defecto** por prioridad (Crítico → Bajo) y, a igual prioridad, la más antigua primero.
- **Ordenamiento en el encabezado** de todas las columnas: asc → desc → vuelve al orden por prioridad.
- **Filtro por tipo de producto** de selección múltiple (Insumo, Medicamento, Bien devolutivo, Reactivo).
- Consulta de solicitudes: columnas Prioridad y Tipo de producto, encabezados ordenables (sin orden elegido, las más recientes primero) y filtro por tipo en el panel de filtros.
- `VistaLista` admite orden y filtro de tipos de forma opcional; las otras bandejas no cambian.

## Mapeo de prioridades del legado a nivel (PROPUESTO, pendiente de validar)
| Nivel | Prioridades del legado |
|---|---|
| Crítico | Inmediato, Crítico 1 hora, Crítico 6 horas, Crítico 3 días, Resultado Crítico |
| Alto | Antes de 6 Horas, Neonatos - Primera Vez |
| Medio | Un Día |
| Bajo | Otros Días |
