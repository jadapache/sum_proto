import { Proveedor } from '../models/cotizacion.model';

/** DATOS MOCK (D-002, A29): proveedores ficticios para demo; no provienen del legado. */
export const PROVEEDORES: Proveedor[] = [
  { id: 1, nombre: 'Insumos Médicos Andinos S.A.S.', nit: '900.000.001-1', correo: 'ventas@andinos.example', categoria: 'Insumos médicos', ciudad: 'Bogotá' },
  { id: 2, nombre: 'Distribuciones Clínicas del Valle', nit: '900.000.002-2', correo: 'cotiza@clinicasvalle.example', categoria: 'Material de curación', ciudad: 'Cali' },
  { id: 3, nombre: 'BioSuministros Colombia Ltda.', nit: '900.000.003-3', correo: 'rfq@biosuministros.example', categoria: 'Reactivos', ciudad: 'Medellín' },
  { id: 4, nombre: 'Hospitalaria Express', nit: '900.000.004-4', correo: 'comercial@hospexpress.example', categoria: 'Insumos médicos', ciudad: 'Bogotá' },
  { id: 5, nombre: 'MedEquip del Pacífico S.A.', nit: '900.000.005-5', correo: 'ventas@medequip.example', categoria: 'Insumos médicos', ciudad: 'Cali' }
];
