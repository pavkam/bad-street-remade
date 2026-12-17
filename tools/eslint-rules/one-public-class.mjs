/**
 * A file exports at most one class, and is named after it, so that what a component is made of shows
 * in its file names (`encounter-state.ts` holds `EncounterState`). Classes a file keeps to itself
 * do not count. A component's interfaces stand together in the `index.ts` of its folder.
 */
export default {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      second: '{{name}} is the second public class of this file; give it a file of its own',
    },
  },
  create(context) {
    let classes = 0;

    const count = (node) => {
      classes++;

      if (classes > 1) {
        context.report({ node, messageId: 'second', data: { name: node.id?.name ?? 'This' } });
      }
    };

    return {
      'ExportNamedDeclaration > ClassDeclaration': count,
      'ExportDefaultDeclaration > ClassDeclaration': count,
    };
  },
};
