import { Requerimiento } from '../models/requerimiento.model';

export interface FirmaSolicitud {
  nivel: number;
  cargo: string;
  usuario: string;
  fecha: string;
}

export interface DatosPdfSolicitud {
  req: Requerimiento;
  servicio: string;
  prioridad: string;
  producto: (id: number) => string;
  presentacion: (id: number) => string;
  /** Firmas ya registradas (en orden de nivel). */
  firmas: FirmaSolicitud[];
  /** Cargos que deben firmar, en orden: los que aún no firman salen como «Pendiente». */
  cargosFirma: { nivel: number; cargo: string }[];
}

const ANCHO = 96;

function envolver(texto: string, sangria = ''): string[] {
  const salida: string[] = [];
  let actual = '';
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    if ((actual + ' ' + palabra).trim().length > ANCHO) {
      salida.push(actual);
      actual = sangria + palabra;
    } else {
      actual = (actual + ' ' + palabra).trim();
    }
  }
  if (actual) salida.push(actual);
  return salida.length ? salida : [''];
}

/** Líneas del formato R-DCS 101-01 (solicitud de insumos) con la grilla de ítems y el bloque «Firmas LEN». */
export function lineasRdcs10101(d: DatosPdfSolicitud): string[] {
  const r = d.req;
  const out: string[] = [
    `Solicitud: ${r.numero}    Fecha: ${r.fechaRegistro.slice(0, 10)}    Sede: ${r.sedeId}`,
    `Servicio: ${d.servicio}    Solicitante: ${r.solicitanteUsuario}`,
    `Solicitud por: ${r.solicitudPor === 'BAJA' ? 'Baja' : 'Nuevo'}    Tipo de producto: ${r.tipoProducto ?? '-'}    Prioridad: ${d.prioridad}`
  ];
  if (r.contactos) {
    const c = r.contactos;
    out.push(`Jefe del Servicio: ${c.jefeNombre} - Cel ${c.jefeCelular} - ${c.jefeCorreo}`, `Solicitante: ${c.solicitanteNombre} - Cel ${c.solicitanteCelular} - ${c.solicitanteCorreo}`);
  }
  if (r.atencion) out.push(`Atencion ${r.atencion.numero}: ${r.atencion.nombre} - CC ${r.atencion.cedula} - ${r.atencion.diagnosticoPrincipal}`);
  out.push('', 'PRODUCTOS REQUERIDOS');
  r.items.forEach((i, n) => {
    const nombre = i.productoId ? d.producto(i.productoId) : `${i.descripcionNuevo ?? ''} (no codificado)`;
    out.push(...envolver(`${n + 1}. ${nombre}${i.especificaciones ? ' - ' + i.especificaciones : ''}`, '    '));
    out.push(
      `     Precio est.: ${i.precioEstimado ?? '-'}  Paciente: ${i.nombrePaciente || '-'}  Cant.: ${i.cantidad} ${d.presentacion(i.presentacionId)}`,
      `     Facturacion: ${i.formaFacturacion === 'VENTA_PACIENTE' ? 'Venta a paciente' : 'Consumo'}  Consumo constante: ${
        i.modalidadConsumo === 'CONSTANTE' ? `SI (cant. mensual ${i.cantidadMensual ?? '-'})` : 'NO'
      }`
    );
  });
  out.push('', 'JUSTIFICACION', ...envolver(r.justificacion || '-'), '', 'FIRMAS LEN');
  for (const c of d.cargosFirma) {
    const f = d.firmas.find((x) => x.nivel === c.nivel);
    out.push(
      f
        ? `${c.cargo}: FIRMADO por ${f.usuario} el ${f.fecha.slice(0, 16).replace('T', ' ')}`
        : `${c.cargo}: Pendiente`
    );
  }
  return out;
}
