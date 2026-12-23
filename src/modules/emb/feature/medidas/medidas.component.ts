import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AlertaComponent, BarraFiltrosComponent, CampoFechaComponent, ColumnaGrilla, DropdownComponent, FiltroTextoComponent, GrillaComponent, ModalComponent, OpcionDropdown, OpcionFiltrable, PageHeaderComponent, SelectorFiltrableComponent, VisorPdfComponent } from '@sahi/ui';
import { LiquidacionService } from '../../data-access/liquidacion.service';
import { MedidaService, claveDocumento } from '../../data-access/medida.service';
import { ReportesService } from '../../data-access/reportes.service';
import {
  ETIQUETA_ESTADO,
  ETIQUETA_FORMULA,
  ETIQUETA_TIPO,
  EstadoMedida,
  ETIQUETA_CONTRATO,
  ETIQUETA_TIPO_TERCERO,
  DatosBanco,
  FormulaDescuento,
  Medida,
  SolicitudTercero,
  TipoDescuento,
  TipoIdBanco,
  TipoTercero,
} from '../../domain/models/medida.model';
import { DocumentoStorage, abrirXlsx } from '@sahi/common';
import { coincideBusqueda } from '../../domain/filtro-busqueda';
import { pdfSimulado } from '../../domain/pdf-simulado';
import { HOJA_HISTORICO, ResultadoCarga } from '../../domain/carga-inicial';
import { ETIQUETA_TRAMITE, criteriosRevision, tramiteDe } from '../../domain/notificacion';
import { BorradorNovedad, ETIQUETA_NOVEDAD, TipoNovedad, CAMPOS_CRITICOS, novedadVacia, novedadesPermitidas, validarNovedad } from '../../domain/novedades';
import { BorradorMedida, DATOS_BANCO_VACIOS, nivelPrelacion, sinDescuentoPorContrato, validarSolicitudTercero } from '../../domain/registro-medida';

const COLOR_ESTADO: Record<EstadoMedida, { fondo: string; texto: string }> = {
  EN_REVISION: { fondo: '#e0f2fe', texto: '#075985' },
  NUEVO: { fondo: '#d4edda', texto: '#166534' },
  EN_COLA: { fondo: '#fff3cd', texto: '#854d0e' },
  PENDIENTE_TERCERO: { fondo: '#e0e7ff', texto: '#3730a3' },
  NO_LIQUIDAR: { fondo: '#e3e8ee', texto: '#334155' },
  SUSPENDIDO: { fondo: '#fde2cc', texto: '#9a3412' },
  SUSPENDIDO_INSOLVENCIA: { fondo: '#fde2cc', texto: '#9a3412' },
  LEVANTADO: { fondo: '#e3e8ee', texto: '#334155' },
  TERMINADO: { fondo: '#e3e8ee', texto: '#334155' },
};

const pesos = (n: number) => '$ ' + n.toLocaleString('es-CO');

/** Solo la cuota fija trae un valor a descontar; porcentaje y quinta parte se calculan en la liquidación. */
const valorDeMedida = (m: Medida) => (m.formula === 'CUOTA_FIJA' && m.valor !== null ? pesos(m.valor) : '-');

/**
 * Medidas de embargo y retención (WI-049, fase 1): bandeja de medidas y formulario de registro con validaciones,
 * prelación y cola. Los cálculos de liquidación (fase 2) y el archivo del banco (fase 3) no están en este corte.
 */
