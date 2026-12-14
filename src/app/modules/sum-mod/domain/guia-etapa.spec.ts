import { describe, expect, it } from 'vitest';
import { ETAPAS, ETAPAS_TERMINALES } from '../models/enums';
import { ETAPAS_EXPEDIENTE, etapaExpediente, guiaEtapa, guiaExpediente } from './guia-etapa';
import { ESTADOS_FLUJO } from './flujo-compras';

const ctx = { nivelAprobacionActual: null, cancelada: false };

describe('guiaEtapa (mensajes guía entre etapas)', () => {
  it('cubre todos los estados con mensaje y siguiente etapa', () => {
    for (const e of ETAPAS) {
      const g = guiaEtapa(e, ctx);
      expect(g.mensaje.length, e).toBeGreaterThan(10);
      expect(g.siguiente.length, e).toBeGreaterThan(0);
    }
  });

  it('los estados terminales muestran cierre, sin opción de menú ni actor', () => {
    for (const e of ETAPAS_TERMINALES) {
      const g = guiaEtapa(e, ctx);
      expect(g.cierre, e).toBe(true);
      expect(g.opcion, e).toBeNull();
      expect(g.actores, e).toEqual([]);
    }
  });

  it('los estados no terminales indican la opción del menú, salvo cuando actúa el sistema', () => {
    for (const e of ETAPAS.filter((x) => !ETAPAS_TERMINALES.includes(x) && x !== 'ENVIADO')) {
      const g = guiaEtapa(e, ctx);
      expect(g.cierre, e).toBe(false);
      expect(g.opcion?.ruta, e).toMatch(/^(Suministros|Requisiciones) › /);
    }
    const enviado = guiaEtapa('ENVIADO', ctx);
    expect(enviado.opcion).toBeNull();
    expect(enviado.actores).toEqual(['ACT-08']);
  });

  it('APROBADO lo atiende Planeación; VERIFICADO, el Jefe de Compras y el auxiliar', () => {
    const ap = guiaEtapa('APROBADO', ctx);
    expect(ap.opcion?.ruta).toBe('Suministros › Insumos › Requerimientos');
    expect(ap.actores).toEqual(['ACT-11']);
    const g = guiaEtapa('VERIFICADO', ctx);
    expect(g.opcion).toEqual({ ruta: 'Suministros › Cotizaciones', pestana: 'RFQ' });
    expect(g.actores).toEqual(['ACT-15', 'ACT-05']);
  });

  it('PENDIENTE_APROBACION depende del nivel', () => {
    const n1 = guiaEtapa('PENDIENTE_APROBACION', { ...ctx, nivelAprobacionActual: 1 });
    expect(n1.opcion?.ruta).toBe('Suministros › Aprobar solicitud');
    expect(n1.actores).toEqual(['ACT-12']);
    const n2 = guiaEtapa('PENDIENTE_APROBACION', { ...ctx, nivelAprobacionActual: 2 });
    expect(n2.mensaje).toContain('Jefe del Servicio');
    expect(n2.actores).toEqual(['ACT-13']);
    expect(guiaEtapa('PENDIENTE_APROBACION', { ...ctx, nivelAprobacionActual: 3 }).actores).toEqual(['ACT-04']);
    expect(guiaEtapa('DEVUELTO', ctx).actores).toEqual(['ACT-01']);
    expect(guiaEtapa('DEVUELTO', ctx).opcion?.ruta).toBe('Suministros › Insumos › Requerimientos');
  });

  it('BORRADOR lleva a Crear solicitud; una solicitud cancelada ya no tiene siguiente paso', () => {
    expect(guiaEtapa('BORRADOR', ctx).opcion?.ruta).toBe('Suministros › Insumos › Requerimientos › Requerimiento');
    const c = guiaEtapa('BORRADOR', { ...ctx, cancelada: true });
    expect(c.cierre).toBe(true);
    expect(c.opcion).toBeNull();
  });

  it('las etapas de cotización apuntan a su pestaña', () => {
    expect(guiaEtapa('EN_COTIZACION', ctx).opcion?.pestana).toBe('Ofertas');
    expect(guiaEtapa('EN_COMPARATIVO', ctx).opcion?.pestana).toBe('Comparativo');
    expect(guiaEtapa('OC_ENVIADA', ctx).opcion).toEqual({ ruta: 'Suministros › Insumos › Recepción de Compra' });
  });

  it('el resumen es una línea: a la espera de la firma del nivel vigente', () => {
    expect(guiaEtapa('PENDIENTE_APROBACION', { ...ctx, nivelAprobacionActual: 1 }).resumen).toBe('A la espera de firma del Especialista');
    expect(guiaEtapa('PENDIENTE_APROBACION', { ...ctx, nivelAprobacionActual: 2 }).resumen).toBe('A la espera de firma del Jefe del Servicio');
    expect(guiaEtapa('ENVIADO', ctx).resumen).toBe('En proceso por el sistema');
  });
});

describe('etapa y guía del expediente (rediseño 3.1, tablero Detalle)', () => {
  it('seis etapas en el orden del tablero', () => {
    expect(ETAPAS_EXPEDIENTE).toEqual(['Solicitado', 'En Aprobación', 'En Revisión', 'Gestión de Compra', 'OC Enviada', 'Recibido']);
  });

  it('cada estado cae en su etapa', () => {
    expect(etapaExpediente('PENDIENTE')).toBe('En Aprobación');
    expect(etapaExpediente('DEVUELTO')).toBe('Solicitado');
    expect(etapaExpediente('RECHAZADO')).toBe('Solicitado');
    expect(etapaExpediente('APROBADO')).toBe('En Revisión');
    expect(etapaExpediente('ATENDIDO_SIN_COMPRA')).toBe('En Revisión');
    expect(etapaExpediente('VERIFICADO')).toBe('Gestión de Compra');
    expect(etapaExpediente('COTIZADO')).toBe('Gestión de Compra');
    expect(etapaExpediente('ORDEN_COMPRA')).toBe('OC Enviada');
    expect(etapaExpediente('CERRADO')).toBe('Recibido');
  });

  it('Aprobado usa el texto del tablero; todos los estados tienen guía', () => {
    expect(guiaExpediente('APROBADO')).toEqual({
      titulo: 'Para pasar a Gestión de Compra:',
      texto: 'aprobación finalizada, con validación de existencias y homólogos. Pendiente de gestión de compra y asignación de responsable.'
    });
    for (const e of ESTADOS_FLUJO) expect(guiaExpediente(e).texto.length).toBeGreaterThan(0);
    expect(guiaExpediente('PENDIENTE').texto).toContain('tres firmas');
    expect(guiaExpediente('PENDIENTE', true).titulo).toContain('cancelada');
  });
});
