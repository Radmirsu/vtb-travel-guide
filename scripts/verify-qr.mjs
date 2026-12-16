import fs from 'node:fs';
import jsQR from 'jsqr';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';
const checks=JSON.parse(fs.readFileSync(process.argv[2]));
for(const c of checks){const p=PNG.sync.read(fs.readFileSync(c.path));const qr=jsQR(new Uint8ClampedArray(p.data),p.width,p.height);assert.ok(qr,'QR unreadable '+c.path);assert.equal(qr.data,c.url,'Wrong QR target '+c.path);}
console.log(checks.length+' rasterized QR targets match exactly');
