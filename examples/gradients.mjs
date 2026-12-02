import pencil from '@ahsoka/pencil';

const wordmark = [
    '████  █████ █   █  ████ █████ █    ',
    '█   █ █     ██  █ █       █   █    ',
    '████  ████  █ █ █ █       █   █    ',
    '█     █     █  ██ █       █   █    ',
    '█     █████ █   █  ████ █████ █████',
].join('\n');

const cardWidth = 38;
const statusCard = [
    '╭' + '─'.repeat(cardWidth) + '╮',
    ...[
        '  BUILD COMPLETE',
        '',
        '  Package   @ahsoka/pencil',
        '  Exports   ESM + CommonJS',
        '  Result    All checks passed',
    ].map((line) => '│' + line.padEnd(cardWidth) + '│'),
    '╰' + '─'.repeat(cardWidth) + '╯',
].join('\n');

const sunset = pencil.gradient('#ff512f', '#ffd452');
const examples = new Map([
    [
        'magenta-pink',
        'Magenta → pink\n' + pencil.gradient('magenta', 'pink').bold(wordmark),
    ],
    [
        'indigo-cyan',
        'Indigo → cyan\n' + pencil.gradient('#6633ff', '#55edff')(statusCard),
    ],
    [
        'orange-gold',
        'Orange → gold\n' + sunset('█'.repeat(40)) + '\n' + sunset.underline('Ready to start'),
    ],
]);

const name = process.argv[2];
const output = name === undefined
    ? [...examples.values()].join('\n\n')
    : examples.get(name);

if (output === undefined) {
    console.error('Choose one of ' + [...examples.keys()].join(', '));
    process.exitCode = 1;
} else {
    console.log(output);
}
