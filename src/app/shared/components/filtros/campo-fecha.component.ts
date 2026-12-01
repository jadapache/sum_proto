import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, effect, inject, input, model, signal } from '@angular/core';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const pad = (n: number) => String(n).padStart(2, '0');
const aIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** `AAAA-MM-DD` válida como fecha real (rechaza 2026-02-31), o null. */
export function fechaDeIso(texto: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return aIso(d) === texto ? d : null;
}

interface Dia { iso: string; numero: number; delMes: boolean; hoy: boolean; elegido: boolean; }

/**
 * Campo de fecha propio (WI-014, equivalente al `sahi-date` de appqas): texto `aaaa-mm-dd` con el ícono de
 * calendario dentro del campo y un calendario desplegable. El valor es una cadena ISO (`''` si está vacío).
 */
@Component({
  selector: 'app-campo-fecha',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fecha">
      <label class="fecha__label" [attr.for]="inputId()">{{ etiqueta() }}</label>
      <div class="fecha__campo">
        <input type="text" class="fecha__input" [id]="inputId()" [attr.data-testid]="testid() || null"
          placeholder="aaaa-mm-dd" maxlength="10" autocomplete="off" inputmode="numeric"
          [class.fecha__input--error]="invalida()" [attr.aria-invalid]="invalida()"
          [value]="texto()" (input)="escribir($event)" (blur)="confirmar($event)" (keydown.enter)="confirmar($event)" />
        <button type="button" class="fecha__toggle" aria-label="Abrir calendario" data-testid="fecha-toggle"
          [attr.aria-expanded]="abierto()" (click)="alternar()">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>
          </svg>
        </button>

        @if (abierto()) {
          <div class="fecha__cal" role="dialog" aria-label="Calendario" data-testid="fecha-calendario">
            <div class="fecha__cal-cab">
              <button type="button" class="fecha__nav" aria-label="Mes anterior" data-testid="fecha-mes-ant" (click)="mover(-1)">‹</button>
              <span class="fecha__mes">{{ tituloMes() }}</span>
              <button type="button" class="fecha__nav" aria-label="Mes siguiente" data-testid="fecha-mes-sig" (click)="mover(1)">›</button>
            </div>
            <div class="fecha__grid">
              @for (d of diasSemana; track $index) { <span class="fecha__dow">{{ d }}</span> }
              @for (d of dias(); track d.iso) {
                <button type="button" class="fecha__dia" data-testid="fecha-dia"
                  [class.fecha__dia--fuera]="!d.delMes" [class.fecha__dia--hoy]="d.hoy" [class.fecha__dia--elegido]="d.elegido"
                  [attr.aria-label]="d.iso" [attr.aria-pressed]="d.elegido" (click)="elegir(d.iso)">{{ d.numero }}</button>
              }
            </div>
            <div class="fecha__pie">
              <button type="button" class="fecha__accion" data-testid="fecha-limpiar" (click)="elegir('')">Limpiar</button>
              <button type="button" class="fecha__accion" data-testid="fecha-hoy" (click)="elegir(hoyIso())">Hoy</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; font-family: var(--font-family-primary, 'Poppins', sans-serif); min-width: 0; }
    .fecha { display: flex; flex-direction: column; gap: 4px; }
    .fecha__label { font-size: 12px; font-weight: 500; color: #24354e; }
    .fecha__campo { position: relative; }
    .fecha__input {
      width: 100%; height: 36px; box-sizing: border-box; padding: 0 40px 0 12px; font: inherit; font-size: 12px; color: #24354e;
      background: #fafafa; border: 1px solid #dee1e4; border-radius: 12px;
    }
    .fecha__input::placeholder { color: #878888; }
    .fecha__input:focus { outline: 2px solid #226cb6; outline-offset: -1px; background: #fff; }
    .fecha__input--error { border-color: #b20000; }
    .fecha__toggle { position: absolute; top: 50%; right: 10px; transform: translateY(-50%); display: flex; padding: 2px; background: none; border: 0; color: #5e5e5e; cursor: pointer; border-radius: 6px; }
    .fecha__toggle:hover { color: #226cb6; }
    .fecha__cal {
      position: absolute; z-index: 1400; top: calc(100% + 4px); left: 0; width: 260px; padding: 12px; box-sizing: border-box;
      background: #fff; border: 1px solid #dee1e4; border-radius: 16px; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.15);
    }
    .fecha__cal-cab { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .fecha__mes { font-size: 13px; font-weight: 600; color: #24354e; }
    .fecha__nav { width: 28px; height: 28px; border: 1px solid #dee1e4; border-radius: 8px; background: #fff; color: #24354e; cursor: pointer; font-size: 14px; }
    .fecha__nav:hover { background: #f4f5f7; }
    .fecha__grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
    .fecha__dow { text-align: center; font-size: 10px; font-weight: 500; color: #5e5e5e; padding: 4px 0; }
    .fecha__dia { height: 30px; border: 0; border-radius: 8px; background: none; font: inherit; font-size: 12px; color: #24354e; cursor: pointer; }
    .fecha__dia:hover { background: #f6faff; }
    .fecha__dia--fuera { color: #97a0b0; }
    .fecha__dia--hoy { box-shadow: inset 0 0 0 1px #226cb6; }
    .fecha__dia--elegido, .fecha__dia--elegido:hover { background: #226cb6; color: #fff; }
    .fecha__pie { display: flex; justify-content: space-between; margin-top: 8px; padding-top: 8px; border-top: 1px solid #dee1e4; }
    .fecha__accion { background: none; border: 0; color: #226cb6; font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; }
  `
})
export class CampoFechaComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private static n = 0;

  readonly etiqueta = input('Fecha');
  readonly testid = input('');
  /** Fecha ISO `AAAA-MM-DD` o `''`. */
  readonly value = model('');

  readonly diasSemana = DIAS;
  readonly inputId = signal(`campo-fecha-${++CampoFechaComponent.n}`);
  readonly abierto = signal(false);
  readonly texto = signal('');
  readonly invalida = signal(false);
  private readonly mes = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  readonly tituloMes = computed(() => `${MESES[this.mes().getMonth()]} ${this.mes().getFullYear()}`);
  readonly hoyIso = () => aIso(new Date());

  readonly dias = computed<Dia[]>(() => {
    const base = this.mes();
    const inicio = new Date(base.getFullYear(), base.getMonth(), 1 - ((base.getDay() + 6) % 7)); // semana desde lunes
    const hoy = this.hoyIso();
    const elegido = this.value();
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
      const iso = aIso(d);
      return { iso, numero: d.getDate(), delMes: d.getMonth() === base.getMonth(), hoy: iso === hoy, elegido: iso === elegido };
    });
  });

  constructor() {
    // El texto sigue al valor cuando éste cambia desde fuera (p. ej. Limpiar filtros).
    effect(() => {
      const v = this.value();
      this.texto.set(v);
      this.invalida.set(false);
      const d = fechaDeIso(v);
      if (d) this.mes.set(new Date(d.getFullYear(), d.getMonth(), 1));
    });
  }

  @HostListener('document:click', ['$event'])
  cerrarAlClicFuera(e: Event): void {
    if (this.abierto() && !this.host.nativeElement.contains(e.target as Node)) this.abierto.set(false);
  }

  @HostListener('keydown.escape', ['$event'])
  cerrarConEscape(e: Event): void {
    if (this.abierto()) {
      e.stopPropagation();
      this.abierto.set(false);
    }
  }

  alternar(): void {
    this.abierto.update((v) => !v);
  }

  mover(delta: number): void {
    const m = this.mes();
    this.mes.set(new Date(m.getFullYear(), m.getMonth() + delta, 1));
  }

  elegir(iso: string): void {
    this.value.set(iso);
    this.texto.set(iso);
    this.invalida.set(false);
    this.abierto.set(false);
  }

  escribir(e: Event): void {
    const t = (e.target as HTMLInputElement).value;
    this.texto.set(t);
    if (t === '') {
      this.value.set('');
      this.invalida.set(false);
    } else if (fechaDeIso(t)) {
      this.value.set(t);
      this.invalida.set(false);
    }
  }

  /** Al salir del campo, un texto que no es fecha válida se marca y se descarta. */
  confirmar(e: Event): void {
    const t = this.texto();
    if (t !== '' && !fechaDeIso(t)) {
      this.invalida.set(true);
      this.texto.set(this.value());
      (e.target as HTMLInputElement).value = this.value(); // el [value] no se reaplica si el signal vuelve al valor previo
    }
  }
}
