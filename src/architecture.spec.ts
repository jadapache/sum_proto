/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Límites de arquitectura del prototipo (forma de monorepo).
 * Recorre los `.ts` de producción de `src/` y falla si un import viola:
 *  1. Entre módulos: `modules/<a>` no importa `modules/<b>`.
 *  2. Shell: `src/app/**` solo importa la entrada pública `@sahi/<mod>`.
 *  3. Librerías: `libs/**` no importa `modules/**` ni `src/app/**`.
 *  4. Capas de `modules/sum`: domain → solo domain (sin Angular); data-access → domain;
 *     ui → domain; feature → todo lo anterior.
 * Los `*.spec.ts` no se evalúan: arman escenarios con varias capas.
 */

const SRC = join(process.cwd(), 'src');
const MODULOS = ['sum', 'adm', 'apl', 'contr', 'emb'] as const;
const LIBS: Record<string, string> = { common: 'libs/common', ui: 'libs/ui-components' };

/** Excepciones declaradas: `origen → destino` (rutas relativas a `src/`, sin `.ts`) y su motivo. */
const EXCEPCIONES: { desde: string; hacia: string; motivo: string }[] = [
  {
    desde: 'modules/adm/adm.registry',
    hacia: 'modules/contr',
    motivo: 'El registro de adm carga ProximoVencerComponent de contr; acoplamiento previo, no se reescribe.',
  },
  {
    desde: 'modules/sum/domain/models/requerimiento.model',
    hacia: 'modules/sum/data-access',
    motivo: 'Importa solo un tipo (AtencionPaciente) de la semilla; no se reescribe.',
  },
];

function archivos(dir: string, acc: string[] = []): string[] {
  for (const nombre of readdirSync(dir)) {
    const ruta = posix.join(dir.replace(/\\/g, '/'), nombre);
    if (statSync(ruta).isDirectory()) archivos(ruta, acc);
    else if (ruta.endsWith('.ts') && !ruta.endsWith('.spec.ts') && !ruta.endsWith('.d.ts')) acc.push(ruta);
  }
  return acc;
}

/** Especificadores de import/export-from/import() sin comentarios de línea completa. */
function imports(contenido: string): string[] {
  const sinComentarios = contenido.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const res: string[] = [];
  const re = /(?:from|import\()\s*(['"])([^'"]+)\1/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sinComentarios))) res.push(m[2]);
  return res;
}

/** Destino normalizado, relativo a `src/` y sin `.ts`, o el nombre del paquete si no es local. */
function destino(origen: string, spec: string): { local: boolean; ruta: string } {
  if (spec.startsWith('.')) {
    const ruta = posix.normalize(posix.join(posix.dirname(origen), spec)).replace(/\.ts$/, '');
    return { local: true, ruta };
  }
  const alias = /^@sahi\/([\w-]+)$/.exec(spec);
  if (alias) {
    const nombre = alias[1];
    if (LIBS[nombre]) return { local: true, ruta: LIBS[nombre] };
    if ((MODULOS as readonly string[]).includes(nombre)) return { local: true, ruta: `modules/${nombre}` };
  }
  return { local: false, ruta: spec };
}

const raiz = SRC.replace(/\\/g, '/');
const produccion = archivos(raiz).map((f) => ({
  ruta: f.slice(raiz.length + 1).replace(/\.ts$/, ''),
  contenido: readFileSync(f, 'utf8'),
}));

const moduloDe = (ruta: string) => /^modules\/([\w-]+)(\/|$)/.exec(ruta)?.[1];
const capaDe = (ruta: string) => /^modules\/sum\/(domain|data-access|ui|feature)(\/|$)/.exec(ruta)?.[1];
const esExcepcion = (desde: string, hacia: string) =>
  EXCEPCIONES.some((e) => desde === e.desde && (hacia === e.hacia || hacia.startsWith(e.hacia + '/')));

function violaciones(): string[] {
  const out: string[] = [];
  for (const { ruta, contenido } of produccion) {
    for (const spec of imports(contenido)) {
      const d = destino(ruta, spec);
      const origenModulo = moduloDe(ruta);
      const destinoModulo = d.local ? moduloDe(d.ruta) : undefined;
      const reportar = (regla: string) => {
        if (!esExcepcion(ruta, d.ruta)) out.push(`[${regla}] ${ruta} → ${spec}`);
      };

      // 1. Entre módulos
      if (origenModulo && destinoModulo && origenModulo !== destinoModulo) reportar('1 entre módulos');

      // 2. Shell: solo la entrada pública @sahi/<mod>
      if (ruta.startsWith('app/') && destinoModulo && !/^@sahi\/[\w-]+$/.test(spec)) reportar('2 shell solo usa @sahi/<mod>');

      // 3. Librerías
      if (ruta.startsWith('libs/') && d.local && (destinoModulo || d.ruta.startsWith('app/'))) reportar('3 libs no importa modules ni app');

      // 4. Capas de modules/sum
      const capa = capaDe(ruta);
      if (capa) {
        const capaDestino = d.local ? capaDe(d.ruta) : undefined;
        if (capa === 'domain' && spec.startsWith('@angular/')) reportar('4 domain sin Angular');
        if (capaDestino) {
          const prohibido: Record<string, string[]> = {
            domain: ['data-access', 'ui', 'feature'],
            'data-access': ['ui', 'feature'],
            ui: ['data-access', 'feature'],
            feature: [],
          };
          if (prohibido[capa].includes(capaDestino)) reportar(`4 capas (${capa} → ${capaDestino})`);
        }
      }
    }
  }
  return out;
}

describe('límites de arquitectura', () => {
  it('encuentra archivos de producción para evaluar', () => {
    expect(produccion.length).toBeGreaterThan(100);
  });

  it('no hay imports que violen las reglas de dependencia', () => {
    expect(violaciones()).toEqual([]);
  });

  it('cada excepción declarada sigue siendo necesaria', () => {
    for (const e of EXCEPCIONES) {
      const origen = produccion.find((p) => p.ruta === e.desde);
      expect(origen, `no existe ${e.desde}`).toBeDefined();
      const usa = imports(origen!.contenido).some((s) => {
        const d = destino(e.desde, s);
        return d.local && (d.ruta === e.hacia || d.ruta.startsWith(e.hacia + '/'));
      });
      expect(usa, `la excepción ${e.desde} → ${e.hacia} ya no se usa: elimínala`).toBe(true);
    }
  });
});
