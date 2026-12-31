const fs = require("node:fs");
const path = require("node:path");

// Reverse lines as raw bytes. Only LF (0x0A) ends a line; every other byte,
// including CR, NUL, and the bytes of a UTF-8 BOM, stays inside its line.
// Working on the Buffer directly avoids any decoding, so no character can
// be normalised, repaired, or dropped.

function reversed(input) {
  if (input.length === 0) return input;

  // Start offset of every line. A trailing LF ends the last line and does
  // not begin another one, so no start is recorded after a final LF.
  // One pass over the LF bytes. A typed-array index needed a counting pass
  // first and measured slower at 1,000,000 lines, so starts collect in a
  // plain array in the same pass that finds them.
  const starts = [0];
  for (let at = input.indexOf(10); at !== -1; at = input.indexOf(10, at + 1)) {
    if (at + 1 < input.length) starts.push(at + 1);
  }

  // The answer is the input's size, plus one LF when the last line had
  // none of its own.
  const out = Buffer.allocUnsafe(
    input.length + (input[input.length - 1] === 10 ? 0 : 1),
  );
  let pos = 0;
  for (let i = starts.length - 1; i >= 0; i--) {
    const start = starts[i];
    // A line runs to the LF before the next line, or to the end of the
    // file (dropping a final LF) for the last line.
    let end;
    if (i + 1 < starts.length) end = starts[i + 1] - 1;
    else end = input[input.length - 1] === 10 ? input.length - 1 : input.length;
    if (end > start) input.copy(out, pos, start, end);
    pos += end - start;
    out[pos++] = 10;
  }
  return out;
}

const arg = process.argv[2];
if (arg) {
  process.stdout.write(reversed(fs.readFileSync(arg)));
} else {
  // The grader hands over /input and /output; its local process driver
  // names the same two directories through the environment instead.
  const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const names = fs
    .readdirSync(inDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  const name = names[0];
  const id = name.slice(0, -3);
  const answer = reversed(fs.readFileSync(path.join(inDir, name)));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, id + ".out"), answer);
}
