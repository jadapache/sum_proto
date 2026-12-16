import { signal } from '@angular/core';
import { AtencionPaciente } from '../../data-access/data/seed.mock';
import { CatalogoService } from '../../data-access/services/catalogo.service';

/**
 * Búsqueda de la atención del paciente en «Crear solicitud»: campo con lupa y listado por cliente (nombre o documento).
 * Solo conoce el catálogo; el formulario recibe el número elegido por `alElegir`.
 */
export class BuscadorAtencion {
  readonly consulta = signal('');
  readonly noEncontrada = signal(false);
  readonly listadoAbierto = signal(false);
  readonly listado = signal<AtencionPaciente[]>([]);
  readonly elegida = signal('');
  readonly consultaModal = signal('');

  constructor(
    private readonly catalogo: CatalogoService,
    private readonly alElegir: (numeroAtencion: string) => void
  ) {}

  /** Lupa del campo «Paciente»: un Id de atención exacto la trae directo; si no, abre el listado por cliente. */
  buscar(): void {
    const q = this.consulta().trim();
    this.noEncontrada.set(false);
    if (!q) { this.alElegir(''); return; }
    const a = this.catalogo.atencion(q);
    if (a) { this.alElegir(a.numero); this.consulta.set(a.nombre); return; }
    const lista = this.catalogo.buscarAtenciones(q);
    this.noEncontrada.set(lista.length === 0);
    this.abrirListado(lista);
  }

  /** Abre siempre el buscador de pacientes, con lo escrito en el campo como filtro inicial. */
  abrir(): void {
    this.noEncontrada.set(false);
    this.consultaModal.set(this.consulta().trim());
    this.abrirListado(this.catalogo.buscarAtenciones(this.consultaModal()));
    this.listadoAbierto.set(true);
  }

  filtrar(q: string): void {
    this.consultaModal.set(q);
    this.listado.set(this.catalogo.buscarAtenciones(q.trim()));
  }

  seleccionar(): void {
    const numero = this.elegida();
    this.alElegir(numero);
    this.consulta.set(this.catalogo.atencion(numero)?.nombre ?? '');
    this.listadoAbierto.set(false);
  }

  reiniciar(): void {
    this.consulta.set('');
    this.noEncontrada.set(false);
  }

  private abrirListado(lista: AtencionPaciente[]): void {
    this.listado.set(lista);
    this.elegida.set('');
    this.listadoAbierto.set(lista.length > 0);
  }
}
