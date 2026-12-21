import { Colaborador, Medida, Tercero } from '../../domain/models/medida.model';

/** Datos demo ficticios: ningún nombre, identificación ni cuenta corresponde a una persona real. */
export const COLABORADORES_DEMO: Colaborador[] = [
  { cedula: '1000000001', nombres: 'Colaborador', apellidos: 'Demo Uno', cargo: 'Auxiliar de enfermería', tipoContrato: 'INDEFINIDO', activo: true, empresa: 'FCV', correo: 'colaborador.uno@ejemplo.test' },
  { cedula: '1000000002', nombres: 'Colaborador', apellidos: 'Demo Dos', cargo: 'Analista administrativo', tipoContrato: 'FIJO', activo: true, empresa: 'HIC', correo: 'colaborador.dos@ejemplo.test' },
  { cedula: '1000000003', nombres: 'Colaborador', apellidos: 'Demo Tres', cargo: 'Practicante de nutrición', tipoContrato: 'PRACTICANTE', activo: true, empresa: 'FCV', correo: 'colaborador.tres@ejemplo.test' },
  { cedula: '1000000004', nombres: 'Colaborador', apellidos: 'Demo Cuatro', cargo: 'Técnico de mantenimiento', tipoContrato: 'INDEFINIDO', activo: false, fechaRetiro: '2026-10-31' },
];

export const TERCEROS_DEMO: Tercero[] = [
  { id: 'T-001', nit: '800000001-1', nombre: 'Juzgado Demo 1 Civil Municipal', cuentaJudicial: '100000000001', oficinaDestino: '1001', correo: 'juzgado.uno@ejemplo.test' },
  { id: 'T-002', nit: '800000002-2', nombre: 'Juzgado Demo 2 de Familia', cuentaJudicial: '100000000002', oficinaDestino: '1002', correo: 'juzgado.dos@ejemplo.test' },
  { id: 'T-003', nit: '800000003-3', nombre: 'Cooperativa Demo', correo: 'cartera@cooperativa.ejemplo.test' },
];

const notificada = (fecha: string, correo: string) => ({ fecha, usuario: 'Profesional de nómina', correo, asunto: 'Notificación de medida', cuerpo: 'Notificación enviada (demo).' });
const revisada = (fecha: string) => ({ fecha, usuario: 'Profesional de nómina', observaciones: '' });

export const MEDIDAS_DEMO: Medida[] = [
  {
    id: 'EMB-0001', codigoTrazabilidad: '2026-11-03T09:15:00', cedula: '1000000001', nombreColaborador: 'Colaborador Demo Uno',
    tipoContrato: 'INDEFINIDO', terceroId: 'T-002', numeroPagare: 'DEMO-2026-00101', tipoDescuento: 'ALIMENTOS', formula: 'PORCENTAJE',
    valor: 30, limite: null, saldo: null, afectaPrestaciones: true,
    cuentaBeneficiario: { banco: 'Banco Demo', numeroCuenta: '1234567890' }, estado: 'NUEVO',
    datosBanco: { radicado: '11001400300120260001200', demandanteTipoId: 'CC', demandanteId: '2000000001', demandanteApellidos: 'Demandante Demo', demandanteNombres: 'Beneficiaria Uno' },
    fechaRecepcion: '2026-11-03', fechaRadicacion: '2026-11-03T09:15:00', observaciones: '',
    notificacion: notificada('2026-11-03T11:00:00', 'colaborador.uno@ejemplo.test'), revision: revisada('2026-11-04T08:30:00'),
  },
  {
    id: 'EMB-0002', codigoTrazabilidad: '2026-11-10T14:40:00', cedula: '1000000001', nombreColaborador: 'Colaborador Demo Uno',
    tipoContrato: 'INDEFINIDO', terceroId: 'T-001', numeroPagare: 'DEMO-2026-00212', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'QUINTA_PARTE',
    valor: null, limite: 8000000, saldo: 8000000, afectaPrestaciones: false, estado: 'EN_COLA',
    fechaRecepcion: '2026-11-10', fechaRadicacion: '2026-11-10T14:40:00', observaciones: 'Espera por la medida de alimentos.',
    notificacion: notificada('2026-11-10T16:00:00', 'colaborador.uno@ejemplo.test'),
    datosBanco: { radicado: '11001400300120260002100', demandanteTipoId: 'NIT', demandanteId: '900000111', demandanteApellidos: 'Acreedor Demo', demandanteNombres: 'Sociedad Ejemplo' },
  },
  {
    id: 'EMB-0003', codigoTrazabilidad: '2026-11-18T10:05:00', cedula: '1000000002', nombreColaborador: 'Colaborador Demo Dos',
    tipoContrato: 'FIJO', terceroId: 'T-003', numeroPagare: 'DEMO-2026-00333', tipoDescuento: 'RETENCION', formula: 'CUOTA_FIJA',
    valor: 250000, limite: 3000000, saldo: 2500000, afectaPrestaciones: false, estado: 'NUEVO',
    fechaRecepcion: '2026-11-18', fechaRadicacion: '2026-11-18T10:05:00', observaciones: '',
    notificacion: notificada('2026-11-18T12:00:00', 'colaborador.dos@ejemplo.test'), revision: revisada('2026-11-19T09:00:00'),
  },
];
