import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHotkeys } from '@tanstack/angular-hotkeys';
import { ATAJOS_DE_MODULOS } from './core/atajos/atajos.registry';
import { ATAJOS_PANTALLA } from './core/atajos/atajos.token';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHotkeys(),
    { provide: ATAJOS_PANTALLA, useValue: ATAJOS_DE_MODULOS },
    provideClientHydration()
  ]
};

