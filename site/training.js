"use strict";
// The learning curve of a game, with its measures, on the page of the example, in its tutorial and in the advanced demos.
// models.json holds the twelve examples, curves-advanced.json the larger demos.
// The version that measured each example.
const measuredWith = { storm: "2.0.2", booster: "2.5.0" };
const curveNotes = {
  booster: [
    "Chaque point est un examen de 256 vols entiers. Elle s’entraîne d’abord sur les derniers mètres : au début, la courbe reste donc à zéro. Un creux au milieu de l’entraînement est normal, et PPOStudio garde le meilleur moment sous le nom BEST.",
    "Each point is an exam of 256 whole flights. It trains on the last metres first, so the curve stays at zero at the beginning. A dip in the middle of a training is normal, and PPOStudio keeps the best moment as BEST.",
  ],
  starbot: [
    "La porte rétrécit à chaque exercice réussi. La courbe redescend alors un peu, puis remonte : c’est normal.",
    "The door gets narrower after each exercise passed. The curve then goes down a little and climbs again: this is normal.",
  ],
  storm: [
    "Avec une mémoire, le score retombe parfois pendant quelques mises à jour. PPOStudio garde le meilleur moment sous le nom BEST.",
    "With a memory, the score sometimes drops for a few updates. PPOStudio keeps the best moment as BEST.",
  ],
  starteam: [
    "Au début, la courbe hésite : l’un doit apprendre à attendre pour que l’autre passe. Elle redescend aussi un peu à chaque exercice plus dur.",
    "At the beginning the curve hesitates: one must learn to wait so that the other can go through. It also goes down a little at each harder exercise.",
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
  const advanced = ["pilot", "copilot", "flight"].includes(id);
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
