---
type: feat
id: WI-054
title: 'Embargos: prenómina, bandeja consolidada de revisión y aprobación antes del cierre'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-005
domains:
  - emb
code:
  - src/modules/emb/domain/prenomina.ts
  - src/modules/emb/data-access/liquidacion.service.ts
  - src/modules/emb/feature/liquidacion/liquidacion.component.ts
dependencies:
  - WI-050
  - WI-052
summary: >-
  Bandeja por colaborador con lo que se descuenta, lo que quedó limitado o bloqueado, aprobación de la prenómina como
  punto de control obligatorio antes del cierre, e informe de inactividades temporales
created_at: 2026-12-19T00:00:00.000Z
source: user
source_title: Avanzar lo que se pueda de los cortes pendientes
---

# Embargos: prenómina y bandeja de revisión

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **Bandeja «Revisión por colaborador»** en la pantalla de liquidación (CAP-EMB-15): una fila por colaborador con número de medidas, cuota calculada, valor a descontar, pendiente por tope, neto resultante tras todas sus medidas, estado de revisión y observaciones. Estados: **Lista** (sin novedad), **Revisar** (limitada por tope, no se descuenta por algún motivo o con alerta) y **Bloqueada** (tiene medidas sin revisión de calidad).
- **Aprobar prenómina:** nuevo punto de control. «Cerrar liquidación» solo se habilita con la prenómina aprobada; si hay filas bloqueadas no se puede aprobar. La aprobación guarda fecha, quién y el total aprobado.
- **La aprobación vale solo para ese cálculo:** guarda una huella (medida, descuento y pendiente de cada línea). Si después cambia algo (una suspensión, una novedad, una revisión), la aprobación se pierde, se avisa y hay que aprobar de nuevo.
- **Informe de inactividades temporales** (CAP-EMB-16): aviso con los colaboradores cuya medida no se descuenta por incapacidad o licencia de 30 días.
- La aprobación y el estado se guardan en `localStorage` (`emb.prenomina-aprobaciones.v1`) y se borran con «Restablecer datos de demo».

## Decisiones y supuestos
- **Q-EMB-095 sigue abierta:** se mantiene que el saldo de la medida baja solo al cerrar, no al calcular la prenómina.
- **Un solo aprobador:** el prototipo usa el mismo usuario demo; separar quién calcula de quién aprueba queda pendiente de definir con el funcional.
- **Informe simple:** es un aviso en pantalla, no un archivo; exportarlo a Excel queda para un corte posterior.

## Fuera de este corte
- Aprobación en dos niveles y notificación al aprobador.
- Exportar la bandeja a Excel.
- Prenómina de prestaciones y de liquidación de contrato (depende de RM-EMB-004b).

## Verificación
- Pruebas: dominio de la prenómina (4), servicio de liquidación (4 nuevas) y pantalla (2 nuevas).
- Pendiente: recorrido manual en Liquidación (aprobar, ver el cierre habilitado, cambiar una medida y ver la aprobación desactualizada).
