'use strict';

/**
 * Leitor mínimo de protobuf (sem esquema). Suficiente para ler o
 * product.db do agente da Battle.net.
 */
function readVarint(buf, pos) {
  let result = 0n;
  let shift = 0n;
  while (pos < buf.length) {
    const b = buf[pos++];
    result |= BigInt(b & 0x7f) << shift;
    if ((b & 0x80) === 0) return { value: result, pos };
    shift += 7n;
    if (shift > 70n) throw new Error('varint inválido');
  }
  throw new Error('varint truncado');
}

/** Decodifica uma mensagem em uma lista de campos { field, wire, value }. */
function decode(buf) {
  const fields = [];
  let pos = 0;
  while (pos < buf.length) {
    const key = readVarint(buf, pos);
    pos = key.pos;
    const field = Number(key.value >> 3n);
    const wire = Number(key.value & 7n);
    if (field === 0) throw new Error('campo 0 inválido');
    if (wire === 0) {
      const v = readVarint(buf, pos);
      pos = v.pos;
      fields.push({ field, wire, value: v.value });
    } else if (wire === 1) {
      if (pos + 8 > buf.length) throw new Error('fixed64 truncado');
      fields.push({ field, wire, value: buf.subarray(pos, pos + 8) });
      pos += 8;
    } else if (wire === 2) {
      const len = readVarint(buf, pos);
      pos = len.pos;
      const end = pos + Number(len.value);
      if (end > buf.length) throw new Error('bytes truncados');
      fields.push({ field, wire, value: buf.subarray(pos, end) });
      pos = end;
    } else if (wire === 5) {
      if (pos + 4 > buf.length) throw new Error('fixed32 truncado');
      fields.push({ field, wire, value: buf.subarray(pos, pos + 4) });
      pos += 4;
    } else {
      throw new Error('wire type não suportado: ' + wire);
    }
  }
  return fields;
}

function str(fields, n) {
  const f = fields.find((x) => x.field === n && x.wire === 2);
  return f ? f.value.toString('utf8') : undefined;
}

function msg(fields, n) {
  const f = fields.find((x) => x.field === n && x.wire === 2);
  if (!f) return undefined;
  try { return decode(f.value); } catch { return undefined; }
}

function bool(fields, n) {
  const f = fields.find((x) => x.field === n && x.wire === 0);
  return f ? f.value !== 0n : undefined;
}

module.exports = { decode, str, msg, bool };
