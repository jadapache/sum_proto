import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { DivisionPoliticaItem, NivelDivision } from '../../models/division-politica.model';

/** Reglas y textos de cada nivel de la jerarquía País > Departamento > Ciudad > Barrio (lógica pura, sin Angular). */
interface ReglaNivel {
  etiqueta: string;
  hijo: NivelDivision | null;
  crear: string;
  eliminar: string;
  agregar: string;
  longitud: string;
  ejemploCodigo: string;
}

const REGLAS: Record<NivelDivision, ReglaNivel> = {
  PAIS: { etiqueta: 'País', hijo: 'DEPARTAMENTO', crear: 'Nuevo Departamento', eliminar: 'Eliminar País', agregar: 'Añadir departamento',
    longitud: 'exactamente 3 dígitos', ejemploCodigo: 'Numérico, exactamente 3 dígitos. Ejemplo: 170.' },
  DEPARTAMENTO: { etiqueta: 'Departamento', hijo: 'CIUDAD', crear: 'Nueva Ciudad', eliminar: 'Eliminar Departamento', agregar: 'Agregar ciudad',
    longitud: 'exactamente 6 dígitos', ejemploCodigo: '001001' },
  CIUDAD: { etiqueta: 'Ciudad', hijo: 'BARRIO', crear: 'Nuevo Barrio', eliminar: 'Eliminar Ciudad', agregar: 'Agregar barrio',
    longitud: 'exactamente 9 dígitos', ejemploCodigo: '001001001' },
  BARRIO: { etiqueta: 'Barrio', hijo: null, crear: 'Nuevo', eliminar: 'Eliminar Barrio', agregar: 'Agregar',
    longitud: 'entre 10 y 15 dígitos', ejemploCodigo: 'Código numérico (10 a 15 dígitos)' }
};

export const etiquetaNivel = (nivel?: NivelDivision): string => (nivel ? REGLAS[nivel].etiqueta : '');
export const nivelHijo = (nivel: NivelDivision): NivelDivision | null => REGLAS[nivel].hijo;
export const puedeAgregarHijo = (nivel?: NivelDivision): boolean => !!nivel && REGLAS[nivel].hijo !== null;
export const etiquetaCrear = (nodo: DivisionPoliticaItem | null): string => (nodo ? REGLAS[nodo.nivel].crear : 'Nuevo País');
export const etiquetaEliminar = (nodo: DivisionPoliticaItem | null): string => (nodo ? REGLAS[nodo.nivel].eliminar : 'Eliminar registro');
export const etiquetaAgregarHijo = (nivel?: NivelDivision): string => (nivel ? REGLAS[nivel].agregar : 'Agregar');
export const reglaLongitud = (nivel: NivelDivision): string => REGLAS[nivel].longitud;
export const ejemploCodigo = (nivel: NivelDivision): string => REGLAS[nivel].ejemploCodigo;

/** Filtra el árbol por nombre o código conservando los ancestros de cada coincidencia (todos expandidos). */
export function filtrarArbol(nodos: DivisionPoliticaItem[], consulta: string): DivisionPoliticaItem[] {
  const resultado: DivisionPoliticaItem[] = [];
  for (const nodo of nodos) {
    const propio = nodo.nombre.toLowerCase().includes(consulta) || nodo.codigo.includes(consulta);
    const hijos = nodo.hijos ? filtrarArbol(nodo.hijos, consulta) : [];
    if (propio || hijos.length > 0) resultado.push({ ...nodo, expanded: true, hijos });
  }
  return resultado;
}

function errorLongitud(nivel: NivelDivision, largo: number): ValidationErrors | null {
  if (nivel === 'PAIS' && largo !== 3) return { invalidLength: { required: 3, actual: largo } };
  if (nivel === 'DEPARTAMENTO' && largo !== 6) return { invalidLength: { required: 6, actual: largo } };
  if (nivel === 'CIUDAD' && largo !== 9) return { invalidLength: { required: 9, actual: largo } };
  if (nivel === 'BARRIO' && (largo < 10 || largo > 15)) return { invalidLength: { min: 10, max: 15, actual: largo } };
  return null;
}

/** Valida el código de un registro nuevo: numérico, longitud del nivel, prefijo del padre y no repetido. */
export function validadorCodigo(nivel: NivelDivision, codigoPadre: string | undefined, existe: (codigo: string) => boolean): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = control.value?.toString().trim();
    if (!valor) return { required: true };
    if (!/^\d+$/.test(valor)) return { numeric: true };
    const largo = errorLongitud(nivel, valor.length);
    if (largo) return largo;
    if (codigoPadre && !valor.startsWith(codigoPadre)) return { prefixMismatch: { requiredPrefix: codigoPadre } };
    if (valor === codigoPadre) return { sameAsParent: true };
    return existe(valor) ? { duplicateCode: true } : null;
  };
}

/** Campos opcionales por nivel: país usa ISO y RIPS; departamento y ciudad usan indicativo, impuesto y destino. */
export function aplicarValidadoresNivel(form: FormGroup, nivel: NivelDivision): void {
  const reglas: Record<string, ValidatorFn[]> = nivel === 'PAIS'
    ? { iso: [Validators.required, Validators.maxLength(3)], isoRips: [Validators.maxLength(3)], ripsNum: [Validators.maxLength(3), Validators.pattern(/^\d*$/)],
        indicativo: [], tipoImpuesto: [], codigoDestino: [] }
    : { iso: [], isoRips: [], ripsNum: [], indicativo: [Validators.maxLength(4), Validators.pattern(/^\d*$/)],
        tipoImpuesto: [Validators.maxLength(3)], codigoDestino: [Validators.maxLength(3)] };
  for (const [campo, validadores] of Object.entries(reglas)) {
    const control = form.get(campo);
    control?.setValidators(validadores);
    control?.updateValueAndValidity();
  }
}

/** Campo adicional del formulario de división política. */
export interface CampoDivision {
  control: string;
  etiqueta: string;
  placeholder: string;
  obligatorio?: boolean;
  error?: string;
}

const CAMPOS_PAIS: CampoDivision[] = [
  { control: 'iso', etiqueta: 'Código ISO', placeholder: 'Ej: COL. Máx. 3 caracteres', obligatorio: true, error: 'El código ISO es obligatorio (máximo 3 caracteres).' },
  { control: 'isoRips', etiqueta: 'Código ISO RIPS (opcional)', placeholder: 'Ej: COL. Máx. 3 caracteres (opcional)' },
  { control: 'ripsNum', etiqueta: 'Código numérico RIPS (opcional)', placeholder: 'Ej: 170. Máx. 3 dígitos (opcional)', error: 'Debe ser numérico de hasta 3 dígitos.' }
];

const CAMPOS_REGION: CampoDivision[] = [
  { control: 'indicativo', etiqueta: 'Indicativo telefónico (opcional)', placeholder: 'Ej: 605. Máx. 4 dígitos (opcional)', error: 'Debe ser numérico de hasta 4 dígitos.' },
  { control: 'tipoImpuesto', etiqueta: 'Tipo de impuesto (opcional)', placeholder: 'Ej: IVA. Máx. 3 caracteres (opcional)' },
  { control: 'codigoDestino', etiqueta: 'Código de destino (opcional)', placeholder: 'Ej: FAC. Máx. 3 caracteres (opcional)' }
];

export const camposAdicionales = (nivel: NivelDivision): CampoDivision[] =>
  nivel === 'PAIS' ? CAMPOS_PAIS : nivel === 'DEPARTAMENTO' || nivel === 'CIUDAD' ? CAMPOS_REGION : [];
