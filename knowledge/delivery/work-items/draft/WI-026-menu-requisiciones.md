# WI-026 — Menú: «Requisiciones» como sección de Suministros

El módulo «Requisiciones» nunca fue especificado; se elimina como módulo.

## Cambios
- Se quita el módulo `req` del menú.
- Sus opciones pasan a Suministros › Procesos › **Requisiciones** (Crear Requisición, Mis Solicitudes, aprobaciones, Tipo de Compra, Tabulaciones, devoluciones).
- Sus 4 informes pasan a Suministros › Procesos › **Informes**, junto a los demás.
- Se elimina el acceso duplicado `mnu_sum_proc_comp_creq`; «Crear Solicitud» y su atajo (Ctrl+S) siguen reservados para el alcance posterior.
- Se descartan los nodos Inicio/Ayuda/Salir/Actualizar contraseña del antiguo módulo.
- URL de Crear Requisición: `/sum/procesos/crear-requisicion`.
