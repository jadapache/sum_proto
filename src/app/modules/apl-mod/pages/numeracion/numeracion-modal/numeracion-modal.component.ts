import { Component, signal, input } from '@angular/core';
import { ModalComponent } from '../../../../../shared/ui/modal/modal.component';
import { valorDe } from '../../../../../shared/utils/dom';

@Component({
  selector: 'app-numeracion-modal',
  standalone: true,
  imports: [ModalComponent],
  templateUrl: './numeracion-modal.component.html',
  styles: `.req { color: #dc2626; }`
})
export class NumeracionModalComponent {
  readonly modulo = signal('');
  readonly prefijo = signal('');
  protected readonly valorDe = valorDe;

  save = input<((val: { modulo: string; prefijo: string }) => void) | null>(null);
  close = input<(() => void) | null>(null);

  cancel(): void {
    this.close()?.();
  }

  confirm(): void {
    this.save()?.({ modulo: this.modulo(), prefijo: this.prefijo() });
    this.cancel();
  }
}
