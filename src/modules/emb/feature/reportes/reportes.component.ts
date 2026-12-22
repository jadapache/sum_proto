import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AlertaComponent, BarraFiltrosComponent, ColumnaGrilla, DropdownComponent, FiltroTextoComponent, GrillaComponent, ModalComponent, OpcionDropdown, PageHeaderComponent } from '@sahi/ui';
import { coincideBusqueda } from '../../domain/filtro-busqueda';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { MedidaService } from '../../data-access/medida.service';
import { ReportesService } from '../../data-access/reportes.service';
import { RelacionTercero } from '../../domain/reporte-entidades';

const pesos = (n: number) => '$ ' + n.toLocaleString('es-CO');
const fechaCorta = (iso: string) => iso.slice(0, 10);
const CHIP_OK = { fondo: '#d4edda', texto: '#166534' };
const CHIP_PEND = { fondo: '#fff3cd', texto: '#854d0e' };

type Seleccion = { tipo: 'relacion'; id: string };

/**
 * Reportes a entidades (WI-056, fase 3): solo las retenciones salariales por entidad (cooperativas, fondos…), que son las que
 * se informan a la entidad con el comprobante del descuento hecho en nómina. Los embargos judiciales y los alimentos los
 * consigna el Banco Agrario con el archivo plano y no pasan por esta pantalla. Se habilita al cerrar la liquidación del periodo.
 */
@Component({
  selector: 'app-emb-reportes',
  standalone: true,
  imports: [PageHeaderComponent, AlertaComponent, BarraFiltrosComponent, DropdownComponent, FiltroTextoComponent, GrillaComponent, ModalComponent],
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
          <app-alerta tipo="aviso" data-testid="rep-abierto">La liquidación del periodo {{ rep.periodo() }} sigue abierta. Los envíos y comprobantes se habilitan al cerrarla.</app-alerta>
        }
        <app-barra-filtros (buscar)="0" (limpiar)="limpiarFiltros()">
          <app-filtro-texto etiqueta="Buscar" [ancho]="true" placeholder="Entidad, NIT, colaborador, cédula o medida" testid="rep-f-q" [valor]="fq()" (valorChange)="fq.set($event)" />
          <app-dropdown [filtro]="true" etiqueta="Relación" todos="Todas" testid="rep-f-envio" [opciones]="opcionesEnvio" [valor]="fenvio()" (valorChange)="fenvio.set($any($event) ?? '')" />
        </app-barra-filtros>
        <app-grilla titulo="Retenciones por entidad" [columnas]="colRelaciones" [filas]="relaciones()" [idDe]="idRelacion" [accionDe]="accionGestionar"
          vacio="No hay retenciones para los filtros aplicados." (abrir)="abrirRelacion($event)" (accion)="abrirRelacion($event.fila)" />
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
  `,
})
export class ReportesComponent {
  readonly rep = inject(ReportesService);
  private readonly liq = inject(LiquidacionService);
  private readonly medidasSvc = inject(MedidaService);
  readonly pesos = pesos;
  readonly fecha = fechaCorta;
  readonly sel = signal<Seleccion | null>(null);
  readonly fq = signal('');
  readonly fenvio = signal('');
  readonly opcionesEnvio: OpcionDropdown[] = [{ valor: 'ENVIADA', etiqueta: 'Enviada' }, { valor: 'PENDIENTE', etiqueta: 'Pendiente' }];
  /** Retenciones del periodo filtradas por colaborador, medida (consecutivo o pagaré) y entidad. */
  readonly relaciones = computed(() =>
    this.rep.relaciones().filter((r) =>
      (!this.fenvio() || (this.rep.envio(r.terceroId) ? 'ENVIADA' : 'PENDIENTE') === this.fenvio()) &&
      coincideBusqueda(this.fq(), [r.nombre, r.nit, ...r.detalle.flatMap((d) => [d.cedula, d.nombre, d.medidaId, d.pagare])])));

  limpiarFiltros(): void {
    this.fq.set('');
    this.fenvio.set('');
  }
  readonly referencia = signal('');
  readonly resultado = signal('');

  readonly relacion = computed(() => (this.sel()?.tipo === 'relacion' ? this.rep.relaciones().find((r) => r.terceroId === this.sel()!.id) ?? null : null));

  readonly idRelacion = (r: RelacionTercero) => r.terceroId;
  readonly accionGestionar = () => ({ texto: 'Gestionar' });

  readonly colRelaciones: ColumnaGrilla<RelacionTercero>[] = [
    { clave: 'entidad', titulo: 'Entidad', tipo: 'enlace', valor: (r) => r.nombre, ordenable: true },
    { clave: 'nit', titulo: 'NIT', valor: (r) => r.nit },
    { clave: 'colaboradores', titulo: 'Colaboradores', valor: (r) => String(r.detalle.length) },
    { clave: 'total', titulo: 'Total a consignar', valor: (r) => pesos(r.total), orden: (r) => r.total },
    { clave: 'envio', titulo: 'Relación', tipo: 'estado', valor: (r) => (this.rep.envio(r.terceroId) ? 'Enviada' : 'Pendiente'), chip: (r) => (this.rep.envio(r.terceroId) ? CHIP_OK : CHIP_PEND) },
    { clave: 'comprobante', titulo: 'Comprobante', tipo: 'estado', valor: (r) => (this.rep.comprobante(r.terceroId) ? 'Adjunto' : 'Pendiente'), chip: (r) => (this.rep.comprobante(r.terceroId) ? CHIP_OK : CHIP_PEND) },
  ];

  medidasDe(r: RelacionTercero): string[] {
    return r.detalle.map((d) => d.medidaId);
  }

  abrirRelacion(r: RelacionTercero): void {
    this.referencia.set('');
    this.sel.set({ tipo: 'relacion', id: r.terceroId });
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
}
