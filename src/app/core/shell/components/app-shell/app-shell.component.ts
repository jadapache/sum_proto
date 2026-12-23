import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  OnInit
} from '@angular/core';
import { Location } from '@angular/common';
import { RolDemoService } from '@sahi/common';
import { ActivatedRoute } from '@angular/router';
import { getForm, tieneFormulario, FormDefinition } from '../../form-registry';
import { MENU_MODULES, MODULOS_VISIBLES } from '../../menu-data';
import { MenuModule, MenuItem, menuVisible } from '../../models/menu.model';
import { InicioViewComponent } from '../inicio-view.component';
import { FormHostComponent } from '../form-host/form-host.component';
import { MenuUsuarioComponent } from '../menu-usuario/menu-usuario.component';
import { MenuNodeComponent } from '../menu-node/menu-node.component';
import { getSlugForForm, resolveFormBySlugs } from '../../services/slug-router';
import { AtajosService } from '../../../atajos/atajos.service';
import { CatalogoAtajosComponent } from '../../../atajos/catalogo-atajos.component';

export interface SearchResultItem {
  id: string;
  name: string;
  moduleCode: string;
  moduleName: string;
  icon?: string;
  /** Sin pantalla en el prototipo: se muestra inhabilitada. */
  deshabilitado?: boolean;
}

/**
 * Solo se muestran los módulos avanzados del prototipo (Suministros y Administración de Personal). En Personal se
 * ocultan además las opciones que aún no tienen pantalla, y los grupos que quedan vacíos.
 */
function menuDelPrototipo(modulos: MenuModule[]): MenuModule[] {
  const conPantalla = (items: MenuItem[]): MenuItem[] =>
    items.flatMap((i) => {
      if (!i.children?.length) return tieneFormulario(i.id) ? [i] : [];
      const hijos = conPantalla(i.children);
      return hijos.length ? [{ ...i, children: hijos }] : [];
    });
  return modulos
    .filter((m) => MODULOS_VISIBLES.includes(m.code))
    .map((m) => (m.code === 'adp' ? { ...m, items: conPantalla(m.items) } : m));
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [FormHostComponent, InicioViewComponent, MenuNodeComponent, MenuUsuarioComponent, CatalogoAtajosComponent],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css'
})
export class AppShellComponent implements OnInit {
  private readonly location = inject(Location);
  private readonly route = inject(ActivatedRoute);
  readonly atajos = inject(AtajosService);

  readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  /** Menú con el atajo de cada opción (los atajos se declaran en los registros de cada módulo). */
  readonly allModules: MenuModule[] = this.atajos.decorarMenu(menuDelPrototipo(MENU_MODULES));
  private readonly rolDemo = inject(RolDemoService);
  readonly selectedModuleCode = signal<string>('sum');
  readonly sidebarCollapsed = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly isSearchOpen = signal<boolean>(false);
  readonly activeForm = signal<FormDefinition | null>(null);

  readonly currentModule = computed<MenuModule>(() => {
    const code = this.selectedModuleCode();
    return this.allModules.find((m: MenuModule) => m.code === code) ?? this.allModules[0];
  });

  readonly filteredItems = computed<MenuItem[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const items = menuVisible(this.currentModule()?.items ?? []);
    if (!q) return items;
    return this.filterTree(items, q);
  });

  readonly searchResults = computed<SearchResultItem[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return [];
    return this.findMatchingMenuItems(q);
  });

  constructor() {
    // El selector de rol de la demo lista solo los roles del módulo que se está viendo.
    effect(() => this.rolDemo.fijarModulo(this.selectedModuleCode()));
    this.atajos.conectar({
      abrirPantalla: (id, titulo) => this.openFormById(id, titulo),
      enfocarBusqueda: () => {
        const input = this.searchInputRef()?.nativeElement;
        input?.focus();
        input?.select();
      }
    });
    effect(() => {
      const form = this.activeForm();
      this.atajos.contexto.set({
        modulo: this.selectedModuleCode(),
        moduloNombre: this.currentModule().name,
        pantalla: form?.id ?? null,
        pantallaTitulo: form?.title ?? ''
      });
    });
  }

  ngOnInit(): void {
    this.handleRouteDeepLink();
  }

  private handleRouteDeepLink(): void {
    const params = this.route.snapshot.params;
    const groupSlug = params['groupSlug'];
    const formSlug = params['formSlug'];

    if (!groupSlug || !formSlug) return;

    const match = resolveFormBySlugs(groupSlug, formSlug, params['moduleCode']);
    if (!match) return;

    this.selectedModuleCode.set(match.moduleCode);
    this.activeForm.set(match.formDef);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update(v => !v);
  }

  selectModule(code: string): void {
    this.selectedModuleCode.set(code);
    this.searchQuery.set('');
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
    this.isSearchOpen.set(Boolean(input.value.trim()));
  }

  onSearchFocus(): void {
    if (this.searchQuery().trim()) {
      this.isSearchOpen.set(true);
    }
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.isSearchOpen.set(false);
    const input = this.searchInputRef()?.nativeElement;
    if (input) {
      input.value = '';
      input.focus();
    }
  }

  closeSearchDropdown(): void {
    this.isSearchOpen.set(false);
  }

  selectSearchResult(item: SearchResultItem): void {
    if (item.deshabilitado) return;
    this.selectedModuleCode.set(item.moduleCode);
    this.clearSearch();
    this.openFormById(item.id, item.name);
  }

  openMenuItem(item: MenuItem): void {
    this.openFormById(item.id, item.name);
  }

  openFormById(id: string, defaultTitle: string): void {
    const formDef = getForm(id);
    if (!formDef) return; // opción sin pantalla: no hay ventana genérica
    this.activeForm.set(formDef);
    const slugs = getSlugForForm(formDef.id, formDef.title, this.selectedModuleCode());
    if (slugs) {
      // /{módulo}/{grupo}/{pantalla}: el módulo seleccionado ordena la ruta, como en appqas
      this.location.replaceState(`${slugs.moduleCode}/${slugs.groupSlug}/${slugs.formSlug}`);
    }
  }

  private findMatchingMenuItems(query: string): SearchResultItem[] {
    const results: SearchResultItem[] = [];
    const limit = 20;

    for (const mod of this.allModules) {
      this.collectModuleMatches(menuVisible(mod.items), mod.code, mod.name, query, results, limit);
      if (results.length >= limit) break;
    }
    return results;
  }

  private collectModuleMatches(
    items: MenuItem[],
    moduleCode: string,
    moduleName: string,
    query: string,
    results: SearchResultItem[],
    limit: number
  ): void {
    for (const item of items) {
      if (results.length >= limit) return;
      const isLeaf = !item.children || item.children.length === 0;
      if (isLeaf && item.name.toLowerCase().includes(query)) {
        results.push({
          id: item.id,
          name: item.name,
          moduleCode,
          moduleName,
          icon: item.icon,
          deshabilitado: !tieneFormulario(item.id)
        });
      }
      if (item.children && item.children.length > 0) {
        this.collectModuleMatches(item.children, moduleCode, moduleName, query, results, limit);
      }
    }
  }

  private filterTree(nodes: MenuItem[], query: string): MenuItem[] {
    const result: MenuItem[] = [];
    for (const node of nodes) {
      const matchSelf = node.name.toLowerCase().includes(query);
      const filteredChildren = node.children ? this.filterTree(node.children, query) : [];
      if (matchSelf || filteredChildren.length > 0) {
        result.push({
          ...node,
          children: filteredChildren.length > 0 ? filteredChildren : node.children
        });
      }
    }
    return result;
  }
}
