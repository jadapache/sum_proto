---
type: feature
id: WI-019
title: "Enviado: orden de compra por homólogo sin adjudicación ni código nuevo"
knowledge_level: K1
status: draft
phase: now
initiative: RM-012
domains:
  - sum-mod
code:
  - "src/app/modules/sum-mod/services/orden-compra.service.ts"
  - "src/app/modules/sum-mod/models/orden-compra.model.ts"
  - "src/app/modules/sum-mod/pages/orden-compra/**"
  - "src/app/modules/sum-mod/domain/requerimiento-state-machine.ts"
created_at: 2026-12-02
source: user
source_title: "Replantear la lógica del negocio: roles y estados de la solicitud (D-011)"
source_context: "Quinto WI de RM-012. Enviado equivale a EN_ORDEN_COMPRA … OC_ENVIADA en el modelo vigente."
dependencies:
  - "WI-018"
summary: "Cuando En Revisión confirma el homólogo, Compras emite la OC fijando proveedor y valor, sin comparativo, adjudicación ni creación de código"
---

# Enviado

> Type: feature · Level: K1 · Estado: draft

## Alcance
- **OC por homólogo:** una solicitud que sale de En Revisión por homólogo llega a la OC sin adjudicación. `OrdenCompraService.esHomologo` la reconoce; `generarBorrador` recibe proveedor, valor unitario e IVA (`DatosHomologoOC`) y marca la OC con `origen: 'HOMOLOGO'`. La ruta con adjudicación no cambia (`origen: 'ADJUDICACION'`).
- **Códigos sembrados:** en el homólogo de un código del catálogo vigente no se exige asociación proveedor‑insumo (el catálogo sembrado no registra proveedores); sí se exigen código activo, duplicidad y datos de entrega/pago.
- **Roles:** el Profesional Junior (ACT-10) también prepara y emite la OC (máquina de estados y servicio).
- **Pantalla Orden de compra:** chip «Por homólogo» y campos de proveedor, valor e IVA antes de «Preparar OC».
- Envío, recepción en Bodega y cierre conservan su lógica vigente (EN_ORDEN_COMPRA → OC_ENVIADA → ATENDIDO/CERRADO ≈ Enviado → Recibido).

## Fuera de alcance
- Envío de la OC solo por Auxiliar (ACT-05): sin cambio.
- Unificación de nombres de estado, retiro de lo obsoleto y migración de datos: WI-020.

## Verificación
- `ng test` y `ng build` en verde; pruebas nuevas en `orden-compra-homologo.service.spec.ts`.
- Sin verificación en navegador.
