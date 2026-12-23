import { describe, expect, it } from 'vitest';
import { pdfSimulado } from './pdf-simulado';

describe('pdfSimulado', () => {
  it('genera un PDF con el texto sin tildes ni paréntesis sueltos', () => {
    const t = new TextDecoder().decode(pdfSimulado('Oficio de embargo', ['Colaborador: José (demo)']));
    expect(t.startsWith('%PDF-1.4')).toBe(true);
    expect(t).toContain('(Oficio de embargo) Tj');
    expect(t).toContain('Jose \\(demo\\)');
    expect(t.trimEnd().endsWith('%%EOF')).toBe(true);
  });
});
