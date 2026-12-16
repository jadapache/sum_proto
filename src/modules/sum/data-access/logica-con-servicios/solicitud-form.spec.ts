import { describe, expect, it } from 'vitest';
import { lineaVacia } from '../../domain/models/form-solicitud';
import { campoLineaMarcado, datosDeFormulario, formInicial, lineaIdentificada, lineaTieneDatos } from './solicitud-form';

describe('solicitud-form', () => {
  const ctx = { sedeId: 'HIC' as const, impactoClinico: 'MEDIO' as const, nombreAtencion: 'Paciente Demo' };

  it('una fila vacía no tiene datos ni está identificada', () => {
    expect(lineaTieneDatos(lineaVacia())).toBe(false);
    expect(lineaIdentificada(lineaVacia())).toBe(false);
    expect(lineaIdentificada({ ...lineaVacia(), descripcionNuevo: 'Insumo nuevo' })).toBe(true);
  });

  it('no envía las filas vacías; sin ninguna con datos valida una vacía', () => {
    const f = formInicial(1);
    expect(datosDeFormulario(f, ctx).items).toHaveLength(1);
    f.lineas = [{ ...lineaVacia(), productoId: 5, cantidad: 2 }, lineaVacia()];
    const datos = datosDeFormulario(f, ctx);
    expect(datos.items).toHaveLength(1);
    expect(datos.items[0].cantidad).toBe(2);
    expect(datos.items[0].nombrePaciente).toBe('Paciente Demo');
  });

  it('cantidad mensual solo viaja con modalidad Constante', () => {
    const f = formInicial(1);
    f.lineas = [{ ...lineaVacia(), productoId: 5, cantidad: 1, modalidadConsumo: 'PUNTUAL', cantidadMensual: 9 }];
    expect(datosDeFormulario(f, ctx).items[0].cantidadMensual).toBeNull();
  });

  it('marca un campo solo si hay error de ese campo y la fila lo necesita', () => {
    const l = { ...lineaVacia(), productoId: 5 };
    expect(campoLineaMarcado(l, 'cantidad', [], [l])).toBe(false);
    expect(campoLineaMarcado(l, 'cantidad', ['cantidad'], [l])).toBe(true);
    expect(campoLineaMarcado({ ...l, cantidad: 3 }, 'cantidad', ['cantidad'], [l])).toBe(false);
    const vacia = lineaVacia();
    expect(campoLineaMarcado(vacia, 'cantidad', ['cantidad'], [l, vacia])).toBe(false);
  });
});
