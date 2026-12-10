/** Contratos de ejemplo del prototipo, compartidos por las pantallas de contratos. */
export interface ContratoDemo {
  code: string;
  name: string;
  desc: string;
}

export const CONTRATOS_DEMO: readonly ContratoDemo[] = [
  { code: 'C-9000', name: 'TERCERO CONTRATO PRUEBA', desc: 'Contrato habilitado y activo sobre la tarifa 9003 (HU-CON-009)' },
  { code: 'C-9001', name: 'TERCERO CONTRATO PRUEBA', desc: 'Contrato habilitado y activo sobre la tarifa 9001 (HU-CON-009)' },
  { code: 'C-9002', name: 'TERCERO CONTRATO PRUEBA', desc: 'Contrato habilitado y activo sobre la tarifa 9003 (HU-CON-009)' },
  { code: 'CV-9101', name: 'CONTRATANTE PRUEBA EPS · A', desc: 'vence en 15 días (entra por fecha)' }
];
