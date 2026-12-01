import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: ':moduleCode/:groupSlug/:formSlug', renderMode: RenderMode.Client },
  { path: ':groupSlug/:formSlug', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Prerender }
];
