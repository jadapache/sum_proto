import { CONTACTO_DEMO, JEFES_SERVICIO, PRIORIDAD_POR_DEFECTO } from '../data/seed.mock';
import { ImpactoClinico, ModalidadConsumo, SedeId } from '../../domain/models/enums';
import { FormSolicitud, LineaForm, lineaVacia } from '../../domain/models/form-solicitud';
import { ContactoServicio, Requerimiento, RequerimientoItem } from '../../domain/models/requerimiento.model';
import { DatosItem, DatosRequerimiento } from '../services/requerimiento.service';

/** Campos de «Crear solicitud» que pertenecen a una fila de la grilla de insumos (no al formulario general). */
export const CAMPOS_LINEA: readonly (keyof LineaForm)[] = [
  'busqueda', 'productoId', 'esNuevo', 'descripcionNuevo', 'presentacionId', 'cantidad', 'modalidadConsumo',
  'especificaciones', 'nombrePaciente', 'formaFacturacion', 'cantidadMensual'
];

export type CampoLineaMarcable = 'insumo' | 'cantidad' | 'modalidadConsumo' | 'cantidadMensual' | 'formaFacturacion';

/** Jefe del Servicio de la ubicación; sin dato, vacío (el panel lo marca como «Falta información por ingresar»). */
export const jefeDe = (ubicacionId: number): Partial<ContactoServicio> =>
  JEFES_SERVICIO[ubicacionId] ?? { jefeNombre: '', jefeCelular: '', jefeCorreo: '' };

/** Contactos de la sesión con el Jefe del Servicio de la ubicación (D-11). */
export const contactosDe = (ubicacionId: number, base: ContactoServicio | undefined = CONTACTO_DEMO): ContactoServicio =>
  ({ ...(base ?? CONTACTO_DEMO), ...jefeDe(ubicacionId) });

/** ¿La fila ya identifica un insumo (del catálogo o nuevo)? */
export function lineaIdentificada(l: LineaForm | undefined): boolean {
  return !!l && (!!l.productoId || !!l.descripcionNuevo.trim());
}

/** ¿La fila tiene algún dato? Las filas vacías no se envían. */
export function lineaTieneDatos(l: LineaForm): boolean {
  return !!(l.productoId || l.busqueda.trim() || l.descripcionNuevo.trim() || l.cantidad != null || l.especificaciones.trim());
}

/**
 * Marca en rojo un campo de la fila solo si hay error de ese campo, la fila tiene datos (o ninguna la tiene)
 * y el campo está vacío.
 */
export function campoLineaMarcado(l: LineaForm, campo: CampoLineaMarcable, errores: readonly string[], lineas: readonly LineaForm[]): boolean {
  if (!errores.includes(campo)) return false;
  if (!lineaTieneDatos(l) && lineas.some(lineaTieneDatos)) return false;
  switch (campo) {
    case 'insumo': return !lineaIdentificada(l);
    case 'cantidad': return !(l.cantidad && l.cantidad > 0);
    case 'formaFacturacion': return !l.formaFacturacion;
    case 'cantidadMensual': return l.modalidadConsumo === 'CONSTANTE' && !(l.cantidadMensual && l.cantidadMensual > 0);
    case 'modalidadConsumo': return !l.modalidadConsumo;
  }
}

/** Formulario en blanco para el solicitante de la ubicación indicada. */
export function formInicial(ubicacionId: number): FormSolicitud {
  return {
    ubicacionId,
    prioridadId: PRIORIDAD_POR_DEFECTO, solicitudPor: 'NUEVO', tipoProducto: 'INSUMO', numeroAtencion: '', justificacion: '',
    // Solicitante de la sesión y Jefe del Servicio de la ubicación (D-11).
    contactos: contactosDe(ubicacionId),
    lineas: [lineaVacia()]
  };
}

/** Fila del formulario a partir de un ítem ya guardado. */
export function lineaDesdeItem(i: RequerimientoItem, producto: { codigo: string; nombre: string } | undefined): LineaForm {
  return {
    busqueda: producto ? `${producto.codigo} — ${producto.nombre}` : '',
    productoId: i.productoId, esNuevo: i.esNuevo, descripcionNuevo: i.descripcionNuevo ?? '',
    presentacionId: i.presentacionId, cantidad: i.cantidad, modalidadConsumo: i.modalidadConsumo,
    especificaciones: i.especificaciones ?? '',
    nombrePaciente: i.nombrePaciente ?? '', formaFacturacion: i.formaFacturacion ?? '', cantidadMensual: i.cantidadMensual ?? null
  };
}

/** Formulario de corrección a partir de un borrador devuelto. */
export function formDesdeRequerimiento(r: Requerimiento, productoDe: (id: number) => { codigo: string; nombre: string } | undefined): FormSolicitud {
  return {
    ubicacionId: r.ubicacionId, prioridadId: r.prioridadId, solicitudPor: r.solicitudPor ?? 'NUEVO',
    tipoProducto: r.tipoProducto ?? 'INSUMO', numeroAtencion: r.atencion?.numero ?? '',
    justificacion: r.justificacion,
    contactos: r.contactos ?? CONTACTO_DEMO,
    lineas: [...r.items.map((i) => lineaDesdeItem(i, i.productoId ? productoDe(i.productoId) : undefined)), lineaVacia()]
  };
}

export interface ContextoEnvio {
  sedeId: SedeId;
  impactoClinico: ImpactoClinico;
  /** Paciente de la atención, para las filas que no traen uno propio. */
  nombreAtencion: string | null;
}

/** Datos que recibe el servicio al guardar o enviar: las filas vacías de la grilla no se envían. */
export function datosDeFormulario(f: FormSolicitud, ctx: ContextoEnvio): DatosRequerimiento {
  const conDatos = f.lineas.filter(lineaTieneDatos);
  // Sin ninguna fila con datos se valida una vacía.
  const filas = conDatos.length ? conDatos : [lineaVacia()];
  return {
    sedeId: ctx.sedeId,
    ubicacionId: f.ubicacionId,
    prioridadId: f.prioridadId,
    origen: 'NECESIDAD',
    solicitudPor: f.solicitudPor,
    tipoProducto: f.tipoProducto,
    numeroAtencion: f.numeroAtencion || null,
    justificacion: f.justificacion,
    contactos: f.contactos,
    impactoClinico: ctx.impactoClinico,
    items: filas.map((l): DatosItem => ({
      productoId: l.esNuevo ? null : l.productoId,
      descripcionNuevo: l.esNuevo ? l.descripcionNuevo : null,
      presentacionId: l.presentacionId,
      cantidad: l.cantidad ?? 0,
      modalidadConsumo: l.modalidadConsumo as ModalidadConsumo,
      especificaciones: l.especificaciones,
      nombrePaciente: l.nombrePaciente.trim() || ctx.nombreAtencion || null,
      formaFacturacion: l.formaFacturacion || undefined,
      cantidadMensual: l.modalidadConsumo === 'CONSTANTE' ? l.cantidadMensual : null
    }))
  };
}
