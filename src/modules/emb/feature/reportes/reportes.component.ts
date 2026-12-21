import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AlertaComponent, ColumnaGrilla, GrillaComponent, ModalComponent, PageHeaderComponent } from '@sahi/ui';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { MedidaService } from '../../data-access/medida.service';
import { ReportesService } from '../../data-access/reportes.service';
import { RegistroPlano } from '../../domain/plano-banco';
import { MedidaNoAplicada, RelacionTercero } from '../../domain/reporte-entidades';

const pesos = (n: number) => '$ ' + n.toLocaleString('es-CO');
const fechaCorta = (iso: string) => iso.slice(0, 10);
const CHIP_OK = { fondo: '#d4edda', texto: '#166534' };
const CHIP_PEND = { fondo: '#fff3cd', texto: '#854d0e' };

type Seleccion = { tipo: 'relacion' | 'deposito' | 'oficio'; id: string };

/**
 * Reportes a entidades (WI-056, fase 3): relación de retenciones por entidad, comprobantes de pago de depósitos
 * judiciales y oficios de respuesta de las medidas no aplicadas. Se habilita al cerrar la liquidación del periodo.
 */
@Component({
  selector: 'app-emb-reportes',
  standalone: true,
  imports: [PageHeaderComponent, AlertaComponent, GrillaComponent, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../../../libs/ui-styles/pantalla.css'],
  styles: `
    :host .content-body { display: flex; flex-direction: column; gap: 16px; }
    .rep-tabla { border-collapse: collapse; width: 100%; font-size: 12px; margin: 6px 0 12px; }
    .rep-tabla th, .rep-tabla td { border-bottom: 1px solid #e3e8ee; padding: 5px 8px; text-align: left; }
    .rep-sec { margin: 12px 0 4px; font-size: 13px; font-weight: 600; color: #14304f; }
    .rep-nota { color: #5e5e5e; font-size: 12px; }
    .rep-oficio { white-space: pre-wrap; background: #f8fafc; border: 1px solid #e3e8ee; border-radius: 10px; padding: 10px 12px; font-size: 12px; }
    .rep-comp { display: flex; gap: 8px; align-items: end; }
    .rep-comp label { flex: 1; }
  `,
  template: `
    <div class="page-container">
      <app-page-header titulo="Reportes a entidades" [migas]="['Administración de personal', 'Procesos', 'Embargos y retenciones']" />
      <div class="content-body">
        @if (resultado()) { <app-alerta tipo="ok" data-testid="rep-resultado">{{ resultado() }}</app-alerta> }
        @if (!rep.cerrado()) {
          <app-alerta tipo="aviso" data-testid="rep-abierto">La liquidación del periodo {{ rep.periodo() }} sigue abierta. Los envíos, comprobantes y oficios se habilitan al cerrarla.</app-alerta>
        }
        <app-grilla titulo="Retenciones por entidad" [columnas]="colRelaciones" [filas]="rep.relaciones()" [idDe]="idRelacion" [accionDe]="accionGestionar"
          vacio="No hay retenciones descontadas en el periodo." (abrir)="abrirRelacion($event)" (accion)="abrirRelacion($event.fila)" />
        <app-grilla titulo="Depósitos judiciales y cuotas alimentarias" [columnas]="colDepositos" [filas]="depositos()" [idDe]="idDeposito" [accionDe]="accionComprobante"
          vacio="No hay depósitos por pagar en el periodo." (accion)="abrirDeposito($event.fila)" />
        <app-grilla titulo="Medidas no aplicadas" [columnas]="colNoAplicadas" [filas]="rep.noAplicadas()" [idDe]="idNoAplicada" [accionDe]="accionOficio"
          vacio="Todas las medidas vigentes se aplicaron en el periodo." (abrir)="abrirOficio($event)" (accion)="abrirOficio($event.fila)" />
      </div>
    </div>

    @if (relacion(); as r) {
      <app-modal [titulo]="r.nombre" [subtitulo]="'NIT ' + r.nit + ' · periodo ' + rep.periodo()" [ancho]="720" (cerrar)="sel.set(null)">
        <div data-testid="rep-relacion">
          <h4 class="rep-sec">Relación de colaboradores descontados</h4>
          <table class="rep-tabla">
            <thead><tr><th>Cédula</th><th>Colaborador</th><th>Pagaré o crédito</th><th>Cuota</th><th>Saldo pendiente</th></tr></thead>
            <tbody>@for (d of r.detalle; track d.medidaId) { <tr><td>{{ d.cedula }}</td><td>{{ d.nombre }}</td><td>{{ d.pagare }}</td><td>{{ pesos(d.cuota) }}</td><td>{{ d.saldoPendiente === null ? 'Sin límite' : pesos(d.saldoPendiente) }}</td></tr> }</tbody>
          </table>
          <p><strong>Total a consignar: {{ pesos(r.total) }}</strong></p>
          <h4 class="rep-sec">Envío a la entidad</h4>
          @if (rep.envio(r.terceroId); as e) {
            <app-alerta tipo="ok" data-testid="rep-enviada">Enviada el {{ fecha(e.fecha) }} a {{ e.referencia }} por {{ e.usuario }}.</app-alerta>
          } @else if (!r.correo) {
            <app-alerta tipo="aviso">La entidad no tiene correo en el maestro de terceros; pídalo a Contabilidad.</app-alerta>
          } @else {
            <span class="rep-nota">Para: {{ r.correo }} · Con la relación y el comprobante de pago.</span>
          }
          <h4 class="rep-sec">Comprobante de pago</h4>
          @if (rep.comprobante(r.terceroId); as c) {
            <app-alerta tipo="ok" data-testid="rep-comprobante-ok">Comprobante {{ c.referencia }} adjuntado al expediente de {{ r.detalle.length }} medida(s) el {{ fecha(c.fecha) }}.</app-alerta>
          } @else {
            <div class="rep-comp">
              <label class="campo">Número de transferencia<input type="text" data-testid="rep-referencia" [value]="referencia()" [disabled]="!rep.cerrado()" (input)="referencia.set($any($event.target).value)" /></label>
              <button type="button" class="sec" data-testid="rep-adjuntar" [disabled]="!rep.cerrado() || !referencia().trim()" (click)="adjuntar(r.terceroId, medidasDe(r))">Adjuntar al expediente</button>
            </div>
          }
        </div>
        <div modal-pie>
          <button type="button" class="sec" data-testid="rep-cerrar" (click)="sel.set(null)">Cerrar</button>
          <button type="button" class="pri" data-testid="rep-enviar" [disabled]="!rep.cerrado() || !r.correo || !!rep.envio(r.terceroId)" (click)="enviar(r.terceroId)">Enviar relación</button>
        </div>
      </app-modal>
    }

    @if (deposito(); as d) {
      <app-modal [titulo]="'Comprobante de ' + d.medidaId" [subtitulo]="d.colaborador + ' · ' + d.juzgado" [ancho]="560" (cerrar)="sel.set(null)">
        <div data-testid="rep-deposito">
          <p>Valor del depósito: <strong>{{ pesos(d.valor) }}</strong> · cuenta judicial {{ d.cuentaJudicial }}.</p>
          @if (rep.comprobante(d.medidaId); as c) {
            <app-alerta tipo="ok" data-testid="rep-comprobante-ok">Comprobante {{ c.referencia }} adjuntado el {{ fecha(c.fecha) }}.</app-alerta>
          } @else {
            <div class="rep-comp">
              <label class="campo">Número de transferencia o título judicial<input type="text" data-testid="rep-referencia" [value]="referencia()" [disabled]="!rep.cerrado()" (input)="referencia.set($any($event.target).value)" /></label>
            </div>
          }
        </div>
        <div modal-pie>
          <button type="button" class="sec" data-testid="rep-cerrar" (click)="sel.set(null)">Cerrar</button>
          <button type="button" class="pri" data-testid="rep-adjuntar" [disabled]="!rep.cerrado() || !referencia().trim() || !!rep.comprobante(d.medidaId)" (click)="adjuntar(d.medidaId, [d.medidaId])">Adjuntar al expediente</button>
        </div>
      </app-modal>
    }

    @if (oficio(); as n) {
      <app-modal [titulo]="'Oficio de respuesta · ' + n.medidaId" [subtitulo]="n.colaborador + ' · ' + n.entidad" [ancho]="640" (cerrar)="sel.set(null)">
        <div data-testid="rep-oficio">
          <p class="rep-nota">Para: {{ n.correo || 'sin correo en el maestro de terceros' }} · Motivo: {{ n.motivo }}.</p>
          <div class="rep-oficio" data-testid="rep-oficio-texto">{{ n.oficio }}</div>
          @if (rep.vistoBueno(n.medidaId); as v) {
            <app-alerta tipo="ok" data-testid="rep-visto-ok">Visto bueno de {{ v.referencia }} el {{ fecha(v.fecha) }}.</app-alerta>
          } @else {
            <app-alerta tipo="aviso">El oficio necesita el visto bueno de Jurídico Laboral antes de enviarse.</app-alerta>
          }
          @if (rep.oficioEnviado(n.medidaId); as o) { <app-alerta tipo="ok" data-testid="rep-oficio-enviado">Enviado el {{ fecha(o.fecha) }} a {{ o.referencia }}.</app-alerta> }
        </div>
        <div modal-pie>
          <button type="button" class="sec" data-testid="rep-cerrar" (click)="sel.set(null)">Cerrar</button>
          <button type="button" class="sec" data-testid="rep-visto" [disabled]="!rep.cerrado() || !!rep.vistoBueno(n.medidaId)" (click)="visto(n.medidaId)">Registrar visto bueno</button>
          <button type="button" class="pri" data-testid="rep-enviar-oficio" [disabled]="!rep.vistoBueno(n.medidaId) || !n.correo || !!rep.oficioEnviado(n.medidaId)" (click)="enviarOficio(n.medidaId)">Enviar oficio</button>
        </div>
      </app-modal>
    }
  `,
})
export class ReportesComponent {
  readonly rep = inject(ReportesService);
  private readonly liq = inject(LiquidacionService);
  private readonly medidasSvc = inject(MedidaService);
  readonly pesos = pesos;
  readonly fecha = fechaCorta;
  readonly sel = signal<Seleccion | null>(null);
  readonly referencia = signal('');
  readonly resultado = signal('');

  /** Depósitos que van en el archivo del banco: son los que reciben comprobante por medida. */
  readonly depositos = computed<readonly RegistroPlano[]>(() => this.liq.generarPlano().registros);
  readonly relacion = computed(() => (this.sel()?.tipo === 'relacion' ? this.rep.relaciones().find((r) => r.terceroId === this.sel()!.id) ?? null : null));
  readonly deposito = computed(() => (this.sel()?.tipo === 'deposito' ? this.depositos().find((d) => d.medidaId === this.sel()!.id) ?? null : null));
  readonly oficio = computed(() => (this.sel()?.tipo === 'oficio' ? this.rep.noAplicadas().find((n) => n.medidaId === this.sel()!.id) ?? null : null));

  readonly idRelacion = (r: RelacionTercero) => r.terceroId;
  readonly idDeposito = (d: RegistroPlano) => d.medidaId;
  readonly idNoAplicada = (n: MedidaNoAplicada) => n.medidaId;
  readonly accionGestionar = () => ({ texto: 'Gestionar' });
  readonly accionComprobante = () => ({ texto: 'Comprobante' });
  readonly accionOficio = () => ({ texto: 'Ver oficio' });

  readonly colRelaciones: ColumnaGrilla<RelacionTercero>[] = [
    { clave: 'entidad', titulo: 'Entidad', tipo: 'enlace', valor: (r) => r.nombre, ordenable: true },
    { clave: 'nit', titulo: 'NIT', valor: (r) => r.nit },
    { clave: 'colaboradores', titulo: 'Colaboradores', valor: (r) => String(r.detalle.length) },
    { clave: 'total', titulo: 'Total a consignar', valor: (r) => pesos(r.total), orden: (r) => r.total },
    { clave: 'envio', titulo: 'Relación', tipo: 'estado', valor: (r) => (this.rep.envio(r.terceroId) ? 'Enviada' : 'Pendiente'), chip: (r) => (this.rep.envio(r.terceroId) ? CHIP_OK : CHIP_PEND) },
    { clave: 'comprobante', titulo: 'Comprobante', tipo: 'estado', valor: (r) => (this.rep.comprobante(r.terceroId) ? 'Adjunto' : 'Pendiente'), chip: (r) => (this.rep.comprobante(r.terceroId) ? CHIP_OK : CHIP_PEND) },
  ];
  readonly colDepositos: ColumnaGrilla<RegistroPlano>[] = [
    { clave: 'medida', titulo: 'Medida', valor: (d) => d.medidaId },
    { clave: 'colaborador', titulo: 'Demandado', valor: (d) => d.colaborador },
    { clave: 'juzgado', titulo: 'Juzgado', valor: (d) => d.juzgado },
    { clave: 'concepto', titulo: 'Concepto', valor: (d) => (d.concepto === '6' ? 'Alimentos' : 'Depósito judicial') },
    { clave: 'valor', titulo: 'Valor', valor: (d) => pesos(d.valor), orden: (d) => d.valor },
    { clave: 'comprobante', titulo: 'Comprobante', tipo: 'estado', valor: (d) => this.rep.comprobante(d.medidaId)?.referencia ?? 'Pendiente', chip: (d) => (this.rep.comprobante(d.medidaId) ? CHIP_OK : CHIP_PEND) },
  ];
  readonly colNoAplicadas: ColumnaGrilla<MedidaNoAplicada>[] = [
    { clave: 'medida', titulo: 'Medida', tipo: 'enlace', valor: (n) => n.medidaId },
    { clave: 'colaborador', titulo: 'Colaborador', valor: (n) => n.colaborador },
    { clave: 'entidad', titulo: 'Entidad', valor: (n) => n.entidad },
    { clave: 'motivo', titulo: 'Motivo', valor: (n) => n.motivo },
    { clave: 'oficio', titulo: 'Oficio', tipo: 'estado', valor: (n) => (this.rep.oficioEnviado(n.medidaId) ? 'Enviado' : this.rep.vistoBueno(n.medidaId) ? 'Con visto bueno' : 'Pendiente de visto bueno'), chip: (n) => (this.rep.oficioEnviado(n.medidaId) ? CHIP_OK : CHIP_PEND) },
  ];

  medidasDe(r: RelacionTercero): string[] {
    return r.detalle.map((d) => d.medidaId);
  }

  abrirRelacion(r: RelacionTercero): void {
    this.referencia.set('');
    this.sel.set({ tipo: 'relacion', id: r.terceroId });
  }
  abrirDeposito(d: RegistroPlano): void {
    this.referencia.set('');
    this.sel.set({ tipo: 'deposito', id: d.medidaId });
  }
  abrirOficio(n: MedidaNoAplicada): void {
    this.sel.set({ tipo: 'oficio', id: n.medidaId });
  }

  enviar(terceroId: string): void {
    if (this.rep.enviarRelacion(terceroId)) this.resultado.set('Relación enviada a la entidad y registrada en el expediente de cada medida.');
  }
  adjuntar(id: string, medidaIds: string[]): void {
    if (this.rep.registrarComprobante(id, medidaIds, this.referencia())) {
      this.resultado.set('Comprobante adjuntado al expediente.');
      this.referencia.set('');
    }
  }
  visto(medidaId: string): void {
    this.rep.darVistoBueno(medidaId);
  }
  enviarOficio(medidaId: string): void {
    if (this.rep.enviarOficio(medidaId)) this.resultado.set('Oficio enviado a la entidad y registrado en el expediente.');
  }
}
