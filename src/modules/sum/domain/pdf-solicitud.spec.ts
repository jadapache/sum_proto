import { describe, expect, it } from 'vitest';
import { Requerimiento } from './models/requerimiento.model';
import { validarPdf } from '../data-access/logica-con-servicios/pdf';
import { DatosPdfSolicitud, generarPdfRdcs10101 } from './pdf-solicitud';

/** Los PDF de texto de estos formatos llevan un byte por carácter (WinAnsi), así que se leen como Latin-1. */
const texto = (b: Uint8Array) => new TextDecoder('latin1').decode(b);

/** Cadenas dibujadas con `Tj`, en orden y unidas por espacios (una celda con varias líneas queda como una frase). */
const frases = (b: Uint8Array) =>
  [...texto(b).matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((m) => m[1].replace(/\\([()\\])/g, '$1')).join(' ');

function datos(nItems = 2, extra: Partial<DatosPdfSolicitud> = {}): DatosPdfSolicitud {
  const items = Array.from({ length: nItems }, (_, i) => ({
    productoId: null,
    descripcionNuevo: `Insumo número ${i + 1}`,
    presentacionId: 1,
    cantidad: i + 1,
    modalidadConsumo: i === 0 ? 'CONSTANTE' : 'PUNTUAL',
    cantidadMensual: i === 0 ? 20 : null,
    formaFacturacion: i === 1 ? 'VENTA_PACIENTE' : 'CONSUMO',
    nombrePaciente: 'Marta L. Quintero',
    especificaciones: 'Marca X ref. 12'
  }));
  const req = {
    numero: '36',
    sedeId: 'HIC',
    fechaRegistro: '2026-12-09T08:47:00.000Z',
    solicitanteUsuario: 'solicitante',
    solicitudPor: 'NUEVO',
    tipoProducto: 'INSUMO',
    impactoClinico: 'ALTO',
    justificacion: 'Requerido para cirugía programada',
    items,
    contactos: { jefeNombre: 'Carolina Mejía', jefeCelular: '3001234567', jefeCorreo: 'jefe@hic.org', solicitanteNombre: 'Julio Florez', solicitanteCelular: '3109876543', solicitanteCorreo: 'sol@hic.org' }
  } as unknown as Requerimiento;
  return {
    req,
    servicio: 'Cirugía',
    prioridad: 'Crítico',
    producto: () => 'Producto',
    presentacion: () => 'Unidad',
    firmas: [],
    cargosFirma: [{ nivel: 1, cargo: 'Especialista' }, { nivel: 2, cargo: 'Jefe del Servicio' }, { nivel: 3, cargo: 'Gerencia' }],
    ...extra
  };
}

describe('PDF del formato institucional R-DCS 101-01 v7', () => {
  it('es un PDF válido de una página con el título, versión y código del formato', () => {
    const bytes = generarPdfRdcs10101(datos());
    expect(() => validarPdf({ nombre: 'f.pdf', mime: 'application/pdf', bytes })).not.toThrow();
    const t = texto(bytes);
    expect(t).toContain('/Count 1');
    expect(t).toContain('(REQUISICI\xd3N COMPRAS NACIONALES)');
    expect(t).toContain('(PROCESO: COMPRAS)');
    expect(t).toContain('(Versi\xf3n: 7)');
    expect(t).toContain('(R-DCS101-01)');
    expect(t).toContain('/BaseFont /Helvetica-Bold');
    expect(t).toContain('/WinAnsiEncoding');
  });

  it('la tabla xref apunta a los objetos', () => {
    const bytes = generarPdfRdcs10101(datos());
    const t = texto(bytes);
    const inicio = Number(/startxref\n(\d+)/.exec(t)![1]);
    expect(t.slice(inicio, inicio + 4)).toBe('xref');
    const offsets = [...t.slice(inicio).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    offsets.forEach((o, i) => expect(t.slice(o, o + 6)).toBe(`${i + 1} 0 ob`));
  });

  it('conserva las secciones y columnas del formato, incluida «Precio estimado» en blanco', () => {
    const t = frases(generarPdfRdcs10101(datos()));
    for (const s of [
      'Nombre del producto requerido', 'Marca y especificaciones del equipo solicitado', 'Precio estimado', 'Nombre del Paciente', 'Cantidad',
      'Forma de facturaci\xf3n', 'Venta a paciente', 'Consumo', 'Cant mensual', 'LEN/GEN solicitante', 'Solicitud por:', 'Firmas LEN',
      'USO EXCLUSIVO DE COMPRAS', 'Consecutivo:', 'Todos los derechos reservados. FCV'
    ]) expect(t, s).toContain(s);
  });

  it('llena los datos de la solicitud: número, fecha aa/mm/dd, servicio, contactos, productos y justificación', () => {
    const t = texto(generarPdfRdcs10101(datos()));
    expect(t).toContain('(Solicitud Nro. 36)');
    expect(t).toContain('(26/12/09)');
    expect(t).toContain('(Cirug\xeda)');
    expect(t).toContain('(Carolina Mej\xeda)');
    expect(t).toContain('(Julio Florez)');
    expect(t).toContain('(Insumo n\xfamero 1 \\(no codificado\\))');
    expect(t).toContain('(1 Unidad)');
    expect(t).toContain('(Requerido para cirug\xeda programada)');
  });

  it('las firmas registradas salen firmadas y las demás como pendientes', () => {
    const t = frases(
      generarPdfRdcs10101(
        datos(2, { firmas: [{ nivel: 2, cargo: 'Jefe del Servicio', usuario: 'jefe.cirugia', fecha: '2026-12-01T14:40:00' }] })
      )
    );
    expect(t).toContain('Firmado electr\xf3nicamente por jefe.cirugia el 2026-12-01 14:40');
    expect(t).toContain('Jefe del Servicio: firmado por jefe.cirugia el 2026-12-01 14:40');
    expect(t).toContain('Especialista: pendiente');
    expect(t).toContain('Gerencia: pendiente');
  });

  it('con más de 12 productos la grilla crece y el formato sigue en una sola página', () => {
    const t = texto(generarPdfRdcs10101(datos(16)));
    expect(t).toContain('/Count 1');
    expect(t).toContain('(Insumo n\xfamero 16 \\(no codificado\\))');
  });

  it('el logo se incrusta como imagen JPEG cuando existe', () => {
    const sin = texto(generarPdfRdcs10101(datos(), null));
    expect(sin).not.toContain('/DCTDecode');
    const con = texto(generarPdfRdcs10101(datos(), { base64: btoa('\xff\xd8\xff\xd9'), ancho: 300, alto: 299 }));
    expect(con).toContain('/Subtype /Image');
    expect(con).toContain('/DCTDecode');
    expect(con).toContain('/Im1 Do');
  });
});
