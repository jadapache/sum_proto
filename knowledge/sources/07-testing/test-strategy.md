# A26 — Estrategia de pruebas
**Objetivo:** verificar reglas RULE-001..024, transiciones TR-01..26 y features 001..025.
**Niveles:** unitarias (servicio de dominio / máquina de estados, cobertura 100 % de transiciones), integración de servicios `sum-mod` con Vitest + jsdom (`ng test`, ya configurado en el mockup) usando semillas y outbox de correo con fallo inyectable y `fake-indexeddb` para el expediente (PROPUESTO), E2E UI (flujos felices y bloqueantes dentro del shell de pantalla única; herramienta no incluida en el mockup — PROPUESTO Playwright), regresión (suite TEST-0xx completa por release).
**Datos:** semillas: 4 sedes, 3 bodegas, 3 productos tipo 3 (uno con stock, uno sin stock, uno inexistente), 3 proveedores, usuarios por rol, una OC abierta para probar duplicidad, mock de correo con fallo configurable.
**Entrada:** GATE 3 aprobado; Q-007, Q-013, Q-016 resueltas o asumidas explícitamente.
**Salida:** 100 % de TEST P0 pasan; sin defectos bloqueantes; trazabilidad TEST↔RULE completa.
**Riesgos:** reglas pendientes; UI no inspeccionada.
