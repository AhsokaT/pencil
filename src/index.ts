import { format } from 'node:util';

const ANSI_CODES = {
    reset: [0, 0],
    // Styles
    bold: [1, 22],
    dim: [2, 22],
    italic: [3, 23],
    underline: [4, 24],
    doubleUnderline: [21, 24],
    inverse: [7, 27],
    hidden: [8, 28],
    strikethrough: [9, 29],
    overline: [53, 55],

    // Foreground
    black: [30, 39],
    red: [31, 39],
    green: [32, 39],
    yellow: [33, 39],
    blue: [34, 39],
    magenta: [35, 39],
    cyan: [36, 39],
    white: [37, 39],
    gray: [90, 39],
    redBright: [91, 39],
    greenBright: [92, 39],
    yellowBright: [93, 39],
    blueBright: [94, 39],
    magentaBright: [95, 39],
    cyanBright: [96, 39],
    whiteBright: [97, 39],

    // Background
    bgBlack: [40, 49],
    bgRed: [41, 49],
    bgGreen: [42, 49],
    bgYellow: [43, 49],
    bgBlue: [44, 49],
    bgMagenta: [45, 49],
    bgCyan: [46, 49],
    bgWhite: [47, 49],
    bgGray: [100, 49],
    bgRedBright: [101, 49],
    bgGreenBright: [102, 49],
    bgYellowBright: [103, 49],
    bgBlueBright: [104, 49],
    bgMagentaBright: [105, 49],
    bgCyanBright: [106, 49],
    bgWhiteBright: [107, 49],
} as const;

type ANSI_CODES = (typeof ANSI_CODES)[keyof typeof ANSI_CODES];

type RGB = readonly [red: number, green: number, blue: number];
type Gradient = readonly [start: RGB, end: RGB];

type Pencil = {
    (...values: unknown[]): string;
    gradient(start: string, end: string): Pencil;
} & {
    readonly [K in keyof typeof ANSI_CODES]: Pencil;
};

const APPLIED = Symbol('Applied');
const GRADIENT = Symbol('Gradient');
const FOREGROUND_RESET = 39;
const ENABLED =
    !process.env.NO_COLOR &&
    (!!process.env.FORCE_COLOR || !!process.stdout.isTTY);

const NAMED_COLOURS = new Map([
    ['black', '#000000'],
    ['red', '#ff0000'],
    ['green', '#008000'],
    ['yellow', '#ffff00'],
    ['blue', '#0000ff'],
    ['magenta', '#ff00ff'],
    ['cyan', '#00ffff'],
    ['white', '#ffffff'],
    ['gray', '#808080'],
    ['redbright', '#ff5555'],
    ['greenbright', '#00ff00'],
    ['yellowbright', '#ffff55'],
    ['bluebright', '#5555ff'],
    ['magentabright', '#ff55ff'],
    ['cyanbright', '#55ffff'],
    ['whitebright', '#ffffff'],
    ['pink', '#ffc0cb'],
]);

const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
// Preserve existing CSI controls and OSC sequences within each line.
const ANSI_SEQUENCE = /(\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\x07\x1b]*(?:\x07|\x1b\\)))/g;

function parseColour(colour: string): RGB {
    const name = typeof colour === 'string' ? colour.trim().toLowerCase() : '';
    let hex = NAMED_COLOURS.get(name) ?? name;
    if (/^#[0-9a-f]{3}$/.test(hex)) {
        hex = hex.replace(/[0-9a-f]/g, (digit) => digit.repeat(2));
    }
    if (!/^#[0-9a-f]{6}$/.test(hex)) {
        throw new TypeError(
            'Gradient colours must be a Pencil foreground colour, pink, or a #RGB or #RRGGBB hex value.',
        );
    }

    return [
        Number.parseInt(hex.slice(1, 3), 16),
        Number.parseInt(hex.slice(3, 5), 16),
        Number.parseInt(hex.slice(5, 7), 16),
    ];
}

function renderGradient(text: string, [start, end]: Gradient) {
    let width = 0;
    const lines = text.split(/(\r\n|[\r\n])/).map((line, index) => {
        if (index % 2 !== 0) return line;

        let length = 0;
        const parts = line.split(ANSI_SEQUENCE).map((part, partIndex) => {
            if (partIndex % 2 !== 0) return part;

            const graphemes = Array.from(
                GRAPHEMES.segment(part),
                ({ segment }) => segment,
            );
            length += graphemes.length;
            return graphemes;
        });
        width = Math.max(width, length);
        return parts;
    });

    const colours = Array.from({ length: width }, (_, column) => {
        const progress = column / Math.max(1, width - 1);
        const channels = ([0, 1, 2] as const).map((channel) =>
            Math.round(start[channel] + (end[channel] - start[channel]) * progress),
        );
        return `\x1b[38;2;${channels.join(';')}m`;
    });

    let output = '';
    for (const line of lines) {
        if (typeof line === 'string') {
            output += line;
            continue;
        }

        let column = 0;
        for (const part of line) {
            if (typeof part === 'string') {
                output += part;
                continue;
            }
            for (const grapheme of part) {
                output += colours[column++] + grapheme;
            }
        }
        if (column > 0) output += `\x1b[${FOREGROUND_RESET}m`;
    }
    return output;
}

function render(
    codes: ANSI_CODES[],
    gradient: Gradient | undefined,
    ...values: unknown[]
) {
    let text = format(...values);

    if (!ENABLED) return text;
    if (gradient) text = renderGradient(text, gradient);
    if (codes.length === 0) return text;

    for (const [o, c] of codes) {
        const close = `\x1b[${c}m`;
        text = text.replaceAll(close, close + `\x1b[${o}m`);
    }

    const open = codes.map(([o]) => `\x1b[${o}m`).join('');
    const close = [...codes]
        .reverse()
        .map(([, c]) => `\x1b[${c}m`)
        .join('');

    return open + text + close;
}

const proto = Object.create(Function.prototype);

for (const name of Object.keys(ANSI_CODES) as (keyof typeof ANSI_CODES)[])
    Object.defineProperty(proto, name, {
        configurable: true,
        get() {
            const code = ANSI_CODES[name];
            const gradient = code[1] === FOREGROUND_RESET ? undefined : this[GRADIENT];
            return createPencil([...this[APPLIED], code], gradient);
        },
    });

Object.defineProperty(proto, 'gradient', {
    configurable: true,
    value(this: { [APPLIED]: ANSI_CODES[] }, start: string, end: string) {
        const codes = this[APPLIED].filter(([, close]) => close !== FOREGROUND_RESET);
        return createPencil(codes, [parseColour(start), parseColour(end)]);
    },
});

function createPencil(codes: ANSI_CODES[], gradient?: Gradient): Pencil {
    const fn = (...values: unknown[]) => render(codes, gradient, ...values);
    return Object.setPrototypeOf(
        Object.assign(fn, { [APPLIED]: codes, [GRADIENT]: gradient }),
        proto,
    );
}

export const pencil = createPencil([]);
export default pencil;
