# ERP Mockup - Prototipo de Compras y Suministros

Prototipo web del **módulo Compras y Suministros — Requerimiento de Insumos Médicos** del ERP SAHISmart (FCV): recorre el proceso desde la solicitud del servicio hasta el cierre por recepción de la orden de compra, con un **REQ-ID único** y un **expediente documental** por requerimiento.

Es un prototipo **sin backend**: los datos se guardan en el navegador (`localStorage` e IndexedDB), el catálogo, los proveedores, los correos y el envío de órdenes de compra son simulados, y nunca se escribe en la base de datos legada.

## Características

- **Shell principal (`AppShellComponent`)**: encabezado superior, barra lateral de módulos, menú jerárquico colapsable y área de trabajo única (una pantalla a la vez, sin ventanas MDI, atajos ni comandos).
- **Navegación por menús y búsqueda global**: filtrado en tiempo real sobre las opciones del módulo activo y búsqueda global entre todos los módulos.
- **Enrutamiento por slugs (`slug-router.ts`)**: sincronización de la URL (`/:moduleSlug/:formSlug`) con la interfaz activa.
- **Renderizado dinámico**: carga directa de componentes mediante `NgComponentOutlet` a partir del registro central (`form-registry.ts`); las opciones sin pantalla específica abren una vista genérica.
- **Demo multi-rol**: selector de rol en el encabezado (sin autenticación) y botón **Restablecer datos de demo**.

## Módulos

El prototipo admite navegación para cualquiera de los submenús de los módulos configurados en `menu-data.ts`. Los módulos con pantallas propias son:

- **Suministros (`sum-mod`)** — proceso de compra completo. Registra 8 pantallas con ids de menú `mnu_sum_*`:
  - Crear solicitud y Consulta de solicitudes (`soli_soli`, `soli_cons_soli`).
  - Visto bueno y Aprobar solicitud, con pestaña Sobrecosto (`soli_vsol`, `soli_asol`).
  - Cotizaciones, con pestañas RFQ, Ofertas, Validación técnica y Comparativo (`comp_coti`).
  - Orden de compra, con modal de duplicidad y bloque de envío con reintentos (`comp_orde`).
  - Transacciones de inventario: Recepción (`inve_tran`; ya no hay Despacho).
  - Actualiza productos: código, activación multisede y asociación de proveedor (`conf_actp`).
- **Requisiciones (`req-mod`)** — 15 opciones `mnu_req_*` que **reutilizan los mismos componentes y datos** de `sum-mod` (D-004): crear y consultar solicitudes, niveles de aprobación 1 y 2, tipo de compra, Tabulaciones (comparativo) y los 4 informes con exportación CSV.
- **Admisiones (`adm-mod`)**: Gestión de citas, Alertas de admisiones, Atención del paciente.
- **Contratos (`con-mod`)**: Asociar productos a contratos, Condiciones de tarifa, Contratante.
- **Administración de Aplicación (`apl-mod`)**: División política internacional, Documentos y valores de pago, Numeración.

### Proceso de compra (siete estados, D-014)

```
Solicitado → Aprobado → Verificado → Cotizado → Producto Creado → Orden de Compra → Recibido
 (firmas)    (existencias,  (Compras y    (RFQ, ofertas,  (código de un    (OC emitida y    (ingreso en
              homólogo,      Coordinación  revisión,        insumo nuevo)    enviada)         Bodega)
              tipo compra)   validan)      adjudicación)
```

- **Solicitado**: el Servicio registra y envía; la solicitud recibe cuatro firmas en orden: Especialista, Jefe del Servicio, Gerencia y Analista Junior de Calidad; la última la pasa a Aprobado.
- **Aprobado**: el Profesional Junior de Compras y el Auxiliar validan existencias o homólogo con la Coord. de Planeación e Insumos Médicos, confirma con el servicio y asigna el tipo de compra. Salidas: existencias (Recibido), homólogo (OC) o verificación para cotizar.
- **Verificado**: Compras y la Coordinación validaron y hay tipo de compra; solo así se envía la RFQ.
- **Cotizado**: la oferta no se selecciona sin concepto favorable de la Coord. y del Especialista y confirmación del servicio.
- **Producto Creado**: solo para insumos nuevos (catalogación del código).
- No hay devolución ni rechazo. Solo el Servicio solicitante cancela, antes de emitir la OC, y la cancelación es una marca de cierre, no un estado.
- Las pantallas muestran estos siete nombres; internamente el sistema conserva el estado detallado (visible al pasar el cursor sobre la etiqueta). `Requerimiento.estado` es siempre uno de los siete (`domain/flujo-compras.ts`); `etapa` guarda el paso interno dentro del estado (`domain/etapas-requerimiento.ts`) y `domain/migracion-estados.ts` los relaciona y migra los datos guardados con el modelo anterior de 20 estados. Son lógica pura; los servicios persisten el resultado y registran la trazabilidad.

