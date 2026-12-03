# WI-026 — Bandejas: ajuste de opciones del menú, prioridad, orden por encabezado y filtro por tipo de producto

Aplica a dos pantallas:
- «Solicitudes en revisión», donde el Prof. Junior recibe la requisición.
- «Consulta de solicitudes» (atajo «Solicitudes pendientes», Ctrl+D), con las mismas columnas, orden y filtro.

El módulo «Requisiciones» se conserva; este WI ajusta sus opciones y las de Suministros que duplican pantallas.

## Cambios
- Columna **Prioridad** (Crítico, Alto, Medio, Bajo) y columna **Tipo de producto**.
- **Orden por defecto** por prioridad (Crítico → Bajo) y, a igual prioridad, la más antigua primero.
- **Ordenamiento en el encabezado** de todas las columnas: asc → desc → vuelve al orden por prioridad.
- **Filtro por tipo de producto** de selección múltiple (Insumo, Medicamento, Bien devolutivo, Reactivo).
- Consulta de solicitudes: columnas Prioridad y Tipo de producto, encabezados ordenables (sin orden elegido, las más recientes primero) y filtro por tipo en el panel de filtros.
- `VistaLista` admite orden y filtro de tipos de forma opcional; las otras bandejas no cambian.
- **Filtro por tipo de producto como desplegable de selección múltiple** (componente compartido `app-multiselect-dropdown`), en revisión, Consulta y Mis Solicitudes.

## Aprobación (Aprobar solicitud y demás niveles de firma)
- El detalle de la solicitud se abre en un **panel lateral** (mismo patrón del Expediente) en lugar de la card al costado; la tabla de pendientes ocupa todo el ancho. Se cierra con «Cerrar» o sobre el velo.
- El grid de insumos del panel hace scroll horizontal en vez de desajustarse.
- **Aprobación masiva:** primera columna de casillas (con «marcar todas» de la página), barra «N solicitudes marcadas» y botón «Aprobar seleccionadas» con confirmación. Cada firma se revalida por separado y se informa «X de N aprobadas» con las que fallaron. Solo para roles con firma; en Sobrecosto, solo Gerencia. Rechazar sigue siendo individual.

## Crear solicitud
- «Crear Requisición» vuelve a llamarse **Crear solicitud** (menú, títulos, migas y guía de etapa) y se quita de Suministros › Compras: queda solo en Requisiciones. Convive con la opción reservada «Crear solicitud» (Ctrl+S) de Solicitudes; las rutas se distinguen por módulo y grupo.
- La grilla de insumos usa columnas proporcionales (`table-layout: fixed`) para no salirse de la card.

## Menú
- Íconos del riel: carrito de compras para **Suministros** y solicitud (documento con check) para **Requisiciones**.

## Mapeo de prioridades del legado a nivel (PROPUESTO, pendiente de validar)
| Nivel | Prioridades del legado |
|---|---|
| Crítico | Inmediato, Crítico 1 hora, Crítico 6 horas, Crítico 3 días, Resultado Crítico |
| Alto | Antes de 6 Horas, Neonatos - Primera Vez |
| Medio | Un Día |
| Bajo | Otros Días |
