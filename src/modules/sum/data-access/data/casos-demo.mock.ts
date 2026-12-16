/**
 * CASOS DE DEMO DEL REDISEÑO (WI-042; plan de rediseño, sección 6 y Anexo A). Datos ficticios (D-002) para comparar el
 * prototipo con los tableros: requerimientos con sus firmas, bitácora, asignaciones, cotizaciones y validación de
 * Planeación. Se cargan al abrir la app por primera vez y con «Restablecer datos de demo» (`DemoService`).
 * Los tableros muestran instantes distintos del mismo flujo; donde se contradicen se documenta en WI-042.
 */
import { Etapa, SedeId, TipoProductoSolicitud } from '../../domain/models/enums';
import { Aprobacion, EventoTrazabilidad, Requerimiento, RequerimientoItem } from '../../domain/models/requerimiento.model';
import { Oferta, Rfq } from '../../domain/models/cotizacion.model';
import { SeleccionComparativo } from '../../domain/models/comparativo.model';
import { estadoDeEtapa } from '../../domain/migracion-estados';
import { CONTACTO_DEMO } from './seed.mock';

/** Fecha local `AAAA-MM-DD HH:mm` → ISO. */
const f = (s: string): string => new Date(s.replace(' ', 'T') + ':00').toISOString();

/** Prioridad del legado usada para cada nivel del tablero. */
const PRIORIDAD = { CRITICO: 3, ALTO: 1, MEDIO: 9, BAJO: 7 } as const;
type Nivel = keyof typeof PRIORIDAD;
/** Servicio (ubicación) del tablero → id de `UBICACIONES`. */
const SERVICIO = { 'Cirugía': 1, 'Urgencias': 2, 'UCI': 3, 'Laboratorio clínico': 5, 'Admisiones': 6, 'Hospitalización': 7 } as const;
type Servicio = keyof typeof SERVICIO;
const SEDE: Record<Servicio, SedeId> = { 'Cirugía': 'HIC', 'Urgencias': 'HIC', 'UCI': 'ICV', 'Laboratorio clínico': 'HIC', 'Admisiones': 'HIC', 'Hospitalización': 'HIC' };

const CATETER = 1003;
const SUTURA = 1004;
const GUANTES = 1001;
const JERINGA = 1002;

const item = (productoId: number | null, cantidad: number, extra: Partial<RequerimientoItem> = {}): RequerimientoItem => ({
  productoId, descripcionNuevo: null, cantidad, presentacionId: 1, modalidadConsumo: 'PUNTUAL', especificaciones: null,
  nombrePaciente: null, formaFacturacion: 'CONSUMO', cantidadMensual: null, esNuevo: productoId === null, ...extra
});

interface Caso {
  numero: number; nivel: Nivel; servicio: Servicio; fecha: string; etapa: Etapa; items: RequerimientoItem[];
  auxiliar?: string; asignada?: string; nivelFirma?: number; justificacion?: string; tipo?: TipoProductoSolicitud;
}

const id = (n: number): string => `demo-req-${n}`;

/** Auxiliares de Compras de los tableros (usuarios en `USUARIOS`). */
export const AUX_ANA = 'compras';
export const AUX_CARLOS = 'compras2';
export const AUX_LAURA = 'compras3';

