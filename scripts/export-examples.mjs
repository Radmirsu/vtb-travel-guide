import fs from 'node:fs/promises';
import { makePdf } from '../vendor/pdf-generator.js';
import { buildMemo, memoKinds } from '../memo-model.js';
const font = await fs.readFile(new URL('../assets/guide-font.ttf', import.meta.url));
const root = process.argv[2] || './output/pdf/';
await fs.mkdir(root, { recursive: true });
for (const kind of memoKinds) {
  const page = { plan: 'prepare', exchange: 'exchange', airport: 'airport', problem: 'problem', departure: 'departure' }[kind];
  const state = { city: 'vladivostok', stage: 'airport', funds: ['yuan', 'card'], cardStatus: 'unchecked', activeCase: kind === 'problem' ? 'unknown' : undefined };
  const url = 'https://radmirsu.github.io/vtb-travel-guide/#' + page + '?city=vladivostok&lang=zh';
  const model = buildMemo(kind, state, url);
  await fs.writeFile(root.replace(/\/?$/, '/') + 'vtb-' + kind + '-vladivostok.pdf', await makePdf(model, font));
}
