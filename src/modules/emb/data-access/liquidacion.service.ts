import { Injectable, computed, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '@sahi/common';
import { EntradaNomina, LineaLiquidacion, liquidarColaborador } from '../domain/liquidacion';
import { smmlvDelAnio } from '../domain/parametros';
import { construirPlano, ResultadoPlano } from '../domain/plano-banco';
import { AprobacionPrenomina, FilaPrenomina, consolidarPrenomina, firmaPrenomina, inactividadesDelPeriodo } from '../domain/prenomina';
import { MedidaService } from './medida.service';
import { NOMINA_DEMO, PERIODO_DEMO } from './data/nomina.seed';

const CLAVE_CIERRES = 'emb.liquidacion-cierres.v2';
const CLAVE_APROBACIONES = 'emb.prenomina-aprobaciones.v2';
const USUARIO_DEMO = 'Profesional de nómina';

/**
 * Liquidación mensual de medidas (WI-050, fase 2). El cálculo es una simulación que se puede repetir sin efecto:
 * el saldo de las medidas solo baja al aprobar y cerrar, y una sola vez por periodo (RULE-EMB-039 y 040).
 * La aprobación y el cierre son **por colaborador**: sus medidas se influyen entre sí por la prelación y los topes, pero las de
 * colaboradores distintos son independientes. El periodo queda cerrado cuando todos sus colaboradores están cerrados.
 */
@Injectable({ providedIn: 'root' })
export class LiquidacionService {
  private readonly medidasSvc = inject(MedidaService);

  readonly periodo = signal(PERIODO_DEMO).asReadonly();
  readonly nomina = signal<readonly EntradaNomina[]>(NOMINA_DEMO).asReadonly();
  /** Líneas congeladas de los colaboradores ya cerrados, con clave «periodo|cédula». */
  private readonly cierres = signal<Readonly<Record<string, readonly LineaLiquidacion[]>>>(
    leerJson<Record<string, readonly LineaLiquidacion[]>>(CLAVE_CIERRES, {}),
  );

  /** Aprobaciones de la prenómina por colaborador, con clave «periodo|cédula». */
  private readonly aprobaciones = signal<Readonly<Record<string, AprobacionPrenomina>>>(leerJson<Record<string, AprobacionPrenomina>>(CLAVE_APROBACIONES, {}));

  readonly anio = computed(() => Number(this.periodo().slice(0, 4)));
  /** Null si el año no está parametrizado: el motor no liquida con un valor supuesto. */
  readonly smmlv = computed(() => smmlvDelAnio(this.anio()));
  private readonly clave = (cedula: string) => `${this.periodo()}|${cedula}`;

  /** Colaboradores con medida activa pero sin datos de nómina en el periodo. */
  readonly sinNomina = computed(() => {
    const conNomina = new Set(this.nomina().map((n) => n.cedula));
    return [...new Set(this.medidasSvc.medidas().filter((m) => m.estado === 'NUEVO').map((m) => m.cedula))].filter((c) => !conNomina.has(c));
  });

  readonly lineas = computed<readonly LineaLiquidacion[]>(() => {
    const smmlv = this.smmlv();
    const medidas = this.medidasSvc.medidas();
    return this.nomina().flatMap((n) => {
      const congeladas = this.cierres()[this.clave(n.cedula)];
      if (congeladas) return congeladas;
      return smmlv === null ? [] : liquidarColaborador(medidas, n, smmlv, true);
    });
  });

  /** Colaboradores con líneas en el periodo. */
  readonly cedulas = computed(() => [...new Set(this.lineas().map((l) => l.cedula))]);
  readonly cerrado = computed(() => this.cedulas().length > 0 && this.cedulas().every((c) => this.cerradaDe(c)));
  readonly totalCerradas = computed(() => this.cedulas().filter((c) => this.cerradaDe(c)).length);
  readonly totalAprobadas = computed(() => this.cedulas().filter((c) => this.aprobadaDe(c)).length);

  /** Bandeja consolidada por colaborador (CAP-EMB-15). */
  readonly prenomina = computed<readonly FilaPrenomina[]>(() =>
    consolidarPrenomina(this.lineas(), (c) => this.medidasSvc.medidas().find((m) => m.cedula === c)?.nombreColaborador ?? c),
  );
  readonly bloqueadas = computed(() => this.prenomina().filter((f) => f.estado === 'BLOQUEADA').length);
  readonly inactividades = computed(() => inactividadesDelPeriodo(this.lineas()));
  readonly desactualizadas = computed(() => this.cedulas().filter((c) => this.desactualizadaDe(c)).length);
  readonly totalDescuento = computed(() => this.lineas().reduce((t, l) => t + l.descuento, 0));
  readonly totalPendiente = computed(() => this.lineas().reduce((t, l) => t + l.pendiente, 0));

  /** Archivo plano del Banco Agrario con lo que se descuenta en el periodo, y su semáforo de errores (CAP-EMB-17 y 18). La fecha de cargue es la del día, como exige el portal. */
  generarPlano(fecha = new Date(), consecutivo = 1): ResultadoPlano {
    return construirPlano(this.lineas(), this.medidasSvc.medidas(), this.medidasSvc.colaboradores(), this.medidasSvc.terceros(), fecha, consecutivo);
  }

  lineasDe(cedula: string): readonly LineaLiquidacion[] {
    return this.lineas().filter((l) => l.cedula === cedula);
  }
  cerradaDe(cedula: string): boolean {
    return this.clave(cedula) in this.cierres();
  }
  aprobacionDe(cedula: string): AprobacionPrenomina | null {
    return this.aprobaciones()[this.clave(cedula)] ?? null;
  }
  /** La aprobación vale solo si el cálculo del colaborador no cambió desde que se aprobó. */
  aprobadaDe(cedula: string): boolean {
    const a = this.aprobacionDe(cedula);
    return a !== null && a.firma === firmaPrenomina(this.lineasDe(cedula));
  }
  desactualizadaDe(cedula: string): boolean {
    return this.aprobacionDe(cedula) !== null && !this.aprobadaDe(cedula) && !this.cerradaDe(cedula);
  }
  bloqueadaDe(cedula: string): boolean {
    return this.lineasDe(cedula).some((l) => l.motivo === 'SIN_REVISION');
  }
  puedeAprobarA(cedula: string): boolean {
    return !this.cerradaDe(cedula) && this.smmlv() !== null && this.lineasDe(cedula).length > 0 && !this.bloqueadaDe(cedula) && !this.aprobadaDe(cedula);
  }
  puedeCerrarA(cedula: string): boolean {
    return !this.cerradaDe(cedula) && this.smmlv() !== null && this.lineasDe(cedula).length > 0 && this.aprobadaDe(cedula);
  }
  totalDescuentoDe(cedula: string): number {
    return this.lineasDe(cedula).reduce((t, l) => t + l.descuento, 0);
  }

  /** Aprueba la prenómina de un colaborador (punto de control antes de su cierre). Devuelve false si está bloqueado, cerrado o ya aprobado. */
  aprobar(cedula: string, ahora = new Date()): boolean {
    if (!this.puedeAprobarA(cedula)) return false;
    const lineas = this.lineasDe(cedula);
    const a: AprobacionPrenomina = { fecha: ahora.toISOString(), usuario: USUARIO_DEMO, firma: firmaPrenomina(lineas), total: this.totalDescuentoDe(cedula) };
    this.aprobaciones.update((x) => ({ ...x, [this.clave(cedula)]: a }));
    escribirJson(CLAVE_APROBACIONES, this.aprobaciones());
    return true;
  }

  /** Cierra a un colaborador: baja los saldos de sus medidas, termina las agotadas y activa las siguientes en cola. Devuelve false si no puede. */
  cerrar(cedula: string): boolean {
    if (!this.puedeCerrarA(cedula)) return false;
    const lineas = this.lineasDe(cedula);
    this.medidasSvc.aplicarDescuentos(lineas.map((l) => ({ medidaId: l.medidaId, descuento: l.descuento })));
    this.cierres.update((c) => ({ ...c, [this.clave(cedula)]: lineas }));
    escribirJson(CLAVE_CIERRES, this.cierres());
    return true;
  }

  /** Vuelve a los datos demo: medidas, solicitudes de tercero y periodos cerrados. */
  restablecer(): void {
    borrarClave(CLAVE_CIERRES);
    borrarClave(CLAVE_APROBACIONES);
    this.cierres.set({});
    this.aprobaciones.set({});
    this.medidasSvc.restablecer();
  }
}
