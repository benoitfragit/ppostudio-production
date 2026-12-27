"use strict";
// The C99 file of each trained model: its size, and what was checked on it.
// Measured on 2026-12-25 with PPOStudio 2.0.1 (storm: 2.0.2, booster: 2.5.0): export, then cppcheck 2.13 with its MISRA addon, GCC with -std=c99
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
  flight: 87600,
};
/** What was checked on the C99 file, with a link to the deviations. The page brings t, at, node and link. */
function misraNote(parent, text) {
  node(parent, "div", "✓ " + text, "proof");
  const note = node(
    parent,
    "p",
    t(
      "Trois écarts sont assumés et expliqués : règles 2.5, 8.9 et 21.6. cppcheck ne couvre pas toutes les règles MISRA, et ce contrôle n’est pas une certification. ",
      "Three deviations are accepted and explained: rules 2.5, 8.9 and 21.6. cppcheck does not cover every MISRA rule, and this check is not a certification. ",
    ),
    "misra",
  );
  link(
    note,
    t("Voir les écarts et leurs raisons", "See the deviations and why"),
    at("manual", "&page=guides/ship-your-agent"),
  );
}
function exportedCode(parent, id) {
  const part = node(parent, "section", "", "topic");
  part.id = "c99";
  node(part, "h2", t("Emportez-la en C99", "Take it away as C99"));
  node(
    part,
    "p",
    t(
      `Une commande transforme l’IA entraînée en un seul fichier C, sans PPOStudio. Celle-ci tient dans ${exported[id].toLocaleString(lang)} octets de constantes.`,
      `One command turns the trained AI into a single C file, without PPOStudio. This one fits in ${exported[id].toLocaleString(lang)} bytes of constants.`,
    ),
    "intro",
  );
  misraNote(
    part,
    t(
      "Code contrôlé selon MISRA C:2012 avec cppcheck : aucun autre écart que les trois assumés. 16 décisions rejouées en C, identiques au bit près.",
      "Code checked against MISRA C:2012 with cppcheck: no deviation other than the three accepted ones. 16 decisions replayed in C, identical to the last bit.",
    ),
  );
}
