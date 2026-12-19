---
type: feat
id: WI-053
title: 'Embargos: carga inicial de medidas vigentes desde el histórico'
knowledge_level: K2
status: in-progress
phase: now
initiative: RM-EMB-007
domains:
  - emb
code:
  - src/libs/common/utils/leer-xlsx.ts
  - src/modules/emb/domain/carga-inicial.ts
  - src/modules/emb/data-access/medida.service.ts
  - src/modules/emb/feature/medidas/medidas.component.ts
dependencies:
  - WI-052
summary: >-
  Carga de las medidas vigentes desde el libro de Excel del histórico (hoja EMBARGOS), consolidando los registros
  mensuales por medida, con validación, vista previa y rechazo con motivo de lo que no pasa
created_at: 2026-12-18T00:00:00.000Z
source: user
source_title: Seguir con los cortes sin preguntas abiertas
---

# Embargos: carga inicial desde el histórico

> Type: feat · Level: K2 · Estado: in-progress

## Alcance
- **Botón «Cargar histórico»** en la bandeja de medidas: se selecciona el libro de Excel (.xlsx) «EMBARGOS, DESCUENTOS Y LEVANTAMIENTOS»; se lee la hoja `EMBARGOS` (decisión del líder: la carga es en Excel, no en CSV) y se valida al instante. Se ve cuántas medidas son válidas, las rechazadas con su motivo, los avisos, las notas y lo que se cargaría. «Cargar N medidas» las agrega; nada se guarda antes.
- **Lector de .xlsx sin dependencias** (`@sahi/common`, `leer-xlsx.ts`): abre el zip, lee textos, números y fechas de la hoja. Solo lee valores; no ejecuta macros ni fórmulas.
- **Consolidación:** la hoja tiene un registro por mes y medida. Se agrupa por colaborador + entidad + datos de la deuda y manda el último registro.
- **Interpretación de columnas** (nombres del histórico): cédula; entidad (se busca por nombre en el maestro de terceros); «TIPO DE DESCUENTO» (si viene vacío, se deduce del texto del oficio de «EMBARGOS SALARIOS, RETENCIONES, ETC.» y se avisa); «TIPO» → porcentaje (0.5, 50 %), quinta parte o cuota fija escrita a mano (`$1.094.295`); límite; datos de la deuda (clave de la medida, hace de número de proceso); fecha de recepción (fecha de Excel o texto dd/mm/aaaa).
- **Se rechazan con motivo:** colaborador que no existe en la base principal, entidad fuera del maestro de terceros, libranzas y cooperativas (no son embargos), tipo o forma de cálculo no reconocidos, fecha inválida, falta de datos de la deuda, colaborador liquidado o fuera de la base, y reenvíos de una medida ya cargada.
- **Cola:** si un colaborador queda con varias medidas «Nuevo» (contando las existentes), la de mayor prelación y antigüedad descuenta y las demás pasan a «En cola», con aviso. «ACTIVO-EN COLA» del histórico se conserva.
- **Revisión y bitácora:** las medidas cargadas quedan con la revisión de calidad marcada por «Carga inicial» (no se notifican al colaborador) y la bitácora anota «cargada desde el histórico». Se guardan en `localStorage` y se borran con «Restablecer datos de demo».

## Decisiones y supuestos
- **Saldo = límite:** la hoja no trae el saldo de cada medida (las columnas de descuentos y saldo describen otra medida del colaborador). Se carga igual al límite y se avisa; se ajusta con una novedad de modificación o con el primer cierre.
- **Alimentos sin cuenta:** «DATOS PARA CONSIGNACIÓN» es texto libre; no se interpreta. Las medidas de alimentos cargadas quedan sin cuenta del beneficiario y se avisa.
- **Tipo deducido del oficio:** palabras como «alimentos», «embargo» y «retener/descontar» deciden el tipo cuando la columna de tipo está vacía. Es una heurística; se avisa cuántas medidas la usaron para que el funcional las confirme.
- **Levantamientos:** no se cruza con la hoja `LEVANTAMIENTOS`; el aviso lo recuerda. Cruzarla es el siguiente paso natural.
- **Datos personales:** el histórico real tiene datos personales; no se copió nada al repositorio. Las pruebas usan datos ficticios.
- **Una a la vez:** mientras Q-EMB-034 siga abierta, un colaborador descuenta una sola medida y el resto espera en cola.

## Fuera de este corte
- Cruce con las hojas `LEVANTAMIENTOS`, `EN COLA` e `INSOLVENCIA`.
- Carga de la bitácora o de los pagos históricos de cada medida.
- Alta masiva de terceros faltantes.
- Guardar el texto del oficio como campo de la medida.

## Verificación
- Pruebas: lector de .xlsx (4), dominio de la carga (11), servicio (1) y pantalla (2).
- Se probó el lector y el adaptador contra el libro real con una base ficticia generada a partir de sus propias cédulas y entidades, y solo se miraron conteos: lee las 2.068 filas de datos (1.870 medidas distintas) y reconoce el formato de las columnas.
- Pendiente: recorrido manual (Medidas > Cargar histórico) con un libro de prueba.
