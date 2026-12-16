import { build } from 'esbuild';
await build({
  entryPoints: ['scripts/pdf-generator.js'], bundle: true, minify: true,
  format: 'esm', platform: 'browser', outfile: 'vendor/pdf-generator.js',
  loader:{'.png':'dataurl'}, legalComments: 'eof',
});
