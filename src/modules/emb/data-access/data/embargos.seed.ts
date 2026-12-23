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

/** Fecha y hora local (sin zona) de hace `dias` días: la demo siempre muestra una medida «antigua» respecto de hoy. */
const haceDias = (dias: number, hora = '09:00:00') => {
  const d = new Date(Date.now() - dias * 86_400_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${hora}`;
};

const notificada = (fecha: string, correo: string) => ({ fecha, usuario: 'Profesional de nómina', correo, asunto: 'Notificación de medida', cuerpo: 'Notificación enviada (demo).' });
const revisada = (fecha: string) => ({ fecha, usuario: 'Profesional de nómina', observaciones: '' });

export const MEDIDAS_DEMO: Medida[] = [
  {
    id: '1', codigoTrazabilidad: '2026-11-03T09:15:00', cedula: '1000000001', nombreColaborador: 'Colaborador Demo Uno',
    tipoContrato: 'INDEFINIDO', terceroId: 'T-002', numeroPagare: 'DEMO-2026-00101', tipoDescuento: 'ALIMENTOS', formula: 'PORCENTAJE',
    valor: 30, limite: null, saldo: null, afectaPrestaciones: true,
    cuentaBeneficiario: { banco: 'Banco Demo', numeroCuenta: '1234567890' }, estado: 'NUEVO',
    datosBanco: { radicado: '11001400300120260001200', demandanteTipoId: 'CC', demandanteId: '2000000001', demandanteApellidos: 'Demandante Demo', demandanteNombres: 'Beneficiaria Uno' },
    fechaRecepcion: '2026-11-03', fechaRadicacion: '2026-11-03T09:15:00', observaciones: '',
    notificacion: notificada('2026-11-03T11:00:00', 'colaborador.uno@ejemplo.test'), revision: revisada('2026-11-04T08:30:00'),
  },
  {
    id: '2', codigoTrazabilidad: '2026-11-10T14:40:00', cedula: '1000000001', nombreColaborador: 'Colaborador Demo Uno',
    tipoContrato: 'INDEFINIDO', terceroId: 'T-001', numeroPagare: 'DEMO-2026-00212', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'QUINTA_PARTE',
    valor: null, limite: 8000000, saldo: 8000000, afectaPrestaciones: false, estado: 'EN_COLA',
    fechaRecepcion: '2026-11-10', fechaRadicacion: '2026-11-10T14:40:00', observaciones: 'Espera por la medida de alimentos.',
    notificacion: notificada('2026-11-10T16:00:00', 'colaborador.uno@ejemplo.test'),
    datosBanco: { radicado: '11001400300120260002100', demandanteTipoId: 'NIT', demandanteId: '900000111', demandanteApellidos: 'Acreedor Demo', demandanteNombres: 'Sociedad Ejemplo' },
  },
  {
    id: '3', codigoTrazabilidad: '2026-11-18T10:05:00', cedula: '1000000002', nombreColaborador: 'Colaborador Demo Dos',
    tipoContrato: 'FIJO', terceroId: 'T-003', numeroPagare: 'DEMO-2026-00333', tipoDescuento: 'RETENCION', formula: 'CUOTA_FIJA',
    valor: 250000, limite: 3000000, saldo: 2500000, afectaPrestaciones: false, estado: 'NUEVO',
    fechaRecepcion: '2026-11-18', fechaRadicacion: '2026-11-18T10:05:00', observaciones: '',
    notificacion: notificada('2026-11-18T12:00:00', 'colaborador.dos@ejemplo.test'), revision: revisada('2026-11-19T09:00:00'),
  },
  // Prelación en la cola de Demo Dos: la retención (1.ª) descuenta; el embargo judicial llegó hace 25 días y el alimento hace 2.
  // Cuando la retención termine, pasa primero el alimento aunque haya llegado después: alimentos (nivel 1) prima sobre embargo judicial (nivel 3).
  {
    id: '4', codigoTrazabilidad: haceDias(25, '10:30:00'), cedula: '1000000002', nombreColaborador: 'Colaborador Demo Dos',
    tipoContrato: 'FIJO', terceroId: 'T-001', numeroPagare: 'DEMO-2026-00444', tipoDescuento: 'EMBARGO_JUDICIAL', formula: 'CUOTA_FIJA',
    valor: 400000, limite: 6000000, saldo: 6000000, afectaPrestaciones: false, estado: 'EN_COLA',
    datosBanco: { radicado: '11001400300120260004400', demandanteTipoId: 'CC', demandanteId: '2000000044', demandanteApellidos: 'Demandante Demo', demandanteNombres: 'Acreedor Cuatro' },
    fechaRecepcion: haceDias(25).slice(0, 10), fechaRadicacion: haceDias(25, '10:30:00'), observaciones: 'Radicada hace 25 días; espera por la retención en curso.',
    notificacion: notificada(haceDias(25, '12:00:00'), 'colaborador.dos@ejemplo.test'), revision: revisada(haceDias(24, '08:30:00')),
  },
  {
    id: '5', codigoTrazabilidad: haceDias(2, '15:20:00'), cedula: '1000000002', nombreColaborador: 'Colaborador Demo Dos',
    tipoContrato: 'FIJO', terceroId: 'T-002', numeroPagare: 'DEMO-2026-00555', tipoDescuento: 'ALIMENTOS', formula: 'PORCENTAJE',
    valor: 20, limite: null, saldo: null, afectaPrestaciones: true, estado: 'EN_COLA',
    cuentaBeneficiario: { banco: 'Banco Demo', numeroCuenta: '5550001112' },
    datosBanco: { radicado: '11001400300120260005500', demandanteTipoId: 'CC', demandanteId: '2000000055', demandanteApellidos: 'Demandante Demo', demandanteNombres: 'Beneficiario Cinco' },
    fechaRecepcion: haceDias(2).slice(0, 10), fechaRadicacion: haceDias(2, '15:20:00'), observaciones: 'Llegó después del embargo, pero por prelación pasa antes en la cola.',
    notificacion: notificada(haceDias(2, '16:00:00'), 'colaborador.dos@ejemplo.test'), revision: revisada(haceDias(1, '08:00:00')),
  },
];
