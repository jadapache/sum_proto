/**
 * DATOS MOCK (D-002, A29). Valores ficticios para demo; NO provienen del legado ni lo representan
 * (Q-003 pendiente). Reemplazables por un export puntual de solo lectura.
 */
import { ActorId, ImpactoClinico, NivelPrioridad, SedeId } from '../models/enums';
import { ContactoServicio, NivelAprobacionConfig } from '../models/requerimiento.model';
import { SolicitudCodigo } from '../models/solicitud-codigo.model';

export interface Ubicacion { id: number; nombre: string; sedeId: SedeId }
export interface Prioridad { id: number; nombre: string; impacto: ImpactoClinico; nivel: NivelPrioridad }
export interface Presentacion { id: number; nombre: string }
/** Solo insumos médicos (IdProductoTipo = 3, RULE-024). */
export interface ProductoMock { id: number; codigo: string; nombre: string; tipoProducto: number; activo: boolean; presentacionId: number }
export interface StockBodega { productoId: number; bodegaId: string; sedeId: SedeId; existencia: number; minimo: number;
  /** Bodega de consignación: no cuenta como existencia local. */
  consignacion?: boolean }
export interface AntecedenteCompra { productoId: number; fecha: string; proveedor: string; valorUnitario: number; ocNumero: string }
export interface UsuarioMock { usuario: string; nombre: string; actor: ActorId; ubicacionId: number | null }

export const UBICACIONES: Ubicacion[] = [
  { id: 1, nombre: 'Cirugía', sedeId: 'HIC' },
  { id: 2, nombre: 'Urgencias', sedeId: 'HIC' },
  { id: 3, nombre: 'UCI Adultos', sedeId: 'ICV' },
  { id: 4, nombre: 'Consulta Externa', sedeId: 'IMAP' }
];

/**
 * Prioridades del legado (combobox Prioridad de la solicitud); `impacto` es el impacto clínico equivalente y `nivel`
 * el nivel con el que se ordenan las bandejas (Crítico, Alto, Medio, Bajo). Mapeo propuesto, pendiente de validar.
 */
export const PRIORIDADES: Prioridad[] = [
  { id: 1, nombre: 'Antes de 6 Horas', impacto: 'ALTO', nivel: 'ALTO' },
  { id: 2, nombre: 'Crítico 1 hora', impacto: 'ALTO', nivel: 'CRITICO' },
  { id: 3, nombre: 'Crítico 3 días', impacto: 'ALTO', nivel: 'CRITICO' },
  { id: 4, nombre: 'Crítico 6 horas', impacto: 'ALTO', nivel: 'CRITICO' },
  { id: 5, nombre: 'Inmediato', impacto: 'ALTO', nivel: 'CRITICO' },
  { id: 6, nombre: 'Neonatos - Primera Vez', impacto: 'ALTO', nivel: 'ALTO' },
  { id: 7, nombre: 'Otros Días', impacto: 'BAJO', nivel: 'BAJO' },
  { id: 8, nombre: 'Resultado Crítico', impacto: 'ALTO', nivel: 'CRITICO' },
  { id: 9, nombre: 'Un Día', impacto: 'MEDIO', nivel: 'MEDIO' }
];
/** Prioridad por defecto del formulario: «Un Día». */
export const PRIORIDAD_POR_DEFECTO = 9;

export const PRESENTACIONES: Presentacion[] = [
  { id: 1, nombre: 'Unidad' },
  { id: 2, nombre: 'Caja x 50' },
  { id: 3, nombre: 'Caja x 100' }
];

export const PRODUCTOS: ProductoMock[] = [
  { id: 1001, codigo: 'INS-0001', nombre: 'Guantes de nitrilo talla M', tipoProducto: 3, activo: true, presentacionId: 3 },
  { id: 1002, codigo: 'INS-0002', nombre: 'Jeringa desechable 10 ml', tipoProducto: 3, activo: true, presentacionId: 2 },
  { id: 1003, codigo: 'INS-004412', nombre: 'Catéter venoso central 7 Fr', tipoProducto: 3, activo: true, presentacionId: 1 },
  { id: 1004, codigo: 'INS-0004', nombre: 'Sutura Vicryl 3-0', tipoProducto: 3, activo: true, presentacionId: 2 },
  // Fuera de alcance a propósito para probar RULE-024 (medicamento, tipo ≠ 3)
  { id: 2001, codigo: 'MED-0001', nombre: 'Paracetamol 500 mg', tipoProducto: 1, activo: true, presentacionId: 2 },
  { id: 2002, codigo: 'MED-0002', nombre: 'Ceftriaxona 1 g', tipoProducto: 1, activo: true, presentacionId: 2 },
  { id: 3001, codigo: 'BDV-0001', nombre: 'Monitor de signos vitales', tipoProducto: 4, activo: true, presentacionId: 1 },
  { id: 4001, codigo: 'REA-0001', nombre: 'Reactivo glucosa 100 ml', tipoProducto: 5, activo: true, presentacionId: 1 }
];

