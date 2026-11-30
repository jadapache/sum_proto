# A11 — Proceso AS-IS

**Objetivo:** abastecer insumos médicos a servicios. **Inicio:** necesidad del servicio. **Fin:** ingreso a bodega.
**Confianza:** carril 3 OBSERVADO (video); carriles 1, 2, 4 DOCUMENTADO por SRC-001 (que describe lo que se reemplaza) + DB-OBSERVED; sin observación directa (Q-002).

```mermaid
flowchart LR
  A[Servicio identifica necesidad] --> B[Formato R-DCS 101-01 / solicitud SAHI tipo 45]
  B --> C{Consulta de existencias SAHI\n(manual)}
  C -- hay --> D[Despacho SAHI]
  C -- no hay --> E[Firmas CDA/Gerencia\n(fuera de línea)]
  E --> F[Cotizaciones por correo]
  F --> G[Comparativo fuera del ERP\n(INFERIDO)]
  G --> H{¿Código existe?}
  H -- no --> I[Correo 'Solicitud creación de código']
  I --> J[Revisión PDF + INVIMA web]
  J --> K[Registro Google Sheet]
  K --> L[Ventas Internas: crear en BDs]
  L --> M[Homologar BD a BD]
  M --> N[Precio venta interna]
  N --> O[Verificar en SAHI]
  H -- sí --> P[OC en SAHI comOrden]
  O --> P
  P --> Q[Envío OC por correo (INFERIDO)]
  Q --> R[Recepción en bodega]
```

| Paso | Actividad | Actor | Sistema | Evidencia | Problema |
|---|---|---|---|---|---|
| AS-01 | Registrar necesidad en formato R-DCS 101-01 | Servicio | Formato | DOCUMENTADO | Fuera de línea |
| AS-02 | Registrar solicitud de compra (tipo 45) | Servicio / Compras | SAHI | DB05, DB08 | Estado cabecera no avanza |
| AS-03 | Consultar existencias | Compras/Bodega | SAHI "Consulta existencia actual" | 08:30 | Manual |
| AS-04 | Aprobación con firmas | CDA, Gerencia | No observado | DOCUMENTADO | Firmas manuales |
| AS-05 | Solicitar y comparar cotizaciones | Compras | Correo / Excel | DB13 | Fuera del ERP |
| AS-06 | Solicitar creación de código | Aux. Compras | Correo | 00:15 | Sin ID ni estado |
| AS-07 | Validar ficha y registro sanitario | Códigos | PDF, INVIMA | 01:00–02:30 | Manual, captcha |
| AS-08 | Registrar en Sheet | Códigos | Google Sheets | 02:45–03:45 | Doble maestro |
| AS-09 | Crear producto | Códigos | Ventas Internas | 04:45–06:30 | App externa, errores |
| AS-10 | Homologar | Códigos | Ventas Internas | 06:45–07:15 | Par a par |
| AS-11 | Precio venta interna | Códigos | Ventas Internas | 07:30–08:15 | — |
| AS-12 | Verificar en SAHI | Códigos | SAHI | 08:45 | Reproceso |
| AS-13 | Generar OC | Compras | SAHI comOrden | DB04, DB12 | Sin control de duplicidad (DOCUMENTADO como mejora) |
| AS-14 | Recepción | Bodega | SAHI invMovimiento | DB03 | — |

**Excepciones observadas:** proveedor no relacionado en SAHI (09:15); error de código de barras duplicado (06:30); producto ya homologado (07:15).
