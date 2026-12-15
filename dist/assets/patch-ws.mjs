import fs from 'node:fs';
let s = fs.readFileSync('comfy-CNzs1h9u.js', 'utf8');
const a = 'function u(){let e=new URL(`/ws`,location.href)';
const b = 'function u(){if(location.protocol!==`http:`&&location.protocol!==`https:`)return;let e=new URL(`/ws`,location.href)';
if (s.includes(b)) { console.log('already patched'); process.exit(0) }
if (!s.includes(a)) { console.log('NEEDLE MISSING'); process.exit(1) }
s = s.replace(a, b);
fs.writeFileSync('comfy-CNzs1h9u.js', s, 'utf8');
console.log('ws patch ok');
