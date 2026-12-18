import { ESLintUtils } from '@typescript-eslint/utils';
import tseslint from 'typescript-eslint';

const base = tseslint.plugin.rules['no-magic-numbers'];

/** Note lengths in milliseconds are part of the score. Only exempt calls that return an Instruction. */
function isWrittenMusic(node, services, checker) {
  const call = node.parent;

  if (call?.type !== 'CallExpression') {
    return false;
  }

  return (
    checker.typeToString(checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(call))) ===
    'Instruction'
  );
}

/** typescript-eslint's no-magic-numbers, which leaves written music alone. */
export default {
  ...base,
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    return base.create(
      Object.create(context, {
        report: {
          value: (problem) => {
            if (!isWrittenMusic(problem.node, services, checker)) {
              context.report(problem);
            }
          },
        },
      }),
    );
  },
};
