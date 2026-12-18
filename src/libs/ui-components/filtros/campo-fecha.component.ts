import { ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, effect, inject, input, model, signal } from '@angular/core';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];

const pad = (n: number) => String(n).padStart(2, '0');
const aIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** `AAAA-MM-DD` válida como fecha real (rechaza 2026-02-31), o null. */
export function fechaDeIso(texto: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return aIso(d) === texto ? d : null;
}

type Vista = 'dias' | 'meses' | 'anios';
interface Celda { clave: string; etiqueta: string; fuera: boolean; hoy: boolean; elegido: boolean; }

/**
 * Campo de fecha propio (WI-014), réplica del `sahi-date` de appqas: texto `aaaa-mm-dd` con chevron, y calendario
 * con tres vistas (días → meses → años al pulsar el título), semana desde domingo, «Hoy» que elige el día actual
 * y navegación por mes, año o década. El valor es una cadena ISO (`''` si está vacío).
 */
@Component({
  selector: 'app-campo-fecha',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fecha">
      <label class="fecha__label" [attr.for]="inputId()">{{ etiqueta() }}@if (requerido()) { <span class="fecha__req" aria-hidden="true"> *</span> }</label>
      <div class="fecha__campo">
        <input type="text" class="fecha__input" [id]="inputId()" [attr.data-testid]="testid() || null"
          placeholder="aaaa-mm-dd" maxlength="10" autocomplete="off" inputmode="numeric"
          [class.fecha__input--error]="invalida()" [attr.aria-invalid]="invalida()"
          [value]="texto()" (input)="escribir($event)" (blur)="confirmar($event)" (keydown.enter)="confirmar($event)" />
        @if (value()) {
          <button type="button" class="fecha__limpiar" aria-label="Limpiar fecha" data-testid="fecha-limpiar" (click)="elegir('')">
            <svg viewBox="0 0 20 20" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M5.3 5.3a1 1 0 011.4 0L10 8.6l3.3-3.3a1 1 0 111.4 1.4L11.4 10l3.3 3.3a1 1 0 01-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 01-1.4-1.4L8.6 10 5.3 6.7a1 1 0 010-1.4z"/></svg>
          </button>
        }
        <button type="button" class="fecha__toggle" aria-label="Abrir calendario" data-testid="fecha-toggle"
          [attr.aria-expanded]="abierto()" (click)="alternar()">
          <svg class="fecha__chevron" [class.fecha__chevron--arriba]="abierto()" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg>
        </button>

        @if (abierto()) {
          <div class="fecha__cal" role="dialog" aria-label="Calendario" data-testid="fecha-calendario">
            <div class="fecha__cab">
              @if (vista() === 'dias') {
                <button type="button" class="fecha__titulo" data-testid="fecha-titulo" (click)="vista.set('meses')">
                  <span class="fecha__titulo-mes">{{ nombreMes() }}</span><span class="fecha__titulo-anio">{{ anioMostrado() }}</span>
                </button>
              } @else if (vista() === 'meses') {
                <button type="button" class="fecha__titulo" data-testid="fecha-titulo" (click)="vista.set('anios')">
                  <span class="fecha__titulo-mes">{{ anioMostrado() }}</span>
                </button>
              } @else {
                <span class="fecha__titulo fecha__titulo--fijo" data-testid="fecha-titulo"><span class="fecha__titulo-mes">{{ decenio() }}</span></span>
              }
              <div class="fecha__nav">
                <button type="button" class="fecha__nav-btn" aria-label="Anterior" data-testid="fecha-ant" (click)="mover(-1)">‹</button>
                <button type="button" class="fecha__hoy" data-testid="fecha-hoy" (click)="elegir(hoyIso())">Hoy</button>
                <button type="button" class="fecha__nav-btn" aria-label="Siguiente" data-testid="fecha-sig" (click)="mover(1)">›</button>
              </div>
            </div>

            @if (vista() === 'dias') {
              <div class="fecha__rejilla fecha__rejilla--dias">
                @for (d of diasSemana; track $index) { <span class="fecha__dow">{{ d }}</span> }
                @for (c of celdas(); track c.clave) {
                  <button type="button" class="fecha__celda fecha__celda--dia" data-testid="fecha-dia"
                    [class.fecha__celda--fuera]="c.fuera" [class.fecha__celda--hoy]="c.hoy" [class.fecha__celda--elegida]="c.elegido"
                    [attr.aria-label]="c.clave" [attr.aria-pressed]="c.elegido" (click)="elegir(c.clave)">{{ c.etiqueta }}</button>
                }
              </div>
            } @else {
              <div class="fecha__rejilla fecha__rejilla--3">
                @for (c of celdas(); track c.clave) {
                  <button type="button" class="fecha__celda fecha__celda--texto"
                    [attr.data-testid]="vista() === 'meses' ? 'fecha-mes' : 'fecha-anio'"
                    [class.fecha__celda--fuera]="c.fuera" [class.fecha__celda--hoy]="c.hoy" [class.fecha__celda--elegida]="c.elegido"
                    (click)="elegirCelda(c.clave)">{{ c.etiqueta }}</button>
                }
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; font-family: var(--font-family-primary, 'Poppins', sans-serif); min-width: 0; }
    .fecha { display: flex; flex-direction: column; gap: 4px; }
    .fecha__req { color: #dc2626; }
    .fecha__label { font-size: var(--fs-label, 14px); font-weight: var(--fw-label, 500); color: #24354e; }
    .fecha__campo { position: relative; }
    .fecha__input {
      width: 100%; height: 36px; box-sizing: border-box; padding: 0 56px 0 12px; font: inherit; font-size: 12px; color: #24354e;
      background: #fafafa; border: 1px solid #dee1e4; border-radius: 12px;
    }
    .fecha__input::placeholder { color: #878888; }
    .fecha__input:hover { border-color: #a8c8e4; }
    .fecha__input:focus { outline: 2px solid #226cb6; outline-offset: -1px; background: #fff; }
    .fecha__input--error { border-color: #b20000; }
    .fecha__toggle, .fecha__limpiar { position: absolute; top: 50%; transform: translateY(-50%); display: flex; padding: 2px; background: none; border: 0; color: #5e5e5e; cursor: pointer; border-radius: 6px; }
    .fecha__toggle { right: 10px; }
    .fecha__limpiar { right: 34px; padding: 4px; }
    .fecha__toggle:hover, .fecha__limpiar:hover { color: #226cb6; }
    .fecha__chevron { transition: transform 0.15s; }
    .fecha__chevron--arriba { transform: rotate(180deg); }

    .fecha__cal {
      position: absolute; z-index: 1400; top: calc(100% + 4px); left: 0; width: 298px; padding: 16px; box-sizing: border-box;
      background: #fff; border: 1px solid #dee1e4; border-radius: 16px; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12);
    }
    .fecha__cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
    .fecha__titulo { display: inline-flex; align-items: baseline; gap: 6px; padding: 2px 4px; background: none; border: 0; border-radius: 12px; font: inherit; color: #24354e; cursor: pointer; }
    .fecha__titulo:not(.fecha__titulo--fijo):hover { background: #f4f5f7; }
    .fecha__titulo--fijo { cursor: default; }
    .fecha__titulo-mes { font-size: 20px; font-weight: 600; }
    .fecha__titulo-anio { font-size: 14px; color: #5e5e5e; }
    .fecha__nav { display: flex; align-items: center; gap: 4px; }
    .fecha__nav-btn { width: 28px; height: 28px; border: 0; border-radius: 16px; background: none; color: #5e5e5e; font-size: 18px; line-height: 1; cursor: pointer; }
    .fecha__hoy { height: 28px; padding: 0 8px; border: 0; border-radius: 16px; background: none; color: #5e5e5e; font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
    .fecha__nav-btn:hover, .fecha__hoy:hover { background: #f4f5f7; }

    .fecha__rejilla { display: grid; justify-items: center; }
    .fecha__rejilla--dias { grid-template-columns: repeat(7, 36px); justify-content: space-between; row-gap: 2px; }
    .fecha__rejilla--3 { grid-template-columns: repeat(3, 1fr); row-gap: 8px; }
    .fecha__dow { width: 36px; height: 32px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600; color: #5e5e5e; }
    .fecha__celda { border: 0; background: none; font: inherit; color: #5e5e5e; cursor: pointer; }
    .fecha__celda--dia { width: 36px; height: 36px; border-radius: 16px; font-size: 16px; font-weight: 500; }
    .fecha__celda--texto { width: 84px; height: 36px; border-radius: 16px; font-size: 14px; }
    .fecha__celda:hover { background: #f4f5f7; }
    .fecha__celda--fuera { color: #97a0b0; }
    .fecha__celda--hoy { box-shadow: inset 0 0 0 1px #a8c8e4; }
    .fecha__celda--elegida, .fecha__celda--elegida:hover { background: #226cb6; color: #fff; font-weight: 600; }
  `
})
export class CampoFechaComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private static n = 0;

  readonly etiqueta = input('Fecha');
  readonly testid = input('');
  /** Muestra el asterisco rojo de campo obligatorio junto a la etiqueta. */
  readonly requerido = input(false);
  /** Fecha ISO `AAAA-MM-DD` o `''`. */
  readonly value = model('');

  readonly diasSemana = DIAS;
  readonly inputId = signal(`campo-fecha-${++CampoFechaComponent.n}`);
  readonly abierto = signal(false);
  readonly vista = signal<Vista>('dias');
  readonly texto = signal('');
  readonly invalida = signal(false);
  /** Mes mostrado (día 1). En la vista de años solo importa el año. */
  private readonly mes = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  readonly nombreMes = computed(() => MESES[this.mes().getMonth()]);
  readonly anioMostrado = computed(() => this.mes().getFullYear());
  private readonly inicioDecenio = computed(() => Math.floor(this.mes().getFullYear() / 10) * 10);
  readonly decenio = computed(() => `${this.inicioDecenio()} – ${this.inicioDecenio() + 9}`);
  readonly hoyIso = () => aIso(new Date());

  readonly celdas = computed<Celda[]>(() => {
    const base = this.mes();
    const v = this.value();
    const sel = fechaDeIso(v);
    const hoy = new Date();

    if (this.vista() === 'meses') {
      return MESES_CORTOS.map((m, i) => ({
        clave: String(i), etiqueta: m, fuera: false,
        hoy: hoy.getFullYear() === base.getFullYear() && hoy.getMonth() === i,
        elegido: !!sel && sel.getFullYear() === base.getFullYear() && sel.getMonth() === i
      }));
    }
    if (this.vista() === 'anios') {
      const ini = this.inicioDecenio() - 1; // incluye el año anterior y el siguiente a la década, atenuados
      return Array.from({ length: 12 }, (_, i) => {
        const a = ini + i;
        return { clave: String(a), etiqueta: String(a), fuera: i === 0 || i === 11, hoy: hoy.getFullYear() === a, elegido: !!sel && sel.getFullYear() === a };
      });
    }
    const inicio = new Date(base.getFullYear(), base.getMonth(), 1 - base.getDay()); // semana desde domingo
    const hoyIso = this.hoyIso();
    const diasMes = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const filas = Math.ceil((base.getDay() + diasMes) / 7); // 5 o 6 semanas, como appqas
    return Array.from({ length: filas * 7 }, (_, i) => {
      const d = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
      const iso = aIso(d);
      return { clave: iso, etiqueta: String(d.getDate()), fuera: d.getMonth() !== base.getMonth(), hoy: iso === hoyIso, elegido: iso === v };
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
    if (!this.abierto()) this.vista.set('dias');
    this.abierto.update((v) => !v);
  }

  /** Flechas: mes en la vista de días, año en la de meses y década en la de años. */
  mover(delta: number): void {
    const m = this.mes();
    const paso = this.vista() === 'dias' ? 1 : this.vista() === 'meses' ? 12 : 120;
    this.mes.set(new Date(m.getFullYear(), m.getMonth() + delta * paso, 1));
  }

  elegirCelda(clave: string): void {
    const m = this.mes();
    if (this.vista() === 'meses') {
      this.mes.set(new Date(m.getFullYear(), Number(clave), 1));
      this.vista.set('dias');
    } else {
      this.mes.set(new Date(Number(clave), m.getMonth(), 1));
      this.vista.set('meses');
    }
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
