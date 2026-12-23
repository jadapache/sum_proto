---
type: feat
id: WI-058
title: 'Embargos: ajustes del flujo (registro por auxiliar, revisión por profesional, roles demo, novedades con soporte y filtros)'
knowledge_level: K2
status: done
phase: now
initiative: RM-EMB-003b
domains:
  - emb
code:
  - src/modules/emb/feature/medidas/medidas.component.ts
  - src/modules/emb/feature/reportes/reportes.component.ts
  - src/modules/emb/data-access/medida.service.ts
  - src/modules/emb/domain/registro-medida.ts
  - src/libs/common/storage/rol-demo.ts
dependencies:
  - WI-057
summary: >-
  La medida la registra el auxiliar con el PDF del oficio y queda «En revisión»; se notifica sola al colaborador y la aprueba
  la profesional de nómina desde un panel con verificación de soportes; roles demo por módulo, novedades con oficio y filtros
created_at: 2026-12-22T00:00:00.000Z
source: user
source_title: Ajustes en el flujo de Embargos y retenciones
---

# Embargos: ajustes del flujo

> Type: feat · Level: K2 · Estado: done

## Alcance
- **Registro** solo por el rol demo «Auxiliar Jr. Nómina»; los demás ven el aviso genérico «No tiene permisos suficientes para el registro de medidas». Se adjunta el PDF del documento recibido (simulado, obligatorio).
- **Datos para el archivo del Banco Agrario** se piden en el formulario de creación (embargo judicial y alimentos), no en el expediente.
- **Estado inicial «En revisión»:** la medida no entra en cola ni se liquida hasta aprobarla; al aprobar toma su estado final (Nuevo o En cola) según la prelación y las medidas vigentes.
- **Notificación automática** al colaborador al registrar; el correo enviado se previsualiza aparte («Ver correo enviado»). El expediente ya no muestra avisos de «sin notificar».
- **Aprobación** por «Prof. Nómina», único nivel, en un panel lateral (como Requerimientos en Suministros): medida completa, bitácora, botón primario «Ver PDF» y verificación de soportes: entidad y proceso o pagaré coinciden con el oficio; tipo de medida, valor y límite coinciden; cuenta del beneficiario verificada (cuando aplica).
- **Road del expediente:** Recepción · Liquidación · Pago, que se llena con las fases de la documentación.
- **Grilla de medidas:** columna «Tipo de medida» y columna «Valor» (solo la cuota fija muestra valor; el resto «-» porque se calcula en liquidación). Consecutivo numérico autoincremental.
- **Registrar novedad** en una ventana aparte, con el oficio o auto en PDF y su número como soporte obligatorios.
- **Reportes a entidades:** solo «Retenciones por entidad» (a las entidades se les notifica y se carga el PDF de lo deducido; embargos judiciales y alimentos van por el archivo plano del banco).
- **Filtros inteligentes** (colaborador, medida, entidad, proceso), insensibles a tildes y mayúsculas, en Medidas y en Reportes.
- **Roles demo:** «Auxiliar Jr. Nómina», «Prof. Nómina» y «Jefe de Nómina» (único con «Cargue inicial», antes «Cargar histórico»). El selector de rol tiene filtro de texto y lista solo los roles del módulo activo.
- **Datos demo:** una medida radicada hace 25 días y otra reciente para el mismo colaborador, que muestran la prelación (alimentos pasa antes que un embargo judicial más antiguo cuando se libera la retención). Todo es ficticio.

## Supuestos
- Los roles son simulados (no hay autenticación); el rol se comparte entre módulos con `RolDemoService` en `libs/common`.
- El PDF adjunto se guarda en el navegador (IndexedDB); las medidas sin adjunto muestran un PDF simulado.
- «Restablecer datos de demo» de Suministros también restablece Embargos mediante el gancho del módulo.

## Verificación
- Pruebas unitarias y de componentes (717) y recorrido en el navegador del flujo completo: registro, notificación, panel, aprobación, novedad, roles y reportes. El visor de PDF mostró error solo con un archivo de prueba que no era un PDF válido.

## Fuera de este corte
- Aprobación con más de un nivel y autenticación real.
- Ajustes del motor a la norma, pendientes de las respuestas de Jurídico Laboral (Q-EMB-100 a 105).
