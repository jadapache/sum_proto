---
type: feat
id: WI-049
title: 'Embargos: andamiaje del módulo y registro de medidas (fase 1)'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-001
domains:
  - emb
code:
  - src/modules/emb/index.ts
  - src/modules/emb/emb.registry.ts
  - src/modules/emb/domain/models/medida.model.ts
  - src/modules/emb/domain/registro-medida.ts
  - src/modules/emb/data-access/medida.service.ts
  - src/modules/emb/data-access/data/embargos.seed.ts
  - src/modules/emb/feature/medidas/medidas.component.ts
dependencies: []
summary: >-
  Módulo emb (alias @sahi/emb) registrado en el shell, con bandeja de medidas y formulario de registro:
  validaciones, prelación, estado inicial, cola y levantamiento que activa la siguiente medida
created_at: 2026-12-18T00:00:00.000Z
source: user
source_title: Empezar a desarrollar Embargos con el conocimiento levantado
---

# Embargos: andamiaje del módulo y registro de medidas

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **Módulo `src/modules/emb`** con las capas `domain`, `data-access` y `feature` de `sum`, alias `@sahi/emb`, dominio `emb` en `.kaddo/config.yml` y regla de arquitectura (sin importar otros módulos).
- **Menú:** «Embargos y Retenciones > Medidas» dentro de Administración de personal > Procesos (`mnu_adp_proc_atpe_embr_medi`).
- **Bandeja de medidas** (grilla compartida) con consecutivo, colaborador, tipo, cálculo, límite y estado.
- **Registro de medida** con los bloques 1 a 4 del formulario (CAP-EMB-01, 02, 08): colaborador buscado por identificación, entidad o juzgado con selector que filtra por nombre o NIT, y solicitud de creación de tercero en una ventana (tipo, nombre, NIT y observaciones; no deja pedir uno que ya existe), número de proceso o pagaré, tipo de descuento, fórmula, valor, límite o «sin límite», fecha de recepción real y, solo en alimentos, banco y cuenta del beneficiario.
- **Prelación y cola** (CAP-EMB-03): estado inicial «Nuevo», «En cola» (el colaborador ya tiene otra medida vigente) o «Pendiente por tercero»; orden por jerarquía y antigüedad.
- **Levantamiento** (CAP-EMB-06, parcial): detiene la medida y activa la siguiente en cola.

## Reglas aplicadas
RULE-EMB-001, 013, 095, 098, 099, 105, 106, 107, 116 y 123 (ver `product/embargos.md`).

## Fuera de este corte
Notificación al colaborador (CAP-EMB-04), revisión de calidad (CAP-EMB-05), bitácora y bloqueo de campos críticos (CAP-EMB-09), carga de soportes, plano del Banco Agrario (CAP-EMB-07), suspensión e insolvencia desde la pantalla, y toda la fase 2 (liquidación) y la fase 3 (pago y reporte).

## Decisiones y supuestos
- **Datos demo ficticios** en memoria (colaboradores, terceros y tres medidas); ninguna cédula, nombre o cuenta es real.
- **Reenvío:** el mismo pagaré del mismo colaborador y tercero no crea medida nueva (RULE-EMB-098 y 106). El registro lo rechaza con un mensaje; es una lectura `PROPUESTA` de «vuelve a llegar no genera nada nuevo».
- **Concurrencia:** toda medida sobre un colaborador con otra vigente espera en cola. Si conviven mientras no superen el 50 % está abierto en Q-EMB-034.
- **Practicantes y aprendices:** la pantalla solo avisa (RULE-EMB-099); qué hacer con las medidas ya activas está abierto en Q-EMB-096.
- **Límite:** «sin límite» por defecto; el límite opcional de 100 millones está pendiente de decisión (Q-EMB-071).
- **SMMLV:** no entra en este corte; cuando entre será una constante parametrizada por año (RULE-EMB-088).

## Verificación
- Pruebas: dominio (15), servicio (7) y pantalla (7); suite completa (551 pruebas) y `ng build` en verde.
- Pendiente: recorrido manual en el navegador por quien valide (abrir Administración de personal > Procesos > Embargos y Retenciones > Medidas).
