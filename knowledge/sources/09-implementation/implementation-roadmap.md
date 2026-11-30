# A30 — Roadmap de implementación (revisión 3: D-001..D-006)

Prototipo solo navegador, dentro del shell de pantalla única de `sum_proto` (D-009), con dos módulos (`sum-mod`, `req-mod`) sobre el mismo requerimiento y un expediente documental transversal.

```mermaid
flowchart LR
  F0[0 P0 de negocio Q-004/Q-007/Q-016] --> F1[1 Base: sum-mod/req-mod registries, modelos, máquina de estados, bitácora, servicios + semillas, IndexedDB, selector de rol]
  F1 --> F2[2 Expediente documental como drawer + RequerimientoContextService]
  F1 --> F3[3 Crear solicitud + stock + Consulta solicitudes + Mis Solicitudes]
  F3 --> F4[4 Despacho]
  F3 --> F5[5 Aprobaciones niveles 1-2 + adicionales + Devueltas]
  F5 --> F6[6 Tipo de compra + Cotizaciones/Tabulación + sobrecosto]
  F6 --> F7[7 Actualiza productos]
  F7 --> F8[8 Orden de compra + duplicidad + PDF + envío simulado]
  F8 --> F9[9 Recepción y cierre]
  F2 --> F9
  F9 --> F10[10 Informes de requisiciones]
  F10 --> F11[11 Pruebas Vitest + guion de demo multi-rol]
```
El expediente (F2) va temprano porque cada pantalla posterior le agrega documentos (RULE-027) y sirve de verificación visual durante el desarrollo.