const CASOS: Caso[] = [
  // Tablero Main (sección 6): 12 requerimientos.
  { numero: 1, nivel: 'BAJO', servicio: 'Admisiones', fecha: '2026-11-20 08:47', etapa: 'CERRADO', items: [item(GUANTES, 20)], auxiliar: AUX_CARLOS, asignada: '2026-11-21 09:00' },
  { numero: 2, nivel: 'CRITICO', servicio: 'Cirugía', fecha: '2026-11-27 09:12', etapa: 'ADJUDICADO', auxiliar: AUX_ANA, asignada: '2026-11-27 15:00',
    items: [item(null, 4, { descripcionNuevo: 'Malla quirúrgica de polipropileno 30 x 30 cm' })] },
  { numero: 3, nivel: 'CRITICO', servicio: 'Cirugía', fecha: '2026-12-01 08:47', etapa: 'APROBADO', justificacion: 'Requerido para cirugía',
    items: [
      item(CATETER, 3, { nombrePaciente: 'Marta L. Quintero', modalidadConsumo: 'CONSTANTE', cantidadMensual: 20, formaFacturacion: 'VENTA_PACIENTE' }),
      item(SUTURA, 12, { presentacionId: 1 })
    ] },
  // WI-043: el 4 (OC 12 en recepción) pasa a Aux. Compras 3 para que Aux. Compras 1 conserve «6 en gestión» con el 15.
  { numero: 4, nivel: 'BAJO', servicio: 'Urgencias', fecha: '2026-11-22 11:20', etapa: 'RECEPCION_PARCIAL', items: [item(CATETER, 20)], auxiliar: AUX_LAURA, asignada: '2026-11-24 08:30' },
  { numero: 5, nivel: 'CRITICO', servicio: 'Cirugía', fecha: '2026-12-02 09:12', etapa: 'PENDIENTE_APROBACION', nivelFirma: 3, items: [item(SUTURA, 24)] },
  { numero: 6, nivel: 'MEDIO', servicio: 'Cirugía', fecha: '2026-12-03 14:05', etapa: 'DEVUELTO', items: [item(JERINGA, 50, { presentacionId: 2 })] },
  { numero: 8, nivel: 'ALTO', servicio: 'Laboratorio clínico', fecha: '2026-11-29 10:30', etapa: 'VERIFICADO', items: [item(GUANTES, 10, { presentacionId: 3 })] },
  { numero: 9, nivel: 'MEDIO', servicio: 'UCI', fecha: '2026-11-25 08:05', etapa: 'VERIFICADO', items: [item(JERINGA, 30, { presentacionId: 2 })], auxiliar: AUX_ANA, asignada: '2026-11-26 08:05' },
  { numero: 10, nivel: 'BAJO', servicio: 'Laboratorio clínico', fecha: '2026-11-26 10:45', etapa: 'ATENDIDO', items: [item(GUANTES, 5, { presentacionId: 3 })] },
  { numero: 11, nivel: 'ALTO', servicio: 'Hospitalización', fecha: '2026-12-03 14:40', etapa: 'PENDIENTE_APROBACION', nivelFirma: 3, items: [item(JERINGA, 10, { presentacionId: 2 })] },
  { numero: 12, nivel: 'MEDIO', servicio: 'Urgencias', fecha: '2026-12-03 08:05', etapa: 'PENDIENTE_APROBACION', nivelFirma: 3, items: [item(GUANTES, 8, { presentacionId: 3 })] },
  { numero: 22, nivel: 'ALTO', servicio: 'Urgencias', fecha: '2026-11-27 15:10', etapa: 'VERIFICADO', items: [item(SUTURA, 6)] },
  // Tableros Asignación y Cotizaciones: 16, 17 y 19 ya asignados y en cotización (Mis asignadas); 18 sin responsable.
  { numero: 16, nivel: 'CRITICO', servicio: 'Cirugía', fecha: '2026-12-01 11:20', etapa: 'EN_COTIZACION', items: [item(CATETER, 10)], auxiliar: AUX_ANA, asignada: '2026-12-02 09:12' },
  { numero: 17, nivel: 'ALTO', servicio: 'Cirugía', fecha: '2026-11-30 10:45', etapa: 'EN_COTIZACION', items: [item(SUTURA, 30)], auxiliar: AUX_ANA, asignada: '2026-12-02 14:30' },
  { numero: 18, nivel: 'MEDIO', servicio: 'Hospitalización', fecha: '2026-11-30 08:05', etapa: 'VERIFICADO', items: [item(JERINGA, 40, { presentacionId: 2 })] },
  { numero: 19, nivel: 'ALTO', servicio: 'UCI', fecha: '2026-11-29 16:30', etapa: 'EN_COTIZACION', items: [item(GUANTES, 30, { presentacionId: 3 })], auxiliar: AUX_ANA, asignada: '2026-11-25 11:45' },
  // WI-043 (D-18): listo para OC como el tablero OrdenCompra (catéter INS-004412 × 10 adjudicado a Insumos Médicos Andinos a
  // $ 257.040 con IVA, código activo en las 4 sedes). El 16 sigue en cotización (Mis asignadas), así que se usa el Id libre 15;
  // «Generar OC» → «Emitir» choca con la OC 12 abierta del mismo producto (modal de duplicidad). Bajo y reciente para no
  // desplazar los casos del tablero Main.
  { numero: 15, nivel: 'BAJO', servicio: 'Cirugía', fecha: '2026-12-02 08:10', etapa: 'ADJUDICADO', items: [item(CATETER, 10)], auxiliar: AUX_ANA, asignada: '2026-12-02 11:00' },
  // Requerimientos que dan la carga «N en gestión» de Usuario Aux. Compras 2 (9) y Usuario Aux. Compras 3 (4, con el 4) en el
  // modal de asignación. WI-043 (D-04): prioridad Bajo y fechas recientes para que queden después de los casos del tablero Main.
  ...[23, 24, 25, 26, 27, 28, 29, 30, 31].map((n, i): Caso => ({
    numero: n, nivel: 'BAJO', servicio: (['Urgencias', 'Hospitalización', 'UCI'] as Servicio[])[i % 3],
    fecha: `2026-12-05 ${String(8 + i).padStart(2, '0')}:00`, etapa: 'VERIFICADO', items: [item([GUANTES, JERINGA, SUTURA][i % 3], 10 + i)],
    auxiliar: AUX_CARLOS, asignada: `2026-12-06 ${String(8 + i).padStart(2, '0')}:00`
  })),
  ...[32, 33, 34].map((n, i): Caso => ({
    numero: n, nivel: 'BAJO', servicio: (['Laboratorio clínico', 'Admisiones'] as Servicio[])[i % 2],
    fecha: `2026-12-06 ${String(9 + i).padStart(2, '0')}:00`, etapa: 'VERIFICADO', items: [item([GUANTES, JERINGA][i % 2], 6 + i)],
    auxiliar: AUX_LAURA, asignada: `2026-12-07 ${String(9 + i).padStart(2, '0')}:00`
  }))
];

