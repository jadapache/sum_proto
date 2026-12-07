# WI-027 — Confirmación en el sistema y aviso manual por correo

## Objetivo
Toda confirmación ocurre en el sistema. Se elimina la confirmación del servicio por WhatsApp (medio + nota) en la revisión de solicitud y en la revisión de oferta; no hay confirmación sustituta.

## Alcance
- `servicioConfirmo` sale de las transiciones TR-10b/TR-10c; `RevisionService` y `RevisionOfertaService` ya no exigen confirmación.
- Botón manual «Enviar correo al solicitante» (revisión de solicitud y comparativo de oferta). Nunca se envía solo. Roles: ACT-05, ACT-10, ACT-11, ACT-12. Se encola en el outbox simulado y queda en trazabilidad (`avisoSolicitante`).
- Crear solicitud: campos de contacto (nombre, celular y mail del Jefe del Servicio y del solicitante), precargados con datos de prueba (Julio Florez / 3134231122 / julioflorez@fcv.org). Se guardan en la requisición y salen en el PDF R-DCS 101-01. El correo se valida por formato.
- Fuera de alcance: firma del Jefe del Servicio; los datos reales llegarán al integrar la tabla de Usuarios.

## Verificación
371 pruebas unitarias y `ng build` en verde.
