"use strict";
// The public classes and functions of the SDK, as its headers declare them.
// One page each: [name, signature, what it does, { params, returns, throws }].
const reference = [
  {
    id: "agent",
    name: "Agent",
    header: "ppokit/host/agent.hpp",
    target: "PPOKit::Host",
    text: t(
      "Un agent qui apprend dans un programme dont vous gardez la boucle. Vous l’appelez une fois avant chaque pas de la simulation, puis une fois après.",
      "An agent that learns inside a program that keeps its own loop. You call it once before each step of the simulation, then once after.",
    ),
    sample: [
      "main.cpp",
      `#include "ppokit/host/agent.hpp"

ppokit::host::AgentOptions options;
options.project = "my_project";   // task.json, network.json
ppokit::host::Agent agent(options);

std::vector<float> action(agent.ActionSize());
while (game.Running())
{
    agent.Act(game.Look().data(), action.data());
    game.Step(action);
    agent.Learn(game.Rewards().data(), game.End(), game.Look().data());
    if (game.Over()) game.Restart();
}
agent.Finish();`,
    ],
    guide: ["agent", t("Guide de la classe Agent", "Guide to the Agent class")],
    groups: [
      [
        t("Options", "Options"),
        [
          [
            "AgentOptions::project",
            `std::filesystem::path project = ".";`,
            t(
              "Le dossier du projet, avec task.json, network.json et, si vous le souhaitez, training.json.",
              "The project folder, with task.json, network.json and, if you want it, training.json.",
            ),
          ],
          [
            "AgentOptions::learn",
            "bool learn = true;",
            t(
              "Avec false, l’IA enregistrée joue seulement. Elle n’apprend pas et aucun fichier n’est écrit.",
              "With false, the saved AI only plays. It does not learn and no file is written.",
            ),
          ],
          [
            "AgentOptions::resume",
            "bool resume = true;",
            t(
              "Reprend l’entraînement enregistré dans checkpoints/, s’il existe. Avec false, il est archivé et un nouveau commence.",
              "Continues the run saved in checkpoints/, if there is one. With false, it is archived and a new one starts.",
            ),
          ],
          [
            "AgentOptions::updates",
            "std::uint64_t updates = 0;",
            t(
              "Le numéro de la mise à jour à laquelle l’entraînement se termine. 0 signifie sans limite.",
              "The number of the update at which training ends. 0 means no limit.",
            ),
          ],
          [
            "AgentOptions::saveEvery",
            "std::uint64_t saveEvery = 10;",
            t(
              "Le nombre de mises à jour entre deux enregistrements. Avec 0, l’IA est enregistrée à la fin ou quand vous appelez Save.",
              "The number of updates between two saves. With 0, the AI is saved at the end or when you call Save.",
            ),
          ],
          [
            "AgentOptions::control",
            "std::string control;",
            t(
              "L’adresse que Studio donne pour mettre l’entraînement en pause, l’arrêter ou changer les poids. Laissez-la vide pour un programme lancé seul.",
              "The address Studio gives to pause training, stop it or change the weights. Leave it empty for a program started on its own.",
            ),
          ],
          [
            "ControlArgument",
            "std::string ControlArgument(int argc, char const* const* argv);",
            t(
              "Lit l’argument --control que Studio ajoute à la ligne de commande.",
              "Reads the --control argument that Studio adds to the command line.",
            ),
            {
              returns: t("L’adresse, ou un texte vide si l’argument est absent.", "The address, or an empty string when the argument is absent."),
              throws: [["std::invalid_argument", t("--control est donné sans valeur.", "--control is given without a value.")]],
            },
          ],
        ],
      ],
      [
        t("Créer l’agent", "Create the agent"),
        [
          [
            "Agent::Agent",
            "explicit Agent(AgentOptions const& options);",
            t(
              "Lit le projet, reprend l’entraînement enregistré si vous l’avez demandé et réserve le dossier checkpoints/. Le destructeur n’enregistre rien : appelez Finish ou Save avant.",
              "Reads the project, continues the saved run if you asked for it and takes the checkpoints/ folder for writing. The destructor saves nothing: call Finish or Save first.",
            ),
            {
              throws: [
                [
                  "std::exception",
                  t(
                    "Un fichier est invalide, le projet décrit une équipe ou plusieurs simulations, un autre programme entraîne déjà ce dossier, ou aucune IA n’est enregistrée alors que learn vaut false.",
                    "A file is invalid, the project describes a team or several simulations, another program is already training this folder, or no AI is saved while learn is false.",
                  ),
                ],
              ],
            },
          ],
          [
            "Agent::ObservationSize",
            "std::size_t ObservationSize() const noexcept;",
            t("Le nombre de valeurs que lit Act : l’observation de task.json.", "The number of values Act reads: the observation of task.json."),
          ],
          [
            "Agent::ActionSize",
            "std::size_t ActionSize() const noexcept;",
            t("Le nombre de valeurs qu’écrit Act : les actions de task.json.", "The number of values Act writes: the actions of task.json."),
          ],
          [
            "Agent::RewardCount",
            "std::size_t RewardCount() const noexcept;",
            t("Le nombre de valeurs que lit Learn : les récompenses de task.json, dans l’ordre.", "The number of values Learn reads: the rewards of task.json, in order."),
          ],
        ],
      ],
      [
        t("À chaque pas", "At each step"),
        [
          [
            "Agent::Act",
            "void Act(float const* observation, float* action);",
            t(
              "Choisit l’action de ce pas. Pendant l’apprentissage, elle est tirée au hasard autour de ce que l’agent connaît. Ensuite, c’est la meilleure action connue.",
              "Chooses the action of this step. While learning, it is drawn at random around what the agent knows. Afterwards, it is the best known action.",
            ),
            {
              params: [
                ["observation", t("ObservationSize() valeurs.", "ObservationSize() values.")],
                [
                  "action",
                  t(
                    "Reçoit ActionSize() valeurs. Un choix est donné par son numéro et un bouton par 0 ou 1. Une valeur continue reste dans ses limites si task.json contient \"map\": \"clip\" ou \"tanh\".",
                    "Receives ActionSize() values. A choice is given by its number and a button by 0 or 1. A continuous value stays within its bounds when task.json says \"map\": \"clip\" or \"tanh\".",
                  ),
                ],
              ],
              throws: [
                ["std::logic_error", t("L’action précédente n’a pas été suivie d’un appel à Learn.", "The previous action was not followed by a call to Learn.")],
                ["std::invalid_argument", t("Une observation n’est pas un nombre fini.", "An observation is not a finite number.")],
              ],
            },
          ],
          [
            "Agent::Learn",
            "bool Learn(double const* rewards, StepEnd end, float const* nextObservation);",
            t(
              "Transmet le résultat du pas. Quand assez de pas sont réunis, les réseaux sont mis à jour pendant cet appel.",
              "Gives the result of the step. When enough steps are collected, the networks are updated during this call.",
            ),
            {
              params: [
                ["rewards", t("RewardCount() valeurs brutes. L’agent les multiplie lui-même par leurs poids.", "RewardCount() raw values. The agent multiplies them by their weights itself.")],
                ["end", t("Indique si l’épisode continue. Après une fin, votre programme commence un autre épisode.", "Whether the episode goes on. After an end, your program starts another episode.")],
                ["nextObservation", t("L’observation après le pas, avant le début d’un autre épisode.", "The observation after the step, before another episode starts.")],
              ],
              returns: t("true si les réseaux viennent d’être mis à jour.", "true when the networks have just been updated."),
              throws: [
                ["std::logic_error", t("Aucun appel à Act ne précède.", "No call to Act came before.")],
                ["std::invalid_argument", t("Une valeur n’est pas un nombre fini. Le pas n’est pas enregistré et vous pouvez rappeler Learn.", "A value is not a finite number. The step is not recorded and you may call Learn again.")],
                ["std::runtime_error", t("Une mise à jour ou un enregistrement a échoué. Après l’échec d’une mise à jour, le dernier bon agent est enregistré et Act continue avec lui.", "An update or a save failed. After a failed update, the last good agent is saved and Act goes on with it.")],
              ],
            },
          ],
        ],
      ],
      [
        t("Suivre et enregistrer", "Follow and save"),
        [
          [
            "Agent::Learning",
            "bool Learning() const noexcept;",
            t("true jusqu’à la fin de l’apprentissage : Finish, le bouton Stop de Studio ou l’option updates.", "true until the learning ends: Finish, the Stop button of Studio or the updates option."),
          ],
          [
            "Agent::Paused",
            "bool Paused() const noexcept;",
            t("true tant que Studio retient l’apprentissage. Votre programme continue.", "true while Studio holds the learning. Your program goes on."),
          ],
          [
            "Agent::Updates",
            "std::uint64_t Updates() const noexcept;",
            t("Le nombre de mises à jour depuis le début, reprises comprises.", "The number of updates since the start, resumed runs included."),
          ],
          [
            "Agent::RewardWeights",
            "std::vector<double> const& RewardWeights() const noexcept;",
            t("Les poids en vigueur, dans l’ordre de task.json. Studio peut les changer entre deux pas.", "The weights in force, in the order of task.json. Studio may change them between two steps."),
          ],
          [
            "Agent::Save",
            "void Save();",
            t("Enregistre l’agent maintenant. Les pas réunis depuis la dernière mise à jour n’en font pas partie.", "Saves the agent now. The steps collected since the last update are not part of it."),
          ],
          [
            "Agent::Finish",
            "void Finish();",
            t("Termine l’apprentissage, enregistre l’agent et libère checkpoints/. Act continue avec la meilleure action.", "Ends the learning, saves the agent and frees checkpoints/. Act goes on with the best action."),
          ],
        ],
      ],
    ],
  },
  {
    id: "environment",
    name: "Environment",
    header: "ppokit/environment/sdk.hpp",
    target: "PPOKit::Core",
    text: t(
      "Le contrat de votre simulation. Vous écrivez une classe avec les fonctions ci-dessous, sans classe de base, puis une macro l’exporte dans une bibliothèque que ppokit-run et Studio chargent.",
      "The contract of your simulation. You write a class with the functions below, without a base class, then a macro exports it in a library that ppokit-run and Studio load.",
    ),
    sample: [
      "environment.cpp",
      `#include "ppokit/environment/sdk.hpp"
#include "reach_layout.hpp"          // generated from task.json

class Reach final
{
public:
    Reach(std::filesystem::path const& project, std::uint64_t seed);
    void Reset(float* observation, float* world);
    ppokit::runtime::StepEnd Step(float const* action, float* observation, float* world,
                                  double* rewardChannels);
    void SetWeights(double const* weights);
    void Weights(double* weights) const;
};
PPOKIT_ENVIRONMENT(Reach, "reach", Layout::Observation::Size, Layout::Action::Size, 3, 0)`,
    ],
    guide: ["environment", t("Guide de la classe Environment", "Guide to the Environment class")],
    groups: [
      [
        t("Fonctions obligatoires", "Required functions"),
        [
          [
            "Reach::Reach",
            "Reach(std::filesystem::path const& project, std::uint64_t seed);",
            t("Crée la simulation.", "Creates the simulation."),
            {
              params: [
                ["project", t("Le dossier du projet, pour lire vos propres fichiers.", "The project folder, to read your own files.")],
                ["seed", t("La graine aléatoire. La même graine doit toujours donner les mêmes épisodes.", "The random seed. The same seed must always give the same episodes.")],
              ],
            },
          ],
          [
            "Reset",
            "void Reset(float* observation, float* world);",
            t("Commence un épisode et écrit la première observation.", "Starts an episode and writes the first observation."),
            {
              params: [
                ["observation", t("Reçoit l’observation de task.json, dans l’ordre.", "Receives the observation of task.json, in order.")],
                ["world", t("Reçoit les valeurs à dessiner, si vous en avez déclaré. Peut être nul.", "Receives the values to draw, if you declared some. May be null.")],
              ],
            },
          ],
          [
            "Step",
            "ppokit::runtime::StepEnd Step(float const* action, float* observation, float* world, double* rewardChannels);",
            t("Applique l’action et avance d’un pas.", "Applies the action and moves one step forward."),
            {
              params: [
                ["action", t("Les actions de task.json, dans l’ordre.", "The actions of task.json, in order.")],
                ["observation", t("Reçoit l’observation après le pas.", "Receives the observation after the step.")],
                ["world", t("Reçoit les valeurs à dessiner. Peut être nul.", "Receives the values to draw. May be null.")],
                ["rewardChannels", t("Reçoit chaque récompense, déjà multipliée par son poids.", "Receives each reward, already multiplied by its weight.")],
              ],
              returns: t("Running, Terminated ou Truncated.", "Running, Terminated or Truncated."),
            },
          ],
          [
            "SetWeights",
            "void SetWeights(double const* weights);",
            t("Reçoit les poids des récompenses, dans l’ordre de task.json. Studio peut les changer pendant l’entraînement.", "Receives the reward weights, in the order of task.json. Studio may change them during training."),
          ],
          [
            "Weights",
            "void Weights(double* weights) const;",
            t("Écrit les poids en vigueur.", "Writes the weights in force."),
          ],
        ],
      ],
      [
        t("Fonctions facultatives", "Optional functions"),
        [
          [
            "EpisodeMetrics",
            "static constexpr std::size_t MetricCount = 2;\nvoid EpisodeMetrics(double* metrics) const;",
            t("Écrit les mesures d’évaluation à la fin d’un épisode, dans l’ordre de « metrics » dans task.json.", "Writes the evaluation measures at the end of an episode, in the order of “metrics” in task.json."),
          ],
          [
            "ResetEvaluation",
            "void ResetEvaluation(std::uint32_t seed, std::uint32_t episode, std::uint32_t episodes, float* observation, float* world);",
            t("Choisit le départ de chaque épisode d’évaluation. Sans elle, l’évaluation utilise Reset.", "Chooses the start of each evaluation episode. Without it, evaluation uses Reset."),
            {
              params: [
                ["seed", t("La graine de l’évaluation.", "The seed of the evaluation.")],
                ["episode", t("Le numéro de l’épisode.", "The number of the episode.")],
                ["episodes", t("Le nombre total d’épisodes.", "The total number of episodes.")],
              ],
            },
          ],
          [
            "ApplyCurriculumStage",
            "void ApplyCurriculumStage(std::string const& name, std::string const& payload);",
            t("Règle la difficulté du niveau en cours. payload contient le texte JSON écrit pour ce niveau dans curriculum.json.", "Sets the difficulty of the current level. payload holds the JSON text written for this level in curriculum.json."),
          ],
          [
            "Teacher",
            "void Teacher(float* action);",
            t("Écrit ce que ferait un contrôleur que vous connaissez déjà : un PID, une règle, un planificateur. L’IA peut apprendre à le copier, puis lui être comparée. Pour un seul agent.", "Writes what a controller you already have would do: a PID, a rule, a planner. The AI can learn to copy it, then be compared with it. For a single agent."),
          ],
          [
            "SetLearning",
            "void SetLearning(bool learning);",
            t("Indique si les épisodes suivants servent à apprendre ou seulement à jouer.", "Says whether the following episodes are used to learn or only to play."),
          ],
          [
            "TrainingState",
            "std::string TrainingState() const;\nvoid RestoreTrainingState(std::string const& state);",
            t("Enregistrent et rétablissent un état propre à votre simulation avec l’entraînement. Un texte vide signifie un nouvel entraînement.", "Save and restore a state of your simulation with the training run. An empty text means a fresh run."),
          ],
          [
            "ParallelInstances",
            "static constexpr bool ParallelInstances = true;",
            t("Permet de faire avancer plusieurs simulations sur plusieurs threads. Vos objets ne doivent alors partager aucune donnée modifiable.", "Lets several simulations step on several threads. Your objects must then share no data that can change."),
          ],
        ],
      ],
      [
        t("Pour une équipe", "For a team"),
        [
          [
            "Agents",
            "static constexpr std::size_t Agents = 9;",
            t("Le nombre maximal d’agents. Chaque tableau contient alors une ligne par agent.", "The largest number of agents. Every array then holds one row per agent."),
          ],
          [
            "Reset (team)",
            "void Reset(float* observations, std::uint8_t* available, float* world);",
            t("Commence un épisode pour toute l’équipe. available reçoit 1 pour chaque agent présent et 0 pour les autres.", "Starts an episode for the whole team. available receives 1 for each agent that is present and 0 for the others."),
          ],
          [
            "Step (team)",
            "ppokit::runtime::StepEnd Step(float const* actions, float* observations, std::uint8_t* available, float* world, double* rewards, double* rewardChannels);",
            t("Fait avancer toute l’équipe d’un pas.", "Moves the whole team one step forward."),
            {
              params: [
                ["rewards", t("Reçoit la récompense totale de chaque agent.", "Receives the total reward of each agent.")],
                ["rewardChannels", t("Reçoit le détail des récompenses, pour les courbes.", "Receives the detail of the rewards, for the curves.")],
              ],
            },
          ],
          [
            "BeginStep",
            "void BeginStep(float* observations, std::uint8_t* available, float* world);",
            t("Facultative. Réécrit les observations quand le monde change entre deux pas. Elle est appelée avant chaque pas, sauf le premier de l’épisode.", "Optional. Rewrites the observations when the world changes between two steps. It is called before each step, except the first of an episode."),
          ],
        ],
      ],
      [
        t("Exporter la classe", "Export the class"),
        [
          [
            "PPOKIT_ENVIRONMENT",
            "#define PPOKIT_ENVIRONMENT(Class, TaskName, ObservationSize, ActionSize, RewardChannels, WorldSize)",
            t("Exporte la classe dans la bibliothèque. Une exception levée dans une de vos fonctions arrête l’entraînement et affiche son message.", "Exports the class in the library. An exception thrown by one of your functions stops training and prints its message."),
            {
              params: [
                ["TaskName", t("Le nom écrit dans task.json.", "The name written in task.json.")],
                ["ObservationSize, ActionSize, RewardChannels", t("Les tailles, prises dans le fichier généré.", "The sizes, taken from the generated file.")],
                ["WorldSize", t("Le nombre de valeurs de world, ou 0 sans affichage.", "The number of values in world, or 0 without a display.")],
              ],
            },
          ],
        ],
      ],
      [
        t("Pour un jeu à deux camps (self-play)", "For a game with two sides (self-play)"),
        [
          [
            "Match",
            "void Match(PpokitMatchV1& call);",
            t("Fait jouer l’adversaire. PPOStudio appelle cette fonction pour quatre demandes : préparer la partie, lire ce que voit l’adversaire, donner son coup et demander le résultat. Depuis la version 2.7.", "Hosts the opponent. PPOStudio calls this function for four requests: prepare the game, read what the opponent sees, give its move, then ask for the result. Since version 2.7."),
            {
              params: [
                ["call.operation", t("La demande : PPOKIT_MATCH_BEGIN, OBSERVE, ACTIONS ou RESULT.", "The request: PPOKIT_MATCH_BEGIN, OBSERVE, ACTIONS or RESULT.")],
                ["call.script", t("Le nom du script à jouer. Vide si l’adversaire est une ancienne IA.", "The name of the script to play. Empty when the opponent is an earlier AI.")],
                ["call.result", t("À remplir à la fin : 1 si l’IA gagne, 0 pour un nul, -1 si elle perd.", "To fill in at the end: 1 if the AI wins, 0 for a draw, -1 if it loses.")],
              ],
            },
          ],
          [
            "PPOKIT_OPPONENT",
            "#define PPOKIT_OPPONENT(Class)",
            t("Exporte la fonction Match. Écrivez cette ligne après PPOKIT_ENVIRONMENT et incluez ppokit/environment/opponent.h.", "Exports the function Match. Write this line after PPOKIT_ENVIRONMENT and include ppokit/environment/opponent.h."),
          ],
        ],
      ],
    ],
  },
  {
    id: "step-end",
    name: "StepEnd",
    header: "ppokit/runtime/step_end.hpp",
    target: "PPOKit::Core",
    text: t(
      "Le résultat d’un pas : l’épisode continue, il est vraiment fini, ou il a été interrompu. Agent et Environment utilisent le même type.",
      "The result of a step: the episode goes on, it really ended, or it was stopped. Agent and Environment use the same type.",
    ),
    groups: [
      [
        t("Valeurs", "Values"),
        [
          ["StepEnd::Running", "Running", t("L’épisode continue.", "The episode goes on.")],
          ["StepEnd::Terminated", "Terminated", t("L’épisode est vraiment fini, par une réussite ou un échec. Aucune récompense ne peut suivre.", "The episode really ended, in a success or a failure. No reward can follow.")],
          ["StepEnd::Truncated", "Truncated", t("L’épisode a été interrompu, par exemple par la limite de temps. La suite avait encore de la valeur.", "The episode was stopped, for example by the time limit. What came next still had value.")],
        ],
      ],
      [
        t("Fonction", "Function"),
        [
          [
            "EndsEpisode",
            "constexpr bool EndsEpisode(StepEnd end) noexcept",
            t("true si le pas est le dernier de l’épisode.", "true when the step is the last one of its episode."),
          ],
        ],
      ],
    ],
  },
  {
    id: "task-layout",
    name: "TaskLayout",
    header: t("fichier généré à partir de task.json", "file generated from task.json"),
    text: t(
      "Les tailles, les positions et les noms de votre projet, sous forme de constantes C++. CMake régénère ce fichier dès que task.json change. Voici celui de l’exemple Cart.",
      "The sizes, positions and names of your project, as C++ constants. CMake generates this file again as soon as task.json changes. This is the one of the Cart example.",
    ),
    sample: [
      "environment.cpp",
      `#include "cart_layout.hpp"
using Layout = cart::TaskLayout;

observation[std::size_t(Layout::Observation::Slot::Position)] = position;
observation[std::size_t(Layout::Observation::Slot::Speed)] = speed;`,
    ],
    groups: [
      [
        t("Constantes", "Constants"),
        [
          ["Observation::Size", "static constexpr std::size_t Size = 2;", t("Le nombre de valeurs de l’observation.", "The number of values of the observation.")],
          ["Observation::Slot", "enum class Slot : std::size_t { Position, Speed, Count };", t("La position de chaque valeur, dans l’ordre du tableau. Les noms sont ceux de task.json.", "The place of each value, in the order of the array. The names are those of task.json.")],
          ["Action::Size", "static constexpr std::size_t Size = 1;", t("Le nombre de valeurs de l’action.", "The number of values of the action.")],
          ["Action::Component", "enum class Component : std::size_t { Push, Count };", t("La position de chaque action.", "The place of each action.")],
          ["Reward::Channel", "enum class Channel : std::size_t { Stopped, Distance, Count };", t("La position de chaque récompense.", "The place of each reward.")],
          ["Reward::DefaultWeights", "static constexpr std::array<double, Count> DefaultWeights{1.0, 1.0};", t("Les poids écrits dans task.json.", "The weights written in task.json.")],
          ["TaskLayout::SemanticHash", "static constexpr std::uint64_t SemanticHash = 0xca27f3d0b6d1f020ULL;", t("L’empreinte de task.json. ppokit-run refuse une bibliothèque compilée pour un autre task.json.", "The fingerprint of task.json. ppokit-run refuses a library built for another task.json.")],
        ],
      ],
    ],
  },
  {
    id: "view",
    name: "View",
    header: "ppokit/view/sdk.hpp",
    target: "PPOKit::View",
    text: t(
      "L’affichage de votre simulation dans ppokit-viewer et dans Studio. Un observateur envoie des images, une vue les dessine.",
      "The display of your simulation in ppokit-viewer and Studio. An observer sends frames, a view draws them.",
    ),
    sample: [
      "visualiser.cpp",
      `#include "ppokit/view/sdk.hpp"

class FlightView final
{
public:
    static char const* Name() { return "flight"; }
    explicit FlightView(std::string const& configJson);
    void Receive(ppokit::view::Frame const& frame);
    void Input(PpokitViewInput const& input);
    void Render(ppokit::view::Canvas const& canvas);
};
PPOKIT_VIEWS(FlightView)`,
    ],
    guide: ["view", t("Guide de l’affichage", "Guide to the display")],
    groups: [
      [
        t("Votre classe", "Your class"),
        [
          ["Name", "static char const* Name()", t("Le nom de la vue, pour l’option --view-name de ppokit-viewer.", "The name of the view, for the --view-name option of ppokit-viewer.")],
          ["Receive", "void Receive(ppokit::view::Frame const& frame);", t("Reçoit la dernière image de la simulation.", "Receives the latest frame of the simulation.")],
          ["Input", "void Input(PpokitViewInput const& input);", t("Reçoit la souris : sa position, son déplacement avec le bouton gauche et la molette. Elle peut rester vide.", "Receives the mouse: its position, its movement with the left button, and the wheel. It may stay empty.")],
          ["Render", "void Render(ppokit::view::Canvas const& canvas);", t("Dessine l’image.", "Draws the picture.")],
          ["PPOKIT_VIEWS", "#define PPOKIT_VIEWS(...)", t("Exporte une à quatre vues.", "Exports one to four views.")],
        ],
      ],
      [
        "Canvas",
        [
          ["Canvas::Width", "float Width() const noexcept\nfloat Height() const noexcept", t("La taille de l’image, en pixels. L’origine est en haut à gauche.", "The size of the picture, in pixels. The origin is at the top left.")],
          ["Canvas::Clear", "void Clear(PpokitColor color) const", t("Remplit l’image. Une couleur s’écrit 0xRRGGBBAA.", "Fills the picture. A colour is written 0xRRGGBBAA.")],
          ["Canvas::Line", "void Line(float x0, float y0, float x1, float y1, float thickness, PpokitColor color) const", t("Trace un trait.", "Draws a line.")],
          ["Canvas::Circle", "void Circle(float x, float y, float radius, bool filled, PpokitColor color) const", t("Trace un cercle, plein ou non.", "Draws a circle, filled or not.")],
          ["Canvas::Rectangle", "void Rectangle(float x, float y, float width, float height, bool filled, PpokitColor color) const", t("Trace un rectangle, plein ou non.", "Draws a rectangle, filled or not.")],
          ["Canvas::Triangle", "void Triangle(float x0, float y0, float x1, float y1, float x2, float y2, PpokitColor color) const", t("Trace un triangle plein.", "Draws a filled triangle.")],
          ["Canvas::Text", "void Text(std::string const& text, float x, float y, float size, PpokitColor color) const", t("Écrit un texte.", "Writes a text.")],
          ["Canvas::TextWidth", "float TextWidth(std::string const& text, float size) const", t("La largeur d’un texte, en pixels.", "The width of a text, in pixels.")],
          ["Canvas::Raw", "PpokitDraw const& Raw() const noexcept", t("Donne accès au dessin en 3D : caméra, traits, sphères, boîtes, triangles, grille et modèles glTF ou OBJ.", "Gives access to 3D drawing: camera, lines, spheres, boxes, triangles, grid, and glTF or OBJ models.")],
        ],
      ],
      [
        "Frame",
        [
          ["Frame::Value", "float Value(std::string_view name, std::uint32_t agent, std::uint32_t index, float fallback = 0.F) const noexcept", t("La valeur numéro index de l’agent, dans le port nommé. fallback est renvoyée si elle n’existe pas.", "Value number index of the agent, on the named port. fallback is returned when it does not exist.")],
          ["Frame::Find", "Port const* Find(std::string_view name) const noexcept", t("Le port de ce nom, ou un pointeur nul.", "The port of this name, or a null pointer.")],
        ],
      ],
      [
        "FrameSender",
        [
          [
            "FrameSender::FrameSender",
            "FrameSender(sdk::Config const& config, std::vector<FramePort> ports, std::uint32_t maximumAgents = 16)",
            t("Prépare l’envoi des images vers le Viewer, sur cet ordinateur.", "Prepares the sending of frames to the Viewer, on this computer."),
            {
              params: [
                ["config", t("La configuration du bloc : « port » (47000 par défaut) et « rate », en images par seconde (30 par défaut).", "The configuration of the block: “port” (47000 by default) and “rate”, in frames per second (30 by default).")],
                ["ports", t("Les entrées de l’observateur, avec leur nombre de valeurs par agent.", "The inputs of the observer, with their number of values per agent.")],
              ],
            },
          ],
          ["FrameSender::Send", "bool Send(sdk::Call const& call) noexcept", t("Envoie une image quand la cadence le permet et indique si elle est partie. Aucune mémoire n’est allouée.", "Sends a frame when the rate allows and says whether it went out. No memory is allocated.")],
        ],
      ],
    ],
  },
  {
    id: "component",
    name: "Component",
    header: "ppokit/component/sdk.hpp",
    target: "PPOKit::ComponentSdk",
    text: t(
      "La classe de base d’un bloc de réseau écrit par vous. Le bloc apparaît dans Studio à côté des blocs fournis, avec ses entrées, ses sorties et ses réglages.",
      "The base class of a network block you write yourself. The block appears in Studio beside the provided blocks, with its inputs, outputs and settings.",
    ),
    sample: [
      "scale.cpp",
      `#include "ppokit/component/sdk.hpp"

class Scale final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("scale", 1);
        manifest.Input("x", {"N"}).Output("y", {"N"});
        manifest.Number("factor", 1.0, 0.0, 10.0);
        return manifest;
    }
    Scale(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& shapes, std::uint64_t)
        : size_(shapes["N"]), factor_(static_cast<float>(config.Number("factor"))) {}
    void Forward(ppokit::sdk::Call const& call) override
    {
        for (std::size_t i = 0; i < size_; ++i) call.Output(0)[i] = factor_ * call.Input(0)[i];
    }

private:
    std::size_t size_;
    float factor_;
};
PPOKIT_COMPONENTS(Scale)`,
    ],
    more: ["reference/blocks", t("Tous les blocs, et comment en écrire un (en anglais)", "Every block, and how to write one")],
    groups: [
      [
        "Manifest",
        [
          ["Manifest::Manifest", "Manifest(std::string name, std::uint32_t version)", t("Donne le nom du bloc et sa version.", "Gives the name of the block and its version.")],
          ["Manifest::Input", "Manifest& Input(std::string name, std::vector<Dimension> shape, std::string mask = {})", t("Ajoute une entrée. Une dimension est un nombre, ou un symbole comme \"N\" que le branchement fixe.", "Adds an input. A dimension is a number, or a symbol such as \"N\" that the wiring sets.")],
          ["Manifest::Output", "Manifest& Output(std::string name, std::vector<Dimension> shape, std::string mask = {})", t("Ajoute une sortie.", "Adds an output.")],
          ["Manifest::Mask", "Manifest& Mask(std::string name, std::vector<Dimension> shape)", t("Ajoute une entrée qui indique quelles entités sont présentes, un octet par entité.", "Adds an input that says which entities are present, one byte per entity.")],
          ["Manifest::Number", "Manifest& Number(std::string name, double defaultValue, double minimum, double maximum)\nManifest& Integer(std::string name, long long defaultValue, long long minimum, long long maximum)\nManifest& Flag(std::string name, bool defaultValue)", t("Ajoutent un réglage, avec sa valeur par défaut et ses limites. Studio l’affiche.", "Add a setting, with its default value and its limits. Studio shows it.")],
          ["Manifest::Differentiable", "Manifest& Differentiable()", t("Annonce que le bloc fournit Backward. L’apprentissage peut alors le traverser.", "Says that the block provides Backward. Learning can then go through it.")],
          ["Manifest::Trainable", "Manifest& Trainable()", t("Annonce des paramètres que l’optimiseur de PPOStudio met à jour.", "Declares parameters that the optimizer of PPOStudio updates.")],
          ["Manifest::Stateful", "Manifest& Stateful()", t("Annonce une mémoire, remise à zéro au début de chaque épisode.", "Declares a memory, reset at the start of each episode.")],
          ["Manifest::Batch", "Manifest& Batch()", t("Annonce que Forward traite plusieurs lignes en un appel. Sans cette ligne, il en reçoit une seule.", "Says that Forward handles several rows in one call. Without it, it receives a single row.")],
          ["Manifest::Observer", "Manifest& Observer()", t("Annonce un bloc qui regarde seulement, comme celui qui envoie les images au Viewer.", "Declares a block that only watches, such as the one that sends frames to the Viewer.")],
        ],
      ],
      [
        t("Fonctions à écrire", "Functions to write"),
        [
          ["Component::Forward", "virtual void Forward(Call const& call) = 0;", t("Calcule les sorties. C’est la seule fonction obligatoire.", "Computes the outputs. It is the only required function.")],
          ["Component::Backward", "virtual void Backward(GradientCall const& /*call*/)", t("Ajoute les gradients des entrées et des paramètres.", "Adds the gradients of the inputs and of the parameters.")],
          ["Component::Parameters", "virtual float* Parameters(std::size_t& /*count*/)", t("Donne l’adresse des paramètres et leur nombre.", "Gives the address of the parameters and their number.")],
          ["Component::CacheSize", "virtual std::size_t CacheSize(std::uint32_t /*batch*/) const { return 0; }", t("La mémoire, en octets, que Forward garde pour Backward.", "The memory, in bytes, that Forward keeps for Backward.")],
          ["Component::Reset", "virtual void Reset(std::uint32_t /*agentSlot*/, std::uint64_t /*seed*/) {}", t("Remet à zéro la mémoire d’un agent.", "Resets the memory of one agent.")],
        ],
      ],
      [
        t("Données d’un appel", "Data of a call"),
        [
          ["Call::Input", "float const* Input(std::size_t port) const noexcept", t("Les valeurs d’une entrée, dans l’ordre de Describe.", "The values of an input, in the order of Describe.")],
          ["Call::Output", "float* Output(std::size_t port) const noexcept", t("Où écrire une sortie.", "Where to write an output.")],
          ["Call::Batch", "std::uint32_t Batch() const noexcept", t("Le nombre de lignes de l’appel.", "The number of rows of the call.")],
          ["Config::Number", "double Number(std::string const& name) const\nlong long Integer(std::string const& name) const\nbool Flag(std::string const& name) const", t("Lisent un réglage choisi dans Studio.", "Read a setting chosen in Studio.")],
          ["Shapes::operator[]", "std::size_t operator[](std::string const& symbol) const", t("La taille d’une dimension symbolique, par exemple shapes[\"N\"].", "The size of a symbolic dimension, for example shapes[\"N\"].")],
        ],
      ],
      [
        t("Exporter le bloc", "Export the block"),
        [["PPOKIT_COMPONENTS", "#define PPOKIT_COMPONENTS(...)", t("Exporte un à huit blocs dans la bibliothèque.", "Exports one to eight blocks in the library.")]],
      ],
    ],
  },
  {
    id: "policy",
    name: "Policy",
    header: "ppokit/network/network_library.hpp",
    target: "PPOKit::Network, PPOKit::Schema",
    text: t(
      "Utiliser depuis C++ une IA entraînée avec ppokit-run, sans l’exporter ni la laisser apprendre. Pour un produit fini, préférez l’export en C.",
      "Use from C++ an AI trained with ppokit-run, without exporting it or letting it learn. For a finished product, prefer the C export.",
    ),
    sample: [
      "main.cpp",
      `#include "ppokit/network/network_library.hpp"
#include "ppokit/schema/task_schema.hpp"

auto const task = ppokit::schema::LoadTaskSchema("cart/task.json");
auto const library = ppokit::network::NetworkLibrary::Open("ppokit_graph_network", "cart", &task);
ppokit::network::Policy policy(library, "cart", "cart/checkpoints/policy.ppokit");

policy.StartEpisode();
policy.Act(observation, action, true);`,
    ],
    groups: [
      [
        t("Ouvrir", "Open"),
        [
          ["LoadTaskSchema", "TaskSchema LoadTaskSchema(std::filesystem::path const& path);", t("Lit et vérifie un fichier task.json.", "Reads and checks a task.json file.")],
          [
            "NetworkLibrary::Open",
            "static std::shared_ptr<NetworkLibrary const> Open(std::string const& reference, std::filesystem::path const& directory = {}, schema::TaskSchema const* task = nullptr);",
            t("Charge la bibliothèque qui calcule les réseaux.", "Loads the library that computes the networks."),
            {
              params: [
                ["reference", t("Un chemin, ou un nom sans extension cherché dans directory.", "A path, or a name without extension searched in directory.")],
                ["task", t("Obligatoire avec ppokit_graph_network, la bibliothèque fournie.", "Required with ppokit_graph_network, the provided library.")],
              ],
              throws: [["std::runtime_error", t("Le fichier est absent, n’est pas une bibliothèque de réseau ou vient d’une version incompatible.", "The file is missing, is not a network library or comes from an incompatible version.")]],
            },
          ],
          ["Policy::Policy", "Policy(std::shared_ptr<NetworkLibrary const> library, std::filesystem::path const& project, std::filesystem::path const& policyFile);", t("Ouvre l’IA enregistrée d’un projet.", "Opens the saved AI of a project."), { throws: [["std::runtime_error", t("La raison donnée par la bibliothèque.", "The reason given by the library.")]] }],
        ],
      ],
      [
        t("Utiliser", "Use"),
        [
          ["Policy::StartEpisode", "void StartEpisode();", t("À appeler avant le premier Act de chaque épisode. Une IA avec mémoire oublie alors l’épisode précédent.", "Call it before the first Act of every episode. An AI with a memory then forgets the previous episode.")],
          ["Policy::Act", "void Act(float const* observation, float* action, bool deterministic);", t("Écrit l’action pour cette observation. Avec deterministic à true, c’est toujours la meilleure action connue.", "Writes the action for this observation. With deterministic set to true, it is always the best known action.")],
          ["TeamPolicy::Act", "void Act(float const* observations, std::uint8_t const* available, float* actions);", t("La même chose pour une équipe, avec une ligne par agent. Créez alors un TeamPolicy, avec les mêmes paramètres.", "The same for a team, with one row per agent. Create a TeamPolicy instead, with the same parameters.")],
        ],
      ],
    ],
  },
  {
    id: "exported-c",
    name: "agent.h",
    header: t("fichier écrit par ppokit-run export", "file written by ppokit-run export"),
    text: t(
      "L’IA exportée : un seul fichier C99, sans PPOStudio, sans autre bibliothèque et sans allocation de mémoire. L’option --name change le préfixe policy.",
      "The exported AI: a single C99 file, without PPOStudio, without any other library and without memory allocation. The --name option changes the policy prefix.",
    ),
    sample: [
      "main.c",
      `#define POLICY_IMPLEMENTATION   /* in one source file only */
#include "agent.h"

policy_state state;
policy_reset(&state);
if (policy_act(&state, observation, action) != POLICY_OK) stop_safely();`,
    ],
    guide: ["export", t("Guide de l’export", "Guide to the export")],
    groups: [
      [
        t("Fonctions", "Functions"),
        [
          ["policy_reset", "void policy_reset(policy_state* state);", t("À appeler au début de chaque épisode. Gardez un policy_state par agent.", "Call it at the start of every episode. Keep one policy_state per agent.")],
          [
            "policy_act",
            "int policy_act(policy_state* state, const float* observation, float* action);",
            t("Prend une décision.", "Makes one decision."),
            {
              params: [
                ["observation", t("POLICY_OBSERVATION_SIZE valeurs, dans l’ordre écrit en tête du fichier.", "POLICY_OBSERVATION_SIZE values, in the order written at the top of the file.")],
                ["action", t("Reçoit POLICY_ACTION_SIZE valeurs. En cas de refus, l’action est neutre.", "Receives POLICY_ACTION_SIZE values. After a refusal, the action is neutral.")],
              ],
              returns: t("POLICY_OK, POLICY_BAD_INPUT si une observation n’est pas valable, ou POLICY_BAD_OUTPUT si le calcul a débordé.", "POLICY_OK, POLICY_BAD_INPUT when an observation is not valid, or POLICY_BAD_OUTPUT when the computation overflowed."),
            },
          ],
          ["policy_self_test", "int policy_self_test(float* largest_difference);", t("Rejoue des décisions connues et renvoie le nombre d’erreurs. Elle se trouve dans agent_test.c, écrit à côté du fichier.", "Replays known decisions and returns the number of failures. It is in agent_test.c, written beside the file.")],
        ],
      ],
      [
        t("Constantes", "Constants"),
        [
          ["POLICY_OBSERVATION_SIZE", "#define POLICY_OBSERVATION_SIZE 2\n#define POLICY_ACTION_SIZE 1", t("Le nombre de valeurs lues et écrites, ici pour Cart.", "The number of values read and written, here for Cart.")],
          ["POLICY_POLICY_SHA256", "#define POLICY_POLICY_UPDATE 20", t("La mise à jour de l’entraînement dont vient l’IA. POLICY_POLICY_SHA256 donne l’empreinte de son fichier.", "The training update the AI comes from. POLICY_POLICY_SHA256 gives the fingerprint of its file.")],
        ],
      ],
    ],
  },
  {
    id: "cmake",
    name: "CMake",
    header: "find_package(PPOStudio CONFIG REQUIRED)",
    kind: "sh",
    text: t(
      "Le paquet CMake du SDK. Indiquez le dossier du SDK avec CMAKE_PREFIX_PATH, puis liez la bibliothèque dont vous avez besoin.",
      "The CMake package of the SDK. Give the folder of the SDK with CMAKE_PREFIX_PATH, then link the library you need.",
    ),
    sample: [
      "CMakeLists.txt",
      `find_package(PPOStudio CONFIG REQUIRED)
add_library(cart_environment SHARED environment.cpp)
target_link_libraries(cart_environment PRIVATE PPOKit::Core)
ppokit_bind_task_contract(TARGET cart_environment TASK task.json HEADER cart_layout.hpp)`,
    ],
    more: ["reference/cmake-package", t("Documentation du paquet CMake (en anglais)", "CMake package documentation")],
    groups: [
      [
        t("Bibliothèques", "Libraries"),
        [
          ["PPOKit::Core", "PPOKit::Core", t("Les en-têtes seuls. Suffisante pour une classe Environment.", "The headers only. Enough for an Environment class.")],
          ["PPOKit::Host", "PPOKit::Host", t("La classe Agent. Le programme a aussi besoin de ppokit_graph_network quand il s’exécute.", "The Agent class. The program also needs ppokit_graph_network when it runs.")],
          ["PPOKit::View", "PPOKit::View", t("L’affichage dans le Viewer.", "The display in the Viewer.")],
          ["PPOKit::ComponentSdk", "PPOKit::ComponentSdk", t("Les en-têtes pour écrire un bloc de réseau.", "The headers to write a network block.")],
          ["PPOKit::Network", "PPOKit::Network", t("Le chargement d’une IA entraînée.", "The loading of a trained AI.")],
          ["PPOKit::Schema", "PPOKit::Schema", t("La lecture de task.json, de project.json et des évaluations.", "The reading of task.json, project.json and the evaluations.")],
        ],
      ],
      [
        t("Fonctions", "Functions"),
        [
          ["ppokit_bind_task_contract", "ppokit_bind_task_contract(TARGET <cible> TASK <task.json> HEADER <layout.hpp>)", t("Génère le fichier des tailles et lie la bibliothèque à son task.json. À appeler pour chaque classe Environment.", "Generates the file of sizes and binds the library to its task.json. Call it for each Environment class.")],
          ["ppokit_generate_task_layout", "ppokit_generate_task_layout(TARGET <cible> TASK <task.json> HEADER <layout.hpp>)", t("Génère seulement le fichier des tailles, par exemple pour un programme qui garde sa boucle.", "Generates only the file of sizes, for example for a program that keeps its own loop.")],
          ["ppokit_embed_files", "ppokit_embed_files(TARGET <cible> HEADER <files.hpp> NAMESPACE <ns> FILES <Nom> <fichier> ...)", t("Place des fichiers dans des constantes C++, pour que le programme ne dépende pas du dossier où il est lancé.", "Puts files in C++ constants, so that the program does not depend on the folder it starts from.")],
          ["ppokit_register_program", "ppokit_register_program(<cible>)", t("Permet à Studio de retrouver un programme par son nom. Appelez ppokit_write_program_registry() une fois à la fin du CMakeLists.txt.", "Lets Studio find a program by its name. Call ppokit_write_program_registry() once at the end of CMakeLists.txt.")],
        ],
      ],
    ],
  },
];
// "Agent::Act" is at #ref/agent/Act.
const refPage = (entry) => "ref/" + entry.id;
const refAnchor = (entry, name) =>
  refPage(entry) + "/" + name.replace(entry.name + "::", "").replace(/[^\w]+/g, "-").replace(/-$/, "");
