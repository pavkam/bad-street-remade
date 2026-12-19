import { ESLintUtils } from '@typescript-eslint/utils';
import ts from 'typescript';

/**
 * A module-level constant that only gives another value a second name (`const A = B.c.d`, also
 * exported) is an indirection: readers look up one more name for nothing. Use the value where it is
 * needed. The rule asks the type: it reports a bare reference (a name, or a chain of plain properties
 * of a name) whose type is a primitive (a number, a string, a boolean, or a union of literals of them).
 * A reference to an object or an array names a group, and what is read is still its own field
 * (`poses.WalkLongStride`), so it passes; so does anything that is not a bare reference (`A = B.c * 2`),
 * and a constant with a declared type (`A: Readonly<T> = B`) or a cast, which give the value a type.
 * An exception stands with its reason beside the line:
 * `// eslint-disable-next-line names/no-alias-constant -- why`.
 */
export default {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      alias:
        '{{name}} only gives the value {{target}} a second name; use {{target}} where it is needed. (A constant that names a group, an object or an array, may stay.)',
    },
  },
  create(context) {
    const services = ESLintUtils.getParserServices(context);
    const checker = services.program.getTypeChecker();
    const primitive = ts.TypeFlags.NumberLike | ts.TypeFlags.StringLike | ts.TypeFlags.BooleanLike;

    const isPrimitive = (type) =>
      type.isUnion() ? type.types.every(isPrimitive) : (type.flags & primitive) !== 0;

    const unwrap = (node) => (node.type === 'TSNonNullExpression' ? unwrap(node.expression) : node);

    /** The text of a bare reference (`B`, `B.c.d`), or undefined when the expression is anything else. */
    function reference(node) {
      const expression = unwrap(node);

      if (expression.type === 'Identifier') {
        return ['undefined', 'NaN', 'Infinity'].includes(expression.name)
          ? undefined
          : expression.name;
      }

      if (
        expression.type === 'MemberExpression' &&
        !expression.computed &&
        expression.property.type === 'Identifier'
      ) {
        const object = reference(expression.object);

        return object === undefined ? undefined : `${object}.${expression.property.name}`;
      }

      return undefined;
    }

    function check(declaration) {
      if (declaration.kind !== 'const') {
        return;
      }

      for (const { id, init } of declaration.declarations) {
        // A declared type gives the value another type: the constant is more than a name.
        const target =
          init && id.type === 'Identifier' && id.typeAnnotation === undefined
            ? reference(init)
            : undefined;

        if (
          target !== undefined &&
          isPrimitive(checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(init)))
        ) {
          context.report({ node: id, messageId: 'alias', data: { name: id.name, target } });
        }
      }
    }

    return {
      'Program > VariableDeclaration': check,
      'Program > ExportNamedDeclaration > VariableDeclaration': check,
    };
  },
};
