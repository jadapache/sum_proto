---
type: business
module: embargos
project_state: legacy
updated_at: 2026-12-21
consolidated_from:
  - SRC-023 (normograma de embargos y retenciones salariales)
  - SRC-024 (textos oficiales de las normas del normograma)
---

> Idioma del proyecto: **español**. Escribe este conocimiento en español. Mantén en inglés el código, los nombres de archivo, los comandos y las claves de configuración.

# Base normativa — Embargos y Retenciones Salariales

Fuente: normograma entregado por el funcional (SRC-023) y los textos oficiales descargados el 2026-12-18 (SRC-024). Estas normas son **públicas** y pueden citarse; aquí se resumen, no se copian. Las reglas de negocio del módulo (`RULE-EMB-###`) deben poder remontarse a estos artículos.

## Normograma (SRC-023)

| Norma | Artículos clave | Alcance práctico para nómina y pagaduría |
|---|---|---|
| Código Sustantivo del Trabajo (CST) | 149, 154, 155, 156 y 344 | Descuentos autorizados y prohibidos (149); salario mínimo inembargable (154); embargo de una quinta parte del excedente (155); excepción del 50 % para cooperativas y alimentos (156); inembargabilidad de prestaciones sociales y sus excepciones (344) |
| Código General del Proceso (Ley 1564 de 2012) | 593 num. 9, 594 num. 6; Título IV (531 y ss.) | Deber de retener, consignar en depósitos judiciales y responder las órdenes; límites de inembargabilidad; insolvencia de persona natural (ajustes de la Ley 2445 de 2025) |
| Código Civil | 411 y 2488 y ss. | Titulares de la obligación alimentaria y prelación de créditos |
| Ley 1098 de 2006 | Normas concordantes de alimentos | Prevalencia de las obligaciones alimentarias de niños, niñas y adolescentes |
| Ley 79 de 1988 y Ley 1527 de 2012 | Libranza y cooperativas | La libranza exige autorización del trabajador y protege el ingreso neto; difiere del embargo judicial |
| Ley 1116 de 2006 | Insolvencia empresarial | Solo si el proceso cubre personas jurídicas o comerciantes (separar de persona natural) |
| Ley 2213 de 2022 | Comunicaciones electrónicas | Respalda la recepción y trazabilidad de oficios y notificaciones judiciales por canales electrónicos |

## Textos verificados (SRC-024)

Se leyeron los artículos en el texto oficial. Quedaron **sin soporte entregado**: Código Civil, Ley 1098, Ley 79 de 1988, Ley 1116 y Ley 2213 (el normograma pide archivar el PDF). Del CGP el archivo entregado cubre solo las primeras páginas: **no trae los artículos 593 y 594**; hay que cargar el texto completo.

| Artículo | Contenido verificado |
|---|---|
| CST 149 | El empleador no puede deducir, retener ni compensar nada del salario sin orden escrita del trabajador para cada caso o sin mandamiento judicial. Aunque exista orden del trabajador, **no se puede retener sin mandamiento judicial si se afecta el salario mínimo** o la parte declarada inembargable. Los descuentos autorizados que se ajusten a la ley deben hacerse a tiempo; si no, el empleador responde por los perjuicios |
| CST 154 | No es embargable el salario mínimo legal o convencional |
| CST 155 | El excedente del salario mínimo solo es embargable en una quinta parte |
| CST 156 | Todo salario puede embargarse **hasta el 50 %** a favor de cooperativas legalmente autorizadas o para pensiones alimenticias (Código Civil, art. 411) |
| CST 344 | Las prestaciones sociales son inembargables sin importar la cuantía. **Excepción:** créditos de cooperativas y pensiones alimenticias, con un monto que **no excede el 50 % de la prestación** |
| CST 345 | Los créditos de los trabajadores (salarios, cesantías, prestaciones, indemnizaciones) pertenecen a la primera clase y tienen privilegio excluyente |
| Ley 1527 de 2012, art. 3 num. 5 | La libranza o descuento directo solo procede si el asalariado no recibe menos del 50 % del neto, después de los descuentos de ley; esas retenciones quedan exceptuadas de la restricción del art. 149 CST |
| Ley 1527 de 2012, art. 22 (adicionado por la Ley 1902 de 2018) | Cooperativas de ahorro y crédito, mutuales y fondos de empleado vigilados por la Superintendencia de Economía Solidaria pueden ordenar retenciones hasta el 50 % del salario o pensión, **incluidos los descuentos de ley**. Los operadores de libranza no pueden superar el 50 % del neto |

## Lectura de la norma frente a las reglas del módulo

| Regla del módulo | Respaldo normativo | Observación |
|---|---|---|
| Quinta parte del excedente sobre el SMMLV; el SMMLV no se embarga | CST 154 y 155 | Coincide con `RULE-EMB-122` y el motor |
| 50 % para alimentos y retenciones de cooperativas | CST 156; Ley 1527 art. 22 | Coincide. El art. 22 dice «incluidos los descuentos de ley» |
| Prestaciones solo por alimentos y cooperativas, con máximo del 50 % de la prestación | CST 344 | Coincide con el tope provisional de `WI-057` para prestaciones. **Implica que un embargo judicial ordinario no debería tocar prestaciones**: hoy el motor solo exige que la solicitud las nombre |
| Liquidación de contrato **sin topes** | No hay norma que lo respalde; el art. 344 limita al 50 % las prestaciones | La respuesta del funcional (`RULE-EMB-140`) y la decisión del líder (2026-12-21) son contrarias a este artículo. Se registra como `Q-EMB-098` para validación de Jurídico Laboral |
| Cuota no descontada por tope queda como nota | CST 149 (responsabilidad del empleador por descuentos que se ajusten a la ley) | Respaldo para dejar constancia del motivo |
| Libranzas fuera del módulo | Ley 1527 art. 3 | Las libranzas no son embargos; se rechazan en la carga inicial |

## Preguntas abiertas que salen de la normativa

- **Q-EMB-098** — La liquidación de contrato se definió «sin topes» (`RULE-EMB-140`), pero el art. 344 del CST limita al 50 % de la prestación los descuentos por alimentos y cooperativas, y declara inembargables las prestaciones frente a otros acreedores. ¿Se mantiene «sin topes» o se aplica el 50 % de las prestaciones? ¿Un embargo judicial que no sea de alimentos ni de cooperativa puede afectar prestaciones? Dirigida a Jurídico Laboral.
- **Q-EMB-099** — El art. 22 de la Ley 1527 mide el 50 % incluyendo los descuentos de ley, mientras la respuesta del funcional mide la base embargable sin auxilios, incapacidades ni licencia de maternidad (`RULE-EMB-138`). ¿Cuál rige para cooperativas y fondos? Dirigida a Jurídico Laboral.
- **Carga pendiente:** texto completo del CGP (arts. 593, 594 y Título IV), Código Civil (arts. 411 y 2488), Ley 1098, Ley 79 de 1988, Ley 1116 y Ley 2213.
