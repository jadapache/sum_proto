import { ApplicationConfig, PLATFORM_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHotkeys } from '@tanstack/angular-hotkeys';
import { ATAJOS_DE_MODULOS } from './core/atajos/atajos.registry';
import { ATAJOS_PANTALLA } from './core/atajos/atajos.token';
import { DemoService } from './modules/sum-mod/services/demo.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHotkeys(),
    { provide: ATAJOS_PANTALLA, useValue: ATAJOS_DE_MODULOS },
    // WI-042: la primera vez que se abre en el navegador carga los casos de demo de los tableros.
    provideAppInitializer(() => {
      if (isPlatformBrowser(inject(PLATFORM_ID))) return inject(DemoService).cargarSiFalta();
      return undefined;
    }),
    provideClientHydration()
  ]
};
