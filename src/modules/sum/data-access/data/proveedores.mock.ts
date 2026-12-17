import { Proveedor } from '../../domain/models/cotizacion.model';

/** DATOS MOCK (D-002, A29): proveedores ficticios para demo; no provienen del legado. */
export const PROVEEDORES: Proveedor[] = [
  { id: 1, nombre: 'Insumos Médicos Andinos S.A.S.', nit: '901.045.918-2', correo: 'ventas@andinos.example', categoria: 'Dispositivos médicos', ciudad: 'Bogotá', direccion: 'CR 13 # 93-40 OF 502, Bogotá', telefono: '601 745 1200' },
  { id: 2, nombre: 'Distribuciones Clínicas del Valle', nit: '900.000.002-2', correo: 'cotiza@clinicasvalle.example', categoria: 'Material de curación', ciudad: 'Cali', direccion: 'CL 5 # 38-20 BG 3, Cali', telefono: '602 555 3300' },
  { id: 3, nombre: 'BioSuministros Colombia Ltda.', nit: '900.000.003-3', correo: 'rfq@biosuministros.example', categoria: 'Reactivos', ciudad: 'Medellín', direccion: 'AV 80 # 45-10, Medellín', telefono: '604 444 8800' },
  { id: 4, nombre: 'Hospitalaria Express', nit: '900.000.004-4', correo: 'comercial@hospexpress.example', categoria: 'Insumos médicos', ciudad: 'Bogotá', direccion: 'CL 100 # 19-61 P 4, Bogotá', telefono: '601 612 7700' },
  { id: 5, nombre: 'MedEquip del Pacífico S.A.', nit: '900.412.337-5', correo: 'ventas@medequip.example', categoria: 'Dispositivos médicos', ciudad: 'Cali', direccion: 'AV 6N # 28-30 LC 2, Cali', telefono: '602 668 4100' },
  // Proveedores de los tableros CotizacionProveedores y Cotizacion (WI-042); correo, ciudad y NIT del 6 son inventados.
  { id: 6, nombre: 'Distribuciones Hospitalarias Ltda.', nit: '900.338.610-4', correo: 'cotiza@dishospitalarias.example', categoria: 'Dispositivos médicos', ciudad: 'Bucaramanga', direccion: 'CR 27 # 36-14, Bucaramanga', telefono: '607 633 9900' },
  { id: 7, nombre: 'Medicorp Colombia S.A.S.', nit: '901.223.884-1', correo: 'ventas@medicorp.example', categoria: 'Dispositivos médicos', ciudad: 'Bogotá', direccion: 'CL 72 # 10-07 P 8, Bogotá', telefono: '601 322 5600', cotizacionPrevia: '2026-10-18' },
  { id: 8, nombre: 'MediTech Suministros Ltda.', nit: '800.557.102-9', correo: 'rfq@meditech.example', categoria: 'Dispositivos médicos', ciudad: 'Medellín', direccion: 'CR 43A # 1-50 TO 2, Medellín', telefono: '604 266 7000', cotizacionPrevia: '2026-09-30' },
  { id: 9, nombre: 'Medical Import S.A.', nit: '830.114.690-3', correo: 'comercial@medicalimport.example', categoria: 'Dispositivos médicos', ciudad: 'Bogotá', direccion: 'AV 68 # 24-30, Bogotá', telefono: '601 411 9200', cotizacionPrevia: '2026-11-05' },
  { id: 10, nombre: 'Medisur Distribuciones S.A.S.', nit: '900.781.245-6', correo: 'ventas@medisur.example', categoria: 'Dispositivos médicos', ciudad: 'Cali', direccion: 'CL 9 # 42-15, Cali', telefono: '602 331 2800' }
];
