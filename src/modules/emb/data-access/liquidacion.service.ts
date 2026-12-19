import { Injectable, computed, inject, signal } from '@angular/core';
import { borrarClave, escribirJson, leerJson } from '@sahi/common';
import { EntradaNomina, LineaLiquidacion, liquidarColaborador } from '../domain/liquidacion';
import { smmlvDelAnio } from '../domain/parametros';
import { construirPlano, ResultadoPlano } from '../domain/plano-banco';
import { AprobacionPrenomina, FilaPrenomina, consolidarPrenomina, firmaPrenomina, inactividadesDelPeriodo } from '../domain/prenomina';
import { MedidaService } from './medida.service';
import { NOMINA_DEMO, PERIODO_DEMO } from './data/nomina.seed';

const CLAVE_CIERRES = 'emb.liquidacion-cierres.v1';
const CLAVE_APROBACIONES = 'emb.prenomina-aprobaciones.v1';
const USUARIO_DEMO = 'Profesional de nómina';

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

  /** Aprobaciones de la prenómina por periodo. */
  private readonly aprobaciones = signal<Readonly<Record<string, AprobacionPrenomina>>>(leerJson<Record<string, AprobacionPrenomina>>(CLAVE_APROBACIONES, {}));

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

  /** Bandeja consolidada por colaborador (CAP-EMB-15). */
  readonly prenomina = computed<readonly FilaPrenomina[]>(() =>
    consolidarPrenomina(this.lineas(), (c) => this.medidasSvc.medidas().find((m) => m.cedula === c)?.nombreColaborador ?? c),
  );
  readonly bloqueadas = computed(() => this.prenomina().filter((f) => f.estado === 'BLOQUEADA').length);
  readonly inactividades = computed(() => inactividadesDelPeriodo(this.lineas()));
  /** La aprobación vale solo si el cálculo no cambió desde que se aprobó. */
  readonly aprobacion = computed(() => this.aprobaciones()[this.periodo()] ?? null);
  readonly aprobada = computed(() => {
    const a = this.aprobacion();
    return a !== null && a.firma === firmaPrenomina(this.lineas());
  });
  readonly aprobacionDesactualizada = computed(() => this.aprobacion() !== null && !this.aprobada() && !this.cerrado());
  readonly puedeAprobar = computed(() => !this.cerrado() && this.smmlv() !== null && this.lineas().length > 0 && this.bloqueadas() === 0 && !this.aprobada());
  readonly totalDescuento = computed(() => this.lineas().reduce((t, l) => t + l.descuento, 0));
  readonly totalPendiente = computed(() => this.lineas().reduce((t, l) => t + l.pendiente, 0));

  /** Archivo plano del Banco Agrario con lo que se descuenta en el periodo, y su semáforo de errores (CAP-EMB-17 y 18). La fecha de cargue es la del día, como exige el portal. */
  generarPlano(fecha = new Date(), consecutivo = 1): ResultadoPlano {
    return construirPlano(this.lineas(), this.medidasSvc.medidas(), this.medidasSvc.colaboradores(), this.medidasSvc.terceros(), fecha, consecutivo);
  }

  /** Aprueba la prenómina del periodo (punto de control antes del cierre). Devuelve false si hay filas bloqueadas o ya está aprobada. */
  aprobar(ahora = new Date()): boolean {
    if (!this.puedeAprobar()) return false;
    const a: AprobacionPrenomina = { fecha: ahora.toISOString(), usuario: USUARIO_DEMO, firma: firmaPrenomina(this.lineas()), total: this.totalDescuento() };
    this.aprobaciones.update((x) => ({ ...x, [this.periodo()]: a }));
    escribirJson(CLAVE_APROBACIONES, this.aprobaciones());
    return true;
  }

  /** Aprueba y cierra el periodo: baja los saldos, termina las medidas agotadas y activa las siguientes en cola. Devuelve false si no puede. */
  cerrar(): boolean {
    if (this.cerrado() || this.smmlv() === null || !this.aprobada()) return false;
    const lineas = this.lineas();
    this.medidasSvc.aplicarDescuentos(lineas.map((l) => ({ medidaId: l.medidaId, descuento: l.descuento })));
    this.cierres.update((c) => ({ ...c, [this.periodo()]: lineas }));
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
