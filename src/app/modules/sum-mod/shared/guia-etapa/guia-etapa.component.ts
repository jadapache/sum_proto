import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { guiaEtapa } from '../../domain/guia-etapa';
import { ACTOR_NOMBRE } from '../../models/enums';
import { Requerimiento } from '../../models/requerimiento.model';
import { UsuarioService } from '../../services/usuario.service';

/**
 * Mensaje guía entre etapas: según el estado del REQ-ID indica la siguiente etapa y la opción del menú donde
 * continuar. Es solo informativo; no abre pantallas (Q-032, sin navegación programática).
 */
@Component({
  selector: 'app-guia-etapa',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    .guia { margin: 10px 0 0; padding: 10px 12px; border-radius: 8px; border: 1px solid #bae6fd; background: #f0f9ff; font-size: 13px; color: #0c4a6e; display: flex; flex-direction: column; gap: 4px; }
    .guia.cierre { border-color: #bbf7d0; background: #f0fdf4; color: #166534; }
    .guia .etiq { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; opacity: .75; }
    .guia .ruta { font-weight: 700; }
    .guia .turno { font-size: 12px; opacity: .9; }
  `],
  template: `
    <section class="guia" [class.cierre]="guia().cierre" data-testid="guia-etapa" aria-live="polite">
      <span class="etiq">{{ guia().cierre ? 'Cierre' : 'Siguiente etapa: ' + guia().siguiente }}</span>
      <span data-testid="guia-mensaje">{{ guia().mensaje }}</span>
      @if (guia().opcion; as o) {
        <span data-testid="guia-opcion">Continúa en: <span class="ruta">{{ o.ruta }}</span>@if (o.pestana) { — pestaña/bloque «{{ o.pestana }}» }</span>
      }
      @if (!guia().cierre && guia().actores.length) {
        <span class="turno" data-testid="guia-turno">{{ esMiTurno() ? 'Te corresponde actuar con tu rol actual.' : 'Corresponde a: ' + actoresTexto() + '.' }}</span>
      }
    </section>
  `
})
export class GuiaEtapaComponent {
  private readonly usuarios = inject(UsuarioService);

  readonly req = input.required<Requerimiento>();
  readonly guia = computed(() => {
    const r = this.req();
    return guiaEtapa(r.etapa, { tipoCompraId: r.tipoCompraId, nivelAprobacionActual: r.nivelAprobacionActual, cancelada: !!r.cancelacion });
  });
  readonly esMiTurno = computed(() => this.guia().actores.includes(this.usuarios.actor()));
  readonly actoresTexto = computed(() => this.guia().actores.map((a) => ACTOR_NOMBRE[a]).join(' / '));
}
