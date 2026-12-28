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
  // The address keeps the archive that was chosen: a reload or the other language shows the same steps.
  function keep(p) {
    chosen = p;
    const url = new URL(location.href);
    url.searchParams.set("file", p.file);
    history.replaceState(history.state, "", url);
  }
  // downloads.html?product=sdk: the steps are those of the SDK, on both systems.
  const wanted = () =>
    chosen?.product ||
    (new URLSearchParams(location.search).get("product") === "sdk"
      ? "sdk"
      : "runtime");

  const pick = (product, system, arch) =>
    Catalog.pick(packages, product, system, arch) ||
    Catalog.pick(packages, product, system);

  // The archive like the chosen one, for this system.
  const like = (system) =>
    chosen?.os === system
      ? chosen
      : (chosen &&
          Catalog.pick(packages, chosen.product, system, chosen.arch, chosen.config)) ||
        pick(wanted(), system, system === detected.os ? detected.arch : "") ||
        packages.find((p) => p.os === system);

  function choose(system) {
    os = system;
    const p = like(system);
    if (chosen && p) keep(p);
    else chosen = p;
    render();
  }

  function download(parent, p, text, cls) {
    const a = add(parent, "a", "", cls);
    a.href = p.href;
    a.innerHTML = icons[p.os];
    add(a, "span", text);
    a.onclick = () => {
      keep(p);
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
            const p = like(system);
            if (p) keep(p);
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
    const about = byId("about");
    about.replaceChildren();
    if (!chosen) return;
    // The reader checks that these steps are those of the file on the computer.
    about.append(t("Étapes pour l’archive ", "Steps for the archive "));
    add(about, "b", chosen.file);
    about.append(
      ` (${titles[chosen.product]}, ${names[chosen.os]}, ${bits(chosen)}, ${chosen.config === "debug" ? "Debug" : "Release"})`,
    );
    const windows = chosen.os === "windows";
    const folder = chosen.file.replace(/\.(zip|tar\.gz)$/, "");
    function step(title, html) {
      const li = add(list, "li");
      add(li, "h3", title);
      add(li, "p").innerHTML = html;
    }
    step(
      t("Extraire", "Extract"),
      windows
        ? t(
            "Faites un clic droit sur le fichier, puis choisissez <b>Extraire tout</b>. PPOStudio fonctionne sous Windows 10 et 11.",
            "Right-click the file, then choose <b>Extract All</b>. PPOStudio runs on Windows 10 and 11.",
          )
        : t(
            "Copiez les commandes ci-dessous dans un terminal. PPOStudio fonctionne sous Ubuntu 22.04, Debian 12 ou plus récent.",
            "Copy the commands below into a terminal. PPOStudio runs on Ubuntu 22.04, Debian 12 or newer.",
          ),
    );
    step(
      t("Lancer", "Launch"),
      t("Ouvrez ", "Open ") +
        `<code>${windows ? "bin\\ppokit-studio.exe" : "bin/ppokit-studio"}</code>.`,
    );
    step(
      t("Entraîner", "Train"),
      t(
        "Cliquez sur <b>Watch an AI learn Pong</b>. L’IA apprend à jouer en quelques secondes.",
        "Click <b>Watch an AI learn Pong</b>. The AI learns to play in a few seconds.",
      ),
    );
    add(
      terminal,
      "p",
      windows
        ? t(
            "Pour suivre les tutoriels, renommez en « ppostudio » le dossier qui contient « bin », puis placez-le dans votre dossier personnel (C:\\\\Users\\\\votre-nom).",
            "To follow the tutorials, rename the folder that holds “bin” to “ppostudio” and move it to your home folder (C:\\Users\\your-name).",
          )
        : t(
            "Les tutoriels supposent que PPOStudio se trouve dans ce dossier ppostudio.",
            "The tutorials assume that PPOStudio is in this ppostudio folder.",
          ),
      "hint",
    );
    if (windows)
      add(
        terminal,
        "p",
        t(
          "Si Windows affiche un avertissement, choisissez « Informations complémentaires », puis « Exécuter quand même ».",
          "If Windows shows a warning, choose “More info”, then “Run anyway”.",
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
        t("Installer avec PowerShell", "Install with PowerShell"),
      );
    }
    add(
      target,
      "p",
      t(
        "Si vous installez une nouvelle version ou passez au SDK, renommez d’abord l’ancien dossier ppostudio en « ppostudio-application ». Sous Windows, il peut contenir vos projets : déplacez-les avant de le supprimer. Si le terminal ne trouve pas le fichier, remplacez la première ligne par cd suivi du dossier où se trouve l’archive.",
        "If you install a new version or move to the SDK, first rename the old ppostudio folder to “ppostudio-application”. On Windows it may contain your projects: move them before you delete it. If the terminal cannot find the file, replace the first line with cd followed by the folder that contains the archive.",
      ),
      "hint",
    );
    codeBlock(
      target,
      (windows
        ? [
            'cd "$HOME\\Downloads"',
            `Expand-Archive ${chosen.file} "$HOME"`,
            `Rename-Item "$HOME\\${folder}" ppostudio`,
            chosen.product === "sdk"
              ? 'dir "$HOME\\ppostudio"'
              : '& "$HOME\\ppostudio\\bin\\ppokit-studio.exe"',
          ]
        : [
            'cd "$(xdg-user-dir DOWNLOAD)"',
            'mkdir -p "$HOME/ppostudio"',
            `tar -xzf ${chosen.file} -C "$HOME/ppostudio" --strip-components=1`,
            chosen.product === "sdk"
              ? 'ls "$HOME/ppostudio"'
              : '"$HOME/ppostudio/bin/ppokit-studio"',
          ]
      ).join("\n"),
      (windows ? "PowerShell" : "Terminal") +
        " · " +
        (chosen.product === "sdk" ? "SDK C++" : "Application"),
      !en,
    );
  }

  function matrix() {
    const box = document.querySelector(".matrix");
    box.replaceChildren();
    for (const system of ["windows", "linux"]) {
      const table = add(box, "table");
      add(table, "caption", names[system]);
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
            const a = add(cell, "a", size);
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
              keep(p);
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
              "L’empreinte est différente. N’exécutez pas ce fichier.",
              "The checksum is different. Do not run this file.",
            )) +
        " · " +
        hex;
    } catch {
      if (id === generation)
        out.textContent = t(
          "La vérification n’est pas disponible. Ouvrez cette page en HTTPS ou utilisez un outil de votre ordinateur.",
          "Verification is not available. Open this page over HTTPS or use a tool on your computer.",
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
      t("Voir les archives sur GitHub", "See the archives on GitHub"),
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
  chosen = packages.find(
    (p) => p.file === new URLSearchParams(location.search).get("file"),
  );
  if (chosen) {
    os = detected.os && chosen.os;
    render();
  } else if (detected.os) choose(detected.os);
  else {
    chosen = pick(wanted(), "windows") || packages.find((p) => p.product === wanted()) || packages[0];
    render();
  }
  state(
    "ready",
    os
      ? t(
          "Choisissez votre système, puis l’application ou le SDK.",
          "Choose your system, then the application or the SDK.",
        )
      : t(
          "Pour un ordinateur Windows ou Linux.",
          "For a Windows or Linux computer.",
        ),
  );
  function showStep() {
    const target = document.getElementById(location.hash.slice(1));
    if (target === byId("verify")) target.open = true;
    target?.scrollIntoView();
  }
  window.addEventListener("hashchange", showStep);
  showStep();
}
if (typeof document !== "undefined") start();
// What the older checks import from this file.
if (typeof module !== "undefined") module.exports = require("./catalog.js");
