import { ESLintUtils } from '@typescript-eslint/utils';

/**
 * A move is a generator: a step that is called and not yielded does nothing (a pause that is skipped, a
 * sequence that never runs). This reports a statement that only calls something returning a ScriptSignal
 * or a generator, so leaving the `yield` or `yield*` out does not compile quietly.
 */
export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      signal:
        'This step returns a ScriptSignal; yield it, or the script does not pause or end here.',
      sequence: 'This call makes a sequence that never runs; use yield* to run it.',
    },
  },
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();

    const isScriptSignal = (type) => checker.typeToString(type) === 'ScriptSignal';
    const isGenerator = (type) => type.symbol?.name === 'Generator';

    return {
      ExpressionStatement(node) {
        const { expression } = node;

        if (expression.type !== 'CallExpression') {
          return;
        }

        const type = checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(expression));

        if (isScriptSignal(type)) {
          context.report({ node, messageId: 'signal' });
        } else if (isGenerator(type)) {
          context.report({ node, messageId: 'sequence' });
        }
      },
    };
  },
};