/** Mayor número sembrado: la numeración de los requerimientos nuevos sigue desde aquí. */
export const SECUENCIA_DEMO = Math.max(...CASOS.map((c) => c.numero));

const FIRMANTES = [
  { nivel: 1, rol: 'ACT-12', usuario: 'especialista', nombre: 'Especialista' },
  { nivel: 2, rol: 'ACT-13', usuario: 'jefe', nombre: 'Jefe del Servicio' },
  { nivel: 3, rol: 'ACT-04', usuario: 'gerencia', nombre: 'Gerencia' }
];

/** Horas de firma: las del requerimiento 3 salen del tablero Detalle; las demás se desplazan desde la fecha de registro. */
const FIRMAS_REQ3 = ['2026-12-01 09:12', '2026-12-01 14:40', '2026-12-02 08:05'];
const mas = (iso: string, horas: number): string => new Date(new Date(iso).getTime() + horas * 3_600_000).toISOString();

/** Contactos del requerimiento 3 (tablero Detalle, «Detalles Solicitud»): extensión y correo. */
const CONTACTO_REQ3 = {
  solicitanteNombre: 'solicitante', solicitanteCelular: '2314', solicitanteCorreo: 'solicitante@hic.org',
  jefeNombre: 'Carolina Mejía Duarte', jefeCelular: '2300', jefeCorreo: 'jefe.cirugia@hic.org'
};

