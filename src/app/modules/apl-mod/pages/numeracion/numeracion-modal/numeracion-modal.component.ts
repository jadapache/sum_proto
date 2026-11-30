import { Component, signal, input } from '@angular/core';

@Component({
  selector: 'app-numeracion-modal',
  standalone: true,
  templateUrl: './numeracion-modal.component.html',
  styleUrls: ['./numeracion-modal.component.css']
})
export class NumeracionModalComponent {
  readonly modulo = signal('');
  readonly prefijo = signal('');

  save = input<((val: { modulo: string; prefijo: string }) => void) | null>(null);
  close = input<(() => void) | null>(null);

  cancel(): void {
    if (this.close()) {
      this.close()!();
    }
  }

  confirm(): void {
    if (this.save()) {
      this.save()!({ modulo: this.modulo(), prefijo: this.prefijo() });
    }
    this.cancel();
  }
}
