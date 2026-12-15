// Fastest Nested JSON Flattener to Dotted CSV.
//
// Reads the single /input/<id>.in file (a JSON array of objects), flattens
// every nested plain object into dotted column names, and writes the CSV
// table to /output/<id>.out. Column names are sorted with JavaScript's
// default string order. A field is quoted only when it holds a comma, a
// double quote, a line feed or a carriage return; inner quotes are doubled.
// Every line, the header included, ends with one LF. An empty input array
// gives one LF; rows with no column give an empty header and empty lines.
//
// How it stays fast, measured on the practice example against variants:
// JSON.parse does all decoding. A first walk collects the column names
// into a null-prototype object (so __proto__ and constructor are ordinary
// columns), the names are sorted once and numbered, and a second walk
// drops each escaped cell straight into a sparse array at its column
// index. Joining that array writes every missing cell as empty for free,
// which beats keeping a cell map per row and looking every column up
// again, most of all on wide sparse tables. Output goes out in chunks.

import { readdirSync, readFileSync, openSync, writeSync, closeSync } from 'node:fs';

const NEEDS_QUOTES = /[",\n\r]/;

// Quote a field only when the CSV form requires it.
function esc(s) {
  return NEEDS_QUOTES.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

const seen = Object.create(null); // column name -> 1
const names = []; // every column name, first-seen order for now
const index = Object.create(null); // column name -> position in the header

// First walk: name every column. A nested plain object contributes only
// the fields it holds (an empty object names nothing); every other value
// (string, number, boolean, null, array) names its dotted column.
function collect(obj, prefix) {
  for (const key in obj) {
    const v = obj[key];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      collect(v, prefix + key + '.');
    } else {
      const name = prefix + key;
      if (seen[name] === undefined) {
        seen[name] = 1;
        names.push(name);
      }
    }
  }
}

// Second walk: place each cell, already in its final CSV text, at its
// column index. Null leaves the slot empty, exactly like a missing field.
// An array stays whole as its JSON.stringify text, never flattened.
function fill(obj, prefix, parts) {
  for (const key in obj) {
    const v = obj[key];
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) {
        parts[index[prefix + key]] = esc(JSON.stringify(v));
      } else {
        fill(v, prefix + key + '.', parts);
      }
    } else if (typeof v === 'string') {
      parts[index[prefix + key]] = esc(v);
    } else if (v !== null) {
      // Number or boolean: '' + v matches JSON.stringify for both
      // (1e+21, 1e-7, 0.000001, -2.5, true, false).
      parts[index[prefix + key]] = '' + v;
    }
  }
}

function main() {
  const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  // The input directory holds exactly one <id>.in file.
  let file = '';
  for (const entry of readdirSync(inDir)) {
    if (entry.endsWith('.in')) {
      file = entry;
      break;
    }
  }
  const rows = JSON.parse(readFileSync(inDir + '/' + file, 'utf8'));
  const fd = openSync(outDir + '/' + file.slice(0, -3) + '.out', 'w');

  if (rows.length === 0) {
    writeSync(fd, '\n');
    closeSync(fd);
    return;
  }

  for (let i = 0; i < rows.length; i++) collect(rows[i], '');
  names.sort(); // default order: UTF-16 code units, no comparator
  const width = names.length;
  for (let i = 0; i < width; i++) index[names[i]] = i;

  let chunk = '';
  for (let i = 0; i < width; i++) {
    if (i > 0) chunk += ',';
    chunk += esc(names[i]);
  }
  chunk += '\n';

  for (let r = 0; r < rows.length; r++) {
    const parts = new Array(width); // holes join as empty cells
    fill(rows[r], '', parts);
    chunk += parts.join(',') + '\n';
    if (chunk.length >= 65536) {
      writeSync(fd, chunk);
      chunk = '';
    }
  }
  if (chunk.length > 0) writeSync(fd, chunk);
  closeSync(fd);
}

main();
