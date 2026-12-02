---
type: feature
id: WI-017
title: "En Revisión: validación de existencias y homólogo, confirmación del servicio y tres salidas"
knowledge_level: K1
status: draft
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/services/revision.service.ts"
  - "src/app/modules/sum-mod/pages/revision-solicitudes/**"
  - "src/app/modules/sum-mod/domain/requerimiento-state-machine.ts"
  - "src/app/modules/sum-mod/services/requerimiento.service.ts"
  - "src/app/modules/sum-mod/data/seed.mock.ts"
  - "src/app/modules/sum-mod/sum-mod.registry.ts"
created_at: 2026-12-02
source: user
source_title: "Replantear la lógica del negocio: roles y estados de la solicitud (D-011)"
source_context: "Tercer WI de RM-012. En Revisión equivale a APROBADO en el modelo vigente."
dependencies:
  - "WI-016"
summary: "Compras y la Coord. de Planeación validan existencias u homólogo, el servicio confirma y la revisión cierra por existencias, homólogo o cotización"
---

# En Revisión

> Type: feature · Level: K1 · Estado: draft

## Alcance
- `enviar` ya **no desvía a Despacho** por stock: toda solicitud queda Pendiente de firmas. La existencia se muestra solo como dato informativo.
- `RevisionService`: validaciones de existencia u homólogo por el Auxiliar/Profesional Junior (ACT-05/ACT-10) y por la Coord. de Planeación e Insumos Médicos (ACT-11); confirmación del servicio (WhatsApp, correo o teléfono) con nota obligatoria como evidencia.
- Tres salidas, que ejecuta Compras (ACT-05/ACT-10):
  - Existencias confirmadas (ambas validaciones «Hay» + servicio) → atendida (Recibido), TR-10b.
  - Homólogo confirmado (ambas validaciones + servicio) → orden de compra, TR-10c.
  - Sin existencias ni homólogo → cotización: sigue por Tipo de compra y RFQ.
- Pantalla «Solicitudes en revisión» registrada en `mnu_sum_proc_soli_spen` (Solicitudes pendientes).
- Usuarios demo: `junior` (ACT-10), `coordinacion` (ACT-11) y `especialista` (ACT-12); ACT-05 pasa a «Auxiliar de Compras».

## Fuera de alcance
- La OC por homólogo exige adjudicación y código: se completa en WI-019 (Enviado y Recibido).
- Rol del Especialista en la validación de ofertas: WI-018.
- Retiro de la pantalla de Despacho y de los estados anteriores: WI-020.

## Verificación
- `ng test`: 339 pruebas en verde; `ng build` sin errores.
- Pruebas nuevas: servicio (validaciones, salidas, roles, estado), pantalla (recorrido de existencias, solo lectura) y máquina (TR-10b/TR-10c).
- Sin verificación en navegador (pruebas de DOM en jsdom).
