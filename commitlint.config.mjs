// El scope es opcional y solo puede ser el identificador de una task o review
// (ej. wi-001, review-003). Capas/módulos (frontend, backend, shell...) no son scopes.
const SCOPE_PATTERN = /^(wi|review)-\d+$/;

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'scope-task-or-review': (parsed) => {
          const { scope } = parsed;
          if (!scope) return [true];
          const valid = scope.split(',').every((s) => SCOPE_PATTERN.test(s.trim()));
          return [
            valid,
            `scope must be a task or review id like "wi-001" or "review-003" (got "${scope}"); omit the scope otherwise`,
          ];
        },
      },
    },
  ],
  rules: {
    'scope-task-or-review': [2, 'always'],
  },
};
