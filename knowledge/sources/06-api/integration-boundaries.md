# A25 — Límites de integración

| Integración | Tipo en prototipo | Justificación | Riesgo |
|---|---|---|---|
| MSSQL legado (SAHISwOne) | **Solo lectura opcional** para semillas de catálogos (ubicaciones, prioridades, productos tipo 3, proveedores) mediante export puntual; **sin escritura** | Restricción del plan; instancia productiva compartida (RISK-001) | Datos sensibles; carga en producción |
| Persistencia del prototipo | **Definitivo (D-002): solo navegador.** Servicios `sum-mod/services/*` con semillas JSON; metadatos en localStorage y **binarios del expediente en IndexedDB** (localStorage ≈5 MB no alcanza para PDFs). Acceso protegido para SSR (`isPlatformBrowser`). Botón "Restablecer datos de demo" | Mockup sin backend | Datos por navegador, no compartidos entre usuarios; la demo multi-actor se hace con el selector de rol en un mismo navegador |
| Existencias / inventario | Mock con semillas | No hay API de stock; multi-BD | Discrepancia con real |
| Antecedentes de compra | Mock con semillas | — | — |
| Firma digital | Simulada (usuario + fecha + hash del documento) | Sin proveedor de firma definido | Valor legal nulo |
| Correo (RFQ, OC) | Mock (outbox en BD + log), con fallo inyectable para pruebas de reintento | Evitar envíos reales | — |
| Portal INVIMA | Fuera de alcance; verificación manual registrada | Captcha, sin API pública confirmada | Registros vencidos |
| UDI | Campo manual | — | — |
| Ventas Internas / homologación multi-BD | Reemplazado por ProductoSede en el prototipo | SRC-001 "elimina Ventas Internas" | Sincronización futura con BDs por UEN (Q-003) |
| Generación de PDF | Real (librería local) | — | — |
| Autenticación | Usuarios/roles semilla (ACT-01..06) | No especificado | — |

RISK-005: el prototipo diverge del legado si se usa en paralelo. RISK-006: reglas pendientes P0 (Q-007, Q-013, Q-016). RISK-007: proyecto Angular sin inspeccionar. RISK-008: credenciales visibles en el video — rotar.
RISK-009: cuota de IndexedDB/localStorage del navegador; mitigación: solo PDF ≤ 10 MB por archivo (D-008), aviso de espacio y restablecer demo. RISK-010: al no haber servidor, la "visibilidad para todos los actores" se demuestra con cambio de rol en el mismo navegador, no entre equipos.
