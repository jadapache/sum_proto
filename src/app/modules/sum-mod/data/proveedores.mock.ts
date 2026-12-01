import { Proveedor } from '../models/cotizacion.model';

/** DATOS MOCK (D-002, A29): proveedores ficticios para demo; no provienen del legado. */
export const PROVEEDORES: Proveedor[] = [
  { id: 1, nombre: 'Insumos Médicos Andinos S.A.S.', nit: '900.000.001-1', correo: 'ventas@andinos.example' },
  { id: 2, nombre: 'Distribuciones Clínicas del Valle', nit: '900.000.002-2', correo: 'cotiza@clinicasvalle.example' },
  { id: 3, nombre: 'BioSuministros Colombia Ltda.', nit: '900.000.003-3', correo: 'rfq@biosuministros.example' },
  { id: 4, nombre: 'Hospitalaria Express', nit: '900.000.004-4', correo: 'comercial@hospexpress.example' }
];
