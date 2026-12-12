'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'lua-test-'));
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

/** Codificador protobuf mínimo para montar um product.db de teste. */
function varint(n) {
  const out = [];
  let v = BigInt(n);
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v) b |= 0x80;
    out.push(b);
  } while (v);
  return Buffer.from(out);
}
function field(num, wire, payload) {
  const key = varint((num << 3) | wire);
  if (wire === 2) return Buffer.concat([key, varint(payload.length), payload]);
  if (wire === 0) return Buffer.concat([key, varint(payload)]);
  throw new Error('wire não suportado no teste');
}
const pbStr = (n, s) => field(n, 2, Buffer.from(s, 'utf8'));
const pbMsg = (n, ...parts) => field(n, 2, Buffer.concat(parts));
const pbBool = (n, b) => field(n, 0, b ? 1 : 0);

module.exports = { tmpdir, write, pbStr, pbMsg, pbBool };