/** Etapas posteriores a las tres firmas, en orden. */
const ORDEN: Etapa[] = ['APROBADO', 'ATENDIDO', 'VERIFICADO', 'EN_COTIZACION', 'EN_COMPARATIVO', 'ADJUDICADO', 'EN_CATALOGACION', 'EN_ORDEN_COMPRA', 'OC_EMITIDA', 'OC_ENVIADA', 'RECEPCION_PARCIAL', 'CERRADO'];
const llego = (etapa: Etapa, a: Etapa): boolean => ORDEN.indexOf(etapa) >= ORDEN.indexOf(a);

export interface CasosDemo {
  requerimientos: Requerimiento[];
  eventos: EventoTrazabilidad[];
  aprobaciones: Aprobacion[];
  rfqs: Rfq[];
  ofertas: Oferta[];
  selecciones: SeleccionComparativo[];
  revisiones: { requerimientoId: string; validaciones: []; insumos: { linea: number; homologoId: number | null; cubre: boolean | null }[] }[];
}

/** Construye los casos de demo (fechas convertidas a ISO en la zona del navegador). */
export function casosDemo(): CasosDemo {
  const eventos: EventoTrazabilidad[] = [];
  const aprobaciones: Aprobacion[] = [];
  const ev = (reqId: string, anterior: Etapa | null, nuevo: Etapa, evento: string, usuario: string, fecha: string, detalle: Record<string, unknown> | null = null) =>
    eventos.push({ id: `demo-ev-${eventos.length + 1}`, requerimientoId: reqId, estadoAnterior: anterior, estadoNuevo: nuevo, evento, transicionId: null, usuario, fecha, detalle });
  const firma = (reqId: string, nivel: number, fecha: string, decision: Aprobacion['decision'] = 'APROBADO', observacion: string | null = null, usuario?: string) => {
    const fm = FIRMANTES[nivel - 1];
    aprobaciones.push({ requerimientoId: reqId, tipo: 'REQUERIMIENTO', nivel, rolRequerido: fm.rol, decision, observacion, usuario: usuario ?? fm.usuario, fecha });
  };

  const requerimientos = CASOS.map((c): Requerimiento => {
    const rid = id(c.numero);
    const registro = f(c.fecha);
    let ultima = registro;
    ev(rid, null, 'BORRADOR', 'crear', 'solicitante', registro);
    if (c.numero === 3) ev(rid, 'BORRADOR', 'BORRADOR', 'editar', 'solicitante', f('2026-12-01 08:55'), { motivo: 'Se modificó la cantidad del ítem 1 (de 2 a 3 unidades)' });
    ev(rid, 'BORRADOR', 'PENDIENTE_APROBACION', 'enviar', 'solicitante', registro, { nivel: 1 });

    if (c.etapa === 'DEVUELTO') {
      ultima = mas(registro, 2);
      firma(rid, 1, mas(registro, 1));
      ev(rid, 'PENDIENTE_APROBACION', 'PENDIENTE_APROBACION', 'aprobar', 'especialista', mas(registro, 1), { nivel: 1 });
      const motivo = 'Falta la cantidad mensual de consumo';
      firma(rid, 2, ultima, 'DEVUELTO', motivo);
      ev(rid, 'PENDIENTE_APROBACION', 'DEVUELTO', 'rechazar', 'jefe', ultima, { nivel: 2, observacion: motivo, motivo });
    } else {
      const firmadas = c.etapa === 'PENDIENTE_APROBACION' ? (c.nivelFirma ?? 1) - 1 : 3;
      for (let n = 1; n <= firmadas; n++) {
        const fecha = c.numero === 3 ? f(FIRMAS_REQ3[n - 1]) : mas(registro, n * 2);
        // En el tablero Detalle el Jefe del Servicio del 3 firma como «jefe.cirugia».
        const usuario = c.numero === 3 && n === 2 ? 'jefe.cirugia' : FIRMANTES[n - 1].usuario;
        firma(rid, n, fecha, 'APROBADO', null, usuario);
        ev(rid, 'PENDIENTE_APROBACION', n === 3 ? 'APROBADO' : 'PENDIENTE_APROBACION', 'aprobar', usuario, fecha, { nivel: n });
        ultima = fecha;
      }
      if (c.etapa !== 'PENDIENTE_APROBACION' && c.etapa !== 'APROBADO') {
        ultima = mas(ultima, 3);
        if (c.etapa === 'ATENDIDO') {
          ev(rid, 'APROBADO', 'ATENDIDO', 'atenderSinCompra', 'coordinacion', ultima, { ruta: 'EXISTENCIA' });
        } else {
          ev(rid, 'APROBADO', 'VERIFICADO', 'verificar', 'coordinacion', ultima);
          if (c.auxiliar && c.asignada) {
            ultima = f(c.asignada);
            ev(rid, 'VERIFICADO', 'VERIFICADO', 'asignar', 'jefecompras', ultima, { auxiliarId: c.auxiliar });
          }
          for (const [desde, hasta, evento] of [
            ['VERIFICADO', 'EN_COTIZACION', 'enviarRFQ'], ['EN_COTIZACION', 'EN_COMPARATIVO', 'cerrarRecepcionOfertas'],
            ['EN_COMPARATIVO', 'ADJUDICADO', 'adjudicar'], ['ADJUDICADO', 'OC_EMITIDA', 'emitirOC'],
            ['OC_EMITIDA', 'OC_ENVIADA', 'enviarOC'], ['OC_ENVIADA', 'CERRADO', 'recibir']
          ] as [Etapa, Etapa, string][]) {
            if (!llego(c.etapa, hasta)) break;
            ultima = c.numero === 16 && evento === 'enviarRFQ' ? f('2026-12-01 17:00') : mas(ultima, 6);
            ev(rid, desde, hasta, evento, c.auxiliar && evento !== 'recibir' ? c.auxiliar : 'bodega', ultima);
          }
        }
      }
    }

    return {
      id: rid, numero: String(c.numero), ubicacionId: SERVICIO[c.servicio], sedeId: SEDE[c.servicio], prioridadId: PRIORIDAD[c.nivel],
      origen: 'NECESIDAD', solicitudPor: 'NUEVO', tipoProducto: c.tipo ?? 'INSUMO', atencion: null,
      justificacion: c.justificacion ?? 'Reposición de insumos del servicio', impactoClinico: c.nivel === 'CRITICO' || c.nivel === 'ALTO' ? 'ALTO' : c.nivel,
      estado: estadoDeEtapa(c.etapa), etapa: c.etapa, cancelacion: null, items: c.items, solicitanteUsuario: 'solicitante',
      contactos: c.numero === 3 ? CONTACTO_REQ3 : { ...CONTACTO_DEMO, jefeNombre: 'Dr. Carlos Mejía' }, fechaRegistro: registro, fechaModifica: ultima,
      auxiliarId: c.auxiliar ?? null, fechaAsignacion: c.asignada ? f(c.asignada) : null,
      nivelAprobacionActual: c.etapa === 'PENDIENTE_APROBACION' ? (c.nivelFirma ?? 1) : null
    };
  });

  // RFQ y ofertas (tablero CotizacionLista: 16 · 2 de 4, 17 · 4 de 4, 19 · 1 de 3; 9 sin enviar). Vence = envío + 5 días.
  const rfq = (n: number, proveedorIds: number[], envio: string, usuario = AUX_ANA, cierre: string | null = null): Rfq =>
    ({ id: `demo-rfq-${n}`, numeros: {}, requerimientoId: id(n), proveedorIds, fechaEnvio: f(envio), usuario, fechaCierre: cierre });
  const rfqs: Rfq[] = [
    rfq(16, [3, 1, 5, 6], '2026-12-01 17:00'),
    rfq(17, [1, 3, 5, 6], '2026-11-30 12:00'),
    rfq(19, [1, 3, 5], '2026-11-28 15:30'),
    rfq(2, [3, 1], '2026-11-28 09:00', AUX_ANA, f('2026-12-01 10:00')),
    rfq(15, [3, 1], '2026-12-02 14:00', AUX_ANA, f('2026-12-04 10:00'))
  ];
  const oferta = (n: number, proveedorId: number, valorUnitario: number, tiempoEntregaDias: number, fecha: string, extra: Partial<Oferta> = {}): Oferta => ({
    id: `demo-of-${n}-${proveedorId}`, requerimientoId: id(n), proveedorId, valorUnitario, ivaPct: 19, descuentoPct: 0, formaPago: 'Crédito 30 días',
    tiempoEntregaDias, garantia: '12 meses', validezDias: 30, soporte: `cotizacion_${n}_${proveedorId}.pdf`, fecha: f(fecha), usuario: AUX_ANA, ...extra
  });
  const ofertas: Oferta[] = [
    // Requerimiento 16: BioSuministros $ 2.356.200 (menor valor) e Insumos Médicos Andinos $ 2.570.400 (10 unidades con IVA).
    oferta(16, 3, 198_000, 8, '2026-12-02 10:30'),
    oferta(16, 1, 216_000, 5, '2026-12-02 16:10'),
    oferta(17, 1, 18_500, 4, '2026-12-01 09:00'),
    oferta(17, 3, 17_900, 6, '2026-12-01 11:00'),
    oferta(17, 5, 19_200, 3, '2026-12-01 15:00'),
    oferta(17, 6, 18_100, 5, '2026-12-02 08:30'),
    oferta(19, 1, 42_000, 4, '2026-11-29 10:00'),
    oferta(2, 3, 310_000, 7, '2026-11-29 11:00'),
    oferta(2, 1, 328_000, 5, '2026-11-30 09:30'),
    // 15 (tablero OrdenCompra): las mismas ofertas del 16; se adjudica Insumos Médicos Andinos (entrega en 5 días).
    oferta(15, 3, 198_000, 8, '2026-12-03 10:30'),
    oferta(15, 1, 216_000, 5, '2026-12-03 16:10')
  ];
  const selecciones: SeleccionComparativo[] = [{
    requerimientoId: id(2), ofertaId: 'demo-of-2-3', proveedorId: 3, base: 'TOTAL_IVA', valorSeleccionado: 310_000 * 4 * 1.19,
    valorMenor: 310_000 * 4 * 1.19, esMenorValor: true, justificacion: null, usuario: AUX_ANA, fecha: f('2026-12-01 11:00')
  }, {
    requerimientoId: id(15), ofertaId: 'demo-of-15-1', proveedorId: 1, base: 'TOTAL_IVA', valorSeleccionado: 216_000 * 10 * 1.19,
    valorMenor: 198_000 * 10 * 1.19, esMenorValor: false,
    justificacion: 'La oferta de menor valor entrega en 8 días; el servicio de Cirugía necesita el insumo en 5 días.', usuario: AUX_ANA, fecha: f('2026-12-04 11:00')
  }];
  // Expediente del 3 (tablero Detalle): homólogo elegido para el catéter, sutura «No cubre» → «1 de 2 insumos validados · No cubre 1».
  const revisiones: CasosDemo['revisiones'] = [{ requerimientoId: id(3), validaciones: [], insumos: [{ linea: 0, homologoId: 1005, cubre: null }, { linea: 1, homologoId: null, cubre: false }] }];

  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { requerimientos, eventos, aprobaciones, rfqs, ofertas, selecciones, revisiones };
}
