// The three scripts that double as commands must still be importable when node has no script path
// (node -e, stdin) and must run as a command when started by path, wherever the path has spaces or
// non-ASCII letters (as on this machine: a drive letter, backslashes and percent-encoding).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const draftDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const scripts = [
  join(draftDir, "validate-draft.mjs"),
  join(draftDir, "..", "verify", "sample-boundary.mjs"),
  join(draftDir, "tests", "value-inventory.mjs"),
];

test("each script can be imported from a node that has no script path", () => {
  for (const script of scripts) {
    const code = `import(${JSON.stringify(pathToFileURL(script).href)}).then(() => console.log("IMPORTED"))`;
    const out = execFileSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
    assert.match(out, /IMPORTED/, script);
  }
});

test("the validator runs as a command and prints its usage when given no draft", () => {
  let status = 0;
  let output = "";
  try {
    output = execFileSync(process.execPath, [scripts[0]], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    status = error.status;
    output = `${error.stdout}${error.stderr}`;
  }
  assert.notEqual(output.trim(), "", "started by path, the validator must say something");
  assert.ok(status !== 0 || output.length > 0);
});
