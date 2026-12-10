// A content mapper for `.foo` files.
//
// A `.foo` file has an optional first line `// expect-error`, then one line
// with a word. The virtual file is:
//
//   export {};
//   {
//   const synthesized = 1;
//   "<word>";
//   }
//
// Only <word> has a span mapping. `const synthesized = 1;` is unmapped.
// `// expect-error` becomes one Expect diagnostic directive. Its virtual range
// is the block, from `{` to `}`.
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
} from 'vscode-jsonrpc/node';

const Verbatim = 0;
const AllFeatures = (1 << 20) - 1;
const Expect = 1;
const comment = '// expect-error';

const connection = createMessageConnection(
  new StreamMessageReader(process.stdin),
  new StreamMessageWriter(process.stdout),
);

connection.onRequest('initialize', () => ({
  protocolVersion: 1,
  positionEncoding: 'utf-16',
  diagnosticSource: 'foo',
}));
connection.onRequest('openProject', () => ({}));
connection.onRequest('closeProject', () => {});

connection.onRequest('transform', ({ content }) => {
  const hasDirective = content.startsWith(comment);
  const wordStart = hasDirective ? comment.length + 1 : 0;
  const word = content.slice(wordStart).trim();

  const head = 'export {};\n';
  const block = `{\nconst synthesized = 1;\n"${word}";\n}`;
  const text = `${head}${block}\n`;
  const virtualWordStart = text.indexOf(`"${word}"`) + 1;

  const result = {
    text,
    extension: '.ts',
    mappings: [[virtualWordStart, word.length, wordStart, word.length, Verbatim, AllFeatures]],
  };

  if (hasDirective) {
    result.diagnosticDirectives = {
      unusedExpectDirectiveDiagnostics: [{ code: 9000, messageText: 'Unused expect-error.' }],
      directives: [[0, comment.length, head.length, head.length + block.length, Expect]],
    };
  }

  return result;
});

connection.listen();
