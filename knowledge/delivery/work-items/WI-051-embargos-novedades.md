---
type: feat
id: WI-051
title: 'Embargos: novedades sobre la medida, bitácora y bloqueo de campos críticos'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-002
domains:
  - emb
code:
  - src/modules/emb/domain/novedades.ts
  - src/modules/emb/data-access/medida.service.ts
  - src/modules/emb/feature/medidas/medidas.component.ts
dependencies:
  - WI-049
summary: >-
  Novedades posteriores sobre una medida (levantamiento, suspensión, insolvencia, modificación de cuota o cuenta), con
  soporte obligatorio, bitácora de cambios y campos críticos no editables
created_at: 2026-12-18T00:00:00.000Z
source: user
source_title: Seguir con RM-EMB-002 y los cortes sin preguntas abiertas
---

# Embargos: novedades sobre la medida

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **Acción «Gestionar»** en cada fila de la bandeja: abre la medida con el formulario de novedad y su historial.
- **Novedades** (RULE-EMB-018 a 022, 106, 114 y 137):
  - *Nueva recepción de la solicitud:* deja en la bitácora que la solicitud volvió a llegar. Si la medida esperaba en cola, la procesa: pasa a «Nuevo» cuando llega antes del corte de nómina (día 20), el colaborador no tiene otra medida descontando y es la primera de la cola; si no, sigue «En cola» y la bitácora dice por qué. En una medida que ya descuenta queda anotada sin efecto. Registrar de nuevo el mismo pagaré hace lo mismo y no crea medida nueva.
  - *Levantamiento:* estado «Levantado»; detiene el descuento y la siguiente medida en cola pasa a «Nuevo».
  - *Suspensión:* estado «Suspendido» desde la fecha indicada; libera la cola (RULE-EMB-019).
  - *Auto de insolvencia:* estado «Suspendido por insolvencia»; exige fecha de recibido y fecha desde la cual aplica (RULE-EMB-114); **no aplica a alimentos** (excepción legal, RULE-EMB-020).
  - *Modificación de cuota o cuenta:* cambia la cuota o el porcentaje y, en alimentos, la cuenta del beneficiario; el saldo y el estado no cambian. Deja el «antes → después» (RULE-EMB-021).
- **Soporte obligatorio:** toda novedad exige la fecha de recibido y el oficio o auto que la respalda.
- **Bitácora** (CAP-EMB-09): cada radicación y cada novedad guardan fecha y hora, rol de quien la registró, detalle y soporte. Se ve en la ventana de la medida. Se guarda en `localStorage` (`emb.bitacora.v1`) y se borra con «Restablecer datos de demo».
- **Campos críticos no editables** (RULE-EMB-062): colaborador, entidad, número de proceso o pagaré, tipo de descuento, forma de cálculo y límite no se modifican tras la radicación; si cambian, se registra una medida nueva. Solo la modificación de cuota o cuenta actualiza condiciones.
- Las novedades **no notifican** al colaborador por correo (RULE-EMB-022).
- Una medida levantada, terminada o suspendida ya no admite novedades.

## Decisiones y supuestos
- **Cola por corte (RULE-EMB-137):** una medida que llega después del día 20 (parámetro `DIA_CORTE_NOMINA`, que en la práctica varía con festivos: RULE-EMB-108) o con otra de mayor prelación queda «En cola» y se procesa cuando la solicitud se recibe de nuevo. Así se entiende lo que el levantamiento llamaba «reactivación».
- **Medidas suspendidas:** no se reactivan; si una suspendida vuelve a llegar se registra una línea nueva (RULE-EMB-107). Q-EMB-008 sigue pendiente de confirmar con el funcional.
- **Insolvencia y cola:** se asume que libera la cola igual que la suspensión; el levantamiento del documento no lo dice expresamente.
- **Fecha de aplicación:** se guarda en la bitácora; el motor de liquidación todavía no la usa para decidir desde qué día deja de descontar (la medida pasa de inmediato a no liquidarse).
- **Usuario de la bitácora:** el prototipo no tiene autenticación; se anota el rol «Profesional de nómina».
- **Traslado entre juzgados:** solo cambian datos del juzgado (RULE-EMB-107); no se incluyó porque cambia la entidad, que es campo crítico. Pendiente de decidir si entra como modificación.
- **Paz y salvo y reenvío:** no generan efecto (RULE-EMB-106); el reenvío ya se rechaza al registrar.

## Fuera de este corte
- Aprobación de la novedad por un segundo perfil y adjuntar el archivo del oficio (hoy solo se anota su referencia).
- Reglas de la fecha «aplica desde» en la liquidación.

## Verificación
- Pruebas: dominio de novedades (6), corte de nómina (1), servicio (12 nuevas) y pantalla (3 nuevas).
- Pendiente: recorrido manual (Medidas > Gestionar).
