import tseslint from 'typescript-eslint';

const base = tseslint.plugin.rules['no-magic-numbers'];

/** A number handed to the composer of a sound is a note's length or a setting beside its name: `composer.G4(48)`. */
function isWrittenMusic(node) {
  let { parent } = node;

  while (parent?.type === 'UnaryExpression') {
    ({ parent } = parent);
  }

  return (
    parent?.type === 'CallExpression' &&
    parent.callee.type === 'MemberExpression' &&
    parent.callee.object.type === 'Identifier' &&
    parent.callee.object.name === 'composer'
  );
}

/** typescript-eslint's no-magic-numbers, which leaves written music alone. */
export default {
  ...base,
  create(context) {
    return base.create(
      Object.create(context, {
        report: {
          value: (problem) => {
            if (!isWrittenMusic(problem.node)) {
              context.report(problem);
            }
          },
        },
      }),
    );
  },
};
