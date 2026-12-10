import { ChangeDetectionStrategy, Component, OnDestroy, computed, inject, input, output } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

export interface DatoResumen {
  etiqueta: string;
  valor: string;
}

/**
 * Modal para ver e imprimir un PDF, como el de «Factura de Venta» de la app real: título con cierre, resumen del documento,
 * el lector de PDF del navegador y pie con «Cerrar» e «Imprimir». Crea y libera la URL del PDF por su cuenta.
 */
@Component({
  selector: 'app-visor-pdf',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../../../modules/sum-mod/shared/estilos/pantalla.css'],
  template: `
    <div class="vp-fondo" data-testid="visor-pdf" (click)="cerrar.emit()">
      <div class="vp-modal" role="dialog" [attr.aria-label]="titulo()" (click)="$event.stopPropagation()">
        <div class="vp-top">
          <h3>{{ titulo() }}</h3>
          <button type="button" class="vp-x" data-testid="visor-pdf-x" aria-label="Cerrar" (click)="cerrar.emit()">×</button>
        </div>
        <div class="vp-cuerpo">
          <dl class="vp-resumen">
            @for (d of resumen(); track d.etiqueta) { <div><dt>{{ d.etiqueta }}</dt><dd>{{ d.valor }}</dd></div> }
          </dl>
          <iframe #marco [src]="url()" [title]="'PDF: ' + titulo()"></iframe>
        </div>
        <div class="vp-pie">
          <button type="button" class="btn-sec" data-testid="visor-pdf-cerrar" (click)="cerrar.emit()">Cerrar</button>
          <button type="button" class="pri vp-imprimir" data-testid="visor-pdf-imprimir" (click)="marco.contentWindow?.print()">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z"></path></svg>
            Imprimir
          </button>
        </div>
      </div>
    </div>
  `,
  styles: `
    .vp-fondo { position: fixed; inset: 0; z-index: 1500; display: flex; align-items: center; justify-content: center; padding: 24px; background: rgba(13, 21, 32, .5); }
    .vp-modal { display: flex; flex-direction: column; width: min(720px, 100%); max-height: 100%; background: #fff; border-radius: 20px; overflow: hidden; box-shadow: 0 16px 40px rgba(13, 21, 32, .3); }
    .vp-top { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; background: #f6f9fd; border-bottom: 1px solid #dee1e4; }
    .vp-top h3 { margin: 0; font-size: 20px; font-weight: 700; color: #14304f; }
    .vp-x { border: 0; background: transparent; font-size: 26px; line-height: 1; color: #5e5e5e; cursor: pointer; }
    .vp-cuerpo { display: flex; flex-direction: column; gap: 16px; padding: 16px 24px; overflow: auto; }
    .vp-resumen { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px; margin: 0; padding: 14px 16px; background: #f6f9fd; border: 1px solid #e3e8ef; border-radius: 12px; }
    .vp-resumen dt { font-size: 11.5px; text-transform: uppercase; color: #5e5e5e; }
    .vp-resumen dd { margin: 2px 0 0; font-size: 14px; font-weight: 700; color: #14304f; }
    .vp-resumen div:nth-child(n+3) { grid-column: span 2; }
    iframe { flex: none; width: 100%; height: 420px; border: 0; border-radius: 8px; background: #525659; }
    .vp-pie { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 24px; border-top: 1px solid #dee1e4; }
    .vp-imprimir { display: inline-flex; align-items: center; gap: 8px; }
  `
})
export class VisorPdfComponent implements OnDestroy {
  readonly titulo = input.required<string>();
  readonly resumen = input<DatoResumen[]>([]);
  readonly bytes = input.required<Uint8Array | ArrayBuffer>();
  readonly cerrar = output<void>();

  private readonly sanitizer = inject(DomSanitizer);
  private crudo: string | null = null;
  readonly url = computed(() => {
    this.liberar();
    this.crudo = URL.createObjectURL(new Blob([this.bytes() as BlobPart], { type: 'application/pdf' }));
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.crudo);
  });

  ngOnDestroy(): void { this.liberar(); }
  private liberar(): void { if (this.crudo) URL.revokeObjectURL(this.crudo); this.crudo = null; }
}
