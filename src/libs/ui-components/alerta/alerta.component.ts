import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type TipoAlerta = 'error' | 'ok' | 'aviso' | 'info';

const ICONOS: Record<TipoAlerta, { color: string; trazos: string[]; relleno?: string }> = {
  // Icono y colores tomados de la alerta de error del sitio real (sahi-alert, variante danger).
  error: { color: '#cd0808', relleno: 'M13.5 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0M15 8A7 7 0 1 1 1 8a7 7 0 0 1 14 0M6.53 5.47a.75.75 0 0 0-1.06 1.06L6.94 8 5.47 9.47a.75.75 0 1 0 1.06 1.06L8 9.06l1.47 1.47a.75.75 0 1 0 1.06-1.06L9.06 8l1.47-1.47a.75.75 0 1 0-1.06-1.06L8 6.94z', trazos: [] },
  ok: { color: '#16a34a', trazos: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M8 12.5l3 3 5-6'] },
  aviso: { color: '#d97706', trazos: ['M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4M12 17h.01'] },
  info: { color: '#226cb6', trazos: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M12 11v5M12 8h.01'] }
};

/**
 * Alerta con icono según el tipo (error, éxito, aviso, información). Es el único punto donde se define su aspecto:
 * `<app-alerta tipo="aviso">Texto</app-alerta>`; el contenido se proyecta.
 */
@Component({
  selector: 'app-alerta',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="al" [class]="'al al--' + tipo()" role="alert">
      @if (icono().relleno; as d) {
        <svg class="al-ico" viewBox="0 0 16 16" width="20" height="20" fill="none" aria-hidden="true"><path [attr.fill]="icono().color" fill-rule="evenodd" clip-rule="evenodd" [attr.d]="d" /></svg>
      } @else {
        <svg class="al-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" [attr.stroke]="icono().color" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          @for (d of icono().trazos; track d) { <path [attr.d]="d" /> }
        </svg>
      }
      <div class="al-txt"><ng-content /></div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .al { display: flex; align-items: center; gap: 16px; padding: 12px 16px; border-radius: 16px; border: 1px solid; font-family: inherit; font-size: 12px; line-height: 1.45; color: #5e5e5e; }
    .al-ico { flex: none; }
    .al--error { background: #fef2f2; border-color: #fecaca;  }
    .al--ok { background: #f0fdf4; border-color: #bbf7d0;  }
    .al--aviso { background: #fffbeb; border-color: #fde68a;  }
    .al--info { background: #eff6ff; border-color: #bfdbfe;  }
  `
})
export class AlertaComponent {
  readonly tipo = input<TipoAlerta>('info');
  readonly icono = computed(() => ICONOS[this.tipo()]);
}
