# Convenciones del repositorio

## Commits: Conventional Commits (obligatorio)

Formato: `<tipo>(<scope opcional>): <descripción>`

- Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- Descripción en imperativo, minúscula inicial, sin punto final, máx. 100 caracteres en el encabezado.
- Cambios incompatibles: `!` tras el tipo (`feat!: ...`) o pie `BREAKING CHANGE:`.
- Un commit = un cambio lógico.

### Scope (opcional, uso restringido)

- El scope se usa **solo cuando realmente amerita**; por defecto se omite.
- Un scope **no** es una capa, área técnica o módulo. Prohibido: `backend`, `frontend`, `shell`, `module`, `expediente`, `api`, `ui`, etc.
- Un scope válido es únicamente el identificador de la task o review a la que pertenece el cambio, en minúsculas (ej. `wi-001`, `review-003`).

Ejemplos:

```
feat: add drawer close button
fix: resolve expediente drawer overlap
docs(wi-001): add verification results
chore(review-003): apply review feedback
```

Incorrecto: `feat(frontend): ...`, `fix(expediente): ...`, `refactor(shell): ...`

### Enforcement

- `commitlint.config.mjs` extiende `@commitlint/config-conventional`.
- Hook husky `.husky/commit-msg` valida cada mensaje; un commit que no cumpla se rechaza.
- No usar `--no-verify` para saltarse la validación.
