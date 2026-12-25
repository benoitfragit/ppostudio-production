const assert = require("node:assert/strict");
const { catalog, platform } = require("../site/downloads.js");
catalog(require("../site/releases.json"));
const entry = {
  product: "sdk",
  os: "linux",
  arch: "x64",
  version: "1.2.3",
  file: "sdk.tar.gz",
  sha256: "a".repeat(64),
};
const check = (...packages) => catalog({ schema: 1, packages });
assert.equal(
  check(entry)[0].href,
  "https://github.com/benoitfragit/ppostudio-production/releases/download/v1.2.3/sdk.tar.gz",
);
assert.throws(() => check(entry, entry));
for (const bad of [
  { version: "latest" },
  { file: "../sdk.zip" },
  { file: "https://bad.com/sdk.zip" },
  { file: "a.exe" },
  { sha256: "a" },
  { arch: "arm" },
  { os: "invalid" },
  { product: "invalid" },
])
  assert.throws(() => check({ ...entry, ...bad }));
assert.deepEqual(platform("Windows NT 10.0"), { os: "windows", arch: "" });
assert.equal(
  platform("Windows NT 10.0", {
    architecture: "x86",
    bitness: "32",
    wow64: true,
  }).arch,
  "x64",
);
assert.equal(platform("Linux x86_64").arch, "x64");
assert.deepEqual(platform("Linux Android 13"), {});
assert.equal(platform("Linux x86_64", { architecture: "arm" }).arch, "");
assert.deepEqual(check(), []);
assert.equal(
  check({ ...entry, href: "https://other.invalid" })[0].href,
  check(entry)[0].href,
);
assert.equal(
  platform("Windows NT 10.0", {
    architecture: "x86",
    bitness: "32",
    wow64: false,
  }).arch,
  "x86",
);
assert.deepEqual(platform("iPhone"), {});
assert.throws(() => catalog({ schema: 2, packages: [] }));
