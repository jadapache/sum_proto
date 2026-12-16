import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { datosDeFormulario } from '../../data-access/logica-con-servicios/solicitud-form';
import { DemoService } from '../../data-access/services/demo.service';
import { RequerimientoContextService } from '../../data-access/services/requerimiento-context.service';
import { RequerimientoService } from '../../data-access/services/requerimiento.service';
import { UsuarioService } from '../../data-access/services/usuario.service';
import { StockPanelComponent } from '../compartido/stock-panel/stock-panel.component';
import { CrearSolicitudComponent } from './crear-solicitud.component';

describe('CrearSolicitudComponent (TASK-008)', () => {
  let f: ComponentFixture<CrearSolicitudComponent>;
  let c: CrearSolicitudComponent;
  const q = (sel: string) => f.nativeElement.querySelector(sel) as HTMLElement | null;
  const click = (sel: string) => { (q(sel) as HTMLButtonElement).click(); f.detectChanges(); };

  async function nuevo() {
    TestBed.configureTestingModule({ imports: [CrearSolicitudComponent] });
    await TestBed.inject(DemoService).restablecer();
    f = TestBed.createComponent(CrearSolicitudComponent);
    c = f.componentInstance;
    f.detectChanges();
  }

  function llenar(productoId: number | null, cantidad: number) {
    if (productoId) c.elegirProducto(productoId);
    else c.set({ esNuevo: true, descripcionNuevo: 'Insumo nuevo X' });
    c.set({ cantidad, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO', justificacion: 'Necesidad del servicio' });
    f.detectChanges();
  }

  beforeEach(nuevo);

  const abrirSolicitante = () => { (q('[data-testid="solicitante-toggle"]') as HTMLElement).click(); f.detectChanges(); };
  const buscarAtencion = (texto: string) => {
    const inp = q('[data-testid="numero-atencion"]') as HTMLInputElement;
    inp.value = texto; inp.dispatchEvent(new Event('input'));
    (q('[data-testid="atencion-buscar"]') as HTMLElement).click(); f.detectChanges();
  };
  /** Busca por la lupa y, con un solo resultado, lo elige en el modal. */
  const elegirPaciente = (texto: string) => {
    buscarAtencion(texto);
    (q('[data-testid="atencion-fila"]') as HTMLElement).click(); f.detectChanges();
    (q('[data-testid="modal-seleccionar"]') as HTMLButtonElement).click(); f.detectChanges();
  };

  it('TEST-001: crear y enviar con stock suficiente → Pendiente, a la espera de firmas (WI-030) con REQ-ID y resultado de stock', async () => {
    llenar(1001, 10);
    await c.enviar();
    f.detectChanges();
    const msg = q('[data-testid="mensaje"]')!.textContent!;
    expect(msg).toMatch(/^\D*1\D/);
    expect(msg).toContain('Pendiente');
    // el formulario queda limpio, sin cards de resultado, y se abre el expediente de la solicitud
    expect(q('[data-testid="resultado-envio"]')).toBeNull();
    expect(q('app-stock-panel')).toBeNull();
    expect(c.form().lineas).toHaveLength(1);
    expect(c.form().lineas[0].productoId).toBeNull();
    expect(c.form().justificacion).toBe('');
    expect(TestBed.inject(RequerimientoContextService).expedienteAbiertoId()).toBe(c.resultado()!.requerimiento.id);
    expect(q('[data-testid="expediente-drawer"]')).toBeTruthy();
    expect(q('[data-testid="exp-estado"]')!.textContent).toContain('Pendiente');
    // RULE-027: el formulario quedó en el expediente
    const reqId = TestBed.inject(RequerimientoService).lista()[0].id;
    const exp = (await import('../../data-access/services/expediente.service')).ExpedienteService;
    expect(TestBed.inject(exp).documentosDe(reqId)[0].tipo).toBe('FORMULARIO_REQUERIMIENTO');
  });

  it('contacto del formato R-DCS 101-01: Jefe del Servicio de la ubicación y solicitante precargados; se guardan en la requisición', async () => {
    expect(q('[data-testid="solicitante-detalle"]')).toBeNull();
    // D-11: Cirugía tiene su propio Jefe del Servicio (sin celular ni mail) → falta información, en rojo.
    expect(q('[data-testid="resumen-jefe"]')!.textContent).toBe('Dr. Carlos Mejía');
    expect(q('[data-testid="resumen-solicitante"]')!.textContent).toBe('Julio Florez');
    expect(q('[data-testid="falta-informacion"]')!.textContent).toContain('Falta información por ingresar');
    abrirSolicitante();
    const v = (id: string) => (q(`[data-testid="${id}"]`) as HTMLInputElement).value;
    expect(v('contacto-jefe-nombre')).toBe('Dr. Carlos Mejía');
    expect(v('contacto-jefe-celular')).toBe('');
    expect(v('contacto-jefe-correo')).toBe('');
    const escribir = (id: string, valor: string) => { const i = q(`[data-testid="${id}"]`) as HTMLInputElement; i.value = valor; i.dispatchEvent(new Event('input')); f.detectChanges(); };
    escribir('contacto-jefe-celular', '3001234567');
    escribir('contacto-jefe-correo', 'cmejia@fcv.org');
    expect(q('[data-testid="falta-informacion"]')).toBeNull();
    expect(v('contacto-sol-nombre')).toBe('Julio Florez');
    expect(v('contacto-sol-correo')).toBe('julioflorez@fcv.org');
    expect(q('[data-testid="contacto-jefe-firma"]')).toBeNull(); // la firma del Jefe no se incluye por ahora
    const mail = q('[data-testid="contacto-sol-correo"]') as HTMLInputElement;
    mail.value = 'solicitante@fcv.org'; mail.dispatchEvent(new Event('input')); f.detectChanges();
    llenar(1001, 2);
    await c.enviar();
    const r = TestBed.inject(RequerimientoService).lista()[0];
    expect(r.contactos).toMatchObject({ jefeNombre: 'Dr. Carlos Mejía', solicitanteCorreo: 'solicitante@fcv.org' });
  });

  it('un correo de contacto con formato inválido no deja enviar', async () => {
    llenar(1001, 2);
    abrirSolicitante();
    const mail = q('[data-testid="contacto-sol-correo"]') as HTMLInputElement;
    mail.value = 'no-es-un-correo'; mail.dispatchEvent(new Event('input')); f.detectChanges();
    await c.enviar(); f.detectChanges();
    expect(q('[data-testid="mensaje"] .al--error')).not.toBeNull();
    expect(TestBed.inject(RequerimientoService).lista()).toHaveLength(0);
  });

  it('TEST-002: enviar sin justificación → error, marca el campo y no crea estado ENVIADO', async () => {
    llenar(1001, 10);
    c.set({ justificacion: '' });
    await c.enviar();
    f.detectChanges();
    expect(q('[data-testid="mensaje"] .al--error')).not.toBeNull();
    expect(q('[data-testid="justificacion"]')!.classList.contains('invalido')).toBe(true);
    expect(q('[data-testid="resultado-envio"]')).toBeNull();
    expect(TestBed.inject(RequerimientoService).lista()).toHaveLength(0);
  });

  it('TEST-004: sin existencia → PENDIENTE_APROBACION', async () => {
    llenar(1003, 2);
    await c.enviar();
    expect(c.resultado()!.requerimiento.etapa).toBe('PENDIENTE_APROBACION');
    expect(c.resultado()!.ruta).toBe('APROBACION');
  });

  it('TEST-005: stock parcial → PENDIENTE_APROBACION mostrando la existencia', async () => {
    llenar(1002, 100); // existencia 40
    await c.enviar();
    f.detectChanges();
    expect(c.resultado()!.requerimiento.etapa).toBe('PENDIENTE_APROBACION');
    expect(c.resultado()!.existencia).toBe(40);
  });

  it('WI-045: «Servicio / ubicación» queda fijo en la ubicación del usuario', () => {
    expect((q('[data-testid="ubicacion"]') as HTMLSelectElement).disabled).toBe(true);
    expect(c.form().ubicacionId).toBe(1);
  });

  it('WI-045: «No codificado» conserva el nombre al marcar y desmarcar; la fila no queda vacía', () => {
    c.elegirProducto(1001);
    const nombre = c.form().lineas[0].busqueda || 'Guantes de nitrilo talla M';
    const chk = () => q('[data-testid="chk-nuevo"]') as HTMLInputElement;
    f.detectChanges();
    chk().checked = true; chk().dispatchEvent(new Event('change')); f.detectChanges();
    expect(c.form().lineas[0].esNuevo).toBe(true);
    expect(c.form().lineas[0].descripcionNuevo).toBe('Guantes de nitrilo talla M');
    chk().checked = false; chk().dispatchEvent(new Event('change')); f.detectChanges();
    expect(c.form().lineas[0].esNuevo).toBe(false);
    expect(c.form().lineas[0].productoId).toBe(1001);
    expect(nombre).toBeTruthy();
  });

  it('grilla editable: cada insumo se llena en su fila, aparece una fila nueva y se envían todos en una sola solicitud', async () => {
    c.elegirProducto(1001);
    c.set({ cantidad: 10, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO', justificacion: 'Necesidad' });
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('[data-testid="linea"]').length).toBe(2); // la fila llena + una vacía
    c.activar(1);
    c.elegirProducto(1003);
    c.set({ cantidad: 2, modalidadConsumo: 'CONSTANTE', cantidadMensual: 4, especificaciones: ' Marca X ref. 12 ', formaFacturacion: 'VENTA_PACIENTE', nombrePaciente: ' Paciente Z ' });
    c.activar(2);
    c.set({ esNuevo: true, descripcionNuevo: 'Insumo nuevo X', cantidad: 4, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' });
    await c.enviar();
    f.detectChanges();
    const r = c.resultado()!.requerimiento;
    expect(r.items.map((i) => [i.productoId, i.cantidad, i.esNuevo])).toEqual([[1001, 10, false], [1003, 2, false], [null, 4, true]]);
    expect(r.items.map((i) => i.especificaciones)).toEqual([null, 'Marca X ref. 12', null]);
    expect(r.items.map((i) => [i.formaFacturacion, i.cantidadMensual, i.nombrePaciente])).toEqual([['CONSUMO', null, null], ['VENTA_PACIENTE', 4, 'Paciente Z'], ['CONSUMO', null, null]]);
    expect(f.nativeElement.querySelectorAll('[data-testid="fila-item"]').length).toBe(3);
    expect(c.resultado()!.existencias).toHaveLength(3);
  });

  it('D-10: card «Insumos solicitados» con buscador y lupa (sin lista desplegable al escribir ni botón «Agregar insumo»)', () => {
    expect(q('[data-testid="card-insumos"] h3')!.textContent).toBe('Insumos solicitados');
    expect(q('[data-testid="agregar-insumo"]')).toBeNull();
    const buscador = q('[data-testid="busqueda-insumo"]') as HTMLInputElement;
    expect(buscador.closest('label')!.textContent).toContain('Buscar por código o nombre');
    expect(buscador.closest('.paciente-caja')!.querySelector('[data-testid="abrir-buscador-insumos"]')).not.toBeNull();
    buscador.value = 'guantes'; buscador.dispatchEvent(new Event('input')); f.detectChanges();
    expect(q('[data-testid="resultados"]')).toBeNull();
    expect(q('[data-testid="buscar-insumos-modal"]')).toBeNull();
  });

  it('lo escrito en el cuadro llega al modal como filtro y el modal muestra la existencia de cada insumo', () => {
    const buscador = q('[data-testid="busqueda-insumo"]') as HTMLInputElement;
    buscador.value = 'guantes'; buscador.dispatchEvent(new Event('input')); f.detectChanges();
    (q('[data-testid="abrir-buscador-insumos"]') as HTMLButtonElement).click(); f.detectChanges();
    expect((q('[data-testid="bi-buscar"]') as HTMLInputElement).value).toBe('guantes');
    const fila = q('[data-testid="bi-fila"]')!;
    expect(fila.textContent).toContain('Guantes');
    expect(fila.textContent).toContain('500');
    expect(fila.textContent).toContain('120');
  });

  it('la lupa abre el modal «Buscar insumos»: filtra el catálogo y agrega los marcados a la grilla', () => {
    (q('[data-testid="abrir-buscador-insumos"]') as HTMLButtonElement).click(); f.detectChanges();
    expect(q('[data-testid="buscar-insumos-modal"]')).not.toBeNull();
    const buscar = q('[data-testid="bi-buscar"]') as HTMLInputElement;
    buscar.value = 'guantes'; buscar.dispatchEvent(new Event('input')); f.detectChanges();
    const filas = f.nativeElement.querySelectorAll('[data-testid="bi-fila"]');
    expect(filas.length).toBeGreaterThan(0);
    (filas[0].querySelector('[data-testid="bi-check"]') as HTMLInputElement).click(); f.detectChanges();
    expect(q('[data-testid="bi-total"]')!.textContent).toContain('1 insumo seleccionado');
    (q('[data-testid="bi-agregar"]') as HTMLButtonElement).click(); f.detectChanges();
    expect(q('[data-testid="buscar-insumos-modal"]')).toBeNull();
    expect(c.form().lineas[0].productoId).toBe(1001);
  });

  it('la columna de la grilla se llama como el formato: Nombre del producto requerido', () => {
    expect(q('[data-testid="grid-lineas"] thead')!.textContent).toContain('Nombre del producto requerido');
    expect(f.nativeElement.textContent).not.toContain('Insumo (catálogo de insumos médicos)');
  });

  it('el card lateral de existencias no aparece al elegir un insumo', () => {
    c.elegirProducto(1001);
    f.detectChanges();
    expect(q('app-stock-panel')).toBeNull();
    expect(f.nativeElement.textContent).not.toContain('Selecciona un insumo para ver');
  });

  it('no se repite un insumo codificado en otra fila y se puede quitar una fila', () => {
    c.elegirProducto(1001);
    c.activar(1);
    c.elegirProducto(1001);
    f.detectChanges();
    expect(q('[data-testid="mensaje"]')!.textContent).toContain('ya está en la lista');
    expect(c.form().lineas[1].productoId).toBeNull();
    c.elegirProducto(1003);
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('[data-testid="linea"]').length).toBe(3);
    click('[data-testid="quitar-linea"]');
    expect(f.nativeElement.querySelectorAll('[data-testid="linea"]').length).toBe(2);
  });

  it('las filas vacías no se envían y una fila a medias marca sus campos', async () => {
    c.elegirProducto(1001);
    c.set({ justificacion: 'x' }); // sin cantidad ni modalidad
    await c.enviar();
    f.detectChanges();
    expect(q('[data-testid="mensaje"] .al--error')).not.toBeNull();
    expect(q('[data-testid="cantidad"]')!.classList.contains('invalido')).toBe(true);
    c.set({ cantidad: 2, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' });
    await c.enviar();
    expect(c.resultado()!.requerimiento.items).toHaveLength(1);
  });

  it('insumo no codificado marca esNuevo y va a aprobación', async () => {
    llenar(null, 3);
    await c.enviar();
    expect(c.resultado()!.requerimiento.items[0].esNuevo).toBe(true);
    expect(c.resultado()!.ruta).toBe('APROBACION');
  });

  it('TEST-033: el buscador no ofrece medicamentos (RULE-024)', () => {
    c.set({ busqueda: 'paracetamol' });
    f.detectChanges();
    expect(c.resultadosBusqueda()).toHaveLength(0);
    c.set({ busqueda: 'guantes' });
    expect(c.resultadosBusqueda().map((r) => r.producto.id)).toEqual([1001]);
  });

  it('combobox de tipo de producto: Insumo, Medicamento, Activo Fijo-Bien Devolutivo y Reactivo filtran el buscador', () => {
    const opciones = [...f.nativeElement.querySelectorAll('[data-testid="tipo-producto"] option')].map((o) => (o as HTMLElement).textContent!.trim());
    expect(opciones).toEqual(['Insumo', 'Medicamento', 'Activo Fijo-Bien Devolutivo', 'Reactivo']);
    c.set({ busqueda: 'parace' });
    expect(c.resultadosBusqueda()).toHaveLength(0);
    const sel = q('[data-testid="tipo-producto"]') as HTMLSelectElement;
    sel.value = 'MEDICAMENTO';
    sel.dispatchEvent(new Event('change'));
    f.detectChanges();
    c.set({ busqueda: 'parace' });
    expect(c.resultadosBusqueda().map((r) => r.producto.codigo)).toEqual(['MED-0001']);
  });

  it('cambiar el tipo de producto descarta el producto ya elegido de otro tipo', () => {
    c.elegirProducto(1001);
    const sel = q('[data-testid="tipo-producto"]') as HTMLSelectElement;
    sel.value = 'REACTIVO';
    sel.dispatchEvent(new Event('change'));
    expect(c.form().lineas[0].productoId).toBeNull();
    expect(c.form().tipoProducto).toBe('REACTIVO');
  });

  it('el filtro del buscador admite comodín: Cat*7 lista los catéteres de 7 Fr', () => {
    c.set({ busqueda: 'Cat*7' });
    expect(c.resultadosBusqueda().map((r) => r.producto.id)).toEqual([1003, 1005, 1006, 1007, 1008, 1009]);
    c.set({ busqueda: 'gu*talla' });
    expect(c.resultadosBusqueda().map((r) => r.producto.id)).toEqual([1001]);
  });

  it('«Solicitud por» reemplaza a Observación y solo ofrece Baja y Nuevo', () => {
    const opciones = [...f.nativeElement.querySelectorAll('[data-testid="solicitud-por"] option')].map((o) => (o as HTMLElement).textContent!.trim());
    expect(opciones).toEqual(['Nuevo', 'Baja']);
    expect(f.nativeElement.textContent).not.toContain('Observación');
    const sel = q('[data-testid="solicitud-por"]') as HTMLSelectElement;
    sel.value = 'BAJA';
    sel.dispatchEvent(new Event('change'));
    expect(c.form().solicitudPor).toBe('BAJA');
  });

  it('la cantidad mensual solo se pide con modalidad Constante y es obligatoria', async () => {
    c.elegirProducto(1001);
    c.set({ cantidad: 5, modalidadConsumo: 'CONSTANTE', formaFacturacion: 'CONSUMO', justificacion: 'x' });
    f.detectChanges();
    expect(q('[data-testid="cantidad-mensual"]')).toBeTruthy();
    await c.enviar();
    f.detectChanges();
    expect(q('[data-testid="cantidad-mensual"]')!.classList.contains('invalido')).toBe(true);
    expect(TestBed.inject(RequerimientoService).lista()).toHaveLength(0);
    c.set({ modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO' });
    f.detectChanges();
    expect(q('[data-testid="cantidad-mensual"]')).toBeNull();
  });

  it('la grilla ya no trae Nombre del paciente (va en el campo Paciente) y sí Forma de facturación', () => {
    const cab = q('[data-testid="grid-lineas"] thead')!.textContent!;
    expect(cab).not.toContain('Nombre del paciente');
    expect(cab).toContain('Forma de facturación');
    expect(cab).not.toContain('Precio estimado');
    expect(cab).toContain('Producto para consumo constante');
    expect(cab).toContain('SÍ');
    expect(cab).toContain('Cant. mensual');
    expect(f.nativeElement.textContent).not.toContain('Solicitud por:');
    const forma = [...f.nativeElement.querySelectorAll('[data-testid^="facturacion-"]')].map((o) => (o as HTMLElement).getAttribute('aria-label'));
    expect(forma).toEqual(['Venta a paciente', 'Consumo']);
    expect(q('[data-testid="constante-si"]')).toBeTruthy();
    expect(q('[data-testid="constante-no"]')).toBeTruthy();
  });

  it('D-09: Prioridad ofrece Crítico, Alto, Medio y Bajo (por defecto Medio) y reemplaza a Impacto clínico', () => {
    const sel = q('[data-testid="prioridad"]') as HTMLSelectElement;
    expect([...sel.querySelectorAll('option')].map((o) => o.textContent!.trim())).toEqual(['Crítico', 'Alto', 'Medio', 'Bajo']);
    expect(sel.value).toBe('MEDIO');
    expect(c.form().prioridadId).toBe(9);
    sel.value = 'CRITICO'; sel.dispatchEvent(new Event('change')); f.detectChanges();
    expect(c.nivel()).toBe('CRITICO');
    expect(f.nativeElement.textContent).not.toContain('Impacto clínico');
    expect(q('[data-testid="impacto"]')).toBeNull();
  });

  it('la forma de facturación es obligatoria: sin elegirla no se envía', async () => {
    c.elegirProducto(1001);
    c.set({ cantidad: 2, modalidadConsumo: 'PUNTUAL', justificacion: 'x' });
    c.set({ formaFacturacion: '' });
    await c.enviar();
    f.detectChanges();
    expect(q('[data-testid="facturacion-CONSUMO"]')!.closest('td')!.classList.contains('celda-invalida')).toBe(true);
    expect(TestBed.inject(RequerimientoService).lista()).toHaveLength(0);
    c.set({ formaFacturacion: 'VENTA_PACIENTE' });
    await c.enviar();
    expect(c.resultado()!.requerimiento.items[0].formaFacturacion).toBe('VENTA_PACIENTE');
  });

  it('el campo Paciente siempre está visible y es opcional, aunque la justificación mencione «cirugía»; trae el paciente y lo copia a la grilla', async () => {
    expect(q('[data-testid="numero-atencion"]')).toBeTruthy();
    llenar(1001, 2);
    c.set({ justificacion: 'Material para CIRUGÍA programada' });
    f.detectChanges();
    expect(q('[data-testid="numero-atencion"]')!.classList.contains('invalido')).toBe(false);
    elegirPaciente('100234');
    expect((q('[data-testid="numero-atencion"]') as HTMLInputElement).value).toBe('María Fernanda Rojas Pardo');
    expect(q('[data-testid="datos-paciente"]')).toBeNull();
    await c.enviar();
    const r = c.resultado()!.requerimiento;
    expect(r.atencion?.nombre).toBe('María Fernanda Rojas Pardo');
    expect(r.items[0].nombrePaciente).toBe('María Fernanda Rojas Pardo');
  });

  it('atención por cliente: abre el listado, muestra el total y Seleccionar trae la atención', () => {
    buscarAtencion('rojas');
    expect(q('[data-testid="modal-atenciones"]')).toBeTruthy();
    expect(q('[data-testid="atenciones-total"]')!.textContent).toContain('2');
    (q('[data-testid="atencion-fila"]') as HTMLElement).click(); f.detectChanges();
    (q('[data-testid="modal-seleccionar"]') as HTMLButtonElement).click(); f.detectChanges();
    expect(q('[data-testid="modal-atenciones"]')).toBeNull();
    expect((q('[data-testid="numero-atencion"]') as HTMLInputElement).value).toBe('María Fernanda Rojas Pardo');
    expect(q('[data-testid="datos-paciente"]')).toBeNull();
  });

  it('atención inexistente: el modal avisa que no hay resultados y se puede filtrar de nuevo', () => {
    buscarAtencion('999999');
    expect(q('[data-testid="modal-atenciones"]')).toBeTruthy();
    expect(q('[data-testid="atenciones-vacio"]')).toBeTruthy();
    expect(q('[data-testid="datos-paciente"]')).toBeNull();
    const inp = q('[data-testid="modal-buscar"]') as HTMLInputElement;
    inp.value = 'rojas'; inp.dispatchEvent(new Event('input')); f.detectChanges();
    expect(f.nativeElement.querySelectorAll('[data-testid="atencion-fila"]').length).toBeGreaterThan(0);
  });

  it('Paciente sin «cirugía» en la justificación: es opcional y también se puede buscar', async () => {
    llenar(1001, 1);
    elegirPaciente('100234');
    expect((q('[data-testid="numero-atencion"]') as HTMLInputElement).value).toContain('María');
    await c.enviar();
    expect(c.resultado()!.requerimiento.atencion?.numero).toBe('100234');
  });

  it('Guardar crea el requerimiento y vuelve a la pestaña Consultar', async () => {
    TestBed.inject(RequerimientoContextService).pestanaRequerimientos.set('REQUERIMIENTO');
    llenar(1001, 2);
    await c.enviar();
    expect(TestBed.inject(RequerimientoContextService).pestanaRequerimientos()).toBe('CONSULTAR');
  });

  it('la justificación muestra su contador sobre 500', () => {
    c.set({ justificacion: 'Requerido para cirugía' });
    f.detectChanges();
    expect(q('[data-testid="contador-justificacion"]')!.textContent).toContain('/500');
  });

  it('solo el Servicio solicitante puede actuar (UI y servicio)', () => {
    TestBed.inject(UsuarioService).cambiar('gerencia');
    f.detectChanges();
    expect(q('[data-testid="aviso-rol"]')).toBeTruthy();
    expect(q('fieldset')!.hasAttribute('disabled')).toBe(true);
    llenar(1001, 1);
    expect(() => TestBed.inject(RequerimientoService).crear(datosDeFormulario(c.form(), { sedeId: 'HIC', impactoClinico: 'MEDIO', nombreAtencion: null }))).toThrowError(/Servicio solicitante/);
  });
});

describe('StockPanelComponent (TEST-034)', () => {
  it('muestra empty state de antecedentes si el producto no tiene compras', () => {
    TestBed.configureTestingModule({ imports: [StockPanelComponent] });
    const f = TestBed.createComponent(StockPanelComponent);
    f.componentRef.setInput('productoId', 1001);
    f.componentRef.setInput('sedeId', 'HIC');
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="antecedentes-vacio"]')).toBeTruthy();
    expect(el.textContent).toContain('CSH-ALM');
  });
});

describe('CrearSolicitudComponent: autoguardado (A22)', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [CrearSolicitudComponent] });
    await TestBed.inject(DemoService).restablecer();
  });

  function abrir() {
    const f = TestBed.createComponent(CrearSolicitudComponent);
    f.detectChanges();
    return f;
  }

  it('conserva el formulario al cambiar de opción y volver (sin crear un REQ)', () => {
    const f1 = abrir();
    f1.componentInstance.elegirProducto(1002);
    f1.componentInstance.set({ cantidad: 9, justificacion: 'Texto a medio escribir' });
    f1.destroy();

    const f2 = abrir();
    const form = f2.componentInstance.form();
    expect(form.lineas[0].productoId).toBe(1002);
    expect(form.lineas[0].cantidad).toBe(9);
    expect(form.justificacion).toBe('Texto a medio escribir');
    expect(TestBed.inject(RequerimientoService).lista()).toHaveLength(0);
  });

  it('un formulario sin tocar no deja borrador', () => {
    abrir().destroy();
    expect(TestBed.inject(RequerimientoContextService).borradorFormulario()).toBeNull();
  });

  it('tras enviar o cancelar se limpia el autoguardado', async () => {
    const f1 = abrir();
    const c = f1.componentInstance;
    c.elegirProducto(1001);
    c.set({ cantidad: 1, modalidadConsumo: 'PUNTUAL', formaFacturacion: 'CONSUMO', justificacion: 'x' });
    await c.enviar();
    expect(TestBed.inject(RequerimientoContextService).borradorFormulario()).toBeNull();
    f1.destroy();
    expect(abrir().componentInstance.form().lineas[0].cantidad).toBeNull();

    const f3 = abrir();
    f3.componentInstance.set({ cantidad: 4 });
    f3.componentInstance.cancelar();
    expect(TestBed.inject(RequerimientoContextService).borradorFormulario()).toBeNull();
  });

});
