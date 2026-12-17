import { FormControl } from '@angular/forms';
import { DivisionPoliticaItem } from '../../models/division-politica.model';
import { etiquetaCrear, filtrarArbol, nivelHijo, puedeAgregarHijo, validadorCodigo } from './division-niveles';

const arbol: DivisionPoliticaItem[] = [
  { codigo: '170', nombre: 'Colombia', nivel: 'PAIS', hijos: [{ codigo: '170001', nombre: 'Antioquia', nivel: 'DEPARTAMENTO', hijos: [] }] },
  { codigo: '840', nombre: 'Estados Unidos', nivel: 'PAIS', hijos: [] }
];

describe('division-niveles', () => {
  it('conoce el nivel hijo y las etiquetas', () => {
    expect(nivelHijo('PAIS')).toBe('DEPARTAMENTO');
    expect(nivelHijo('BARRIO')).toBeNull();
    expect(puedeAgregarHijo('CIUDAD')).toBe(true);
    expect(puedeAgregarHijo('BARRIO')).toBe(false);
    expect(etiquetaCrear(null)).toBe('Nuevo País');
  });

  it('filtra conservando ancestros y expandiéndolos', () => {
    const res = filtrarArbol(arbol, 'antio');
    expect(res.length).toBe(1);
    expect(res[0].expanded).toBe(true);
    expect(res[0].hijos?.[0].nombre).toBe('Antioquia');
  });

  it('valida el código del nivel', () => {
    const v = validadorCodigo('DEPARTAMENTO', '170', c => c === '170002');
    const err = (valor: string) => v(new FormControl(valor));
    expect(err('')).toEqual({ required: true });
    expect(err('17a')).toEqual({ numeric: true });
    expect(err('1700')).toEqual({ invalidLength: { required: 6, actual: 4 } });
    expect(err('840001')).toEqual({ prefixMismatch: { requiredPrefix: '170' } });
    expect(err('170002')).toEqual({ duplicateCode: true });
    expect(err('170003')).toBeNull();
  });
});