const members = (entry) => entry.groups.flatMap(([, list]) => list);
// A signature on one line in the headers is cut at its parameters when it is long.
function layout(signature) {
  return signature
    .split("\n")
    .map((line) => {
      const open = line.indexOf("(");
      if (line.length <= 76 || open < 0 || line.startsWith("#")) return line;
      const close = line.lastIndexOf(")");
      const inside = line.slice(open + 1, close).split(/, (?![^<]*>)/);
      return line.slice(0, open + 1) + "\n    " + inside.join(",\n    ") + line.slice(close);
    })
    .join("\n");
}
function signature(parent, text, kind) {
  const pre = node(parent, "pre", "", "signature");
  pre.tabIndex = 0;
  paint(node(pre, "code"), layout(kind === "sh" && !french ? text.replace(/<cible>/g, "<target>").replace("<Nom> <fichier>", "<Name> <file>") : text), kind);
}
function referencePage(section, entry) {
  const facts = node(section, "dl", "", "facts");
  for (const [name, value] of [
    [entry.kind === "sh" ? t("À écrire dans CMakeLists.txt", "To write in CMakeLists.txt") : t("En-tête", "Header"), entry.header],
    [t("Bibliothèque CMake", "CMake library"), entry.target],
  ])
    if (value) {
      const row = node(facts, "div");
      node(row, "dt", name);
      node(node(row, "dd"), "code", value);
    }
  if (entry.sample) codeBlock(section, entry.sample[1], entry.sample[0], french, { whole: true });
  const actions = node(section, "p", "", "either");
  if (entry.guide) link(actions, entry.guide[1], "#" + entry.guide[0]);
  if (entry.more) link(actions, entry.more[1], at("manual", "&page=" + entry.more[0]));
  if (!actions.childNodes.length) actions.remove();
  for (const [title, list] of entry.groups) {
    node(section, "h3", title);
    for (const [name, code, text, detail = {}] of list) {
      const box = node(section, "div", "", "member");
      box.id = refAnchor(entry, name);
      link(node(box, "h4"), name, "#" + box.id);
      if (code !== name) signature(box, code, entry.kind || "c");
      node(box, "p", text);
      const about = [
        [t("Paramètres", "Parameters"), detail.params],
        [t("Renvoie", "Returns"), detail.returns && [["", detail.returns]]],
        [t("Exceptions", "Throws"), detail.throws],
      ].filter(([, rows]) => rows);
      if (!about.length) continue;
      const table = node(box, "dl");
      for (const [label, rows] of about) {
        node(table, "dt", label);
        const cell = node(table, "dd");
        for (const [word, what] of rows) {
          const line = node(cell, "p");
          if (word) node(line, "code", word);
          line.append(what);
        }
      }
    }
  }
}
// Every name of the SDK, with a field to find one.
function referenceIndex(section) {
  const label = node(section, "label", t("Chercher une classe ou une fonction", "Find a class or a function"), "find");
  const field = node(label, "input");
  field.type = "search";
  field.placeholder = t("Act, Reset, Canvas, policy_act…", "Act, Reset, Canvas, policy_act…");
  const none = node(section, "p", t("Aucun nom de l’API ne correspond. ", "No name of the API matches. "), "none");
  const wider = link(none, t("Chercher dans toute la documentation", "Search all the documentation"), at("manual"));
  none.hidden = true;
  const groups = [];
  for (const entry of reference) {
    const group = node(section, "div", "", "names");
    const title = node(group, "h3");
    link(title, entry.name, "#" + refPage(entry));
    node(group, "p", entry.text);
    const list = node(group, "ul");
    for (const [name, , text] of members(entry)) {
      const item = node(list, "li");
      link(item, name, "#" + refAnchor(entry, name));
      item.dataset.words = (entry.name + " " + name + " " + text).toLowerCase();
    }
    groups.push([group, [...list.children]]);
  }
  field.oninput = () => {
    const words = field.value.trim().toLowerCase().split(/\s+/);
    let left = 0;
    for (const [group, items] of groups) {
      let here = 0;
      for (const item of items) {
        item.hidden = !words.every((w) => item.dataset.words.includes(w));
        here += !item.hidden;
      }
      group.hidden = !here;
      left += here;
    }
    none.hidden = left > 0;
    wider.href = at("manual", "&q=" + encodeURIComponent(field.value.trim()));
  };
}
