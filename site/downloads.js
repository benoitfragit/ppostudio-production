"use strict";

async function start() {
  const byId = (id) => document.getElementById(id);
  const main = document.querySelector("main");
  const en = !(
    new URLSearchParams(location.search).get("lang") || navigator.language
  ).startsWith("fr");
  const lang = en ? "en" : "fr";
  // French sets a space that never breaks inside its quotes and before : ; ! ?
  const t = (fr, english) =>
    en
      ? english
      : fr.replace(/« /g, "«\u00a0").replace(/ ([»:;!?%])/g, "\u00a0$1");
  document.documentElement.lang = lang;
  if (en) {
    document
      .querySelectorAll("[data-en]")
      .forEach((n) => (n.innerHTML = n.dataset.en));
    byId("expected").placeholder = byId("expected").dataset.placeholder;
  }
  for (const link of document.querySelectorAll("a[data-local]")) {
    const url = new URL(link.href);
    url.searchParams.set("lang", lang);
    link.href = url.href;
  }
  function add(parent, tag, text = "", cls = "") {
    const n = document.createElement(tag);
    n.textContent = text;
    if (cls) n.className = cls;
    parent.append(n);
    return n;
  }
  const icons = {
    windows:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5.5 10.5 4.4v7.1H3zM11.7 4.2 21 3v8.5h-9.3zM3 12.6h7.5v7L3 18.6zM11.7 12.6H21V21l-9.3-1.3z"/></svg>',
    linux:
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3m6 0h4"/></svg>',
  };
  const names = Catalog.names;
  const bits = (p) => (p.arch === "x64" ? "64 bits" : "32 bits");
  const titles = { runtime: t("Application", "Application"), sdk: "SDK C++" };

  let packages = [];
  let detected = {}; // what the browser says
  let os = ""; // the system shown; empty when it is unknown
  let chosen; // the archive the three steps are about
  // downloads.html?product=sdk: the steps are those of the SDK, on both systems.
  const wanted = () =>
    chosen?.product ||
    (new URLSearchParams(location.search).get("product") === "sdk"
      ? "sdk"
      : "runtime");

  const pick = (product, system, arch) =>
    Catalog.pick(packages, product, system, arch) ||
    Catalog.pick(packages, product, system);

  function choose(system) {
    os = system;
    chosen =
      pick(wanted(), os, os === detected.os ? detected.arch : "") ||
      packages.find((p) => p.os === os);
    render();
  }

  function download(parent, p, text, cls) {
    const a = add(parent, "a", "", cls);
    a.href = p.href;
    a.innerHTML = icons[p.os];
    add(a, "span", text);
    a.onclick = () => {
      chosen = p;
      steps();
      // The download goes on: show what to do with the file.
      byId("start").scrollIntoView({ behavior: "smooth" });
    };
    return a;
  }

  function cards() {
    for (const box of document.querySelectorAll(".get")) {
      box.replaceChildren();
      if (!packages.length) {
        add(box, "span", t("Bientôt", "Soon"), "soon");
        continue;
      }
      const product = box.dataset.product;
      const cls = product === "runtime" ? "button big" : "outline big";
      for (const system of os ? [os] : ["windows", "linux"]) {
        const p = pick(
          product,
          system,
          system === detected.os ? detected.arch : "",
        );
        if (!p) continue;
        const text = os
          ? t("Télécharger pour ", "Download for ") + names[system]
          : names[system];
        const a = download(box, p, text, cls);
        if (!os)
          a.setAttribute(
            "aria-label",
            t("Télécharger pour ", "Download for ") + names[system],
          );
        add(
          box,
          "small",
          `v${p.version} · ${bits(p)} · ${Catalog.size(p.size, lang)}`,
        );
      }
    }
    const compiler = {
      windows: t(
        "Visual Studio 2022 (« Développement Desktop en C++ »)",
        "Visual Studio 2022 (“Desktop development with C++”)",
      ),
      linux: "GCC (sudo apt install cmake g++)",
      "": t("un compilateur C++17", "a C++17 compiler"),
    }[os];
    byId("needs").textContent =
      t("Avec CMake et ", "With CMake and ") + compiler;
  }

  function switches() {
    for (const [id, current] of [
      ["system", os],
      ["guide", chosen?.os],
    ]) {
      const box = byId(id);
      for (const system of ["windows", "linux"]) {
        let b = box.querySelector(`[value=${system}]`);
        if (!b) {
          b = add(box, "button", names[system]);
          b.type = "button";
          b.value = system;
          b.onclick = () => {
            if (os) return choose(system);
            // Both systems stay in the cards: only the steps change.
            chosen = pick(wanted(), system) || chosen;
            steps();
          };
        }
        b.setAttribute("aria-pressed", String(system === current));
      }
    }
    // Without a known system both choices are already in the cards.
    byId("system").hidden = !packages.length || !os;
  }

  // The PowerShell lines stay open when the steps change.
  let opened = false;
  function steps() {
    switches();
    const list = document.querySelector(".steps");
    const terminal = byId("terminal");
    list.replaceChildren();
    terminal.replaceChildren();
    if (!chosen) return;
    const windows = chosen.os === "windows";
    const folder = chosen.file.replace(/\.(zip|tar\.gz)$/, "");
    function step(title, html, art) {
      const li = add(list, "li");
      add(li, "div", "", "art").innerHTML = art;
      add(li, "h3", title);
      add(li, "p").innerHTML = html;
    }
    step(
      t("Extraire", "Extract"),
      windows
        ? t(
            "Clic droit sur le fichier, puis <b>Extraire tout</b>. Windows 10 ou 11.",
            "Right-click the file, then <b>Extract All</b>. Windows 10 or 11.",
          )
        : t(
            "Avec les lignes ci-dessous. Ubuntu 22.04, Debian 12 ou plus récent.",
            "With the lines below. Ubuntu 22.04, Debian 12 or newer.",
          ),
      '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M8 40V10h15l5 6h28v24z"/><path d="M32 22v11m-5-5 5 5 5-5"/></svg>',
    );
    step(
      t("Lancer", "Launch"),
      t("Ouvrez ", "Open ") +
        `<code>${windows ? "bin\\ppokit-studio.exe" : "bin/ppokit-studio"}</code>.`,
      '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="8" y="7" width="48" height="34" rx="4"/><path d="M8 16h48"/><path d="M28 22v13l11-6.5z"/></svg>',
    );
    step(
      t("Regarder", "Watch"),
      t(
        "Cliquez sur <b>Watch an AI learn Pong</b>. Elle apprend en quelques secondes.",
        "Click <b>Watch an AI learn Pong</b>. It learns in a few seconds.",
      ),
      '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="8" y="4" width="48" height="40" rx="4"/><path d="M26 37h14"/><circle cx="43" cy="14" r="3"/><path d="M40 21v.1M37.5 26v.1M35 31v.1"/></svg>',
    );
    add(
      terminal,
      "p",
      windows
        ? t(
            "Pour suivre les tutoriels, renommez « ppostudio » le dossier qui contient « bin », et placez-le dans votre dossier personnel (C:\\Users\\votre-nom).",
            "To follow the tutorials, rename the folder that holds “bin” to “ppostudio” and move it to your home folder (C:\\Users\\your-name).",
          )
        : t(
            "Les tutoriels utilisent ce dossier ppostudio.",
            "The tutorials use this ppostudio folder.",
          ),
      "hint",
    );
    if (windows)
      add(
        terminal,
        "p",
        t(
          "Windows affiche un avertissement ? Choisissez « Informations complémentaires », puis « Exécuter quand même ».",
          "Does Windows show a warning? Choose “More info”, then “Run anyway”.",
        ),
        "hint",
      );
    let target = terminal;
    const wasOpen = opened;
    if (windows) {
      target = add(terminal, "details");
      target.open = wasOpen;
      target.ontoggle = () =>
        (opened = target.isConnected ? target.open : opened);
      add(
        target,
        "summary",
        t("Tout faire avec PowerShell", "Do it all with PowerShell"),
      );
    }
    copyable(
      target,
      windows
        ? [
            'cd "$HOME\\Downloads"',
            `Expand-Archive ${chosen.file} "$HOME"`,
            `Rename-Item "$HOME\\${folder}" ppostudio`,
            '& "$HOME\\ppostudio\\bin\\ppokit-studio.exe"',
          ]
        : [
            'cd "$(xdg-user-dir DOWNLOAD)"',
            'mkdir -p "$HOME/ppostudio"',
            `tar -xzf ${chosen.file} -C "$HOME/ppostudio" --strip-components=1`,
            '"$HOME/ppostudio/bin/ppokit-studio"',
          ],
      (windows ? "PowerShell" : "Terminal") +
        " · " +
        (chosen.product === "sdk" ? "SDK C++" : "Application"),
    );
    add(
      target,
      "p",
      t(
        "Nouvelle version, ou passage au SDK ? Renommez d’abord l’ancien dossier ppostudio en « ppostudio-ancien ». Sous Windows, il peut contenir vos projets : ne le supprimez pas avant de les avoir déplacés. Fichier introuvable ? Allez dans le dossier du téléchargement.",
        "New version, or moving to the SDK? First rename the old ppostudio folder to “ppostudio-old”. On Windows it may hold your projects: do not delete it before you have moved them. File not found? Go to the folder of your download.",
      ),
      "hint",
    );
  }

  function copyable(parent, lines, title) {
    const block = add(parent, "div", "", "code");
    const bar = add(block, "div", "", "bar");
    add(bar, "span", title);
    const button = add(bar, "button", t("Copier", "Copy"));
    button.type = "button";
    button.setAttribute("aria-live", "polite");
    const code = add(add(block, "pre"), "code", lines.join("\n"));
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = t("Copié ✓", "Copied ✓");
      } catch {
        getSelection().selectAllChildren(code);
        button.textContent = t("Sélectionné", "Selected");
      }
    };
  }

  function matrix() {
    const box = document.querySelector(".matrix");
    box.replaceChildren();
    for (const system of ["windows", "linux"]) {
      const table = add(box, "table");
      add(table, "caption").innerHTML = icons[system] + names[system];
      const head = add(add(table, "thead"), "tr");
      add(head, "td");
      for (const name of ["Release", "Debug"])
        add(head, "th", name).scope = "col";
      const body = add(table, "tbody");
      for (const product of ["runtime", "sdk"])
        for (const arch of ["x64", "x86"]) {
          const row = add(body, "tr");
          const th = add(row, "th", titles[product]);
          th.scope = "row";
          add(th, "small", bits({ arch }));
          for (const config of ["release", "debug"]) {
            const cell = add(row, "td");
            const p = Catalog.pick(packages, product, system, arch, config);
            if (!p) {
              cell.textContent = "–";
              continue;
            }
            const size = Catalog.size(p.size, lang);
            const a = add(cell, "a", "↓ " + size);
            a.href = p.href;
            a.title = p.file;
            a.setAttribute(
              "aria-label",
              [
                t("Télécharger ", "Download ") + titles[product],
                names[system],
                bits(p),
                config,
                size,
              ].join(", "),
            );
            a.onclick = () => {
              chosen = p;
              steps();
            };
          }
        }
    }
  }

  function render() {
    cards();
    steps();
  }

  function state(name, text) {
    main.dataset.state = name;
    byId("lead").textContent = text;
  }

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
  // The expected checksum comes from the catalog when the name of the file is known.
  let filled = "";
  byId("file").onchange = () => {
    const name = byId("file").files[0]?.name.replace(/ ?\(\d+\)(?=\.)/, "");
    const known = packages.find((p) => p.file === name)?.sha256;
    const field = byId("expected");
    if (known) field.value = known;
    else if (field.value === filled) field.value = "";
    filled = known || "";
  };

  try {
    [packages, detected] = await Promise.all([
      Catalog.load(),
      Catalog.detect(),
    ]);
  } catch {
    state("error", t("Catalogue indisponible. ", "Catalog unavailable. "));
    const a = add(
      byId("lead"),
      "a",
      t("Voir les archives sur GitHub ↗", "See the archives on GitHub ↗"),
    );
    a.href = Catalog.releases;
    return;
  }
  if (!packages.length) {
    render();
    state(
      "empty",
      t(
        "Les téléchargements pour Windows et Linux arrivent bientôt.",
        "The downloads for Windows and Linux are coming soon.",
      ),
    );
    return;
  }
  matrix();
  if (detected.os) choose(detected.os);
  else {
    chosen = pick("runtime", "windows") || packages[0];
    render();
  }
  state(
    "ready",
    os
      ? t(
          "Une archive à extraire, et c’est parti.",
          "One archive to extract, and you are ready.",
        )
      : t(
          "Pour un ordinateur Windows ou Linux.",
          "For a Windows or Linux computer.",
        ),
  );
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}
if (typeof document !== "undefined") start();
// What the older checks import from this file.
if (typeof module !== "undefined") module.exports = require("./catalog.js");
