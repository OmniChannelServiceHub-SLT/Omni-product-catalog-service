"use strict";

const fs = require("node:fs");
const path = require("node:path");

const reportRoot = path.join(__dirname, "2026-11-25-rerun");
const suites = ["TMF620-v4", "TMF637-v4", "TMF638-v4"];

for (const suite of suites) {
  const input = fs.readFileSync(path.join(reportRoot, suite, "jsonResults.json"));
  const key = input.indexOf(Buffer.from('"collection"'));
  if (key < 0) throw new Error(`${suite}: collection field not found`);
  let start = key;
  while (input[start] !== 123) start += 1;
  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let index = start; index < input.length; index += 1) {
    const byte = input[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (byte === 92) escaped = true;
      else if (byte === 34) inString = false;
      continue;
    }
    if (byte === 34) inString = true;
    else if (byte === 123) depth += 1;
    else if (byte === 125 && --depth === 0) {
      end = index + 1;
      break;
    }
  }
  if (end < 0) throw new Error(`${suite}: malformed collection JSON`);
  const target = path.join(__dirname, `temp2-${suite}.postman_collection.json`);
  fs.writeFileSync(target, input.subarray(start, end));
  console.log(`${suite}: extracted ${end - start} bytes`);
}
