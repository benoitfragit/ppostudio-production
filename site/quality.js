"use strict";
// The audit of the version offered, written in quality.json by the build that publishes it. Without one, nothing is shown.
(async () => {
  const part = document.querySelector("#audit");
  const { version, passed, checks } = await (
    await fetch("quality.json", { cache: "no-cache" })
  ).json();
  part.dataset.state = "ready";
  if (!passed) return;
  const count = (value) => value.toLocaleString(en ? "en" : "fr");
  part.querySelector(".lead").textContent = t(
    `PPOStudio ${version} a passé ces contrôles sur le SDK Linux que vous téléchargez. Si l’un d’eux échoue, la version n’est pas publiée.`,
    `PPOStudio ${version} passed these checks on the Linux SDK that you download. When one fails, the version is not published.`,
  );
  const about = {
    "reference:Stable-Baselines3": () => [
      t("Mêmes calculs que Stable-Baselines3", "Same results as Stable-Baselines3"),
      t(
        "Une mise à jour de PPO, de DQN et de SAC, comparée à la sienne : la même, aux arrondis près.",
        "An update of PPO, DQN and SAC, compared with its own: the same, up to rounding.",
      ),
    ],
    "reference:PyTorch": (check) => [
      t("Réseaux et MAPPO, face à PyTorch", "Networks and MAPPO, against PyTorch"),
      t(
        `${check.comparisons} comparaisons, de la convolution au LSTM. Le même résultat, aux arrondis près.`,
        `${check.comparisons} comparisons, from convolutions to the LSTM. The same result, up to rounding.`,
      ),
    ],
    export: (check) => [
      t("Le C exporté, fidèle au réseau", "The exported C, true to the network"),
      t(
        `${count(check.decisions)} décisions comparées, aucune différente.`,
        `${count(check.decisions)} decisions compared, none different.`,
      ),
    ],
    reproducibility: () => [
      t("Reproductible au bit près", "Reproducible to the last bit"),
      t(
        "La même graine donne le même modèle, quel que soit le nombre de threads.",
        "The same seed gives the same model, with any number of threads.",
      ),
    ],
    kills: (check) => [
      t("Coupé net, il repart", "Killed, it starts again"),
      t(
        `${count(check.kills)} entraînements arrêtés de force, aucune sauvegarde perdue.`,
        `${count(check.kills)} trainings killed, no save lost.`,
      ),
    ],
    damaged_files: (check) => [
      t("Fichiers abîmés, aucun plantage", "Damaged files, no crash"),
      t(
        `${count(check.files)} fichiers abîmés au hasard, puis donnés au programme.`,
        `${count(check.files)} files damaged at random, then given to the program.`,
      ),
    ],
  };
  for (const [name, words] of Object.entries(about)) {
    if (!checks[name]) continue;
    const card = make("#audit .norms", "div", "");
    const [title, text] = words(checks[name]);
    for (const [tag, content] of [
      ["strong", title],
      ["span", text],
    ])
      card.appendChild(document.createElement(tag)).textContent = content;
  }
  part.hidden = false;
})();