/** Atención de paciente (mock): al ingresar el número en una solicitud por cirugía se traen estos datos. */
export interface AtencionPaciente {
  numero: string; nombre: string; cedula: string; diagnosticoPrincipal: string;
  tipoAtencion: string; fechaIngreso: string; medico: string; estado: string;
}
export const ATENCIONES: AtencionPaciente[] = [
  { numero: '100234', nombre: 'María Fernanda Rojas Pardo', cedula: '52114337', diagnosticoPrincipal: 'K80.0 Colelitiasis con colecistitis aguda', tipoAtencion: 'Cirugía programada', fechaIngreso: '2026-12-03T08:15:00', medico: 'SILVA SIEGER FEDERICO ARTURO', estado: 'Activado/Habilitado' },
  { numero: '100235', nombre: 'Carlos Andrés Mejía Ruiz', cedula: '80456123', diagnosticoPrincipal: 'I25.1 Enfermedad aterosclerótica del corazón', tipoAtencion: 'Hospitalización por urgencias', fechaIngreso: '2026-03-14T18:11:00', medico: 'NARANJO GOMEZ AMANDA LILIANA', estado: 'Activado/Habilitado' },
  { numero: '100236', nombre: 'Luz Marina Cárdenas', cedula: '41667890', diagnosticoPrincipal: 'M17.1 Gonartrosis primaria unilateral', tipoAtencion: 'Cirugía programada', fechaIngreso: '2026-11-20T07:30:00', medico: 'SILVA SIEGER FEDERICO ARTURO', estado: 'Activado/Habilitado' },
  { numero: '100237', nombre: 'María Fernanda Rojas Pardo', cedula: '52114337', diagnosticoPrincipal: 'K80.2 Colelitiasis', tipoAtencion: 'Consulta externa', fechaIngreso: '2026-10-02T09:00:00', medico: 'NARANJO GOMEZ AMANDA LILIANA', estado: 'Cerrado' }
];

export const STOCK: StockBodega[] = [
  { productoId: 1001, bodegaId: 'CSH-ALM', sedeId: 'HIC', existencia: 500, minimo: 100 },
  { productoId: 1002, bodegaId: 'CSH-ALM', sedeId: 'HIC', existencia: 40, minimo: 60 },
  { productoId: 1003, bodegaId: 'CSH-ALM', sedeId: 'HIC', existencia: 0, minimo: 5 },
  { productoId: 1004, bodegaId: 'ICV-ALM', sedeId: 'ICV', existencia: 25, minimo: 10 },
  { productoId: 1001, bodegaId: 'CSH-CONS', sedeId: 'HIC', existencia: 120, minimo: 0, consignacion: true },
  { productoId: 1003, bodegaId: 'CSH-CONS', sedeId: 'HIC', existencia: 8, minimo: 0, consignacion: true }
];

export const ANTECEDENTES: AntecedenteCompra[] = [
  { productoId: 1002, fecha: '2026-09-12', proveedor: 'Proveedor Demo A', valorUnitario: 850, ocNumero: 'OC-DEMO-0101' },
  { productoId: 1003, fecha: '2026-08-03', proveedor: 'Proveedor Demo B', valorUnitario: 145000, ocNumero: 'OC-DEMO-0087' }
];

/** Un usuario por actor para la demo multi-rol (A14). */
export const USUARIOS: UsuarioMock[] = [
  { usuario: 'solicitante', nombre: 'Servicio solicitante', actor: 'ACT-01', ubicacionId: 1 },
  { usuario: 'bodega', nombre: 'Bodega/Almacén', actor: 'ACT-02', ubicacionId: null },
  { usuario: 'gerencia', nombre: 'Gerencia', actor: 'ACT-04', ubicacionId: null },
  { usuario: 'compras', nombre: 'Auxiliar de Compras', actor: 'ACT-05', ubicacionId: null },
  { usuario: 'coordinacion', nombre: 'Coord. Planeación e Insumos Médicos', actor: 'ACT-11', ubicacionId: null },
  { usuario: 'especialista', nombre: 'Especialista', actor: 'ACT-12', ubicacionId: null },
  { usuario: 'jefe', nombre: 'Jefe del Servicio', actor: 'ACT-13', ubicacionId: 1 },
  { usuario: 'jefecompras', nombre: 'Jefe de Compras', actor: 'ACT-15', ubicacionId: null },
  { usuario: 'tablas', nombre: 'Tablas Básicas', actor: 'ACT-16', ubicacionId: null }
];

