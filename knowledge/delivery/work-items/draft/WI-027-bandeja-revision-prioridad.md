# WI-027 — Bandeja del Prof. Junior: prioridad, orden y filtro por tipo de producto

Aplica a «Solicitudes en revisión» (Solicitudes pendientes), donde el Prof. Junior recibe la requisición.

## Cambios
- Columna **Prioridad** (Crítico, Alto, Medio, Bajo) y columna **Tipo de producto**.
- **Orden por defecto** por prioridad (Crítico → Bajo) y, a igual prioridad, la más antigua primero.
- **Ordenamiento en el encabezado** de todas las columnas: asc → desc → vuelve al orden por prioridad.
- **Filtro por tipo de producto** de selección múltiple (Insumo, Medicamento, Bien devolutivo, Reactivo).
- `VistaLista` admite orden y filtro de tipos de forma opcional; las otras bandejas no cambian.

## Mapeo de prioridades del legado a nivel (PROPUESTO, pendiente de validar)
| Nivel | Prioridades del legado |
|---|---|
| Crítico | Inmediato, Crítico 1 hora, Crítico 6 horas, Crítico 3 días, Resultado Crítico |
| Alto | Antes de 6 Horas, Neonatos - Primera Vez |
| Medio | Un Día |
| Bajo | Otros Días |
