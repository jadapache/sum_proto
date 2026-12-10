import { Component, signal, computed, inject, OnDestroy } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DivisionPoliticaService } from '../../services/division-politica.service';
import { DivisionPoliticaItem, NivelDivision } from '../../models/division-politica.model';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';
import { AlertaComponent } from '../../../../shared/ui/alerta/alerta.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { valorDe } from '../../../../shared/utils/dom';
import { ArbolDivisionComponent } from './arbol-division/arbol-division.component';
import {
  aplicarValidadoresNivel, camposAdicionales, ejemploCodigo, etiquetaAgregarHijo, etiquetaCrear, etiquetaEliminar, etiquetaNivel,
  filtrarArbol, nivelHijo, puedeAgregarHijo, reglaLongitud, validadorCodigo
} from './division-niveles';

type ViewMode = 'empty' | 'view' | 'edit' | 'create';

const FORM_VACIO = { codigo: '', nombre: '', iso: '', isoRips: '', ripsNum: '', indicativo: '', tipoImpuesto: '', codigoDestino: '' };

@Component({
  selector: 'app-division-politica',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, AlertaComponent, PageHeaderComponent, ArbolDivisionComponent],
  templateUrl: './division-politica.component.html',
  styleUrls: ['./division-politica.component.css']
})
export class DivisionPoliticaComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly geoService = inject(DivisionPoliticaService);
  private alertTimeoutId: ReturnType<typeof setTimeout> | null = null;

  readonly searchTerm = signal('');
  readonly selectedNode = signal<DivisionPoliticaItem | null>(null);
  readonly viewMode = signal<ViewMode>('empty');
  readonly currentFormLevel = signal<NivelDivision>('PAIS');
  readonly parentNodeForCreation = signal<DivisionPoliticaItem | null>(null);
  readonly showDeleteModal = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly showValidationErrors = signal(false);

  readonly form: FormGroup = this.fb.group({
    codigo: ['', [Validators.required]],
    nombre: ['', [Validators.required, Validators.maxLength(40)]],
    iso: [''], isoRips: [''], ripsNum: [''], indicativo: [''], tipoImpuesto: [''], codigoDestino: ['']
  });

  readonly filteredNodes = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const all = this.geoService.items();
    return q ? filtrarArbol(all, q) : all;
  });
  readonly camposExtra = computed(() => camposAdicionales(this.currentFormLevel()));

  // Plantilla: textos derivados del nivel (lógica en division-niveles.ts).
  protected readonly etiqueta = etiquetaNivel;
  protected readonly etiquetaAgregar = etiquetaAgregarHijo;
  protected readonly puedeAgregar = puedeAgregarHijo;
  protected readonly reglaLongitud = reglaLongitud;
  protected readonly ejemploCodigo = ejemploCodigo;
  protected readonly valorDe = valorDe;
  protected readonly etiquetaCrear = () => etiquetaCrear(this.selectedNode());
  protected readonly etiquetaEliminar = () => etiquetaEliminar(this.selectedNode());

  getCurrentCodeLength(): number {
    return (this.form.get('codigo')?.value?.toString() ?? '').trim().length;
  }

  refreshView(): void {
    this.searchTerm.set('');
    this.viewMode.set('empty');
    this.selectedNode.set(null);
  }

  canDeleteSelected(): boolean {
    return this.selectedNode() !== null;
  }

  onDynamicCreate(): void {
    const node = this.selectedNode();
    if (!node || node.nivel === 'BARRIO') this.onCreateNewRoot();
    else this.onAddChild();
  }

  onDynamicDelete(): void {
    if (this.canDeleteSelected()) this.openDeleteConfirm();
  }

  onDynamicSave(): void {
    if (this.viewMode() === 'create' || this.viewMode() === 'edit') this.onSubmitForm();
  }

  selectNode(node: DivisionPoliticaItem): void {
    this.selectedNode.set(node);
    this.viewMode.set('view');
  }

  onCreateNewRoot(): void {
    this.parentNodeForCreation.set(null);
    this.currentFormLevel.set('PAIS');
    this.viewMode.set('create');
    this.setupFormForCreate('PAIS', '');
  }

  onAddChild(): void {
    const parent = this.selectedNode();
    const nextLevel = parent && nivelHijo(parent.nivel);
    if (!parent || !nextLevel) return;
    this.parentNodeForCreation.set(parent);
    this.currentFormLevel.set(nextLevel);
    this.viewMode.set('create');
    this.setupFormForCreate(nextLevel, parent.codigo);
  }

  onEditCurrentNode(): void {
    const node = this.selectedNode();
    if (!node) return;
    this.currentFormLevel.set(node.nivel);
    this.viewMode.set('edit');
    this.setupFormForEdit(node);
  }

  private setupFormForCreate(level: NivelDivision, baseCode: string): void {
    this.showValidationErrors.set(false);
    const existe = (codigo: string) => !!this.geoService.findNodeByCode(this.geoService.items(), codigo);
    this.form.get('codigo')?.setValidators([validadorCodigo(level, this.parentNodeForCreation()?.codigo, existe)]);
    this.form.reset({ ...FORM_VACIO, codigo: baseCode });
    aplicarValidadoresNivel(this.form, level);
  }

  private setupFormForEdit(node: DivisionPoliticaItem): void {
    this.showValidationErrors.set(false);
    const codeCtrl = this.form.get('codigo');
    codeCtrl?.setValidators([Validators.required]);
    codeCtrl?.updateValueAndValidity();
    this.form.patchValue({
      codigo: node.codigo, nombre: node.nombre, iso: node.iso ?? '', isoRips: node.isoRips ?? '', ripsNum: node.ripsNum ?? '',
      indicativo: node.indicativo ?? '', tipoImpuesto: node.tipoImpuesto ?? '', codigoDestino: node.codigoDestino ?? ''
    });
    aplicarValidadoresNivel(this.form, node.nivel);
  }

  onCancelForm(): void {
    this.viewMode.set(this.selectedNode() ? 'view' : 'empty');
  }

  onSubmitForm(): void {
    this.showValidationErrors.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const formVal = this.form.getRawValue();
    const isEdit = this.viewMode() === 'edit';
    const saved = this.geoService.saveItem({ ...formVal, nivel: this.currentFormLevel() }, isEdit, this.parentNodeForCreation()?.codigo);
    if (saved) {
      this.selectedNode.set(this.geoService.findNodeByCode(this.geoService.items(), formVal.codigo.trim()) ?? null);
      this.viewMode.set('view');
      this.triggerSuccess(isEdit ? 'Registro actualizado correctamente.' : 'Registro creado correctamente.');
    }
  }

  openDeleteConfirm(): void {
    this.showDeleteModal.set(true);
  }

  closeDeleteConfirm(): void {
    this.showDeleteModal.set(false);
  }

  confirmDelete(): void {
    const node = this.selectedNode();
    if (node) {
      this.geoService.deleteItem(node.codigo);
      this.selectedNode.set(null);
      this.viewMode.set('empty');
      this.closeDeleteConfirm();
      this.triggerSuccess('Registro eliminado correctamente.');
    }
  }

  private triggerSuccess(msg: string): void {
    this.clearAlertTimer();
    this.successMessage.set(msg);
    this.alertTimeoutId = setTimeout(() => {
      this.successMessage.set(null);
      this.alertTimeoutId = null;
    }, 3000);
  }

  dismissAlert(): void {
    this.clearAlertTimer();
    this.successMessage.set(null);
  }

  private clearAlertTimer(): void {
    if (this.alertTimeoutId) clearTimeout(this.alertTimeoutId);
    this.alertTimeoutId = null;
  }

  ngOnDestroy(): void {
    this.clearAlertTimer();
  }
}
