# ERP Mockup - Prototipo de Suministros

Prototipo web que permite la visualización de interfaces y flujo de proceso del **Módulo de Suministros** en el proceso de Requerimientos de Insumos Médicos. 

## Características

- **Shell principal (`AppShellComponent`)**: encabezado superior, barra lateral de módulos, menú jerárquico colapsable y área de trabajo única.
- **Navegación por menús y búsqueda global**: filtrado en tiempo real sobre las opciones del módulo activo y búsqueda global entre todos los módulos.
- **Enrutamiento por slugs (`slug-router.ts`)**: sincronización de la URL (`/:moduleSlug/:formSlug`) con la interfaz activa.
- **Renderizado dinámico**: carga directa de componentes mediante `NgComponentOutlet` a partir del registro central (`form-registry.ts`).

## Módulos

El prototipo admite navegación para cualquiera de los submenús de los módulos configurados en `menu-data.ts`, utilizando una vista genérica para las opciones sin interfaz específica y vistas mockeadas para los módulos implementados:

- **Admisiones (`adm-mod`)**: Gestión de citas, Alertas de admisiones, Atención del paciente.
- **Contratos (`con-mod`)**: Asociar productos a contratos, Condiciones de tarifa, Contratante.
- **Administración de Aplicación (`apl-mod`)**: División política internacional, Documentos y valores de pago, Numeración.

## Estructura principal

- `src/app/core/shell/components/app-shell/`: shell principal (encabezado, barra de módulos, menú lateral y área de trabajo).
- `src/app/core/shell/components/menu-node/`: renderizado recursivo de nodos del menú jerárquico.
- `src/app/core/shell/form-registry.ts`: registro central (`APP_FORMS`) que asocia identificadores de menú con sus componentes.
- `src/app/core/shell/menu-data.ts`: definición de módulos y árboles de navegación.
- `src/app/core/shell/services/slug-router.ts`: resolución y generación de slugs para rutas profundas.

## Comandos

```bash
# Servidor de desarrollo
npm start

# Compilación de producción
npm run build

# Pruebas unitarias
npm test -- --watch=false
```
