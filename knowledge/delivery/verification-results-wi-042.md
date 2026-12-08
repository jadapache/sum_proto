---
type: verification-results
work_item: WI-042
status: draft
created_at: 2026-12-07
---

# Resultados de verificación — WI-042

> **La comparación visual pantalla por pantalla contra los tableros NO se realizó.** Se levantó `ng serve` y se abrió la app en Chrome (Claude in Chrome); la página cargó y se comprobó que los casos de demo quedaron sembrados, pero la captura de pantalla del navegador falló (tiempo de espera del renderizador) y no se recorrieron las pantallas. Cada tablero queda **pendiente de verificación manual** con el rol y los datos indicados.

## 1. Puerta automática

| Comprobación | Resultado |
|---|---|
| `ng test` | 56 archivos, **442 tests pasan** |
| `ng build` | Correcto. Advertencias ya conocidas: presupuesto inicial y CSS (`division-politica`, `crear-solicitud`, `app-shell`) y `DecimalPipe` sin usar en `ExpedienteDrawerComponent` |
| Carga en navegador (`ng serve`, Chrome) | La app abre; `localStorage` tiene `sum.demo.casos.v1 = true` y 29 requerimientos con los estados de la sección 6 |

## 2. Pantallas contra tableros

| Tablero | Pantalla del prototipo | Rol | Datos | Resultado |
|---|---|---|---|---|
| Main (Solicitudes) | Requerimientos › Consultar | Varios | 12 casos de Main | Pendiente de verificación manual |
| Aprobar / Firma | Consultar + barra masiva + modal «Firmar aprobación» | Gerencia | 5, 11, 12 | Pendiente de verificación manual |
| Asignación | Consultar + modal «Asignar requerimientos» | Jefe de Compras | 8, 18, 22; auxiliares 6/9/4 | Pendiente de verificación manual |
| NuevaSolicitud / NuevaSolicitudModal | Pestaña Requerimiento + «Listado de atenciones» | Servicio solicitante | búsqueda `Cat*7` | Pendiente de verificación manual |
| Detalle / DetalleExistencias / DetalleHomologo | Expediente del 3 | Coord. Planeación | requerimiento 3 | Pendiente de verificación manual |
| CotizacionLista | Cotizaciones | Ana María Ríos | 16, 17, 9, 19 | Pendiente de verificación manual |
| Cotizacion / CotizacionProveedores | Espacio del 16 + «Agregar proveedores» | Ana María Ríos | requerimiento 16 | Pendiente de verificación manual |
| Codigo | Solicitudes de código | Tablas Básicas | 21, 20, 18 | Pendiente de verificación manual |
| OrdenCompra | Orden de compra (duplicidad) | Ana María Ríos | 16 contra OC 12 | Pendiente de verificación manual |
| Menu | Menú Suministros › Insumos | Cualquiera | — | Pendiente de verificación manual |
| (sin tablero) | Recepción en bodega | Bodega/Almacén | requerimiento 4 | Pendiente de verificación manual |

## 3. Diferencias conocidas por datos (a confirmar en la verificación)

| Id | Diferencia | Causa |
|---|---|---|
| H-01 | Asignación: «Requieren mi acción 3» (8, 18, 22) en vez de 4 (16–19) | Los tableros Asignación y Cotizaciones muestran instantes distintos: 16, 17 y 19 se sembraron asignados y en cotización |
| H-02 | Requerimiento 16 con 1 insumo (catéter × 10), el tablero Asignación dice 3 | La cotización solo admite un insumo (WI-024 absorbido) y la OC del 16 es de un solo insumo |
| H-03 | Total de Main 29 resultados, el tablero dice 47 | El 47 es ilustrativo |
| H-04 | Espacio del 16: MedEquip y Distribuciones Hospitalarias tienen el mismo estado (un solo vencimiento por RFQ); los tres «Por enviar» no se siembran (viven en memoria) | Modelo de WI-038 |
| H-05 | «Última cotización» del modal de proveedores muestra «—» para Medicorp, MediTech y Medical Import | No hay cotizaciones previas sembradas de esos proveedores |
| H-06 | Modal de existencias: consignación por bodega (`CSH-CONS`, `ICV-CONS`) sin nombre del proveedor; antecedentes sin cantidad | El modelo de stock y antecedentes no tiene esos campos |
| H-07 | La búsqueda `Cat*7` devuelve 6 productos (también los homólogos del catéter); el tablero muestra 3 | Los homólogos del tablero DetalleHomologo también contienen «Cat…7» |
| H-08 | Servicio «UCI» se muestra como «UCI Adultos» | Ubicación existente del catálogo |
| H-09 | 16, 17 y 19 (etapa EN_COTIZACION) se mostraban con estado «Cotizado»; el plan 3.1 reserva Cotizado para el proveedor adjudicado | Corregido: EN_COTIZACION y EN_COMPARATIVO se muestran Verificado; Cotizado empieza en la adjudicación |
