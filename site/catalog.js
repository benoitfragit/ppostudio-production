"use strict";
// What the site knows about the packages: shared by the home and download pages, and by the tests.
const Catalog = (() => {
  const releases =
    "https://github.com/benoitfragit/ppostudio-production/releases";
  const fields = {
    product: ["runtime", "sdk"],
    os: ["windows", "linux"],
    arch: ["x64", "x86"],
    config: ["release", "debug"],
  };

  function catalog(data) {
    if (data?.schema !== 2 || !Array.isArray(data.packages))
      throw Error("Invalid catalog");
    const seen = new Set();
    return data.packages.map((p) => {
      if (
        !p ||
        Object.entries(fields).some(([key, ok]) => !ok.includes(p[key])) ||
        typeof p.version !== "string" ||
        !/^\d+\.\d+\.\d+$/.test(p.version) ||
        p.version !== data.packages[0].version ||
        p.file !==
          `ppostudio-${p.product}-${p.version}-${p.os}-${p.arch}-${p.config}` +
            (p.os === "windows" ? ".zip" : ".tar.gz") ||
        !Number.isSafeInteger(p.size) ||
        p.size <= 0 ||
        typeof p.sha256 !== "string" ||
        !/^[a-f0-9]{64}$/.test(p.sha256) ||
        seen.has(p.file)
      )
        throw Error("Invalid package");
      seen.add(p.file);
      return { ...p, href: `${releases}/download/v${p.version}/${p.file}` };
    });
  }

  // The system of the visitor. Empty for a phone, a Mac or a processor without a package.
  function platform(ua, hints) {
    if (/Android|iPhone|iPad|Mobile/i.test(ua)) return {};
    if (/Windows NT/i.test(ua)) {
      const wide = hints?.wow64 || hints?.bitness === "64";
      const arch =
        hints?.architecture !== "x86"
          ? ""
          : wide
            ? "x64"
            : hints.bitness === "32"
              ? "x86"
              : "";
      return { os: "windows", arch };
    }
    if (!/Linux/i.test(ua)) return {};
    if (hints?.architecture === "arm" || /aarch64|armv/i.test(ua)) return {};
    return {
      os: "linux",
      arch: /x86_64/.test(ua) ? "x64" : /i[3-6]86/.test(ua) ? "x86" : "",
    };
  }

  async function detect() {
    let hints;
    try {
      hints = await navigator.userAgentData?.getHighEntropyValues([
        "architecture",
        "bitness",
        "wow64",
      ]);
    } catch {}
    return platform(navigator.userAgent, hints);
  }

  function pick(packages, product, os, arch = "x64", config = "release") {
    return packages.find(
      (p) =>
        p.product === product &&
        p.os === os &&
        p.arch === (arch || "x64") &&
        p.config === config,
    );
  }

  async function load() {
    const r = await fetch("./releases.json", { cache: "no-cache" });
    if (!r.ok) throw Error("Catalog unavailable");
    return catalog(await r.json());
  }

  function size(bytes, lang) {
    const mb = bytes / 1e6;
    return (
      mb.toLocaleString(lang, { maximumFractionDigits: mb < 10 ? 1 : 0 }) +
      (lang === "fr" ? " Mo" : " MB")
    );
  }

  const names = { windows: "Windows", linux: "Linux" };
  return { releases, names, catalog, platform, detect, pick, load, size };
})();
if (typeof module !== "undefined") module.exports = Catalog;
