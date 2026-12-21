import { Injectable, computed, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '@sahi/common';
import { EntradaNomina, LineaLiquidacion, liquidarColaborador } from '../domain/liquidacion';
import { smmlvDelAnio } from '../domain/parametros';
import { MedidaService } from './medida.service';
import { NOMINA_DEMO, PERIODO_DEMO } from './data/nomina.seed';

const CLAVE_CIERRES = 'emb.liquidacion-cierres.v1';

/**
 * Liquidación mensual de medidas (WI-050, fase 2). El cálculo es una simulación que se puede repetir sin efecto:
 * el saldo de las medidas solo baja al aprobar y cerrar, y una sola vez por periodo (RULE-EMB-039 y 040).
 */
@Injectable({ providedIn: 'root' })
export class LiquidacionService {
  private readonly medidasSvc = inject(MedidaService);

  readonly periodo = signal(PERIODO_DEMO).asReadonly();
  readonly nomina = signal<readonly EntradaNomina[]>(NOMINA_DEMO).asReadonly();
  /** Líneas congeladas de los periodos ya cerrados. */
  private readonly cierres = signal<Readonly<Record<string, readonly LineaLiquidacion[]>>>(
    leerJson<Record<string, readonly LineaLiquidacion[]>>(CLAVE_CIERRES, {}),
  );

  readonly anio = computed(() => Number(this.periodo().slice(0, 4)));
  /** Null si el año no está parametrizado: el motor no liquida con un valor supuesto. */
  readonly smmlv = computed(() => smmlvDelAnio(this.anio()));
  readonly cerrado = computed(() => this.periodo() in this.cierres());

  /** Colaboradores con medida activa pero sin datos de nómina en el periodo. */
  readonly sinNomina = computed(() => {
    const conNomina = new Set(this.nomina().map((n) => n.cedula));
    return [...new Set(this.medidasSvc.medidas().filter((m) => m.estado === 'NUEVO').map((m) => m.cedula))].filter((c) => !conNomina.has(c));
  });

  readonly lineas = computed<readonly LineaLiquidacion[]>(() => {
    const congeladas = this.cierres()[this.periodo()];
    if (congeladas) return congeladas;
    const smmlv = this.smmlv();
    if (smmlv === null) return [];
    const medidas = this.medidasSvc.medidas();
    return this.nomina().flatMap((n) => liquidarColaborador(medidas, n, smmlv, true));
  });

  readonly totalDescuento = computed(() => this.lineas().reduce((t, l) => t + l.descuento, 0));
  readonly totalPendiente = computed(() => this.lineas().reduce((t, l) => t + l.pendiente, 0));

  /** Aprueba y cierra el periodo: baja los saldos, termina las medidas agotadas y activa las siguientes en cola. Devuelve false si no puede. */
  cerrar(): boolean {
    if (this.cerrado() || this.smmlv() === null) return false;
    const lineas = this.lineas();
    this.medidasSvc.aplicarDescuentos(lineas.map((l) => ({ medidaId: l.medidaId, descuento: l.descuento })));
    this.cierres.update((c) => ({ ...c, [this.periodo()]: lineas }));
    escribirJson(CLAVE_CIERRES, this.cierres());
    return true;
  }

  /** Vuelve a los datos demo: medidas, solicitudes de tercero y periodos cerrados. */
  restablecer(): void {
    borrarClave(CLAVE_CIERRES);
    this.cierres.set({});
    this.medidasSvc.restablecer();
  }
}
