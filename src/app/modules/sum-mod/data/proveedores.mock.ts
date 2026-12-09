import { Proveedor } from '../models/cotizacion.model';

/** DATOS MOCK (D-002, A29): proveedores ficticios para demo; no provienen del legado. */
export const PROVEEDORES: Proveedor[] = [
  { id: 1, nombre: 'Insumos Médicos Andinos S.A.S.', nit: '901.045.918-2', correo: 'ventas@andinos.example', categoria: 'Dispositivos médicos', ciudad: 'Bogotá' },
  { id: 2, nombre: 'Distribuciones Clínicas del Valle', nit: '900.000.002-2', correo: 'cotiza@clinicasvalle.example', categoria: 'Material de curación', ciudad: 'Cali' },
  { id: 3, nombre: 'BioSuministros Colombia Ltda.', nit: '900.000.003-3', correo: 'rfq@biosuministros.example', categoria: 'Reactivos', ciudad: 'Medellín' },
  { id: 4, nombre: 'Hospitalaria Express', nit: '900.000.004-4', correo: 'comercial@hospexpress.example', categoria: 'Insumos médicos', ciudad: 'Bogotá' },
  { id: 5, nombre: 'MedEquip del Pacífico S.A.', nit: '900.412.337-5', correo: 'ventas@medequip.example', categoria: 'Dispositivos médicos', ciudad: 'Cali' },
  // Proveedores de los tableros CotizacionProveedores y Cotizacion (WI-042); correo, ciudad y NIT del 6 son inventados.
  { id: 6, nombre: 'Distribuciones Hospitalarias Ltda.', nit: '900.338.610-4', correo: 'cotiza@dishospitalarias.example', categoria: 'Dispositivos médicos', ciudad: 'Bucaramanga' },
  { id: 7, nombre: 'Medicorp Colombia S.A.S.', nit: '901.223.884-1', correo: 'ventas@medicorp.example', categoria: 'Dispositivos médicos', ciudad: 'Bogotá', cotizacionPrevia: '2026-10-18' },
  { id: 8, nombre: 'MediTech Suministros Ltda.', nit: '800.557.102-9', correo: 'rfq@meditech.example', categoria: 'Dispositivos médicos', ciudad: 'Medellín', cotizacionPrevia: '2026-09-30' },
  { id: 9, nombre: 'Medical Import S.A.', nit: '830.114.690-3', correo: 'comercial@medicalimport.example', categoria: 'Dispositivos médicos', ciudad: 'Bogotá', cotizacionPrevia: '2026-11-05' },
  { id: 10, nombre: 'Medisur Distribuciones S.A.S.', nit: '900.781.245-6', correo: 'ventas@medisur.example', categoria: 'Dispositivos médicos', ciudad: 'Cali' }
];
