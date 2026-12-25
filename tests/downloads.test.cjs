const assert = require("node:assert/strict");
const { catalog, platform, pick, size } = require("../site/catalog.js");
assert.equal(require("../site/downloads.js").catalog, catalog);
catalog(require("../site/releases.json"));
const entry = {
  product: "sdk",
  os: "linux",
  arch: "x64",
  version: "1.2.3",
  config: "release",
  file: "ppostudio-sdk-1.2.3-linux-x64-release.tar.gz",
  size: 1000,
  sha256: "a".repeat(64),
};
const check = (...packages) => catalog({ schema: 2, packages });
assert.equal(
  check(entry)[0].href,
  "https://github.com/benoitfragit/ppostudio-production/releases/download/v1.2.3/ppostudio-sdk-1.2.3-linux-x64-release.tar.gz",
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
  { config: "profile" },
  { config: undefined },
  { size: 0 },
  { size: 1.5 },
  { size: "1000" },
  { size: undefined },
  // Accepted values that the name of the file contradicts.
  { product: "runtime" },
  { os: "windows" },
  { arch: "x86" },
  { config: "debug" },
  { version: "1.2.4" },
  { file: "ppostudio-sdk-1.2.3-linux-x64-release.zip" },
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
assert.deepEqual(platform("Linux x86_64", { architecture: "arm" }), {});
assert.deepEqual(platform("Linux aarch64"), {});
assert.deepEqual(platform("Macintosh"), {});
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
assert.throws(() => catalog({ schema: 1, packages: [] }));
assert.throws(() => check(null));

// The whole matrix of one release.
const all = [];
for (const product of ["runtime", "sdk"])
  for (const os of ["windows", "linux"])
    for (const arch of ["x64", "x86"])
      for (const config of ["release", "debug"])
        all.push({
          product,
          os,
          arch,
          config,
          version: "9.8.7",
          file: `ppostudio-${product}-9.8.7-${os}-${arch}-${config}${os === "windows" ? ".zip" : ".tar.gz"}`,
          size: 45300000 + all.length,
          sha256: "b".repeat(64),
        });
const packages = check(...all);
assert.equal(new Set(packages.map((p) => p.href)).size, 16);
assert.equal(
  pick(packages, "runtime", "windows", "").file,
  "ppostudio-runtime-9.8.7-windows-x64-release.zip",
);
assert.equal(
  pick(packages, "sdk", "linux", "x86", "debug").file,
  "ppostudio-sdk-9.8.7-linux-x86-debug.tar.gz",
);
assert.equal(pick(packages, "runtime", undefined), undefined);
assert.throws(() => check(...all, entry), "two versions");
assert.equal(size(45300000, "fr"), "45 Mo");
assert.equal(size(4530000, "en"), "4.5 MB");
console.log("Catalog, system detection and the 16 packages checked.");
