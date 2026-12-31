# Share the work between several PCs

[Documentation](../README.md) › Tutorials

A training is long, and another PC at home does nothing? Since version 2.10, it can help you. It plays a part of the trials, and the AI goes on learning on your PC. There is nothing to program or to rent: everything stays on your network.

![On the left, Studio trains the racing car on MyPC. On the right, the terminal of SecondPC shows that it helps MyPC.](../images/computers/train.gif)

**These films show two PCs simulated on one machine.** Each has its own cores, its name and its program. With two real PCs, you will see the same screens, but the gain will be different.

## What another PC can do

| Work | What goes to the other PC | When it helps |
|---|---|---|
| **Train** | a part of the simulations | the simulation is slow |
| **Find good settings** | whole trials, one by one | nearly always, as there are many trials |
| **Evaluate** | a part of the episodes | the evaluation is long |

The project, the AI and the saved files stay on your PC. You can add several PCs in the same way.

## 1. Prepare the other PC

You need two PCs on the same network, with the same system (two Windows or two Linux) and the same version of PPOStudio.

1. Copy to the other PC [the PPOStudio archive](../../downloads.html) that you already use, then extract it.
2. Start `ppokit-worker`, in the `bin` folder.
3. A code appears, for example `K7QM-4TXB-9RWD-2HPC`. Leave this program open.

On Windows, `ppokit-worker` opens a small window. On Linux, it writes in the terminal, as in our films.

## 2. Add it in Studio

![In Launch settings, the code of SecondPC is typed in the window Add a computer. The project is made shareable, then SecondPC accepts to help it.](../images/computers/add.gif)

1. On your PC, open your project in Studio and click **Launch settings**.
2. Click **Add a computer**, type the code, then click **Add**. You type it only once.
3. If Studio shows **This project cannot share its trainings yet**, click **Make it shareable**. This adds a line to `training.json`.
4. On the other PC, a question asks whether your project may run there. Answer **Allow** in the window, or type `a` in the terminal so that the question does not come back.
5. Studio measures what the other PC brings, then shows it. In our film: “With SecondPC: about 1.9x faster.” It is an estimate, made before the training.

**Accept only your own projects.** An accepted project can do on that PC all that you can do there yourself.

## 3. Train with several PCs

Click **Train**, as usual. Studio shares the simulations between the two PCs. The other PC shows `Helping MyPC` and the name of the project.

The example of the film is the [racing car in Python](car-racing.md). Its simulation computes the physics of a car: this is what takes time, so sharing it helps.

**You get the same AI.** With one or two PCs, a project made shareable gives the same numbers, to the last bit.

## 4. Find good settings with several PCs

![In the Console of Studio, the search compares fifteen settings. The trials made on the other PC end with on SecondPC, then the ranking appears.](../images/computers/tune.gif)

**Find good settings** trains 30 small AIs to compare 15 settings. Each trial can go to the other PC as a whole. So it helps even when the game is fast, as here with the [booster](catch-a-booster.md).

1. Open **Training**, then **Settings**.
2. Click **Find good settings**.
3. Open **Console** to follow the trials. Those of the other PC end with `(on SecondPC)`.

The ranking is the same as on one PC.

## 5. Evaluate with several PCs

Click **Evaluate**. The seeds of the evaluation are shared between the PCs, and the report is the same as on one. A game in Python is an exception: its evaluation stays on your PC.

## 6. Unplug a PC during the training

![SecondPC is stopped during the training. Studio says so and the training goes on on MyPC. SecondPC comes back, then helps again.](../images/computers/unplug.gif)

You can turn the other PC off at any time. PPOStudio drops the update in progress, goes back to the last completed one and continues on your PC. If the other PC comes back, it helps again from the next save.

To leave a PC alone without turning it off, uncheck its box in **Launch settings**. To keep some of its cores, click the pencil on its line and set **Threads**.

## In a terminal

Start `ppokit-worker` on the other PC, then, on yours:

```sh
ppokit-run computers add K7QM-4TXB-9RWD-2HPC
ppokit-run computers estimate --project .
ppokit-run train --project . --computers
ppokit-run tune --project . --parallel 2 --computers
ppokit-run eval --project . --computers
```

`estimate` says what the other PC would bring, without training anything. The other commands are in the [command line](../reference/cli.md#computers).

## When it brings nothing

Two PCs are not always twice as fast. Studio tells you before the training. Here are the most common cases:

| Situation | Why | What to do |
|---|---|---|
| the game is very fast, like Pong | the exchanges on the network cost more than the game | one PC is enough |
| the neural network is long to train | learning stays on your PC | a smaller network, or share **Find good settings** |
| only one simulation runs | there is nothing to share | raise `environments` in `training.json`, then compare the results |
| the project uses DQN, SAC or imitation | their training cannot be shared | share the evaluation |

## The other PC does not appear

1. Check that both PCs are on the same network. A guest Wi-Fi or a VPN often separates them.
2. If Windows asks whether `ppokit-run` may use the network, allow private networks. On Linux, open ports 47810 to 47813, in TCP and UDP.
3. Still nothing? In the window that adds a PC, click **It does not appear** to read the address of your PC. On the other one, click **Connect by address...** and type it, or start `ppokit-worker --connect ADDRESS`.

To check everything at once, run `ppokit-run computers check` on your PC. On Windows, double-click `test-two-computers.cmd`. This test compares one PC with two, asks you to unplug the other one, then writes a report.

## A game in Python

The other PC must have Python and the libraries of the game. Your `.venv` folder is not sent. Install the libraries on the other PC, then name its Python before you start `ppokit-worker`:

```sh
export PPOSTUDIO_PYTHON="$HOME/apex/.venv/bin/python"
ppokit-worker
```

On Windows:

```powershell
$env:PPOSTUDIO_PYTHON = "$HOME\apex\.venv\Scripts\python.exe"
ppokit-worker
```

## What travels between the PCs

The exchanges are encrypted with the code. The project is sent by itself, without the files that usually hold secrets, such as `.env`, `.git` or private keys. Nothing goes through the Internet or through our servers.
