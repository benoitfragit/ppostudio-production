"use strict";
// The path of a beginner: five steps, the same in every page that shows them.
const Journey = (() => {
  const french = (
    new URLSearchParams(location.search).get("lang") || navigator.language
  ).startsWith("fr");
  const t = (fr, en) => (french ? fr.replace(/ ([:;!?])/g, "\u00a0$1") : en);
  const at = (page, rest) =>
    page + ".html?lang=" + (french ? "fr" : "en") + rest;
  const steps = [
    [
      "demo",
      at("start", "#demo"),
      t("Essayer la démo dans l’éditeur", "Try the demo in the editor"),
      t(
        "Une raquette apprend à jouer à Pong devant vous. Il n’y a pas de code à écrire.",
        "A paddle learns to play Pong in front of you. There is no code to write.",
      ),
    ],
    [
      "install",
      at("api", "#install"),
      t("Installer le SDK", "Install the SDK"),
      t(
        "Un dossier à décompresser et un compilateur C++.",
        "A folder to extract and a C++ compiler.",
      ),
    ],
    [
      "start",
      at("api", "#start"),
      t("Entraîner une première IA", "Train a first AI"),
      t(
        "Un projet prêt à compiler, avec le résultat attendu à chaque commande.",
        "A project ready to build, with the expected result of each command.",
      ),
    ],
    [
      "connect",
      at("manual", "&page=tutorials/connect-your-simulation"),
      t("Brancher votre simulation", "Connect your simulation"),
      t(
        "Le tutoriel complet : observations, actions, récompenses, affichage et niveaux de difficulté.",
        "The complete tutorial: observations, actions, rewards, display and difficulty levels.",
      ),
    ],
    [
      "export",
      at("api", "#export"),
      t("Mettre l’IA dans votre programme", "Put the AI in your program"),
      t(
        "Un seul fichier C, sans PPOStudio ni autre bibliothèque.",
        "A single C file, without PPOStudio or any other library.",
      ),
    ],
  ];
  function add(parent, tag, text = "", cls = "") {
    const e = document.createElement(tag);
    e.textContent = text;
    if (cls) e.className = cls;
    parent.append(e);
    return e;
  }
  const place = (key) => steps.findIndex(([id]) => id === key);
  return {
    steps,
    // The whole path, as a numbered list.
    list(parent) {
      const list = add(parent, "ol", "", "journey");
      for (const [, href, title, about] of steps) {
        const a = add(add(list, "li"), "a");
        a.href = href;
        add(a, "strong", title);
        add(a, "span", about);
      }
      return list;
    },
    // "Step 2 of 5", above the title of a step.
    label(parent, key) {
      if (place(key) >= 0)
        return add(
          parent,
          "small",
          t("Étape ", "Step ") + (place(key) + 1) + t(" sur ", " of ") + steps.length,
          "stage",
        );
    },
    // What follows a step, at its end.
    next(parent, key) {
      const after = steps[place(key) + 1];
      const a = add(parent, "a", "", "onward");
      a.href = after ? after[1] : at("learn", "#tutorials");
      add(
        a,
        "small",
        after
          ? t("Étape suivante, ", "Next step, ") + (place(key) + 2) + t(" sur ", " of ") + steps.length
          : t("Le parcours est terminé", "You have finished the path"),
      );
      add(
        a,
        "strong",
        after ? after[2] : t("Choisir un autre tutoriel", "Choose another tutorial"),
      );
      return a;
    },
  };
})();