### Roles (demo)

| Rol | Actúa en |
|---|---|
| Servicio solicitante | Crear/enviar y cancelar solicitudes, aval técnico (solo ve su ubicación) |
| Especialista | Firma de nivel 1 y concepto técnico sobre las ofertas |
| Jefe del Servicio | Firma de nivel 2 (solo ve su ubicación) |
| Gerencia | Firma de nivel 3 y aprobación de sobrecosto |
| Analista Junior de Calidad | Firma de nivel 4 (la última pasa la solicitud a Aprobado) |
| Profesional Junior de Compras | Con las cuatro firmas, valida existencias/homólogo y opera la cotización y la OC con el Auxiliar |
| Auxiliar de Compras | Validación, tipo de compra, RFQ, ofertas, comparativo, creación de códigos, OC y envío |
| Coord. de Planeación e Insumos Médicos | Validación de existencias/homólogo y concepto sobre las ofertas |
| Bodega/Almacén | Recepción de la mercancía (Orden de Compra → Recibido) |

## Datos y persistencia

- Metadatos en `localStorage` con claves `sum.*.v1` (requerimientos, trazabilidad, ofertas, órdenes de compra, etc.); binarios PDF del expediente en IndexedDB (`sum-expediente`). Si no hay almacenamiento disponible, se usa memoria.
- Los adjuntos son solo **PDF de hasta 10 MB**; los documentos del sistema se generan como PDF, se versionan y no se pueden eliminar.
- **Restablecer datos de demo** limpia todo y vuelve al rol Servicio solicitante.
- Catálogos, proveedores, existencias y usuarios son datos ficticios en `modules/sum-mod/data/` (no provienen del sistema legado). Varias reglas son valores *PROPUESTO* pendientes de validar; están listadas en el guion de demo.

## Estructura principal

- `src/app/core/shell/components/app-shell/`: shell principal (encabezado, barra de módulos, menú lateral y área de trabajo).
- `src/app/core/shell/components/menu-node/`: renderizado recursivo de nodos del menú jerárquico.
- `src/app/core/shell/form-registry.ts`: registro central (`APP_FORMS`) que asocia identificadores de menú con sus componentes; combina los registros de cada módulo.
- `src/app/core/shell/menu-data.ts`: definición de módulos y árboles de navegación.
- `src/app/core/shell/services/slug-router.ts`: resolución y generación de slugs para rutas profundas.
- `src/app/core/storage/`: acceso seguro a `localStorage` (`safe-storage.ts`) y binarios en IndexedDB (`documento-storage.ts`).
- `src/app/modules/sum-mod/`: módulo Suministros, con `sum-mod.registry.ts` y las carpetas:
  - `pages/` (una carpeta por pantalla), `services/` (estado en servicios *root* con signals), `domain/` (lógica pura: máquina de estados, PDF, CSV, mensajes guía), `models/`, `data/` (semillas) y `shared/` (expediente documental, bandejas, aprobaciones).
- `src/app/modules/req-mod/req-mod.registry.ts`: registro de Requisiciones (reutiliza las pantallas de `sum-mod`).
- `src/app/modules/{adm,con,apl}-mod/`: módulos con vistas mockeadas.

## Comandos

```bash
# Servidor de desarrollo
npm start

# Compilación de producción
npm run build

# Pruebas unitarias (Vitest + fake-indexeddb)
npm test -- --watch=false
```

## Documentación y metodología (Kaddo)

El trabajo se organiza con **Kaddo** (configuración en `.kaddo/`) y una base de conocimiento en `knowledge/`:

- `knowledge/knowledge.md`: punto de entrada (propósito, arquitectura, restricciones activas y mapa de la base).
- `knowledge/business/`, `knowledge/product/`, `knowledge/tech/`: negocio, producto (capacidades, reglas y estados) y técnica (decisiones, contratos).
- `knowledge/sources/`: levantamiento funcional original (**no modificar**).
- `knowledge/delivery/`: `roadmap.md`, `work-items/` (un archivo por Work Item), `demo-script.md` (guion de demo multi-rol) y `test-traceability.md` (matriz TEST ↔ regla ↔ spec).

## Contribuir

- **Commits**: [Conventional Commits](https://www.conventionalcommits.org/) obligatorios (`feat`, `fix`, `docs`, `test`, `chore`, …). Un commit = un cambio lógico; el scope se omite salvo que sea el identificador de la tarea (`wi-001`, `review-003`). Se valida con `commitlint` y un hook de `husky` (`.husky/commit-msg`); no usar `--no-verify`. Ver `CLAUDE.md`.
- **Pruebas**: cada Work Item deja sus specs; los escenarios de prueba (`TEST-001..046`) están trazados en `knowledge/delivery/test-traceability.md`.
