"use strict";
// The learning curve of a game, with its measures, on the page of the example, in its tutorial and in the advanced demos.
// models.json holds the twelve examples, curves-advanced.json the larger demos.
// The version that measured each example.
const measuredWith = { storm: "2.0.2", booster: "2.5.0" };
const curveNotes = {
  booster: [
    "Chaque point correspond à un test sur 256 vols complets. L’IA s’entraîne d’abord sur les derniers mètres, c’est pourquoi la courbe reste à zéro au début. Une baisse en cours d’entraînement est normale : PPOStudio conserve la meilleure version sous le nom BEST.",
    "Each point is a test over 256 complete flights. The AI trains on the last metres first, which is why the curve stays at zero at the beginning. A dip during training is normal: PPOStudio keeps the best version under the name BEST.",
  ],
  starbot: [
    "La porte devient plus étroite à chaque niveau réussi. Le score baisse alors un peu avant de remonter, ce qui est normal.",
    "The door gets narrower after each level passed. The score then drops a little before rising again, which is normal.",
  ],
  storm: [
    "Avec un réseau à mémoire, le score baisse parfois pendant quelques mises à jour. PPOStudio conserve la meilleure version sous le nom BEST.",
    "With a network that has a memory, the score sometimes drops for a few updates. PPOStudio keeps the best version under the name BEST.",
  ],
  starteam: [
    "Au début, la courbe progresse peu : un robot doit d’abord apprendre à attendre pendant que l’autre passe. Elle redescend aussi un peu à chaque niveau plus difficile.",
    "At first the curve rises slowly: one robot must learn to wait while the other goes through. It also drops a little at each harder level.",
  ],
};
const curveData = {};
const curveFile = (name) =>
  (curveData[name] ||= fetch(name, { cache: "no-cache" }).then((answer) => {
    if (!answer.ok) throw Error(name);
    return answer.json();
  }));
/** Draws the curve of the game in parent, with one line of measures. */
async function trainingCurve(parent, id) {
  const box = document.createElement("div");
  box.className = "training";
  parent.append(box);
  const advanced = ["pilot", "copilot", "flight", "plates"].includes(id);
  const add = (tag, text) => {
    const e = document.createElement(tag);
    e.textContent = text;
    box.append(e);
    return e;
  };
  try {
    const data = (
      await curveFile(advanced ? "curves-advanced.json" : "models.json")
    )[id];
    const facts = add("ul", "");
    for (const [value, name] of [
      [duration(data.seconds), curveText("d’entraînement", "of training")],
      [
        data.updates.toLocaleString(document.documentElement.lang),
        curveText("mises à jour", "updates"),
      ],
      [
        curveText("4 processeurs", "4 processors"),
        curveText("sans carte graphique", "no graphics card"),
      ],
    ]) {
      const one = document.createElement("li");
      one.append(
        Object.assign(document.createElement("strong"), { textContent: value }),
        " " + name,
      );
      facts.append(one);
    }
    learningCurve(box, data);
    const note = data.note || curveNotes[id];
    add(
      "p",
      (advanced
        ? ""
        : curveText(
            `Mesuré avec PPOStudio ${measuredWith[id] || "2.0.1"}. Plus la courbe monte, mieux l’IA joue. `,
            `Measured with PPOStudio ${measuredWith[id] || "2.0.1"}. The higher the curve, the better the AI plays. `,
          )) + (note ? curveText(...note) : ""),
    );
  } catch {
    box.remove();
  }
}
