import { Component, signal, computed } from '@angular/core';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { valorDe } from '../../../../shared/utils/dom';
import { CATEGORIAS_INICIALES, DocPagoNode } from './documentos-valores-pago.data';

type Requisito = keyof NonNullable<DocPagoNode['requiereInfo']>;

/** Información que puede exigir un documento, agrupada en las dos filas en que se muestra. */
const REQUISITOS: { clave: Requisito; etiqueta: string }[][] = [
  [
    { clave: 'ciudad', etiqueta: 'Ciudad' }, { clave: 'banco', etiqueta: 'Banco' }, { clave: 'cliente', etiqueta: 'Cliente' },
    { clave: 'consignacion', etiqueta: 'Consignación' }, { clave: 'fechaVencimiento', etiqueta: 'Fecha Vencimiento' }
  ],
  [{ clave: 'tarjeta', etiqueta: 'Tarjeta' }, { clave: 'autorizacion', etiqueta: 'Autorización' }]
];

@Component({
  selector: 'app-documentos-valores-pago',
  standalone: true,
  imports: [PageHeaderComponent],
  templateUrl: './documentos-valores-pago.component.html',
  styleUrls: ['./documentos-valores-pago.component.css']
})
export class DocumentosValoresPagoComponent {
  protected readonly valorDe = valorDe;
  protected readonly requisitos = REQUISITOS;
  readonly searchTerm = signal('');
  readonly selectedDoc = signal<DocPagoNode | null>(null);
  readonly categories = signal<DocPagoNode[]>(CATEGORIAS_INICIALES);

  readonly filteredCategories = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) return this.categories();
    return this.categories().map(cat => ({ ...cat, children: cat.children?.filter(d => d.name.toLowerCase().includes(q)) }));
  });

  toggleCategory(category: DocPagoNode): void {
    category.expanded = !category.expanded;
  }

  selectDocument(doc: DocPagoNode): void {
    this.selectedDoc.set(doc);
  }
}
