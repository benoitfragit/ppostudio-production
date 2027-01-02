"use strict";
// The C99 file of each trained model: its size, and what was checked on it.
// Measured on 2026-12-25 with PPOStudio 2.0.1 (storm: 2.0.2, booster: 2.5.0, flight and plates: 2.12.0): export, then cppcheck 2.13 with its MISRA addon, GCC with -std=c99
// -pedantic -Wall -Wextra -Werror, and the test written by the export.
const exported = {
  walker: 23895,
  starbot: 5524,
  starteam: 6296,
  pong: 5392,
  lander: 5004,
  catch: 18188,
  cart: 4744,
  flappy: 20840,
  flappyteam: 21410,
  apex: 12512,
  storm: 29968,
  booster: 20512,
  pilot: 84512,
  copilot: 187728,
  flight: 85040,
  plates: 3172020,
};
/** What was checked on the C99 file, with a link to the deviations. The page brings t, at, node and link. */
function misraNote(parent, text) {
  node(parent, "div", text, "proof");
  const note = node(
    parent,
    "p",
    t(
      "Les trois écarts concernent les règles 2.5, 8.9 et 21.6. L’outil cppcheck ne couvre pas toutes les règles MISRA et ce contrôle n’est pas une certification. ",
      "The three deviations concern rules 2.5, 8.9 and 21.6. The cppcheck tool does not cover every MISRA rule and this check is not a certification. ",
    ),
    "misra",
  );
  link(
    note,
    t("Lire l’explication des écarts", "Read why we deviate"),
    at("manual", "&page=guides/ship-your-agent"),
  );
}
function exportedCode(parent, id) {
  const part = node(parent, "section", "", "topic");
  part.id = "c99";
  node(part, "h2", t("Exporter l’IA en C99", "Export the AI to C99"));
  node(
    part,
    "p",
    t(
      `Une seule commande convertit l’IA entraînée en un fichier C, utilisable sans PPOStudio. Celui de cet exemple contient ${exported[id].toLocaleString(lang)} octets de constantes.`,
      `A single command converts the trained AI into a C file that works without PPOStudio. The one for this example holds ${exported[id].toLocaleString(lang)} bytes of constants.`,
    ),
    "intro",
  );
  misraNote(
    part,
    t(
      "Le code a été contrôlé avec cppcheck selon les règles MISRA C:2012 et ne s’en écarte que sur trois points. Nous avons aussi rejoué 16 décisions en C : elles sont identiques au bit près.",
      "The code was checked with cppcheck against the MISRA C:2012 rules and departs from them on only three points. We also replayed 16 decisions in C: they are identical to the last bit.",
    ),
  );
}