/** RULE-004 + WI-030: cadena de tres firmas en este orden: Especialista, Jefe del Servicio y Gerencia. */
export const NIVELES_APROBACION: NivelAprobacionConfig[] = [
  { nivel: 1, nombre: 'Aprobación del Especialista', rol: 'ACT-12', menuId: 'mnu_sum_proc_soli_asol', activo: true, condicion: null },
  { nivel: 2, nombre: 'Aprobación del Jefe del Servicio', rol: 'ACT-13', menuId: 'mnu_sum_proc_soli_asol', activo: true, condicion: null },
  { nivel: 3, nombre: 'Aprobación de Gerencia', rol: 'ACT-04', menuId: 'mnu_sum_proc_soli_asol', activo: true, condicion: null },
];

/** Contacto de prueba precargado en Crear solicitud hasta integrar la tabla de Usuarios (Jefe del Servicio y solicitante). */
export const CONTACTO_DEMO: ContactoServicio = {
  jefeNombre: 'Julio Florez', jefeCelular: '3134231122', jefeCorreo: 'julioflorez@fcv.org',
  solicitanteNombre: 'Julio Florez', solicitanteCelular: '3134231122', solicitanteCorreo: 'julioflorez@fcv.org'
};

const solicitudDemo = (s: Pick<SolicitudCodigo, 'numero' | 'producto' | 'tipo' | 'proveedorId' | 'proveedor' | 'solicitadoPor' | 'fecha' | 'soportes' | 'nivelRiesgo'>): SolicitudCodigo => ({
  ...s, id: `demo-codigo-${s.numero}`, requerimientoId: null, presentacionId: 1, unidadMedida: 'Unidad',
  estado: 'PENDIENTE', devolucion: null, productoId: null, sedes: []
});

/** Solicitudes de código demo (plan de rediseño, sección 6; tablero Codigo). */
export const SOLICITUDES_CODIGO_DEMO: SolicitudCodigo[] = [
  solicitudDemo({
    numero: '21', producto: 'Cánula nasal de alto flujo pediátrica', tipo: 'Insumo médico', proveedorId: 3, proveedor: 'BioSuministros Colombia Ltda.',
    solicitadoPor: 'Ana María Ríos', fecha: '2026-12-03', nivelRiesgo: 'IIB',
    soportes: { FICHA_TECNICA: 'ficha_tecnica_canula_pediatrica.pdf', REGISTRO_INVIMA: 'INVIMA 2023DM-0018845', CODIGO_UDI: null, AVAL_TECNICO: 'aval_neonatologia.pdf' }
  }),
  solicitudDemo({
    numero: '20', producto: 'Stent coronario liberador de fármaco', tipo: 'Insumo médico', proveedorId: null, proveedor: 'MedEquip del Pacífico S.A.',
    solicitadoPor: 'Carlos Mendoza', fecha: '2026-12-02', nivelRiesgo: 'III',
    soportes: { FICHA_TECNICA: 'ficha_tecnica_stent_coronario.pdf', REGISTRO_INVIMA: 'INVIMA 2022DM-0024517', CODIGO_UDI: 'udi_stent_coronario.pdf', AVAL_TECNICO: 'aval_hemodinamia.pdf' }
  }),
  solicitudDemo({
    numero: '18', producto: 'Monitor de signos vitales', tipo: 'Bien devolutivo', proveedorId: 1, proveedor: 'Insumos Médicos Andinos S.A.S.',
    solicitadoPor: 'Laura Vélez', fecha: '2026-12-01', nivelRiesgo: 'IIB',
    soportes: { FICHA_TECNICA: 'ficha_tecnica_monitor_signos.pdf', REGISTRO_INVIMA: 'INVIMA 2021EBC-0007312', CODIGO_UDI: 'udi_monitor_signos.pdf', AVAL_TECNICO: 'aval_uci_adultos.pdf' }
  })
];
