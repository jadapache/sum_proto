import { Component, signal, computed } from '@angular/core';
import { NumeracionModalComponent } from './numeracion-modal/numeracion-modal.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { DropdownComponent } from '../../../../shared/ui/dropdown/dropdown.component';
import { OpcionDropdown } from '../../../../shared/ui/dropdown/opcion-dropdown';
import { valorDe } from '../../../../shared/utils/dom';

export interface NumeracionRecord {
  id: string;
  modulo: string;
  tipoDocumento: string;
  prefijo: string;
  rango: string;
  actual: number;
  resolucion: string;
  estado: 'Habilitada' | 'Inhabilitada';
}

@Component({
  selector: 'app-numeracion',
  standalone: true,
  imports: [NumeracionModalComponent, PageHeaderComponent, DropdownComponent],
  templateUrl: './numeracion.component.html',
  styleUrls: ['./numeracion.component.css']
})
export class NumeracionComponent {
  protected readonly valorDe = valorDe;
  protected readonly modulos: OpcionDropdown[] = ['Cuentas por Pagar', 'Facturación', 'Tesorería'].map(m => ({ valor: m, etiqueta: m }));
  readonly searchTerm = signal('');
  readonly selectedModule = signal('');
  readonly modalVisible = signal(false);

  readonly items = signal<NumeracionRecord[]>([
    {
      id: 'num-1',
      modulo: 'Cuentas por Pagar',
      tipoDocumento: 'Documento Equivalente No obligados a facturar',
      prefijo: 'DSHI',
      rango: '1 – 1000',
      actual: 832,
      resolucion: '18764002210521',
      estado: 'Inhabilitada'
    },
    {
      id: 'num-2',
      modulo: 'Cuentas por Pagar',
      tipoDocumento: 'Documento Equivalente No obligados a facturar',
      prefijo: 'DSHI',
      rango: '1 – 1000',
      actual: 543,
      resolucion: '18764025632158',
      estado: 'Inhabilitada'
    }
  ]);

  readonly filteredList = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    const mod = this.selectedModule();

    return this.items().filter(item => {
      const matchSearch =
        !q ||
        item.modulo.toLowerCase().includes(q) ||
        item.tipoDocumento.toLowerCase().includes(q) ||
        item.prefijo.toLowerCase().includes(q) ||
        item.resolucion.toLowerCase().includes(q);

      const matchMod = !mod || item.modulo === mod;
      return matchSearch && matchMod;
    });
  });

  abrirModalNueva(): void {
    this.modalVisible.set(true);
  }

  cerrarModal(): void {
    this.modalVisible.set(false);
  }

  refreshView(): void {
    this.searchTerm.set('');
    this.selectedModule.set('');
  }
}
