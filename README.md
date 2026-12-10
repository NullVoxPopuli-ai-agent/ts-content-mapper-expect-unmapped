# Content mappers: an unmapped unused local satisfies an Expect directive

A minimal reproduction for TypeScript 7 content mappers.

An Expect diagnostic directive is not reported as unused when the only
diagnostic in its virtual range is TS6133 on unmapped code. TypeScript does not
report that TS6133, so the user sees no error and no unused directive.

Tested on `typescript@7.2.0-dev.20261210.1` and `typescript@7.1.1-rc`.

## Setup

`foo-mapper/server.js` is a content mapper for `.foo` files, about 60 lines.

A `.foo` file has an optional first line `// expect-error`, then one line with a
word. For the word `ok`, the virtual file is:

```ts
export {};
{
const synthesized = 1;
"ok";
}
```

- Only `ok` has a span mapping. `const synthesized = 1;` is unmapped.
- `// expect-error` becomes one Expect diagnostic directive. Its virtual range is
  the block, from `{` to `}`.
- No code in the block has a type error.

The two source files:

- `src/with-directive.foo` has the `// expect-error` line.
- `src/without-directive.foo` does not.

## Run

```sh
npm install
```

With `noUnusedLocals: true`:

```sh
npm run check
```

```
(no output, exit code 0)
```

With `noUnusedLocals: false`:

```sh
npm run check:off
```

```
src/with-directive.foo(1,1): error foo9000: Unused expect-error.
```

## Expected

`npm run check` reports the unused directive, the same as `npm run check:off`:

```
src/with-directive.foo(1,1): error foo9000: Unused expect-error.
```

`src/without-directive.foo` shows that TypeScript does not report TS6133 for the
unmapped `synthesized`. A diagnostic that TypeScript does not report must not
count as the use of an Expect directive.