@Component({
  selector: 'app-emb-medidas',
  standalone: true,
  imports: [PageHeaderComponent, AlertaComponent, BarraFiltrosComponent, CampoFechaComponent, DropdownComponent, FiltroTextoComponent, GrillaComponent, ModalComponent, SelectorFiltrableComponent, VisorPdfComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../../../libs/ui-styles/pantalla.css'],
  styles: `
    :host .content-body { display: flex; flex-direction: column; gap: 16px; }
    .emb-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 20px; background: #fff; border: 1px solid #dee1e4; border-radius: 20px; padding: 20px; }
    .emb-form .campo > input, .emb-form .campo > select { width: 100%; }
    .emb-form .ancho { grid-column: 1 / -1; }
    .emb-form .mal { border-color: #dc2626; background: #fef2f2; }
    .req { color: #dc2626; }
    .emb-error { color: #b91c1c; font-size: 12px; font-weight: 400; }
    .emb-nota { color: #5e5e5e; font-size: 12px; font-weight: 400; display: flex; align-items: center; gap: 6px; }
    .emb-acciones { display: flex; gap: 8px; justify-content: flex-end; grid-column: 1 / -1; margin-top: 4px; }
    .emb-fila-acciones { display: flex; gap: 12px; }
    .emb-solicitud { display: flex; flex-direction: column; gap: 4px; padding: 10px 14px; border: 1px dashed #226cb6; border-radius: 12px; background: #f6faff; font-size: 13px; font-weight: 400; }
    .emb-carga-tabla { border-collapse: collapse; font-size: 12px; width: 100%; }
    .emb-carga-tabla th, .emb-carga-tabla td { border-bottom: 1px solid #e3e8ee; padding: 4px 6px; text-align: left; }
    .emb-banco { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; }
    .emb-banco-pie { grid-column: 1 / -1; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .emb-botones { display: flex; gap: 8px; align-items: center; }
    .emb-zona { border: 2px dashed #b9c6d4; border-radius: 14px; background: #f8fafc; padding: 18px 16px; display: flex; align-items: center; gap: 16px; transition: border-color .15s, background .15s; }
    .emb-zona.arrastrando { border-color: #226cb6; background: #eaf2fb; }
    .emb-zona-icono { width: 44px; height: 44px; border-radius: 12px; background: #e3eefa; color: #226cb6; display: grid; place-items: center; flex: none; }
    .emb-zona-texto { flex: 1; min-width: 0; }
    .emb-zona-texto strong { display: block; font-size: 14px; }
    .emb-zona-texto span { font-size: 12px; color: #4b5563; }
    .emb-zona-archivo { font-size: 12px; color: #1e7a3c; font-weight: 600; margin-top: 4px; word-break: break-all; }
    .emb-dt-barra { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .emb-dt-filtros { display: flex; gap: 6px; }
    .emb-dt-filtros button { border: 1px solid #dee1e4; background: #fff; border-radius: 999px; padding: 3px 12px; font: inherit; font-size: 12px; cursor: pointer; }
    .emb-dt-filtros button.on { background: #226cb6; border-color: #226cb6; color: #fff; }
    .emb-dt-caja { border: 1px solid #e3e8ee; border-radius: 12px; overflow: auto; max-height: 240px; }
    .emb-dt { border-collapse: collapse; width: 100%; font-size: 12px; }
    .emb-dt th { position: sticky; top: 0; background: #f3f6f9; text-align: left; padding: 8px 10px; font-weight: 600; white-space: nowrap; border-bottom: 1px solid #e3e8ee; }
    .emb-dt td { padding: 6px 10px; border-bottom: 1px solid #eef1f4; vertical-align: top; white-space: nowrap; }
    .emb-dt td.ent { max-width: 200px; overflow: hidden; text-overflow: ellipsis; }
    .emb-dt td.det { min-width: 260px; white-space: normal; color: #4b5563; }
    .emb-chip { display: inline-block; padding: 1px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; white-space: nowrap; }
    .emb-chip.ok { background: #e6f4ea; color: #1e7a3c; }
    .emb-chip.mal { background: #fde8e8; color: #b42318; }
    .emb-chip.av { background: #fff4d6; color: #8a5a00; }
    .emb-dt-pie { display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: #4b5563; }
    .emb-dt-pie button { border: 1px solid #dee1e4; background: #fff; border-radius: 8px; padding: 2px 10px; font: inherit; cursor: pointer; }
    .emb-dt-pie button:disabled { opacity: .4; cursor: default; }
    .emb-lista-carga { margin: 0; padding-left: 18px; font-size: 12px; max-height: 140px; overflow-y: auto; }
    .emb-pie { display: flex; gap: 8px; justify-content: flex-end; }
    .emb-tramite { display: flex; flex-direction: column; gap: 8px; padding: 12px 14px; border: 1px solid #dee1e4; border-radius: 12px; background: #f9fafb; font-size: 13px; }
    .emb-tramite .fila { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .emb-tramite .ok { color: #166534; font-weight: 600; }
    .emb-tramite .pend { color: #854d0e; font-weight: 600; }
    .emb-criterio { display: flex; align-items: flex-start; gap: 8px; font-weight: 400; }
    .emb-cab { display: flex; flex-direction: column; gap: 2px; font-size: 13px; }
    .emb-correo { font-size: 13px; background: #fff; border: 1px solid #dee1e4; border-radius: 12px; padding: 12px 16px; max-height: 300px; overflow-y: auto; }
    .emb-correo p { margin: 0 0 10px; }
    .emb-correo .legal { font-size: 11px; color: #5e5e5e; }
    .emb-tabla-correo { overflow-x: auto; margin: 0 0 12px; }
    .emb-tabla-correo table { border-collapse: collapse; font-size: 11px; min-width: 900px; }
    .emb-tabla-correo th, .emb-tabla-correo td { border: 1px solid #b8c2cc; padding: 4px 6px; text-align: left; vertical-align: top; }
    .emb-tabla-correo th { background: #eef3f8; font-weight: 600; }
    .emb-adjunto { font-size: 13px; padding: 6px 10px; border: 1px dashed #a8c8e4; border-radius: 8px; background: #f6faff; }
    .emb-hist { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; max-height: 180px; overflow-y: auto; }
    .emb-hist li { border-left: 3px solid #a8c8e4; padding: 2px 10px; font-size: 13px; }
    .emb-hist .quien { color: #5e5e5e; font-size: 12px; }
    .emb-sec { margin: 4px 0 0; font-size: 13px; font-weight: 600; color: #14304f; }
    .emb-fila2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .emb-modal-form { display: flex; flex-direction: column; gap: 14px; }
    .emb-modal-form .mal { border-color: #dc2626; background: #fef2f2; }
    .emb-linea { position: relative; padding: 4px 0 2px; }
    .emb-riel { position: absolute; top: 15px; left: 16.6%; right: 16.6%; height: 6px; background: #b5bac1; }
    .emb-riel.avance { right: auto; background: #226cb6; }
    .emb-pasos { display: flex; list-style: none; margin: 0; padding: 0; }
    .emb-pasos li { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; position: relative; z-index: 1; }
    .emb-punto { width: 28px; height: 28px; border-radius: 14px; box-sizing: border-box; background: #fff; border: 3px solid #b5bac1; display: flex; align-items: center; justify-content: center; }
    .emb-pasos li.hecho .emb-punto { background: #226cb6; border: 0; }
    .emb-pasos li.actual .emb-punto { border-color: #226cb6; }
    .emb-paso-nombre { font-size: 13px; color: #8a94a3; }
    .emb-pasos li.hecho .emb-paso-nombre { color: #24354e; }
    .emb-pasos li.actual .emb-paso-nombre { font-weight: 700; color: #0d1520; }
    .emb-velo { position: fixed; inset: 0; background: rgba(13, 21, 32, .4); z-index: 1400; }
    .emb-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: 820px; max-width: 100%; background: #fff; box-shadow: -20px 0 40px rgba(13, 21, 32, .18); z-index: 1401; display: flex; flex-direction: column; }
    .emb-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding: 20px 24px; border-bottom: 1px solid #dee1e4; }
    .emb-miga { font-size: 12px; color: #5e5e5e; }
    .emb-titulo { display: flex; align-items: center; gap: 10px; margin: 2px 0 4px; }
    .emb-titulo h3 { margin: 0; font-size: 20px; }
    .emb-chip-estado { display: inline-block; padding: 2px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; white-space: nowrap; }
    .emb-sub { font-size: 13px; color: #5e5e5e; }
    .emb-top-acc { display: flex; gap: 10px; }
    .emb-cuerpo { padding: 20px 24px; display: flex; flex-direction: column; gap: 18px; overflow: auto; flex: 1; }
    .emb-datos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 20px; margin: 8px 0 0; padding: 14px 16px; border: 1px solid #dee1e4; border-radius: 16px; }
    .emb-datos dt { font-size: 11px; color: #5e5e5e; }
    .emb-datos dd { margin: 2px 0 0; font-size: 13px; font-weight: 500; word-break: break-word; }
    .emb-firma { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid #dee1e4; font-size: 13px; }
    .emb-marca { width: 20px; height: 20px; border-radius: 10px; background: #e3e8ee; display: flex; align-items: center; justify-content: center; flex: none; font-size: 12px; color: #fff; }
    .emb-marca.ok { background: #1e7a3c; }
    .emb-nivel { font-weight: 600; width: 130px; }
    .emb-gris { color: #5e5e5e; }
    .emb-fecha { margin-left: auto; color: #5e5e5e; font-size: 12px; }
    .emb-verif { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 1px solid #a8c8e4; border-radius: 16px; background: #f6faff; }
    .emb-verif .emb-sec { margin: 0; }
    .emb-verif-pie { display: flex; justify-content: flex-end; }
    .emb-filtros-aux { display: none; }
    .emb-zona-pdf { margin-top: 2px; }
    .emb-modal-form textarea { border: 1px solid #dee1e4; border-radius: 12px; padding: 8px 12px; font: inherit; resize: vertical; }
  `,
  template: `
    <div class="page-container">
      <app-page-header titulo="Embargos y retenciones" [migas]="['Administración de personal', 'Procesos']">
        <div class="emb-botones">
          @if (svc.esAdministrador()) { <button type="button" class="sec" data-testid="emb-cargar" (click)="abrirCarga()">Cargue inicial</button> }
          <button type="button" class="pri" data-testid="emb-nueva" [disabled]="!svc.esAuxiliar()" [title]="svc.esAuxiliar() ? '' : 'No tiene permisos suficientes para el registro de medidas'" (click)="abrirForm()">Registrar medida</button>
        </div>
      </app-page-header>
      <div class="content-body">
        @if (resultado()) { <app-alerta tipo="ok" data-testid="emb-resultado">{{ resultado() }}</app-alerta> }
        @if (!svc.esAuxiliar()) { <app-alerta tipo="aviso" data-testid="emb-aviso-rol">No tiene permisos suficientes para el registro de medidas.</app-alerta> }
        @if (formAbierto()) {
          <form class="emb-form" data-testid="emb-form" (submit)="$event.preventDefault(); guardar()">
            <div class="campo" data-testid="emb-colaborador-campo">
              <span>Colaborador <span class="req" aria-hidden="true">*</span></span>
              <app-selector-filtrable data-testid="emb-cedula" placeholder="Escriba la identificación o el nombre…" [opciones]="opcionesColaborador()"
                [valor]="valorColaborador()" [invalido]="mal('cedula')" (seleccionar)="elegirColaborador($event)" />
              @if (colaborador(); as c) {
                @if (sinDescuento()) { <span class="emb-error" data-testid="emb-aviso-contrato">A practicantes y aprendices no se les realiza descuento.</span> }
              }
              @if (mal('cedula')) { <span class="emb-error">{{ errores()['cedula'] }}</span> }
            </div>
            <div class="campo" data-testid="emb-tercero-campo">
              <span>Entidad o juzgado <span class="req" aria-hidden="true">*</span></span>
              @if (b().solicitudTercero; as st) {
                <div class="emb-solicitud" data-testid="emb-solicitud-activa">
                  <div><strong>{{ st.nombre }}</strong> · {{ etiquetaTipoTercero[st.tipo] }}{{ st.nit ? ' · NIT ' + st.nit : '' }}</div>
                  <div class="emb-nota">Se solicitará su creación a Contabilidad; la medida queda «Pendiente por tercero».</div>
                  <div class="emb-fila-acciones">
                    <button type="button" class="link" data-testid="emb-solicitud-editar" (click)="abrirSolicitud()">Editar solicitud</button>
                    <button type="button" class="link" data-testid="emb-solicitud-quitar" (click)="quitarSolicitud()">Quitar</button>
                  </div>
                </div>
              } @else {
                <app-selector-filtrable data-testid="emb-tercero" placeholder="Escriba el nombre o el NIT…" [opciones]="opcionesTercero()"
                  [valor]="valorTercero()" [invalido]="mal('tercero')" (seleccionar)="elegirTercero($event)" />
                <span class="emb-nota">¿No aparece? <button type="button" class="link" data-testid="emb-solicitar-tercero" (click)="abrirSolicitud()">Solicitar creación de tercero</button></span>
              }
              @if (mal('tercero')) { <span class="emb-error">{{ errores()['tercero'] }}</span> }
            </div>
            <label class="campo"><span>Número de proceso o pagaré <span class="req" aria-hidden="true">*</span></span>
              <input type="text" data-testid="emb-pagare" [class.mal]="mal('numeroPagare')" [value]="b().numeroPagare" (input)="poner('numeroPagare', $any($event.target).value)" />
              @if (mal('numeroPagare')) { <span class="emb-error" data-testid="emb-error-pagare">{{ errores()['numeroPagare'] }}</span> }
            </label>
            <label class="campo"><span>Tipo de descuento <span class="req" aria-hidden="true">*</span></span>
              <select data-testid="emb-tipo" [class.mal]="mal('tipoDescuento')" [value]="b().tipoDescuento" (change)="poner('tipoDescuento', $any($event.target).value)">
                <option value="">Seleccione…</option>
                @for (t of tipos; track t) { <option [value]="t">{{ etiquetaTipo[t] }}</option> }
              </select>
              @if (b().tipoDescuento) { <span class="emb-nota">Prelación nivel {{ nivel() }}</span> }
              @if (mal('tipoDescuento')) { <span class="emb-error">{{ errores()['tipoDescuento'] }}</span> }
            </label>
            <label class="campo"><span>Cómo se calcula <span class="req" aria-hidden="true">*</span></span>
              <select data-testid="emb-formula" [class.mal]="mal('formula')" [value]="b().formula" (change)="poner('formula', $any($event.target).value)">
                <option value="">Seleccione…</option>
                @for (f of formulas; track f) { <option [value]="f">{{ etiquetaFormula[f] }}</option> }
              </select>
              @if (mal('formula')) { <span class="emb-error">{{ errores()['formula'] }}</span> }
            </label>
            @if (b().formula && b().formula !== 'QUINTA_PARTE') {
              <label class="campo"><span>{{ b().formula === 'PORCENTAJE' ? 'Porcentaje' : 'Valor de la cuota' }} <span class="req" aria-hidden="true">*</span></span>
                <input type="number" min="0" data-testid="emb-valor" [class.mal]="mal('valor')" [value]="b().valor ?? ''" (input)="poner('valor', numero($any($event.target).value))" />
                @if (mal('valor')) { <span class="emb-error">{{ errores()['valor'] }}</span> }
              </label>
            }
            <label class="campo">Límite de la medida
              <input type="number" min="0" data-testid="emb-limite" [disabled]="b().sinLimite" [class.mal]="mal('limite')" [value]="b().limite ?? ''" (input)="poner('limite', numero($any($event.target).value))" />
              <span class="emb-nota">Total que ordena el oficio; el saldo baja con cada descuento.</span>
              <span class="emb-nota"><input type="checkbox" data-testid="emb-sin-limite" [checked]="b().sinLimite" (change)="poner('sinLimite', $any($event.target).checked)" /> Sin límite</span>
              @if (mal('limite')) { <span class="emb-error">{{ errores()['limite'] }}</span> }
            </label>
            <div class="campo">
              <app-campo-fecha etiqueta="Fecha de recepción real" [requerido]="true" testid="emb-recepcion" [value]="b().fechaRecepcion" (valueChange)="poner('fechaRecepcion', $event)" />
              @if (mal('fechaRecepcion')) { <span class="emb-error">{{ errores()['fechaRecepcion'] }}</span> }
            </div>
            @if (b().tipoDescuento === 'ALIMENTOS') {
              <label class="campo"><span>Banco del beneficiario <span class="req" aria-hidden="true">*</span></span>
                <input type="text" data-testid="emb-banco" [class.mal]="mal('banco')" [value]="b().bancoBeneficiario" (input)="poner('bancoBeneficiario', $any($event.target).value)" />
                @if (mal('banco')) { <span class="emb-error">{{ errores()['banco'] }}</span> }
              </label>
              <label class="campo"><span>Cuenta del beneficiario <span class="req" aria-hidden="true">*</span></span>
                <input type="text" data-testid="emb-cuenta" [class.mal]="mal('cuenta')" [value]="b().cuentaBeneficiario" (input)="poner('cuentaBeneficiario', $any($event.target).value)" />
                @if (mal('cuenta')) { <span class="emb-error">{{ errores()['cuenta'] }}</span> }
              </label>
            }
            @if (b().tipoDescuento === 'EMBARGO_JUDICIAL' || b().tipoDescuento === 'ALIMENTOS') {
              <h4 class="emb-sec ancho">Datos para el archivo del Banco Agrario</h4>
              <label class="campo"><span>Radicado (23 dígitos) <span class="req" aria-hidden="true">*</span></span>
                <input type="text" data-testid="emb-bco-radicado" maxlength="23" [class.mal]="mal('radicado')" [value]="b().datosBanco.radicado" (input)="ponerBancoNuevo('radicado', $any($event.target).value)" />
                @if (mal('radicado')) { <span class="emb-error" data-testid="emb-error-radicado">{{ errores()['radicado'] }}</span> }
              </label>
              <label class="campo"><span>Tipo de id del demandante <span class="req" aria-hidden="true">*</span></span>
                <select data-testid="emb-bco-tipo" [value]="b().datosBanco.demandanteTipoId" (change)="ponerBancoNuevo('demandanteTipoId', $any($event.target).value)">
                  @for (t of tiposIdBanco; track t) { <option [value]="t" [selected]="t === b().datosBanco.demandanteTipoId">{{ t }}</option> }
                </select>
              </label>
              <label class="campo"><span>Identificación del demandante <span class="req" aria-hidden="true">*</span></span>
                <input type="text" data-testid="emb-bco-id" [class.mal]="mal('demandanteId')" [value]="b().datosBanco.demandanteId" (input)="ponerBancoNuevo('demandanteId', $any($event.target).value)" />
                @if (mal('demandanteId')) { <span class="emb-error">{{ errores()['demandanteId'] }}</span> }
              </label>
              <label class="campo"><span>Apellidos del demandante <span class="req" aria-hidden="true">*</span></span>
                <input type="text" data-testid="emb-bco-apellidos" [class.mal]="mal('demandanteApellidos')" [value]="b().datosBanco.demandanteApellidos" (input)="ponerBancoNuevo('demandanteApellidos', $any($event.target).value)" />
                @if (mal('demandanteApellidos')) { <span class="emb-error">{{ errores()['demandanteApellidos'] }}</span> }
              </label>
              <label class="campo"><span>Nombres del demandante <span class="req" aria-hidden="true">*</span></span>
                <input type="text" data-testid="emb-bco-nombres" [class.mal]="mal('demandanteNombres')" [value]="b().datosBanco.demandanteNombres" (input)="ponerBancoNuevo('demandanteNombres', $any($event.target).value)" />
                @if (mal('demandanteNombres')) { <span class="emb-error">{{ errores()['demandanteNombres'] }}</span> }
              </label>
              <span class="emb-nota ancho">La cuenta judicial y la oficina de destino salen del maestro de terceros. El archivo se valida al liquidar.</span>
            }
            <div class="campo ancho emb-zona-pdf">
              <span>Documento recibido (PDF) <span class="req" aria-hidden="true">*</span></span>
              <div class="emb-zona" [class.arrastrando]="arrastrandoPdf()" data-testid="emb-zona-pdf" (dragover)="arrastrarPdf($event, true)" (dragleave)="arrastrarPdf($event, false)" (drop)="soltarPdf($event)">
                <div class="emb-zona-icono" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 17v-6"/><path d="m9.5 13.5 2.5-2.5 2.5 2.5"/></svg>
                </div>
                <div class="emb-zona-texto">
                  <strong>Oficio o auto recibido</strong>
                  <span>Arrastre aquí el PDF o selecciónelo (simulado: queda guardado en el navegador).</span>
                  @if (b().documento; as d) { <div class="emb-zona-archivo" data-testid="emb-pdf-nombre">{{ d.nombre }}</div> }
                </div>
                <input #pdfInput type="file" hidden accept=".pdf,application/pdf" data-testid="emb-pdf-archivo" (change)="elegirPdf($event)" />
                <button type="button" class="sec" data-testid="emb-pdf-elegir" (click)="pdfInput.click()">{{ b().documento ? 'Cambiar PDF' : 'Seleccionar PDF' }}</button>
              </div>
              @if (errorPdf()) { <span class="emb-error" data-testid="emb-error-pdf-tipo">{{ errorPdf() }}</span> }
              @if (mal('documento')) { <span class="emb-error" data-testid="emb-error-documento">{{ errores()['documento'] }}</span> }
            </div>
            @if (mal('rol')) { <app-alerta class="ancho" tipo="error" data-testid="emb-error-rol">{{ errores()['rol'] }}</app-alerta> }
            <div class="emb-acciones">
              <button type="button" class="sec" data-testid="emb-cancelar" (click)="cerrarForm()">Cancelar</button>
              <button type="submit" class="pri" data-testid="emb-guardar">Guardar medida</button>
            </div>
          </form>
        }
        <app-barra-filtros (buscar)="0" (limpiar)="limpiarFiltros()">
          <app-filtro-texto etiqueta="Buscar" [ancho]="true" placeholder="Colaborador, cédula, medida, proceso o entidad" testid="emb-f-q" [valor]="fq()" (valorChange)="fq.set($event)" />
          <app-dropdown [filtro]="true" etiqueta="Estado" todos="Todos" testid="emb-f-estado" [opciones]="opcionesEstado" [valor]="festado()" (valorChange)="festado.set($any($event) ?? '')" />
        </app-barra-filtros>
        <app-grilla titulo="Medidas" [columnas]="columnas" [filas]="filas()" [idDe]="idDe" [accionDe]="accionDe"
          vacio="No hay medidas para los filtros aplicados." (accion)="accionar($event.fila, $event.accion.texto)" />
      </div>
    </div>
    @if (gestionada(); as g) {
      <div class="emb-velo" (click)="cerrarGestion()"></div>
      <aside class="emb-drawer" role="dialog" aria-label="Detalle de la medida" data-testid="emb-panel">
        <header class="emb-top">
          <div>
            <div class="emb-miga">Embargos y retenciones / Medida</div>
            <div class="emb-titulo">
              <h3>Medida {{ g.id }}</h3>
              <span class="emb-chip-estado" data-testid="emb-panel-estado" [style.background]="colorEstado[g.estado].fondo" [style.color]="colorEstado[g.estado].texto">{{ etiquetaEstado[g.estado] }}</span>
            </div>
            <div class="emb-sub">{{ g.nombreColaborador }} · {{ etiquetaTipo[g.tipoDescuento] }}</div>
          </div>
          <div class="emb-top-acc">
            <button type="button" class="pri" data-testid="emb-ver-pdf" (click)="verPdf(g)">Ver PDF</button>
            @if (permitidas().length > 0) { <button type="button" class="sec" data-testid="emb-registrar-novedad" (click)="abrirNovedad()">Registrar novedad</button> }
            <button type="button" class="sec" data-testid="emb-nov-cerrar" (click)="cerrarGestion()">Cerrar</button>
          </div>
        </header>
        <div class="emb-cuerpo">
          <section data-testid="emb-etapas">
            <div class="emb-linea">
              <span class="emb-riel"></span>
              <span class="emb-riel avance" [style.width]="'calc((100% - 33.2%) * ' + etapas().progreso + ')'"></span>
              <ol class="emb-pasos">
                @for (p of etapas().pasos; track p.nombre) {
                  <li data-testid="emb-etapa" [class.hecho]="p.hecho" [class.actual]="p.actual" [attr.aria-current]="p.actual ? 'step' : null">
                    <span class="emb-punto">@if (p.hecho) { <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg> }</span>
                    <span class="emb-paso-nombre">{{ p.nombre }}</span>
                  </li>
                }
              </ol>
            </div>
          </section>
          <section>
            <h4 class="emb-sec">Datos de la medida</h4>
            <dl class="emb-datos" data-testid="emb-datos">
              <div><dt>Colaborador</dt><dd>{{ g.nombreColaborador }} ({{ g.cedula }})</dd></div>
              <div><dt>Entidad o juzgado</dt><dd>{{ nombreTercero(g) }}</dd></div>
              <div><dt>Proceso o pagaré</dt><dd>{{ g.numeroPagare }}</dd></div>
              <div><dt>Tipo de descuento</dt><dd>{{ etiquetaTipo[g.tipoDescuento] }} · prelación {{ nivelDe(g) }}</dd></div>
              <div><dt>Tipo de medida</dt><dd>{{ etiquetaFormula[g.formula] }}</dd></div>
              <div><dt>Valor</dt><dd>{{ valorDe(g) }}</dd></div>
              <div><dt>Límite</dt><dd>{{ g.limite === null ? 'Sin límite' : pesos(g.limite) }}</dd></div>
              <div><dt>Recepción del documento</dt><dd>{{ g.fechaRecepcion }}</dd></div>
              <div><dt>Radicada</dt><dd>{{ g.fechaRadicacion.replace('T', ' ') }}</dd></div>
              @if (g.cuentaBeneficiario; as cb) { <div><dt>Cuenta del beneficiario</dt><dd>{{ cb.banco }} · {{ cb.numeroCuenta }}</dd></div> }
              @if (g.documento; as d) { <div><dt>Documento recibido</dt><dd>{{ d.nombre }}</dd></div> }
              @if (g.datosBanco; as db) {
                <div><dt>Radicado del proceso</dt><dd>{{ db.radicado }}</dd></div>
                <div><dt>Demandante</dt><dd>{{ db.demandanteNombres }} {{ db.demandanteApellidos }} · {{ db.demandanteTipoId }} {{ db.demandanteId }}</dd></div>
              }
            </dl>
          </section>

          <section>
            <h4 class="emb-sec">Nivel de aprobación</h4>
            <div class="emb-firma" data-testid="emb-nivel">
              <span class="emb-marca" [class.ok]="!!g.revision">{{ g.revision ? '✓' : '' }}</span>
              <span class="emb-nivel">Prof. Nómina</span>
              @if (g.revision; as r) {
                <span class="emb-gris" data-testid="emb-revisada">Aprobó {{ r.usuario }}{{ r.observaciones ? ' · ' + r.observaciones : '' }}</span>
                <span class="emb-fecha">{{ r.fecha.replace('T', ' ') }}</span>
              } @else {
                <span class="emb-gris" data-testid="emb-pendiente-aprobacion">Pendiente de aprobación</span>
              }
            </div>
          </section>

          @if (!g.revision && permitidas().length > 0) {
            <section class="emb-verif" data-testid="emb-verificacion">
              <h4 class="emb-sec">Verificación de soportes</h4>
              <p class="emb-nota">Compare lo registrado con el PDF del documento recibido («Ver PDF») y marque cada punto.</p>
              @for (c of criterios(); track c) {
                <label class="emb-criterio"><input type="checkbox" data-testid="emb-criterio" [disabled]="!svc.esProfesional()" [checked]="confirmados().includes(c)" (change)="alternarCriterio(c)" /> {{ c }}</label>
              }
              @if (!svc.esProfesional()) { <span class="emb-nota" data-testid="emb-solo-profesional">No tiene permisos suficientes para aprobar la medida.</span> }
              @if (errorTramite()) { <span class="emb-error" data-testid="emb-error-tramite">{{ errorTramite() }}</span> }
              <div class="emb-verif-pie"><button type="button" class="pri" data-testid="emb-aprobar-revision" [disabled]="!svc.esProfesional()" (click)="aprobarRevision()">Aprobar medida</button></div>
            </section>
          }

          @if (g.notificacion) {
          <section>
            <h4 class="emb-sec">Notificación al colaborador</h4>
            <div class="emb-tramite" data-testid="emb-tramite">
              <div class="fila">
                @if (g.notificacion; as n) {
                  <span data-testid="emb-notificada"><span class="ok">Notificada</span> el {{ n.fecha.replace('T', ' ') }} a {{ n.correo }}</span>
                  <button type="button" class="sec" data-testid="emb-ver-correo" (click)="abrirCorreo()">Ver correo enviado</button>
                }
              </div>
            </div>
          </section>
          }


          <section>
            <h4 class="emb-sec">Bitácora de cambios</h4>
            <ul class="emb-hist" data-testid="emb-historial">
              @for (e of historial(); track e.id) {
                <li><strong>{{ etiquetaAccion(e.accion) }}</strong> — {{ e.detalle }}{{ e.soporte ? ' Soporte: ' + e.soporte + '.' : '' }}
                  <div class="quien">{{ e.fecha.replace('T', ' ') }} · {{ e.usuario }}</div></li>
              } @empty { <li>Sin movimientos registrados.</li> }
            </ul>
          </section>
        </div>
      </aside>
    }
    @if (novAbierta() && gestionada(); as g) {
      <app-modal [titulo]="'Registrar novedad · medida ' + g.id" [subtitulo]="g.nombreColaborador + ' · ' + etiquetaTipo[g.tipoDescuento]" [ancho]="680" (cerrar)="cerrarNovedad()">
        <form id="emb-nov-form" class="emb-modal-form" data-testid="emb-nov-form" (submit)="$event.preventDefault(); registrarNovedad()">
        @if (permitidas().length === 0) {
            <app-alerta tipo="aviso" data-testid="emb-nov-no-aplica">La medida ya no está vigente: no admite novedades. Si vuelve a llegar, se registra una medida nueva.</app-alerta>
          } @else {
            <h4 class="emb-sec">Registrar novedad</h4>
            <label class="campo"><span>Novedad <span class="req" aria-hidden="true">*</span></span>
              <select data-testid="emb-nov-tipo" [class.mal]="novIntento() && !!novErrores()['tipo']" [value]="nov().tipo" (change)="ponerNov('tipo', $any($event.target).value)">
                <option value="">Seleccione…</option>
                @for (t of permitidas(); track t) { <option [value]="t">{{ etiquetaNovedad[t] }}</option> }
              </select>
              @if (novIntento() && novErrores()['tipo']) { <span class="emb-error">{{ novErrores()['tipo'] }}</span> }
            </label>
            <div class="emb-fila2">
              <div class="campo">
                <app-campo-fecha etiqueta="Fecha de recibido" [requerido]="true" testid="emb-nov-recibido" [value]="nov().fechaRecibido" (valueChange)="ponerNov('fechaRecibido', $event)" />
                @if (novIntento() && novErrores()['fechaRecibido']) { <span class="emb-error">{{ novErrores()['fechaRecibido'] }}</span> }
              </div>
              @if (nov().tipo === 'SUSPENSION' || nov().tipo === 'INSOLVENCIA') {
                <div class="campo">
                  <app-campo-fecha etiqueta="Aplica desde" [requerido]="true" testid="emb-nov-aplicacion" [value]="nov().fechaAplicacion" (valueChange)="ponerNov('fechaAplicacion', $event)" />
                  @if (novIntento() && novErrores()['fechaAplicacion']) { <span class="emb-error">{{ novErrores()['fechaAplicacion'] }}</span> }
                </div>
              }
            </div>
            <label class="campo"><span>Número del oficio o auto <span class="req" aria-hidden="true">*</span></span>
              <input type="text" data-testid="emb-nov-soporte" [class.mal]="novIntento() && !!novErrores()['soporte']" [value]="nov().soporte" (input)="ponerNov('soporte', $any($event.target).value)" />
              @if (novIntento() && novErrores()['soporte']) { <span class="emb-error" data-testid="emb-nov-error-soporte">{{ novErrores()['soporte'] }}</span> }
            </label>
            @if (nov().tipo === 'MODIFICACION') {
              <div class="emb-fila2">
                @if (g.formula !== 'QUINTA_PARTE') {
                  <label class="campo">{{ g.formula === 'PORCENTAJE' ? 'Nuevo porcentaje' : 'Nueva cuota' }}
                    <input type="number" min="0" data-testid="emb-nov-valor" [class.mal]="novIntento() && !!novErrores()['nuevoValor']" [value]="nov().nuevoValor ?? ''" (input)="ponerNov('nuevoValor', numero($any($event.target).value))" />
                    @if (novIntento() && novErrores()['nuevoValor']) { <span class="emb-error">{{ novErrores()['nuevoValor'] }}</span> }
                  </label>
                }
                @if (g.cuentaBeneficiario) {
                  <label class="campo">Nuevo banco
                    <input type="text" data-testid="emb-nov-banco" [value]="nov().nuevoBanco" (input)="ponerNov('nuevoBanco', $any($event.target).value)" />
                  </label>
                  <label class="campo">Nueva cuenta
                    <input type="text" data-testid="emb-nov-cuenta" [class.mal]="novIntento() && !!novErrores()['nuevaCuenta']" [value]="nov().nuevaCuenta" (input)="ponerNov('nuevaCuenta', $any($event.target).value)" />
                    @if (novIntento() && novErrores()['nuevaCuenta']) { <span class="emb-error">{{ novErrores()['nuevaCuenta'] }}</span> }
                  </label>
                }
              </div>
              @if (novIntento() && novErrores()['modificacion']) { <span class="emb-error" data-testid="emb-nov-error-mod">{{ novErrores()['modificacion'] }}</span> }
              <span class="emb-nota">Los campos críticos ({{ camposCriticos }}) no se editan: si cambian, se registra una medida nueva.</span>
            }
            <label class="campo">Observaciones
              <textarea rows="2" data-testid="emb-nov-obs" [value]="nov().observaciones" (input)="ponerNov('observaciones', $any($event.target).value)"></textarea>
            </label>
            @if (nov().tipo === 'RECEPCION_NUEVA') {
              <span class="emb-nota" data-testid="emb-nov-nota-recepcion">Anota en la bitácora que la solicitud volvió a llegar. Si la medida esperaba en cola y ya no hay corte de nómina ni otra medida descontando, pasa a «Nuevo».</span>
            }
            @if (nov().tipo === 'LEVANTAMIENTO' || nov().tipo === 'SUSPENSION' || nov().tipo === 'INSOLVENCIA') {
              <span class="emb-nota">Detiene el descuento y la siguiente medida en cola pasa a «Nuevo». No se notifica al colaborador (RULE-EMB-022).</span>
            }
          }
          @if (permitidas().length > 0) {
            <div class="campo">
              <span>Oficio o auto (PDF) <span class="req" aria-hidden="true">*</span></span>
              <div class="emb-zona" [class.arrastrando]="arrastrandoNov()" data-testid="emb-nov-zona" (dragover)="arrastrarNov($event, true)" (dragleave)="arrastrarNov($event, false)" (drop)="soltarNov($event)">
                <div class="emb-zona-texto">
                  <strong>Documento que soporta la novedad</strong>
                  <span>Arrastre aquí el PDF o selecciónelo.</span>
                  @if (novDoc(); as d) { <div class="emb-zona-archivo" data-testid="emb-nov-pdf-nombre">{{ d }}</div> }
                </div>
                <input #novInput type="file" hidden accept=".pdf,application/pdf" data-testid="emb-nov-pdf-archivo" (change)="elegirNov($event)" />
                <button type="button" class="sec" data-testid="emb-nov-pdf-elegir" (click)="novInput.click()">{{ novDoc() ? 'Cambiar PDF' : 'Seleccionar PDF' }}</button>
              </div>
              @if (novErrorDoc()) { <span class="emb-error" data-testid="emb-nov-error-documento">{{ novErrorDoc() }}</span> }
            </div>
          }
        </form>
        <div modal-pie class="emb-pie">
          <button type="button" class="sec" data-testid="emb-nov-cancelar" (click)="cerrarNovedad()">Cancelar</button>
          @if (permitidas().length > 0) { <button type="submit" form="emb-nov-form" class="pri" data-testid="emb-nov-guardar">Registrar novedad</button> }
        </div>
      </app-modal>
    }
    @if (cargaAbierta()) {
      <app-modal titulo="Cargue inicial de medidas" subtitulo="Seleccione el libro de Excel del histórico; se lee la hoja EMBARGOS y se valida antes de cargar." [ancho]="1040" (cerrar)="cerrarCarga()">
        <div class="emb-modal-form" data-testid="emb-carga">
          <div class="emb-zona" [class.arrastrando]="arrastrando()" data-testid="emb-zona" (dragover)="arrastrar($event, true)" (dragleave)="arrastrar($event, false)" (drop)="soltar($event)">
            <div class="emb-zona-icono" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 17v-6"/><path d="m9.5 13.5 2.5-2.5 2.5 2.5"/></svg>
            </div>
            <div class="emb-zona-texto">
              <strong>Archivo de origen</strong>
              <span>Arrastre aquí el libro de Excel del histórico o selecciónelo. Se lee la hoja {{ hoja }}; los registros mensuales de una medida se consolidan en el último.</span>
              @if (nombreArchivo()) { <div class="emb-zona-archivo" data-testid="emb-carga-nombre">{{ nombreArchivo() }}</div> }
            </div>
            <input #archivo type="file" hidden accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-testid="emb-carga-archivo" (change)="leerArchivo($event)" />
            <button type="button" class="sec" data-testid="emb-carga-elegir" (click)="archivo.click()">{{ nombreArchivo() ? 'Cambiar archivo' : 'Seleccionar archivo XLSX' }}</button>
          </div>
          @if (leyendo()) { <div class="emb-nota">Leyendo el archivo…</div> }
          @if (carga(); as r) {
            @if (r.errorArchivo) {
              <app-alerta tipo="error" data-testid="emb-carga-error">{{ r.errorArchivo }}</app-alerta>
            } @else {
              <app-alerta [tipo]="r.errores.length ? 'aviso' : 'ok'" data-testid="emb-carga-resumen">
                {{ r.medidas.length }} de {{ r.totalFilas }} medidas válidas ({{ r.filasLeidas }} registros mensuales){{ r.errores.length ? ' · ' + r.errores.length + ' rechazadas' : '' }}{{ r.avisos.length ? ' · ' + r.avisos.length + ' avisos' : '' }}.
              </app-alerta>
              @if (r.notas.length) {
                <ul class="emb-lista-carga" data-testid="emb-carga-notas">@for (n of r.notas; track n) { <li>{{ n }}</li> }</ul>
              }
              <div class="emb-dt-barra">
                <div class="emb-dt-filtros" data-testid="emb-carga-filtros">
                  <button type="button" [class.on]="filtroCarga() === 'todas'" (click)="filtrar('todas')">Todas ({{ r.registros.length }})</button>
                  <button type="button" [class.on]="filtroCarga() === 'validas'" (click)="filtrar('validas')">Válidas ({{ r.medidas.length }})</button>
                  <button type="button" [class.on]="filtroCarga() === 'rechazadas'" (click)="filtrar('rechazadas')">Rechazadas ({{ r.errores.length }})</button>
                </div>
              </div>
              <div class="emb-dt-caja">
                <table class="emb-dt" data-testid="emb-carga-tabla">
                  <thead><tr><th>Fila</th><th>Cédula</th><th>Entidad</th><th>Tipo</th><th>Cálculo</th><th>Límite</th><th>Recepción</th><th>Validación</th><th>Detalle</th></tr></thead>
                  <tbody>
                    @for (g of paginaCarga(); track g.fila) {
                      <tr data-testid="emb-carga-fila">
                        <td>{{ g.fila }}</td><td>{{ g.cedula }}</td><td class="ent" [title]="g.entidad">{{ g.entidad }}</td><td>{{ g.tipo || '—' }}</td><td>{{ g.calculo || '—' }}</td><td>{{ g.limite || '—' }}</td><td>{{ g.fecha }}</td>
                        <td>@if (g.resultado === 'RECHAZADA') { <span class="emb-chip mal">Rechazada</span> } @else if (g.detalle) { <span class="emb-chip av">Con aviso</span> } @else { <span class="emb-chip ok">Válida ✓</span> }</td>
                        <td class="det">{{ g.detalle }}</td>
                      </tr>
                    } @empty {
                      <tr><td colspan="9">No hay registros para este filtro.</td></tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="emb-dt-pie">
                <span>Mostrando {{ desdeCarga() }}–{{ hastaCarga() }} de {{ registrosCarga().length }}</span>
                <span>
                  <button type="button" data-testid="emb-carga-ant" [disabled]="pagCarga() === 0" (click)="pagCarga.set(pagCarga() - 1)">‹</button>
                  Página {{ pagCarga() + 1 }} de {{ totalPagCarga() }}
                  <button type="button" data-testid="emb-carga-sig" [disabled]="pagCarga() + 1 >= totalPagCarga()" (click)="pagCarga.set(pagCarga() + 1)">›</button>
                </span>
              </div>
            }
          }
        </div>
        <div modal-pie class="emb-pie">
          <button type="button" class="sec" data-testid="emb-carga-cancelar" (click)="cerrarCarga()">Cancelar</button>
          <button type="button" class="pri" data-testid="emb-carga-confirmar" [disabled]="!(carga()?.medidas?.length)" (click)="confirmarCarga()">Cargar {{ carga()?.medidas?.length ?? 0 }} medidas</button>
        </div>
      </app-modal>
    }
    @if (correo(); as c) {
      <app-modal titulo="Correo enviado al colaborador" subtitulo="Así se envió la notificación al registrar la medida" [ancho]="720" (cerrar)="cerrarCorreo()">
        <div class="emb-modal-form" data-testid="emb-correo">
          <div class="emb-cab">
            <div><strong>Para:</strong> {{ c.para }}</div>
            <div><strong>CC:</strong> {{ c.cc.join(', ') }}</div>
            <div><strong>Asunto:</strong> {{ c.asunto }}</div>
          </div>
          <div class="emb-correo">
            @for (p of c.apertura; track p) { <p>{{ p }}</p> }
            <div class="emb-tabla-correo">
              <table>
                <thead><tr>@for (h of c.encabezados; track h) { <th>{{ h }}</th> }</tr></thead>
                <tbody><tr data-testid="emb-correo-fila">@for (v of c.fila; track $index) { <td>{{ v }}</td> }</tr></tbody>
              </table>
            </div>
            @for (p of c.cierre; track p) { <p>{{ p }}</p> }
            <p class="legal">{{ c.avisoLegal }}</p>
          </div>
          <div class="emb-adjunto" data-testid="emb-correo-adjunto">Adjunto: {{ c.adjunto }}</div>
        </div>
        <div modal-pie class="emb-pie">
          <button type="button" class="sec" data-testid="emb-correo-cerrar" (click)="cerrarCorreo()">Cerrar</button>
        </div>
      </app-modal>
    }
    @if (pdf(); as p) {
      <app-visor-pdf [titulo]="p.titulo" [resumen]="p.resumen" [bytes]="p.bytes" (cerrar)="cerrarPdf()" />
    }
    @if (solicitando()) {
      <app-modal titulo="Solicitar creación de tercero" subtitulo="Contabilidad lo crea en el maestro; mientras tanto puede radicar la medida." [ancho]="520" (cerrar)="cerrarSolicitud()">
        <form id="emb-solicitud-form" class="emb-modal-form" data-testid="emb-solicitud-form" (submit)="$event.preventDefault(); confirmarSolicitud()">
          <label class="campo"><span>Tipo de tercero <span class="req" aria-hidden="true">*</span></span>
            <select data-testid="emb-sol-tipo" [value]="sol().tipo" (change)="ponerSol('tipo', $any($event.target).value)">
              @for (t of tiposTercero; track t) { <option [value]="t">{{ etiquetaTipoTercero[t] }}</option> }
            </select>
          </label>
          <label class="campo"><span>Nombre <span class="req" aria-hidden="true">*</span></span>
            <input type="text" data-testid="emb-sol-nombre" [class.mal]="solIntento() && !!solErrores()['nombre']" [value]="sol().nombre" (input)="ponerSol('nombre', $any($event.target).value)" />
            @if (solIntento() && solErrores()['nombre']) { <span class="emb-error" data-testid="emb-sol-error-nombre">{{ solErrores()['nombre'] }}</span> }
          </label>
          <label class="campo">NIT
            <input type="text" data-testid="emb-sol-nit" placeholder="Ej. 800123456-7" [class.mal]="solIntento() && !!solErrores()['nit']" [value]="sol().nit" (input)="ponerSol('nit', $any($event.target).value)" />
            @if (solIntento() && solErrores()['nit']) { <span class="emb-error">{{ solErrores()['nit'] }}</span> }
          </label>
          <label class="campo">Observaciones
            <textarea rows="2" data-testid="emb-sol-obs" placeholder="Cuenta judicial, ciudad, datos del oficio…" [value]="sol().observaciones" (input)="ponerSol('observaciones', $any($event.target).value)"></textarea>
          </label>
        </form>
        <div modal-pie class="emb-pie">
          <button type="button" class="sec" data-testid="emb-sol-cancelar" (click)="cerrarSolicitud()">Cancelar</button>
          <button type="submit" form="emb-solicitud-form" class="pri" data-testid="emb-sol-confirmar">Usar esta solicitud</button>
        </div>
      </app-modal>
    }
  `,
})
export class MedidasComponent {
  readonly svc = inject(MedidaService);
  private readonly liq = inject(LiquidacionService);
  private readonly rep = inject(ReportesService);

  /** Etapas de la medida según la documentación: Recepción (hasta su aprobación), Liquidación (periodo cerrado) y Pago (comprobante). */
  readonly etapas = computed(() => {
    const m = this.gestionada();
    if (!m) return { pasos: [] as { nombre: string; hecho: boolean; actual: boolean }[], progreso: 0 };
    const recepcion = !!m.revision;
    const liquidacion = recepcion && (m.estado === 'NUEVO' || m.estado === 'TERMINADO') && this.liq.cerradaDe(m.cedula);
    const pago = liquidacion && !!(this.rep.comprobante(m.id) || (m.terceroId && this.rep.comprobante(m.terceroId)));
    const hechos = [recepcion, liquidacion, pago];
    const actual = hechos.findIndex((h) => !h);
    const nombres = ['Recepción', 'Liquidación', 'Pago'];
    return {
      pasos: nombres.map((nombre, i) => ({ nombre, hecho: hechos[i], actual: i === actual })),
      progreso: Math.min(1, hechos.filter(Boolean).length / (nombres.length - 1)),
    };
  });

  readonly tipos: TipoDescuento[] = ['ALIMENTOS', 'RETENCION', 'EMBARGO_JUDICIAL'];
  readonly formulas: FormulaDescuento[] = ['CUOTA_FIJA', 'PORCENTAJE', 'QUINTA_PARTE'];
  readonly etiquetaTipo = ETIQUETA_TIPO;
  readonly etiquetaFormula = ETIQUETA_FORMULA;
  readonly etiquetaEstado = ETIQUETA_ESTADO;
  readonly pesos = pesos;
  readonly hoja = HOJA_HISTORICO;

  readonly cargaAbierta = signal(false);
  readonly leyendo = signal(false);
  readonly arrastrando = signal(false);
  readonly nombreArchivo = signal('');
  readonly carga = signal<ResultadoCarga | null>(null);
  readonly filtroCarga = signal<'todas' | 'validas' | 'rechazadas'>('todas');
  readonly pagCarga = signal(0);
  readonly TAM_PAG_CARGA = 10;
  readonly registrosCarga = computed(() => {
    const r = this.carga();
    const f = this.filtroCarga();
    return (r?.registros ?? []).filter((g) => f === 'todas' || (f === 'validas') === (g.resultado === 'VALIDA'));
  });
  readonly totalPagCarga = computed(() => Math.max(1, Math.ceil(this.registrosCarga().length / this.TAM_PAG_CARGA)));
  readonly paginaCarga = computed(() => this.registrosCarga().slice(this.pagCarga() * this.TAM_PAG_CARGA, (this.pagCarga() + 1) * this.TAM_PAG_CARGA));
  readonly desdeCarga = computed(() => (this.registrosCarga().length === 0 ? 0 : this.pagCarga() * this.TAM_PAG_CARGA + 1));
  readonly hastaCarga = computed(() => Math.min(this.registrosCarga().length, (this.pagCarga() + 1) * this.TAM_PAG_CARGA));

  filtrar(f: 'todas' | 'validas' | 'rechazadas'): void {
    this.filtroCarga.set(f);
    this.pagCarga.set(0);
  }

  abrirCarga(): void {
    this.carga.set(null);
    this.nombreArchivo.set('');
    this.resultado.set('');
    this.cargaAbierta.set(true);
  }

  cerrarCarga(): void {
    this.cargaAbierta.set(false);
  }

  arrastrar(e: DragEvent, dentro: boolean): void {
    e.preventDefault();
    this.arrastrando.set(dentro);
  }

  async soltar(e: DragEvent): Promise<void> {
    e.preventDefault();
    this.arrastrando.set(false);
    const archivo = e.dataTransfer?.files?.[0];
    if (archivo) await this.leerLibro(archivo);
  }

  async leerArchivo(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (archivo) await this.leerLibro(archivo);
    input.value = ''; // permite volver a elegir el mismo archivo
  }

  private async leerLibro(archivo: File): Promise<void> {
    this.nombreArchivo.set(archivo.name);
    this.leyendo.set(true);
    this.carga.set(null);
    try {
      const libro = await abrirXlsx(await archivo.arrayBuffer());
      const hoja = await libro.hoja(HOJA_HISTORICO);
      if (hoja) this.aplicarHoja(hoja.filas);
      else this.carga.set({ errorArchivo: `El libro no tiene la hoja ${HOJA_HISTORICO}. Hojas encontradas: ${libro.nombres.join(', ')}.`, medidas: [], errores: [], avisos: [], registros: [], notas: [], totalFilas: 0, filasLeidas: 0 });
    } catch (err) {
      this.carga.set({ errorArchivo: err instanceof Error ? err.message : 'No se pudo leer el archivo.', medidas: [], errores: [], avisos: [], registros: [], notas: [], totalFilas: 0, filasLeidas: 0 });
    } finally {
      this.leyendo.set(false);
    }
  }

  /** Valida las filas de la hoja del histórico; no guarda nada hasta confirmar. */
  aplicarHoja(filas: string[][]): void {
    this.filtroCarga.set('todas');
    this.pagCarga.set(0);
    this.carga.set(this.svc.previsualizarCarga(filas));
  }

  confirmarCarga(): void {
    const r = this.carga();
    if (!r || r.medidas.length === 0) return;
    const n = this.svc.confirmarCarga(r);
    this.cargaAbierta.set(false);
    this.resultado.set(`${n} medidas cargadas desde el histórico${r.errores.length ? `; ${r.errores.length} filas rechazadas quedaron sin cargar` : ''}.`);
  }

  readonly etiquetaNovedad = ETIQUETA_NOVEDAD;
  readonly camposCriticos = CAMPOS_CRITICOS.join(', ');

  readonly gestionadaId = signal<string | null>(null);
  readonly gestionada = computed(() => this.svc.medidas().find((m) => m.id === this.gestionadaId()) ?? null);
  readonly permitidas = computed<TipoNovedad[]>(() => { const m = this.gestionada(); return m ? novedadesPermitidas(m) : []; });
  readonly historial = computed(() => { const m = this.gestionada(); return m ? this.svc.bitacoraDe(m.id) : []; });
  readonly nov = signal<BorradorNovedad>(novedadVacia());
  readonly novIntento = signal(false);
  readonly novErrores = computed(() => { const m = this.gestionada(); return m ? validarNovedad(this.nov(), m) : {}; });

  etiquetaAccion(a: string): string {
    if (a === 'REGISTRO') return 'Registro';
    if (a === 'NOTIFICACION') return 'Notificación';
    if (a === 'REVISION') return 'Aprobación';
    return ETIQUETA_NOVEDAD[a as TipoNovedad];
  }

  readonly criterios = computed(() => { const m = this.gestionada(); return m ? criteriosRevision(m) : []; });
  readonly confirmados = signal<string[]>([]);
  readonly errorTramite = signal('');
  readonly correoAbierto = signal(false);
  readonly correo = computed(() => { const m = this.gestionada(); return m?.notificacion && this.correoAbierto() ? this.svc.correoDe(m.id, new Date(m.notificacion.fecha)) : null; });

  abrirCorreo(): void {
    this.errorTramite.set('');
    this.correoAbierto.set(true);
  }

  cerrarCorreo(): void {
    this.correoAbierto.set(false);
  }

  alternarCriterio(c: string): void {
    this.confirmados.update((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  }

  aprobarRevision(): void {
    const m = this.gestionada();
    if (!m) return;
    const r = this.svc.aprobarRevision(m.id, this.confirmados());
    if (!r.ok) {
      this.errorTramite.set(r.error);
      return;
    }
    this.errorTramite.set('');
    this.confirmados.set([]);
    this.resultado.set(`Medida ${m.id} aprobada: pasa a «${ETIQUETA_ESTADO[this.gestionada()?.estado ?? m.estado]}» y queda lista para liquidar.`);
  }

  ponerNov<K extends keyof BorradorNovedad>(campo: K, valor: BorradorNovedad[K]): void {
    this.nov.update((x) => ({ ...x, [campo]: valor }));
  }

  readonly tiposIdBanco: TipoIdBanco[] = ['CC', 'CE', 'NIT', 'TI', 'PASAPORTE'];

  // PDF del documento recibido: se elige al registrar y la Prof. Nómina lo previsualiza desde el panel.
  private readonly docs = inject(DocumentoStorage);
  readonly arrastrandoPdf = signal(false);
  readonly errorPdf = signal('');
  private bytesPdf: ArrayBuffer | null = null;
  readonly pdf = signal<{ titulo: string; resumen: { etiqueta: string; valor: string }[]; bytes: Uint8Array | ArrayBuffer } | null>(null);

  arrastrarPdf(e: DragEvent, dentro: boolean): void {
    e.preventDefault();
    this.arrastrandoPdf.set(dentro);
  }

  async soltarPdf(e: DragEvent): Promise<void> {
    e.preventDefault();
    this.arrastrandoPdf.set(false);
    const archivo = e.dataTransfer?.files?.[0];
    if (archivo) await this.tomarPdf(archivo);
  }

  async elegirPdf(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (archivo) await this.tomarPdf(archivo);
    input.value = '';
  }

  private async tomarPdf(archivo: File): Promise<void> {
    if (!/\.pdf$/i.test(archivo.name) && archivo.type !== 'application/pdf') {
      this.errorPdf.set('El documento debe ser un archivo PDF.');
      return;
    }
    this.errorPdf.set('');
    this.bytesPdf = await archivo.arrayBuffer();
    this.poner('documento', { nombre: archivo.name, tamano: archivo.size });
  }

  ponerBancoNuevo<K extends keyof DatosBanco>(campo: K, valor: DatosBanco[K]): void {
    this.b.update((x) => ({ ...x, datosBanco: { ...x.datosBanco, [campo]: valor } }));
  }

  /** Muestra el PDF recibido; si la medida viene de la semilla o del histórico y no lo trae, muestra uno simulado. */
  async verPdf(m: Medida): Promise<void> {
    const guardado = m.documento ? await this.docs.leer(claveDocumento(m.id)) : null;
    const resumen = [
      { etiqueta: 'Medida', valor: m.id },
      { etiqueta: 'Colaborador', valor: `${m.nombreColaborador} (${m.cedula})` },
      { etiqueta: 'Documento', valor: m.documento?.nombre ?? 'Documento simulado (sin adjunto)' },
    ];
    const bytes = guardado ?? pdfSimulado('Documento recibido (simulado)', [`Medida ${m.id}`, `Colaborador: ${m.nombreColaborador}`, `Proceso o pagare: ${m.numeroPagare}`, `Entidad: ${this.nombreTercero(m)}`, `Recepcion: ${m.fechaRecepcion}`]);
    this.pdf.set({ titulo: 'Documento recibido · ' + m.id, resumen, bytes });
  }

  cerrarPdf(): void {
    this.pdf.set(null);
  }

  cerrarGestion(): void {
    this.pdf.set(null);
    this.novAbierta.set(false);
    this.correoAbierto.set(false);
    this.gestionadaId.set(null);
  }

  readonly novAbierta = signal(false);
  readonly arrastrandoNov = signal(false);
  readonly novDoc = signal('');
  readonly novErrorDoc = signal('');
  private novBytes: ArrayBuffer | null = null;

  abrirNovedad(): void {
    this.nov.set(novedadVacia());
    this.novIntento.set(false);
    this.novDoc.set('');
    this.novErrorDoc.set('');
    this.novBytes = null;
    this.resultado.set('');
    this.novAbierta.set(true);
  }

  cerrarNovedad(): void {
    this.novAbierta.set(false);
  }

  arrastrarNov(e: DragEvent, dentro: boolean): void {
    e.preventDefault();
    this.arrastrandoNov.set(dentro);
  }

  async soltarNov(e: DragEvent): Promise<void> {
    e.preventDefault();
    this.arrastrandoNov.set(false);
    const archivo = e.dataTransfer?.files?.[0];
    if (archivo) await this.tomarNov(archivo);
  }

  async elegirNov(e: Event): Promise<void> {
    const input = e.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (archivo) await this.tomarNov(archivo);
    input.value = '';
  }

  private async tomarNov(archivo: File): Promise<void> {
    if (!/\.pdf$/i.test(archivo.name) && archivo.type !== 'application/pdf') {
      this.novErrorDoc.set('El documento debe ser un archivo PDF.');
      return;
    }
    this.novErrorDoc.set('');
    this.novBytes = await archivo.arrayBuffer();
    this.novDoc.set(archivo.name);
    this.ponerNov('documento', archivo.name);
  }

  registrarNovedad(): void {
    const m = this.gestionada();
    if (!m) return;
    this.novIntento.set(true);
    if (!this.nov().documento) this.novErrorDoc.set('Adjunte el PDF del oficio o auto.');
    if (Object.keys(this.novErrores()).length > 0 || !this.nov().documento) return;
    const r = this.svc.registrarNovedad(m.id, this.nov());
    if (!r.ok) return;
    if (this.novBytes) void this.docs.guardar(`emb-nov-${m.id}-${Date.now()}`, this.novBytes);
    this.novAbierta.set(false);
    this.resultado.set(`${ETIQUETA_NOVEDAD[this.nov().tipo as TipoNovedad]} registrada en la medida ${m.id}.${r.efecto ? ' ' + r.efecto : ''}`);
    this.nov.set(novedadVacia());
    this.novIntento.set(false);
    this.novDoc.set('');
    this.novBytes = null;
  }

  readonly formAbierto = signal(false);
  readonly resultado = signal('');
  readonly intento = signal(false);
  readonly errores = signal<Record<string, string>>({});
  readonly b = signal<BorradorMedida>(this.vacio());

  readonly etiquetaContrato = ETIQUETA_CONTRATO;

  /** El selector trabaja con ids numéricos: la posición (desde 1) del colaborador en la base principal. */
  readonly opcionesColaborador = computed<OpcionFiltrable[]>(() =>
    this.svc.colaboradores().map((c, i) => ({ id: i + 1, etiqueta: `${c.cedula} · ${c.nombres} ${c.apellidos}`,
      detalle: `${c.cargo} · ${ETIQUETA_CONTRATO[c.tipoContrato]} · ${c.activo ? 'Activo' : 'Retirado el ' + c.fechaRetiro}` })));
  readonly valorColaborador = computed(() => {
    const i = this.svc.colaboradores().findIndex((c) => c.cedula === this.b().cedula);
    return i < 0 ? null : i + 1;
  });

  elegirColaborador(id: number | null): void {
    this.poner('cedula', id === null ? '' : this.svc.colaboradores()[id - 1]?.cedula ?? '');
  }

  readonly tiposTercero: TipoTercero[] = ['JUZGADO', 'COOPERATIVA', 'ENTIDAD'];
  readonly etiquetaTipoTercero = ETIQUETA_TIPO_TERCERO;
  readonly solicitando = signal(false);
  readonly solIntento = signal(false);
  readonly sol = signal<SolicitudTercero>(this.solicitudVacia());
  readonly solErrores = computed(() => validarSolicitudTercero(this.sol(), this.svc.terceros()));

  /** El selector trabaja con ids numéricos: la posición (desde 1) del tercero en el maestro. */
  readonly opcionesTercero = computed<OpcionFiltrable[]>(() =>
    this.svc.terceros().map((t, i) => ({ id: i + 1, etiqueta: `${t.nombre} · NIT ${t.nit}` })));
  readonly valorTercero = computed(() => {
    const i = this.svc.terceros().findIndex((t) => t.id === this.b().terceroId);
    return i < 0 ? null : i + 1;
  });

  private solicitudVacia(): SolicitudTercero {
    return { nombre: '', nit: '', tipo: 'JUZGADO', observaciones: '' };
  }

  elegirTercero(id: number | null): void {
    this.poner('terceroId', id === null ? null : this.svc.terceros()[id - 1]?.id ?? null);
  }

  abrirSolicitud(): void {
    this.sol.set(this.b().solicitudTercero ?? this.solicitudVacia());
    this.solIntento.set(false);
    this.solicitando.set(true);
  }

  cerrarSolicitud(): void {
    this.solicitando.set(false);
  }

  ponerSol<K extends keyof SolicitudTercero>(campo: K, valor: SolicitudTercero[K]): void {
    this.sol.update((x) => ({ ...x, [campo]: valor }));
  }

  confirmarSolicitud(): void {
    this.solIntento.set(true);
    if (Object.keys(this.solErrores()).length > 0) return;
    const s = this.sol();
    this.b.update((x) => ({ ...x, terceroId: null, solicitudTercero: { ...s, nombre: s.nombre.trim(), nit: s.nit.trim(), observaciones: s.observaciones.trim() } }));
    this.solicitando.set(false);
  }

  quitarSolicitud(): void {
    this.poner('solicitudTercero', null);
  }

  readonly colaborador = computed(() => this.svc.buscarColaborador(this.b().cedula));
  readonly sinDescuento = computed(() => { const c = this.colaborador(); return !!c && sinDescuentoPorContrato(c.tipoContrato); });
  readonly nivel = computed(() => { const t = this.b().tipoDescuento; return t ? nivelPrelacion(t) : 0; });

  readonly fq = signal('');
  readonly festado = signal('');
  readonly opcionesEstado: OpcionDropdown[] = (Object.keys(ETIQUETA_ESTADO) as EstadoMedida[]).map((e) => ({ valor: e, etiqueta: ETIQUETA_ESTADO[e] }));
  readonly colorEstado = COLOR_ESTADO;
  readonly filas = computed(() =>
    [...this.svc.medidas()]
      .filter((m) => (!this.festado() || m.estado === this.festado()) && coincideBusqueda(this.fq(), [m.id, m.nombreColaborador, m.cedula, m.numeroPagare, this.nombreTercero(m)]))
      .sort((a, b) => Number(b.id) - Number(a.id)));

  limpiarFiltros(): void {
    this.fq.set('');
    this.festado.set('');
  }

  nombreTercero(m: Medida): string {
    return this.svc.terceros().find((t) => t.id === m.terceroId)?.nombre ?? m.terceroSolicitado ?? '—';
  }
  nivelDe(m: Medida): number { return nivelPrelacion(m.tipoDescuento); }
  valorDe(m: Medida): string { return valorDeMedida(m); }
  readonly idDe = (m: Medida) => m.id;
  readonly columnas: ColumnaGrilla<Medida>[] = [
    { clave: 'id', titulo: 'Consecutivo', valor: (m) => m.id, ordenable: true },
    { clave: 'colaborador', titulo: 'Colaborador', valor: (m) => `${m.nombreColaborador} (${m.cedula})`, ordenable: true },
    { clave: 'tipo', titulo: 'Tipo', valor: (m) => ETIQUETA_TIPO[m.tipoDescuento], ordenable: true },
    { clave: 'formula', titulo: 'Tipo de medida', valor: (m) => ETIQUETA_FORMULA[m.formula], ordenable: true },
    { clave: 'valor', titulo: 'Valor', valor: (m) => valorDeMedida(m) },
    { clave: 'limite', titulo: 'Límite', valor: (m) => (m.limite === null ? 'Sin límite' : pesos(m.limite)) },
    { clave: 'tramite', titulo: 'Trámite', valor: (m) => ETIQUETA_TRAMITE[tramiteDe(m)] },
    { clave: 'estado', titulo: 'Estado', tipo: 'estado', valor: (m) => ETIQUETA_ESTADO[m.estado], chip: (m) => COLOR_ESTADO[m.estado], ordenable: true },
  ];
  readonly accionDe = () => ({ texto: 'Gestionar' });

  private vacio(): BorradorMedida {
    return {
      cedula: '', terceroId: null, solicitudTercero: null, numeroPagare: '', tipoDescuento: '', formula: '', valor: null,
      limite: null, sinLimite: true, fechaRecepcion: new Date().toISOString().slice(0, 10), bancoBeneficiario: '', cuentaBeneficiario: '',
      datosBanco: { ...DATOS_BANCO_VACIOS }, documento: null,
    };
  }

  mal(campo: string): boolean {
    return this.intento() && !!this.errores()[campo];
  }

  numero(v: string): number | null {
    return v === '' ? null : Number(v);
  }

  poner<K extends keyof BorradorMedida>(campo: K, valor: BorradorMedida[K]): void {
    this.b.update((x) => ({ ...x, [campo]: valor }));
  }

  abrirForm(): void {
    this.b.set(this.vacio());
    this.errores.set({});
    this.intento.set(false);
    this.resultado.set('');
    this.errorPdf.set('');
    this.bytesPdf = null;
    this.formAbierto.set(true);
  }

  cerrarForm(): void {
    this.formAbierto.set(false);
  }

  guardar(): void {
    this.intento.set(true);
    const r = this.svc.registrar(this.b());
    if (!r.ok) {
      this.errores.set(r.errores);
      return;
    }
    this.formAbierto.set(false);
    if (this.bytesPdf) void this.docs.guardar(claveDocumento(r.medida.id), this.bytesPdf);
    this.resultado.set(`Medida ${r.medida.id} registrada en estado «${ETIQUETA_ESTADO[r.medida.estado]}»${r.medida.notificacion ? ' y notificada al colaborador' : ''}. La aprueba la Prof. Nómina.`);
  }

  accionar(m: Medida, texto: string): void {
    if (texto === 'Gestionar') {
      this.nov.set(novedadVacia());
      this.novIntento.set(false);
      this.resultado.set('');
      this.confirmados.set([]);
      this.errorTramite.set('');
      this.correoAbierto.set(false);
      this.gestionadaId.set(m.id);
    }
  }
}
