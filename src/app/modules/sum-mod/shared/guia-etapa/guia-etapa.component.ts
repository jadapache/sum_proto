import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { guiaEtapa } from '../../domain/guia-etapa';
import { Requerimiento } from '../../models/requerimiento.model';

/**
 * Indicador de una línea del paso siguiente (p. ej. «A la espera de firma del Especialista»). Es solo informativo;
 * no abre pantallas (Q-032, sin navegación programática).
 */
@Component({
  selector: 'app-guia-etapa',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: block; position: sticky; bottom: -16px; margin: 12px -20px -16px; padding: 8px 20px; background: #fff; border-top: 1px solid #dee1e4; }
    .guia { font-size: 12px; color: #0c4a6e; background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 6px 10px; }
    .guia.cierre { border-color: #bbf7d0; background: #f0fdf4; color: #166534; }
  `],
  template: `
    <section class="guia" [class.cierre]="guia().cierre" data-testid="guia-etapa" aria-live="polite">
      <span data-testid="guia-mensaje">{{ guia().resumen }}</span>
    </section>
  `
})
export class GuiaEtapaComponent {
  readonly req = input.required<Requerimiento>();
  readonly guia = computed(() => {
    const r = this.req();
    return guiaEtapa(r.etapa, { tipoCompraId: r.tipoCompraId, nivelAprobacionActual: r.nivelAprobacionActual, cancelada: !!r.cancelacion });
  });
}
