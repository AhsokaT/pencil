# Install

```
npm i @ahsoka/pencil
```

or

```
pnpm add @ahsoka/pencil
```

# Usage

**ESM**

```js
import pencil from '@ahsoka/pencil';
```

**CJS**

```js
const { pencil } = require('@ahsoka/pencil');
```

**Example**

```js
console.log(pencil.magenta('Hello, world!'));
console.log(pencil.yellow.underline('Hello, world!'));
```

## Colour gradients

Pass a start and end colour to `pencil.gradient()`. Use Pencil's foreground colour names, `pink`, or a `#RGB` or `#RRGGBB` hex colour. Names are case-insensitive.

```js
const banner = pencil.gradient('magenta', 'pink').bold;

console.log(banner([
    '╭────────────╮',
    '│   PENCIL   │',
    '╰────────────╯',
].join('\n')));

console.log(pencil.underline.gradient('#6633ff', '#55edff')('Ready'));
```

The gradient runs left to right and uses the longest line as its full width, keeping colours aligned across a multiline banner. Gradients require a true-colour terminal and follow Pencil's existing `NO_COLOR` and `FORCE_COLOR` settings.

After building Pencil, run `node examples/gradients.mjs` from the repository root or `node gradients.mjs` from inside the `examples` folder to see all three examples. Add `magenta-pink`, `indigo-cyan`, or `orange-gold` to run one on its own.
