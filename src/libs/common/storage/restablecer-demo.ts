import { Injector } from '@angular/core';

/**
 * Ganchos de «Restablecer datos de demo». Cada módulo registra el suyo; el restablecimiento del prototipo
 * (`DemoService`) los ejecuta todos, sin que Suministros conozca a los demás módulos.
 */
type Gancho = (injector: Injector) => void | Promise<void>;

const ganchos: Gancho[] = [];

export function alRestablecerDemo(gancho: Gancho): void {
  ganchos.push(gancho);
}

export async function ejecutarRestablecimientosDemo(injector: Injector): Promise<void> {
  for (const gancho of ganchos) await gancho(injector);
}
