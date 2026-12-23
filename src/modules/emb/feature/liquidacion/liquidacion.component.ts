import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AlertaComponent, ColumnaGrilla, GrillaComponent, ModalComponent, PageHeaderComponent } from '@sahi/ui';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { MedidaService } from '../../data-access/medida.service';
import { ETIQUETA_MOTIVO, LineaLiquidacion, MotivoNoDescuento } from '../../domain/liquidacion';
import { ETIQUETA_TIPO, Medida } from '../../domain/models/medida.model';
import { RegistroPlano } from '../../domain/plano-banco';
import { ETIQUETA_REVISION, FilaPrenomina } from '../../domain/prenomina';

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
    .liq-banco { background: #fff; border: 1px solid #dee1e4; border-radius: 20px; padding: 14px 20px; display: flex; flex-direction: column; gap: 10px; }
    .liq-banco h3 { margin: 0; font-size: 15px; color: #14304f; }
    .liq-banco-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .liq-semaforo { margin: 0; padding-left: 18px; font-size: 12px; }
    .liq-botones { display: flex; gap: 8px; align-items: center; }
    .liq-pie { display: flex; gap: 8px; justify-content: flex-end; }
    .liq-tabla { width: 100%; border-collapse: collapse; font-size: 13px; }
    .liq-tabla th, .liq-tabla td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #dee1e4; }
  `,
  template: `
    <div class="page-container">
      <app-page-header titulo="Liquidación de embargos" [migas]="['Administración de personal', 'Procesos', 'Embargos y retenciones']" />
      <div class="content-body">
        @if (liq.smmlv() === null) {
          <app-alerta tipo="error" data-testid="liq-sin-smmlv">No hay SMMLV parametrizado para {{ liq.anio() }}. Agréguelo a los parámetros del año antes de liquidar.</app-alerta>
        }
        @if (resultado()) { <app-alerta tipo="ok" data-testid="liq-resultado">{{ resultado() }}</app-alerta> }
        @if (liq.desactualizadas() > 0) {
          <app-alerta tipo="aviso" data-testid="liq-desactualizada">El cálculo de {{ liq.desactualizadas() }} colaborador(es) cambió después de aprobarlo. Revíselo y apruébelo de nuevo antes de cerrar.</app-alerta>
        }
        @if (liq.bloqueadas() > 0) {
          <app-alerta tipo="error" data-testid="liq-bloqueadas">Hay {{ liq.bloqueadas() }} colaborador(es) con medidas sin revisión de calidad. Resuélvalo en la bandeja de medidas antes de aprobar.</app-alerta>
        }
        @if (liq.sinNomina().length > 0) {
          <app-alerta tipo="aviso" data-testid="liq-sin-nomina">Hay {{ liq.sinNomina().length }} colaborador(es) con medida activa sin datos de nómina del periodo; no se liquidan.</app-alerta>
        }
        <div class="liq-resumen" data-testid="liq-resumen">
          <div class="liq-dato">Periodo<strong>{{ liq.periodo() }}</strong></div>
          <div class="liq-dato">SMMLV {{ liq.anio() }}<strong>{{ liq.smmlv() === null ? 'Sin parametrizar' : pesos(liq.smmlv()!) }}</strong></div>
          <div class="liq-dato">Total a descontar<strong data-testid="liq-total">{{ pesos(liq.totalDescuento()) }}</strong></div>
          <div class="liq-dato">Pendiente por tope<strong data-testid="liq-pendiente">{{ pesos(liq.totalPendiente()) }}</strong></div>
          <div class="liq-dato">Estado<strong>{{ liq.cerrado() ? 'Cerrada' : 'Abierta · ' + liq.totalCerradas() + ' de ' + liq.cedulas().length + ' colaboradores cerrados' }}</strong></div>
          <div class="liq-dato">Prenómina<strong data-testid="liq-estado-aprobacion">{{ liq.totalAprobadas() + liq.totalCerradas() === 0 ? 'Sin aprobar' : liq.totalAprobadas() + ' de ' + liq.cedulas().length + ' aprobados' }}</strong></div>
        </div>
        <app-grilla titulo="Revisión por colaborador" data-testid="liq-prenomina" [columnas]="columnasPrenomina" [filas]="liq.prenomina()" [idDe]="idColaborador" [accionDe]="accionColaborador"
          vacio="No hay colaboradores con medidas para revisar." (abrir)="revisar($event)" (accion)="revisar($event.fila)" />
        @if (liq.inactividades().length > 0) {
          <app-alerta tipo="aviso" data-testid="liq-inactividades">Inactividades temporales por embargos: {{ inactividadesTexto() }}.</app-alerta>
        }
        <section class="liq-banco" data-testid="liq-banco">
          <div class="liq-banco-top">
            <div>
              <h3>Archivo del Banco Agrario</h3>
              <span class="liq-nota">Depósitos judiciales y cuotas alimentarias del periodo ({{ plano().registros.length }} registros · {{ pesos(plano().total) }}). Las retenciones a entidades van aparte.</span>
            </div>
            <button type="button" class="sec" data-testid="liq-descargar-plano" [disabled]="!puedeDescargarPlano()" (click)="descargarPlano()">Descargar .txt</button>
          </div>
          @if (plano().errores.length > 0) {
            <app-alerta tipo="error" data-testid="liq-semaforo">El archivo no se puede generar: {{ plano().errores.length }} error(es) por corregir.</app-alerta>
            <ul class="liq-semaforo" data-testid="liq-semaforo-lista">
              @for (e of plano().errores; track e.medidaId + e.campo) { <li><strong>{{ e.medidaId }}</strong> · {{ e.colaborador }} — {{ e.campo }}: {{ e.mensaje }}</li> }
            </ul>
          } @else if (plano().registros.length === 0) {
            <span class="liq-nota">No hay depósitos judiciales ni cuotas alimentarias por descontar en el periodo.</span>
          } @else {
            <app-alerta tipo="ok" data-testid="liq-semaforo-ok">Validación correcta: {{ plano().nombreArchivo }}{{ liq.cerrado() ? '' : ' (se habilita cuando todos los colaboradores estén cerrados)' }}.</app-alerta>
            <app-grilla titulo="Vista del archivo" [columnas]="columnasPlano" [filas]="plano().registros" [idDe]="idRegistro" [conAccionColumna]="false" />
          }
        </section>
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
    @if (revisada(); as r) {
      <app-modal [titulo]="'Revisión de ' + r.nombre" [subtitulo]="'Cédula ' + r.cedula + ' · ' + estadoColaborador(r.cedula)" [ancho]="720" (cerrar)="cerrarRevision()">
        <div data-testid="liq-rev">
          <table class="liq-tabla">
            <thead><tr><th>Medida</th><th>Cuota</th><th>A descontar</th><th>Pendiente</th><th>Observación</th></tr></thead>
            <tbody>
              @for (l of liq.lineasDe(r.cedula); track l.medidaId) {
                <tr><td>{{ l.medidaId }}</td><td>{{ pesos(l.cuota) }}</td><td>{{ pesos(l.descuento) }}</td><td>{{ pesos(l.pendiente) }}</td><td>{{ observacion(l) }}</td></tr>
              }
            </tbody>
          </table>
          <p class="liq-nota">Neto resultante: {{ pesos(r.netoFinal) }}. Total a descontar: {{ pesos(liq.totalDescuentoDe(r.cedula)) }}.</p>
          @if (liq.bloqueadaDe(r.cedula)) {
            <app-alerta tipo="error" data-testid="liq-rev-bloqueada">Tiene medidas sin revisión de calidad. Resuélvalo en la bandeja de medidas antes de aprobar.</app-alerta>
          }
          @if (liq.desactualizadaDe(r.cedula)) {
            <app-alerta tipo="aviso" data-testid="liq-rev-desactualizada">El cálculo cambió después de aprobar. Apruebe de nuevo antes de cerrar.</app-alerta>
          }
          @if (confirmando()) {
            <app-alerta tipo="aviso"><span data-testid="liq-confirmacion">Se descontarán {{ pesos(liq.totalDescuentoDe(r.cedula)) }} a {{ r.nombre }} y los saldos de sus medidas bajarán de forma definitiva. Después de cerrar, no se puede liquidar otra vez este colaborador en el periodo {{ liq.periodo() }}.</span></app-alerta>
          }
        </div>
        <div modal-pie>
          @if (confirmando()) {
            <button type="button" class="sec" data-testid="liq-cancelar" (click)="confirmando.set(false)">Cancelar</button>
            <button type="button" class="pri" data-testid="liq-confirmar" (click)="cerrar(r.cedula)">Cerrar a este colaborador</button>
          } @else {
            <button type="button" class="sec" data-testid="liq-rev-cerrar" (click)="cerrarRevision()">Cerrar ventana</button>
            <button type="button" class="sec" data-testid="liq-aprobar" [disabled]="!liq.puedeAprobarA(r.cedula)" (click)="aprobar(r.cedula)">{{ liq.aprobadaDe(r.cedula) || liq.cerradaDe(r.cedula) ? 'Aprobado ✓' : 'Aprobar' }}</button>
            <button type="button" class="pri" data-testid="liq-cerrar" [disabled]="!liq.puedeCerrarA(r.cedula)" (click)="confirmando.set(true)">{{ liq.cerradaDe(r.cedula) ? 'Cerrado ✓' : 'Cerrar liquidación' }}</button>
          }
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
  /** Colaborador cuya revisión está abierta (cédula). */
  readonly revisando = signal<string | null>(null);
  readonly revisada = computed(() => this.liq.prenomina().find((f) => f.cedula === this.revisando()) ?? null);
  readonly accionColaborador = () => ({ texto: 'Revisar' });

  revisar(f: FilaPrenomina): void {
    this.confirmando.set(false);
    this.revisando.set(f.cedula);
  }
  cerrarRevision(): void {
    this.confirmando.set(false);
    this.revisando.set(null);
  }
  readonly aprobar = (cedula: string) => {
    if (this.liq.aprobar(cedula)) this.resultado.set('Prenómina del colaborador aprobada. Ya puede cerrarlo.');
  };
  estadoColaborador(cedula: string): string {
    if (this.liq.cerradaDe(cedula)) return 'Aprobado y cerrado';
    if (this.liq.aprobadaDe(cedula)) return 'Aprobado, pendiente de cierre';
    if (this.liq.desactualizadaDe(cedula)) return 'Aprobación desactualizada';
    return this.liq.bloqueadaDe(cedula) ? 'Bloqueado' : 'Pendiente de aprobación';
  }
  readonly inactividadesTexto = computed(() => this.liq.inactividades().map((l) => `${this.medida(l)?.nombreColaborador ?? l.cedula} (${l.medidaId})`).join(', '));
  readonly plano = computed(() => this.liq.generarPlano());
  readonly puedeDescargarPlano = computed(() => this.liq.cerrado() && this.plano().errores.length === 0 && this.plano().txt !== '');
  readonly idRegistro = (r: RegistroPlano) => String(r.consecutivo);
  readonly columnasPlano: ColumnaGrilla<RegistroPlano>[] = [
    { clave: 'n', titulo: 'N.º', valor: (r) => String(r.consecutivo) },
    { clave: 'colaborador', titulo: 'Demandado', valor: (r) => r.colaborador },
    { clave: 'juzgado', titulo: 'Juzgado', valor: (r) => r.juzgado },
    { clave: 'concepto', titulo: 'Concepto', valor: (r) => (r.concepto === '6' ? '6 · Alimentos' : '1 · Depósito judicial') },
    { clave: 'expediente', titulo: 'Expediente', valor: (r) => r.expediente },
    { clave: 'cuenta', titulo: 'Cuenta judicial', valor: (r) => r.cuentaJudicial },
    { clave: 'valor', titulo: 'Valor', valor: (r) => pesos(r.valor), orden: (r) => r.valor },
  ];
  descargarPlano(): void {
    const p = this.plano();
    if (!this.puedeDescargarPlano()) return;
    const url = URL.createObjectURL(new Blob([p.txt], { type: 'text/plain;charset=windows-1252' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = p.nombreArchivo;
    a.click();
    URL.revokeObjectURL(url);
  }
  readonly idColaborador = (f: FilaPrenomina) => f.cedula;
  readonly columnasPrenomina: ColumnaGrilla<FilaPrenomina>[] = [
    { clave: 'colaborador', titulo: 'Colaborador', valor: (f) => f.nombre, ordenable: true },
    { clave: 'medidas', titulo: 'Medidas', valor: (f) => String(f.medidas) },
    { clave: 'cuota', titulo: 'Cuota calculada', valor: (f) => pesos(f.cuota), orden: (f) => f.cuota },
    { clave: 'descuento', titulo: 'A descontar', valor: (f) => pesos(f.descuento), orden: (f) => f.descuento, ordenable: true },
    { clave: 'pendiente', titulo: 'Pendiente', valor: (f) => pesos(f.pendiente), orden: (f) => f.pendiente },
    { clave: 'neto', titulo: 'Neto resultante', valor: (f) => pesos(f.netoFinal), orden: (f) => f.netoFinal },
    {
      clave: 'revision', titulo: 'Revisión', tipo: 'estado', valor: (f) => ETIQUETA_REVISION[f.estado],
      chip: (f) => (f.estado === 'BLOQUEADA' ? { fondo: '#fde8e8', texto: '#b42318' } : f.estado === 'REVISAR' ? { fondo: '#fff3cd', texto: '#854d0e' } : { fondo: '#d4edda', texto: '#166534' }),
    },
    {
      clave: 'aprobacion', titulo: 'Aprobación', tipo: 'estado', valor: (f) => (this.liq.cerradaDe(f.cedula) ? 'Cerrado' : this.liq.aprobadaDe(f.cedula) ? 'Aprobado' : this.liq.desactualizadaDe(f.cedula) ? 'Desactualizada' : 'Pendiente'),
      chip: (f) => (this.liq.cerradaDe(f.cedula) ? { fondo: '#d4edda', texto: '#166534' } : this.liq.aprobadaDe(f.cedula) ? { fondo: '#dbeafe', texto: '#1e40af' } : { fondo: '#fff3cd', texto: '#854d0e' }),
    },
    { clave: 'observaciones', titulo: 'Observaciones', valor: (f) => f.observaciones.join(' · ') || '—' },
  ];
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
  observacion(l: LineaLiquidacion): string {
    if (l.motivo) return MOTIVO_CORTO[l.motivo];
    if (l.pendiente > 0) return 'Limitado por tope';
    if (l.saldoProyectado === 0) return 'Último descuento';
    return l.alertas.length > 0 ? 'Revisar' : 'Sin novedad';
  }

  cerrar(cedula: string): void {
    const total = this.liq.totalDescuentoDe(cedula);
    const nombre = this.revisada()?.nombre ?? cedula;
    this.confirmando.set(false);
    if (this.liq.cerrar(cedula)) {
      this.resultado.set(`${nombre} cerrado: ${pesos(total)} descontados y saldos actualizados.${this.liq.cerrado() ? ' El periodo ' + this.liq.periodo() + ' quedó cerrado.' : ''}`);
      this.revisando.set(null);
    }
  }
}
