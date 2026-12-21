import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AlertaComponent, ColumnaGrilla, GrillaComponent, ModalComponent, PageHeaderComponent } from '@sahi/ui';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { MedidaService } from '../../data-access/medida.service';
import { ETIQUETA_MOTIVO, LineaLiquidacion, MotivoNoDescuento } from '../../domain/liquidacion';
import { ETIQUETA_TIPO, Medida } from '../../domain/models/medida.model';

const MOTIVO_CORTO: Record<MotivoNoDescuento, string> = {
  SIN_SALDO: 'Sin saldo',
  INACTIVIDAD_30_DIAS: 'Inactividad 30 días',
  MAYOR_JERARQUIA: 'Mayor jerarquía',
  SIN_DESCUENTO_CONTRATO: 'Practicante o aprendiz',
  MINIMO_VITAL: 'Mínimo protegido',
  SIN_REVISION: 'Sin revisión',
};

const pesos = (n: number) => '$ ' + n.toLocaleString('es-CO');

/**
 * Liquidación de embargos y retenciones (WI-050, fase 2): muestra el cálculo del periodo por medida, con topes, saldos y
 * motivos de no descuento, y permite aprobar y cerrar. Simular no afecta los saldos; solo el cierre los baja.
 */
@Component({
  selector: 'app-emb-liquidacion',
  standalone: true,
  imports: [PageHeaderComponent, AlertaComponent, GrillaComponent, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../../../libs/ui-styles/pantalla.css'],
  styles: `
    :host .content-body { display: flex; flex-direction: column; gap: 16px; }
    .liq-resumen { display: flex; gap: 24px; flex-wrap: wrap; background: #fff; border: 1px solid #dee1e4; border-radius: 20px; padding: 14px 20px; }
    .liq-dato { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: #5e5e5e; }
    .liq-dato strong { font-size: 16px; color: #14304f; font-weight: 600; }
    .liq-sec { margin: 12px 0 4px; font-size: 13px; font-weight: 600; color: #14304f; }
    .liq-nota { color: #5e5e5e; font-size: 12px; }
    .liq-pie { display: flex; gap: 8px; justify-content: flex-end; }
  `,
  template: `
    <div class="page-container">
      <app-page-header titulo="Liquidación de embargos" [migas]="['Administración de personal', 'Procesos', 'Embargos y retenciones']">
        <button type="button" class="pri" data-testid="liq-cerrar" [disabled]="!puedeCerrar()" (click)="confirmando.set(true)">Aprobar y cerrar liquidación</button>
      </app-page-header>
      <div class="content-body">
        @if (liq.smmlv() === null) {
          <app-alerta tipo="error" data-testid="liq-sin-smmlv">No hay SMMLV parametrizado para {{ liq.anio() }}. Agréguelo a los parámetros del año antes de liquidar.</app-alerta>
        }
        @if (resultado()) { <app-alerta tipo="ok" data-testid="liq-resultado">{{ resultado() }}</app-alerta> }
        @if (liq.sinNomina().length > 0) {
          <app-alerta tipo="aviso" data-testid="liq-sin-nomina">Hay {{ liq.sinNomina().length }} colaborador(es) con medida activa sin datos de nómina del periodo; no se liquidan.</app-alerta>
        }
        <div class="liq-resumen" data-testid="liq-resumen">
          <div class="liq-dato">Periodo<strong>{{ liq.periodo() }}</strong></div>
          <div class="liq-dato">SMMLV {{ liq.anio() }}<strong>{{ liq.smmlv() === null ? 'Sin parametrizar' : pesos(liq.smmlv()!) }}</strong></div>
          <div class="liq-dato">Total a descontar<strong data-testid="liq-total">{{ pesos(liq.totalDescuento()) }}</strong></div>
          <div class="liq-dato">Pendiente por tope<strong data-testid="liq-pendiente">{{ pesos(liq.totalPendiente()) }}</strong></div>
          <div class="liq-dato">Estado<strong>{{ liq.cerrado() ? 'Cerrada' : 'Abierta (simulación)' }}</strong></div>
        </div>
        <app-grilla titulo="Liquidación por medida" [columnas]="columnas" [filas]="liq.lineas()" [idDe]="idDe" [accionDe]="accionDe"
          vacio="No hay medidas activas para liquidar en el periodo." (abrir)="ver($event)" (accion)="ver($event.fila)" />
      </div>
    </div>
    @if (detalle(); as d) {
      <app-modal [titulo]="'Cálculo de ' + d.medidaId" [subtitulo]="medida(d)?.nombreColaborador ?? d.cedula" [ancho]="620" (cerrar)="detalle.set(null)">
        <div data-testid="liq-detalle">
          <h4 class="liq-sec">Datos de nómina del periodo</h4>
          <dl>
            <dt>Base embargable</dt><dd>{{ pesos(d.traza.baseEmbargable) }}</dd>
            <dt>Devengado</dt><dd>{{ pesos(d.traza.devengado) }}</dd>
            <dt>Días laborados</dt><dd>{{ d.traza.diasLaborados }}</dd>
            <dt>SMMLV {{ liq.anio() }}</dt><dd>{{ pesos(d.traza.smmlv) }}</dd>
          </dl>
          <h4 class="liq-sec">Cuota</h4>
          <dl>
            <dt>Regla</dt><dd data-testid="liq-regla">{{ regla(d) }}</dd>
            <dt>Cuota calculada</dt><dd>{{ pesos(d.cuota) }}</dd>
            <dt>Prelación</dt><dd>Nivel {{ d.traza.prelacion }} · turno {{ d.traza.turno }} entre las medidas activas</dd>
          </dl>
          <h4 class="liq-sec">Tope de protección</h4>
          <dl>
            <dt>Neto antes de esta medida</dt><dd>{{ pesos(d.traza.netoAntes) }}</dd>
            <dt>Neto mínimo protegido</dt><dd>{{ pesos(d.traza.netoMinimo) }} <span class="liq-nota">({{ reglaMinimo(d) }})</span></dd>
            <dt>Se puede descontar hasta</dt><dd>{{ pesos(d.traza.capacidad) }}</dd>
          </dl>
          <h4 class="liq-sec">Resultado</h4>
          <dl>
            <dt>Saldo antes</dt><dd>{{ d.traza.saldoAntes === null ? 'Sin límite' : pesos(d.traza.saldoAntes) }}</dd>
            <dt>A descontar</dt><dd><strong data-testid="liq-detalle-descuento">{{ pesos(d.descuento) }}</strong></dd>
            <dt>Pendiente</dt><dd>{{ pesos(d.pendiente) }}</dd>
            <dt>Saldo proyectado</dt><dd>{{ d.saldoProyectado === null ? 'Sin límite' : pesos(d.saldoProyectado) }}</dd>
          </dl>
          @if (d.motivo) { <app-alerta tipo="aviso" data-testid="liq-detalle-motivo">{{ etiquetaMotivo[d.motivo] }}</app-alerta> }
          @for (a of d.alertas; track a) { <app-alerta tipo="aviso">{{ a }}</app-alerta> }
        </div>
        <div modal-pie><button type="button" class="pri" data-testid="liq-detalle-cerrar" (click)="detalle.set(null)">Cerrar</button></div>
      </app-modal>
    }
    @if (confirmando()) {
      <app-modal titulo="Aprobar y cerrar la liquidación" [ancho]="520" (cerrar)="confirmando.set(false)">
        <p data-testid="liq-confirmacion">Se descontarán {{ pesos(liq.totalDescuento()) }} y los saldos de las medidas bajarán de forma definitiva. Después de cerrar, el periodo {{ liq.periodo() }} no se puede liquidar otra vez.</p>
        <div modal-pie>
          <button type="button" class="sec" data-testid="liq-cancelar" (click)="confirmando.set(false)">Cancelar</button>
          <button type="button" class="pri" data-testid="liq-confirmar" (click)="cerrar()">Aprobar y cerrar</button>
        </div>
      </app-modal>
    }
  `,
})
export class LiquidacionComponent {
  readonly liq = inject(LiquidacionService);
  private readonly medidas = inject(MedidaService);

  readonly pesos = pesos;
  readonly confirmando = signal(false);
  readonly detalle = signal<LineaLiquidacion | null>(null);
  readonly etiquetaMotivo = ETIQUETA_MOTIVO;
  readonly resultado = signal('');
  readonly puedeCerrar = computed(() => !this.liq.cerrado() && this.liq.smmlv() !== null && this.liq.lineas().length > 0);

  readonly idDe = (l: LineaLiquidacion) => l.medidaId;
  readonly accionDe = () => ({ texto: 'Ver cálculo' });
  readonly medida = (l: LineaLiquidacion): Medida | undefined => this.medidas.medidas().find((m) => m.id === l.medidaId);

  ver(l: LineaLiquidacion): void {
    this.detalle.set(l);
  }

  /** La fórmula que aplicó el motor, en palabras. */
  regla(l: LineaLiquidacion): string {
    const m = this.medida(l);
    if (!m) return '';
    if (m.formula === 'CUOTA_FIJA') return 'Cuota fija: el valor de la orden';
    if (m.formula === 'PORCENTAJE') return `Porcentaje: ${m.valor} % de la base embargable`;
    return 'Quinta parte: (base − SMMLV/30 × días laborados) / 5';
  }

  /** Por qué ese neto mínimo, según el tipo de medida (RULE-EMB-030 y 031). */
  reglaMinimo(l: LineaLiquidacion): string {
    return this.medida(l)?.tipoDescuento === 'RETENCION' ? '1 SMMLV, o el 50 % del devengado si es mayor' : '50 % del devengado';
  }
  readonly columnas: ColumnaGrilla<LineaLiquidacion>[] = [
    { clave: 'colaborador', titulo: 'Colaborador', valor: (l) => this.medida(l)?.nombreColaborador ?? l.cedula, ordenable: true },
    { clave: 'medida', titulo: 'Medida', tipo: 'enlace', valor: (l) => l.medidaId, ordenable: true },
    { clave: 'tipo', titulo: 'Tipo', valor: (l) => ETIQUETA_TIPO[this.medida(l)?.tipoDescuento ?? 'EMBARGO_JUDICIAL'] },
    { clave: 'cuota', titulo: 'Cuota calculada', valor: (l) => pesos(l.cuota), orden: (l) => l.cuota },
    { clave: 'descuento', titulo: 'A descontar', valor: (l) => pesos(l.descuento), orden: (l) => l.descuento, ordenable: true },
    { clave: 'pendiente', titulo: 'Pendiente', valor: (l) => pesos(l.pendiente), orden: (l) => l.pendiente },
    { clave: 'saldo', titulo: 'Saldo proyectado', valor: (l) => (l.saldoProyectado === null ? 'Sin límite' : pesos(l.saldoProyectado)) },
    {
      clave: 'observacion', titulo: 'Observación', tipo: 'estado',
      valor: (l) => this.observacion(l),
      chip: (l) => (l.motivo ? { fondo: '#fde2cc', texto: '#9a3412' } : l.alertas.length > 0 ? { fondo: '#fff3cd', texto: '#854d0e' } : { fondo: '#d4edda', texto: '#166534' }),
    },
  ];

  /** Texto corto para la celda: el motivo si no se descuenta; si no, la alerta más relevante. */
  private observacion(l: LineaLiquidacion): string {
    if (l.motivo) return MOTIVO_CORTO[l.motivo];
    if (l.pendiente > 0) return 'Limitado por tope';
    if (l.saldoProyectado === 0) return 'Último descuento';
    return l.alertas.length > 0 ? 'Revisar' : 'Sin novedad';
  }

  cerrar(): void {
    const total = this.liq.totalDescuento();
    this.confirmando.set(false);
    if (this.liq.cerrar()) this.resultado.set(`Liquidación ${this.liq.periodo()} cerrada: ${pesos(total)} descontados y saldos actualizados.`);
  }
}
