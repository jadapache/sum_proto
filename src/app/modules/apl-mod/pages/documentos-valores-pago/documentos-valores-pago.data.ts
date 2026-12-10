/** Documento de pago o categoría del árbol (datos de ejemplo del prototipo). */
export interface DocPagoNode {
  id: string;
  name: string;
  type: 'category' | 'document';
  codigo?: string;
  diasPendientes?: number;
  tipoDocumento?: string;
  tipoConsolidado?: string;
  requiereInfo?: {
    ciudad?: boolean;
    banco?: boolean;
    cliente?: boolean;
    consignacion?: boolean;
    fechaVencimiento?: boolean;
    tarjeta?: boolean;
    autorizacion?: boolean;
  };
  expanded?: boolean;
  children?: DocPagoNode[];
}

export const CATEGORIAS_INICIALES: DocPagoNode[] = [
  {
    id: 'cat-credito',
    name: 'Crédito',
    type: 'category',
    expanded: true,
    children: [
      {
        id: 'doc-002',
        name: 'CONSIGNACION (002)',
        type: 'document',
        codigo: '002',
        diasPendientes: 0,
        tipoDocumento: 'Crédito',
        tipoConsolidado: 'Ninguno',
        requiereInfo: {
          ciudad: false,
          banco: false,
          cliente: false,
          consignacion: false,
          fechaVencimiento: false,
          tarjeta: false,
          autorizacion: false
        }
      },
      {
        id: 'doc-015',
        name: 'Abonos de Clientes (015)',
        type: 'document',
        codigo: '015',
        diasPendientes: 0,
        tipoDocumento: 'Crédito',
        tipoConsolidado: 'Ninguno'
      },
      {
        id: 'doc-cdr',
        name: 'Cons Directa (CDR)',
        type: 'document',
        codigo: 'CDR',
        diasPendientes: 0,
        tipoDocumento: 'Crédito',
        tipoConsolidado: 'Ninguno'
      },
      {
        id: 'doc-chp',
        name: 'Cheque Postf (CHP)',
        type: 'document',
        codigo: 'CHP',
        diasPendientes: 0,
        tipoDocumento: 'Crédito',
        tipoConsolidado: 'Ninguno'
      },
      {
        id: 'doc-tcr',
        name: 'Tarjeta Crédito (TCR)',
        type: 'document',
        codigo: 'TCR',
        diasPendientes: 0,
        tipoDocumento: 'Crédito',
        tipoConsolidado: 'Ninguno'
      }
    ]
  },
  {
    id: 'cat-contado',
    name: 'Contado',
    type: 'category',
    expanded: false,
    children: [
      { id: 'doc-800', name: 'Personas Naturales (800)', type: 'document', codigo: '800', tipoDocumento: 'Contado' },
      { id: 'doc-801', name: 'Personas Jurídicas (801)', type: 'document', codigo: '801', tipoDocumento: 'Contado' },
      { id: 'doc-chq', name: 'Cheque UNO (CHQ)', type: 'document', codigo: 'CHQ', tipoDocumento: 'Contado' },
      { id: 'doc-doc', name: 'Doc. Blanco (DOC)', type: 'document', codigo: 'DOC', tipoDocumento: 'Contado' },
      { id: 'doc-efe', name: 'Efectivo (EFE)', type: 'document', codigo: 'EFE', tipoDocumento: 'Contado' }
    ]
  }
];
