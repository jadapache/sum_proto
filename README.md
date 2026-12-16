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

- **Suministros (`modules/sum`)** — proceso de compra completo (RM-014, D-015). La sección **Insumos** del menú reúne:
  - **Requerimientos** (`soli_spen`; Ctrl+S abre la pestaña «Requerimiento»): pestañas **Requerimiento** (nuevo / corregir y reenviar) y **Consultar** (grilla con selección múltiple, «Requieren mi acción N», aprobación en lote con modal «Firmar aprobación», asignación del Jefe de Compras y expediente en panel lateral con la validación de Planeación).
  - **Cotizaciones** (`comp_coti`): lista «Requerimientos por cotizar» con «Mis asignadas» y un espacio por requerimiento (seguimiento de RFQ, «Agregar proveedores», cuadro comparativo y adjudicación).
  - **Solicitudes de código** (`conf_actp`): Tablas Básicas revisa, crea y activa el código en las 4 sedes o devuelve al auxiliar.
  - **Orden de compra** (`comp_orde`): OC asistida; la duplicidad **bloquea** y solo ofrece «Ver orden existente»; envío en PDF con reintento.
  - **Recepción en bodega** (`inve_tran`): la recepción total cierra el requerimiento.
  - La sección **Informes** conserva los 4 informes con exportación CSV (`mnu_sum_info_*`). El módulo Requisiciones ya no existe en el menú.
- **Admisiones (`modules/adm`)**: Gestión de citas, Alertas de admisiones, Atención del paciente.
- **Contratos (`modules/contr`)**: Asociar productos a contratos, Condiciones de tarifa, Contratante.
- **Administración de Aplicación (`modules/apl`)**: División política internacional, Documentos y valores de pago, Numeración.

### Proceso de compra (nueve estados, D-015)

```
Pendiente → Aprobado → Verificado → Cotizado → Orden de Compra → Cerrado
 (3 firmas)  (Planeación   (Jefe de Compras  (adjudicado;     (OC enviada)     (Bodega
             valida por     asigna; Auxiliar   código si hace                    recibe)
             insumo)        cotiza)            falta)
Salidas: Devuelto (rechaza Especialista o Jefe) · Rechazado (rechaza Gerencia) · Atendido sin compra (homólogo o existencia)
```

- **Pendiente**: el Servicio registra el requerimiento (Id entero autoincremental) y recibe tres firmas en orden: Especialista, Jefe del Servicio y Gerencia (Gerencia también en lote). Cada firma guarda usuario, fecha y hora. El rechazo exige observación: del Especialista o del Jefe → **Devuelto** («Corregir y reenviar» vuelve a Pendiente); de Gerencia → **Rechazado**.
- **Aprobado**: la Coord. de Planeación e Insumos Médicos revisa por insumo en el expediente (existencias CSH/HIC/ICV, consignación, antecedentes, homólogo, «¿Cubre la necesidad?») y pulsa «Confirmar validación»: si cubre → **Atendido sin compra**; si no → **Verificado**.
- **Verificado**: el Jefe de Compras asigna un Auxiliar (responsable y fecha); el Auxiliar envía la RFQ y sigue las respuestas.
- **Cotizado**: proveedor adjudicado (justificación solo si no es la oferta de menor valor). Si el producto no tiene código activo, el Auxiliar solicita el código y Tablas Básicas lo crea (el estado sigue en Cotizado).
- **Orden de Compra**: OC emitida y enviada. **Cerrado**: Bodega registró la recepción total.
- Solo el Servicio cancela (marca de cierre, no estado). `Requerimiento.estado` es uno de los nueve (`domain/flujo-compras.ts`); `etapa` guarda el paso interno (`domain/etapas-requerimiento.ts`).

### Roles (demo)

| Rol | Actúa en |
|---|---|
| Servicio solicitante | Crea y corrige/reenvía requerimientos devueltos; cancela (solo ve su ubicación) |
| Especialista | Firma de nivel 1 (aprueba o devuelve) |
| Jefe del Servicio | Firma de nivel 2 (aprueba o devuelve; solo ve su ubicación) |
| Gerencia | Firma de nivel 3, también en lote (aprueba o rechaza) |
| Coord. de Planeación e Insumos Médicos | Validación por insumo en el expediente |
| Jefe de Compras | Asigna los Verificados a un Auxiliar de Compras |
| Auxiliar de Compras (Auxiliar de Compras, Ana María Ríos, Carlos Mendoza, Laura Vélez) | RFQ, comparativo y adjudicación, solicitud de código y OC |
| Tablas Básicas | Revisa las solicitudes de código, crea y activa el código o devuelve |
| Bodega/Almacén | Recepción en bodega (Orden de Compra → Cerrado) |

## Datos y persistencia

- Metadatos en `localStorage` con claves `sum.*.vN` (requerimientos, trazabilidad, ofertas, órdenes de compra, etc.); binarios PDF del expediente en IndexedDB (`sum-expediente`). Si no hay almacenamiento disponible, se usa memoria.
- Los adjuntos son solo **PDF de hasta 10 MB**; los documentos del sistema se generan como PDF, se versionan y no se pueden eliminar.
- Al abrir la app por primera vez se cargan los **casos de demo** de los tableros (marca `sum.demo.casos.v1`; `data/casos-demo.mock.ts`). **Restablecer datos de demo** limpia todo, vuelve a cargarlos y deja el rol Servicio solicitante. Guion: `knowledge/delivery/demo-script.md`.
- Catálogos, proveedores, existencias y usuarios son datos ficticios en `modules/sum/data-access/data/` (no provienen del sistema legado). Varias reglas son valores *PROPUESTO* pendientes de validar; están listadas en el guion de demo.

## Estructura principal

- `src/app/core/shell/components/app-shell/`: shell principal (encabezado, barra de módulos, menú lateral y área de trabajo).
- `src/app/core/shell/components/menu-node/`: renderizado recursivo de nodos del menú jerárquico.
- `src/app/core/shell/form-registry.ts`: registro central (`APP_FORMS`) que asocia identificadores de menú con sus componentes; combina los registros de cada módulo.
- `src/app/core/shell/menu-data.ts`: definición de módulos y árboles de navegación.
- `src/app/core/shell/services/slug-router.ts`: resolución y generación de slugs para rutas profundas.
- `src/libs/common/storage/` (`@sahi/common`): acceso seguro a `localStorage` (`safe-storage.ts`) y binarios en IndexedDB (`documento-storage.ts`).
- `src/modules/sum/` (`@sahi/sum`): módulo Suministros; su única entrada pública es `index.ts` (registro de pantallas y atajos). Capas internas:
  - `domain/` (lógica pura y modelos: máquina de estados, PDF, CSV, mensajes guía), `data-access/` (servicios *root* con signals y semillas), `feature/` (una carpeta por pantalla, y `compartido/` para componentes con servicios como el expediente) y `ui/` (componentes sin servicios).
- `src/modules/{adm,apl,contr}/` (`@sahi/adm`, `@sahi/apl`, `@sahi/contr`): módulos base con vistas mockeadas, cada uno con su `index.ts`.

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
