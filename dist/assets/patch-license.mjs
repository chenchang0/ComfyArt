import fs from 'node:fs';
const p = 'dist-esm-CkV_ZJMJ.js';
let s = fs.readFileSync(p, 'utf8');
const needle = 'getIsDevelopment(){let{protocol:e,hostname:t}=this.getOriginLocation();return t.endsWith(`.localhost`)?!1:e===`http:`||e===`https:`&&this.isLoopbackHost(t)||!1}';
if (!s.includes(needle)) { console.log('NEEDLE MISSING'); process.exit(1) }
s = s.replace(needle, 'getIsDevelopment(){return!0}');
fs.writeFileSync(p, s, 'utf8');
console.log('patched, size', s.length);
