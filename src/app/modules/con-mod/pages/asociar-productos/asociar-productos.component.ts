import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-asociar-productos',
  standalone: true,
  templateUrl: './asociar-productos.component.html',
  styleUrls: ['./asociar-productos.component.css']
})
export class AsociarProductosComponent {
  readonly saveStatus = signal<string | null>(null);
  readonly saveCount = signal(0);

  save(): void {
    this.saveCount.update(c => c + 1);
    this.saveStatus.set(`Guardado #${this.saveCount()}`);
  }

  refreshView(): void {
    this.saveStatus.set(null);
  }
}

