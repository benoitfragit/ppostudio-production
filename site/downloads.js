"use strict";

function catalog(data) {
  if (data?.schema !== 1 || !Array.isArray(data.packages))
    throw Error("Invalid catalog");
  const seen = new Set();
  return data.packages.map((p) => {
    const key = p.version + "/" + p.file;
    if (
      !["sdk", "runtime"].includes(p.product) ||
      !["windows", "linux"].includes(p.os) ||
      !["x64", "x86"].includes(p.arch) ||
      typeof p.version !== "string" ||
      !/^\d+\.\d+\.\d+$/.test(p.version) ||
      typeof p.file !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._+-]{0,180}\.(zip|tar\.gz|deb|msi)$/.test(
        p.file,
      ) ||
      typeof p.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(p.sha256) ||
      seen.has(key)
    )
      throw Error("Invalid package");
    seen.add(key);
    return {
      ...p,
      href:
        "https://github.com/benoitfragit/ppostudio-production/releases/download/v" +
        key,
    };
  });
}

function platform(ua, hints) {
  if (/Android|iPhone|iPad|Mobile/i.test(ua)) return {};
  const os = /Windows NT/i.test(ua)
    ? "windows"
    : /Linux/i.test(ua)
      ? "linux"
      : "";
  if (!os) return {};
  const arch =
    hints?.architecture === "x86"
      ? hints.wow64 || hints.bitness === "64"
        ? "x64"
        : hints.bitness === "32"
          ? "x86"
          : ""
      : !hints?.architecture && os === "linux" && /Linux x86_64/.test(ua)
        ? "x64"
        : "";
  return { os, arch };
}

async function start() {
  const byId = (id) => document.getElementById(id);
  const en = !(
    new URLSearchParams(location.search).get("lang") || navigator.language
  ).startsWith("fr");
  const t = (fr, english) => (en ? english : fr);
  if (en) {
    document.title = "Downloads · PPOStudio";
    document.documentElement.lang = "en";
    document
      .querySelectorAll("[data-en]")
      .forEach((n) => (n.textContent = n.dataset.en));
    byId("expected").placeholder = byId("expected").dataset.placeholder;

    Object.assign(byId("lang"), {
      textContent: "FR",
      href: "?lang=fr",
      lang: "fr",
    });
    byId("lang").setAttribute("aria-label", "Français");
  }
  for (const link of document.querySelectorAll("a[data-local]")) {
    const url = new URL(link.href);
    url.searchParams.set("lang", en ? "en" : "fr");
    link.href = url.href;
  }
  const filters = ["product", "os", "arch"].map(byId);
  let entries,
    touched = false;
  function show() {
    if (!entries) return;
    const box = byId("results");
    const add = (parent, tag, content) => {
      const n = document.createElement(tag);
      n.textContent = content;
      parent.append(n);
      return n;
    };
    box.replaceChildren();
    document.querySelector(".filters").hidden = !entries.length;
    byId("detected").hidden = !entries.length;
    if (!entries.length) {
      add(
        box,
        "strong",
        t("Première distribution en préparation", "First release in progress"),
      );
      add(
        box,
        "p",
        t(
          "Les téléchargements et leurs empreintes SHA-256 apparaîtront ici dès la publication des binaires.",
          "Downloads and SHA-256 checksums will appear here once binaries are published.",
        ),
      );
      return;
    }
    const matches = entries.filter((p) =>
      filters.every((f) => !f.value || f.value === p[f.id]),
    );
    if (!matches.length)
      add(
        box,
        "p",
        t(
          "Aucun fichier pour cette sélection. Modifiez les filtres.",
          "No files match. Try changing the filters.",
        ),
      );
    for (const p of matches) {
      const item = add(add(box, "article", ""), "div", "");
      add(item, "strong", p.file);
      add(add(item, "p", ""), "code", "SHA-256 · " + p.sha256);
      add(item, "a", t("Télécharger", "Download")).href = p.href;
      const btn = add(
        item,
        "button",
        t("Vérifier cette archive ↓", "Check this archive ↓"),
      );
      btn.onclick = () => {
        byId("expected").value = p.sha256;
        reset();
        byId("file").focus();
      };
    }
  }
  filters.forEach(
    (f) =>
      (f.onchange = () => {
        touched = true;
        show();
      }),
  );
  async function detect() {
    let hints;
    try {
      hints = await navigator.userAgentData?.getHighEntropyValues([
        "architecture",
        "bitness",
        "wow64",
      ]);
    } catch {}
    if (touched) return;
    const { os, arch } = platform(navigator.userAgent, hints);
    if (os) byId("os").value = os;
    if (arch) byId("arch").value = arch;
    byId("detected").textContent = os
      ? t(
          "Sélection suggérée par votre navigateur. Vous pouvez la modifier.",
          "Browser suggestion. You can change the selection.",
        )
      : t("Sélectionnez la plateforme cible.", "Select your target platform.");
    show();
  }
  detect();
  const form = document.querySelector("form");
  const out = byId("result");
  let generation = 0;
  function reset() {
    generation++;
    out.textContent = "";
    out.className = "";
  }
  form.oninput = reset;
  form.onsubmit = async (e) => {
    e.preventDefault();
    reset();
    const id = generation;
    const file = byId("file").files[0];
    const expected = byId("expected").value.toLowerCase();
    if (!file || file.size > 256 * 1024 * 1024) {
      out.className = "error";
      out.textContent = t(
        "Choisissez un fichier de 256 Mio maximum.",
        "Choose a file up to 256 MiB.",
      );
      return;
    }
    const btn = form.querySelector("button");
    try {
      btn.disabled = true;
      out.textContent = t("Calcul en cours…", "Calculating…");
      const hash = await crypto.subtle.digest(
        "SHA-256",
        await file.arrayBuffer(),
      );
      if (id !== generation) return;
      const hex = Array.from(new Uint8Array(hash), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      out.className = hex === expected ? "" : "error";
      out.textContent =
        (hex === expected
          ? t("Empreinte identique", "Checksums match")
          : t(
              "Empreinte différente. N’exécutez pas ce fichier.",
              "Mismatch. Do not run this file.",
            )) +
        " · " +
        hex;
    } catch {
      if (id === generation)
        out.textContent = t(
          "Vérification indisponible. Utilisez HTTPS ou un outil local.",
          "Verification unavailable. Use HTTPS or a local tool.",
        );
    } finally {
      btn.disabled = false;
    }
  };
  try {
    const r = await fetch("./releases.json", { cache: "no-cache" });
    if (!r.ok) throw Error();
    entries = catalog(await r.json());
    show();
  } catch {
    byId("results").textContent = t(
      "Catalogue indisponible. Réessayez plus tard.",
      "Catalog unavailable. Try again later.",
    );
  }
}
if (typeof document !== "undefined") start();
if (typeof module !== "undefined") module.exports = { catalog, platform };
