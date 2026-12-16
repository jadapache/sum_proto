import { Component, signal } from '@angular/core';
import { DropdownComponent } from '@sahi/ui';
import { OpcionDropdown } from '@sahi/ui';
import { PageHeaderComponent } from '@sahi/ui';

@Component({
  selector: 'app-asociar-productos',
  standalone: true,
  imports: [PageHeaderComponent, DropdownComponent],
  templateUrl: './asociar-productos.component.html',
  styleUrls: ['./asociar-productos.component.css']
})
export class AsociarProductosComponent {
  readonly saveStatus = signal<string | null>(null);
  readonly saveCount = signal(0);
  readonly contrato = signal('');
  protected readonly contratos: OpcionDropdown[] = ['C-9000', 'C-9001', 'C-9002']
    .map(c => ({ valor: c, etiqueta: `${c} - TERCERO CONTRATO PRUEBA (HU-CON-009)` }));

  save(): void {
    this.saveCount.update(c => c + 1);
    this.saveStatus.set(`Guardado #${this.saveCount()}`);
  }

  refreshView(): void {
    this.saveStatus.set(null);
  }
}
