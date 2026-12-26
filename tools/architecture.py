"""Draw the architecture pictures of the site, in French and in English.

python tools/architecture.py    writes site/architecture/<name>-<language>.svg
"""
from pathlib import Path
from xml.sax.saxutils import escape

OUTPUT = Path('site/architecture')
WIDTH = 480
# What the user writes, our programs, the learning engine, what a training produces.
USER, PROGRAM, ENGINE, RESULT = '#7cc4ff', '#ffce7a', '#c9a6ff', '#6af2cd'
LINE, NOTE, PANEL = '#8fa4b8', '#b0c2d4', '#0f1926'


class Picture:
    def __init__(self, height, title):
        self.height, self.title, self.parts = height, title, []

    def text(self, x, y, words, size=14, color=NOTE, weight='normal', anchor='middle'):
        self.parts.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{weight}" '
                          f'text-anchor="{anchor}">{escape(words)}</text>')

    def box(self, x, y, width, color, name, *notes):
        """A box as high as its lines."""
        self.parts.append(f'<rect x="{x}" y="{y}" width="{width}" height="{36 + 19 * len(notes)}" rx="10" '
                          f'fill="{PANEL}" stroke="{color}" stroke-width="2"/>')
        self.text(x + width / 2, y + 24, name, 16, color, 'bold')
        for row, note in enumerate(notes):
            self.text(x + width / 2, y + 44 + 19 * row, note)

    def arrow(self, *points, both=False):
        path = ' '.join(f'{x},{y}' for x, y in points)
        start = ' marker-start="url(#tip)"' if both else ''
        self.parts.append(f'<polyline points="{path}" fill="none" stroke="{LINE}" stroke-width="2" '
                          f'stroke-linejoin="round" marker-end="url(#tip)"{start}/>')

    def save(self, name):
        tip = (f'<marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" '
               f'orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="{LINE}"/></marker>')
        (OUTPUT / f'{name}.svg').write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{self.height}" '
            f'viewBox="0 0 {WIDTH} {self.height}" font-family="Arial, Helvetica, sans-serif" role="img">\n'
            f'<title>{escape(self.title)}</title>\n<defs>{tip}</defs>\n' + '\n'.join(self.parts) + '\n</svg>\n',
            encoding='utf-8')


def whole(t):
    p = Picture(562, t('L’architecture de PPOStudio', 'The architecture of PPOStudio'))
    p.box(10, 10, 460, PROGRAM, 'ppokit-studio', t('dessine, lance et suit les entraînements',
                                                  'designs, starts and follows the trainings'))
    p.box(10, 116, 180, USER, t('Votre projet', 'Your project'), t('des fichiers JSON', 'JSON files'))
    p.box(290, 116, 180, USER, t('Votre programme', 'Your program'), t('C++ ou Python', 'C++ or Python'))
    p.box(10, 232, 460, PROGRAM, 'ppokit-run', t('mène la boucle d’entraînement', 'runs the training loop'))
    p.box(10, 358, 180, ENGINE, t('Le moteur', 'The engine'), t('réseaux, PPO, MAPPO', 'networks, PPO, MAPPO'))
    p.box(290, 358, 180, PROGRAM, 'ppokit-viewer', t('montre la simulation', 'shows the simulation'))
    p.box(10, 478, 220, RESULT, 'checkpoints/', t('courbes, sauvegardes,', 'curves, saves,'),
          t('meilleur agent', 'best agent'))
    p.box(250, 478, 220, RESULT, 'agent.h', t('l’agent seul, en C,', 'the agent alone, in C,'),
          t('sans PPOStudio', 'without PPOStudio'))
    p.arrow((100, 66), (100, 114))
    p.text(110, 95, t('modifie', 'edits'), anchor='start')
    p.arrow((215, 66), (215, 230))
    p.text(225, 95, t('lance, met en pause, arrête', 'starts, pauses, stops'), anchor='start')
    p.arrow((100, 172), (100, 230))
    p.arrow((380, 174), (380, 230), both=True)
    p.text(372, 194, 'actions', anchor='end')
    p.text(372, 213, t('observations, points', 'observations, rewards'), anchor='end')
    p.arrow((100, 290), (100, 356), both=True)
    p.text(110, 318, 'observations,', anchor='start')
    p.text(110, 337, 'actions', anchor='start')
    p.arrow((380, 288), (380, 356))
    p.text(372, 328, t('images', 'frames'), anchor='end')
    p.arrow((240, 288), (240, 446), (120, 446), (120, 476))
    p.arrow((240, 446), (360, 446), (360, 476))
    p.text(370, 466, 'export', anchor='start')
    return p


def ways(t):
    p = Picture(330, t('Trois façons de brancher un programme', 'Three ways to connect a program'))
    p.box(6, 10, 150, USER, t('Classe C++', 'C++ class'), 'Reset, Step')
    p.box(165, 10, 150, USER, t('Fichier Python', 'Python file'), 'make()')
    p.box(324, 10, 150, USER, t('Votre boucle', 'Your own loop'), 'Act, Learn')
    p.box(6, 130, 309, PROGRAM, 'ppokit-run', t('simule, entraîne, fait passer les examens', 'simulates, trains, holds the exams'))
    p.box(6, 260, 468, ENGINE, t('Le moteur d’apprentissage', 'The learning engine'),
          t('le même dans les trois cas', 'the same in the three cases'))
    p.arrow((81, 66), (81, 128), both=True)
    p.text(91, 102, t('bibliothèque', 'library'), anchor='start')
    p.arrow((240, 66), (240, 128), both=True)
    p.text(250, 102, t('processus', 'process'), anchor='start')
    p.arrow((160, 186), (160, 258), both=True)
    p.arrow((399, 66), (399, 258), both=True)
    p.text(389, 226, t('appels directs', 'direct calls'), anchor='end')
    return p


def loop(t):
    p = Picture(556, t('Un entraînement, étape par étape', 'A training, step by step'))
    steps = [
        (PROGRAM, t('1. Préparer', '1. Prepare'), t('lire le projet, charger la simulation,', 'read the project, load the simulation,'),
         t('construire le réseau', 'build the network')),
        (USER, t('2. Agir', '2. Act'), t('le réseau choisit, la simulation répond,', 'the network chooses, the simulation answers,'),
         t('dans un ou plusieurs épisodes à la fois', 'in one or several episodes at once')),
        (ENGINE, t('3. Apprendre', '3. Learn'), t('PPO ou MAPPO corrige le réseau', 'PPO or MAPPO corrects the network'),
         t('avec ce qui vient de se passer', 'with what just happened')),
        (RESULT, t('4. Écrire', '4. Write'), t('un point sur les courbes,', 'one point on the curves,'),
         t('et parfois une sauvegarde : LATEST', 'and sometimes a save: LATEST')),
        (PROGRAM, t('5. Examiner', '5. Exam'), t('de temps en temps, sur des épisodes fixes :', 'now and then, on fixed episodes:'),
         t('le meilleur agent reçu devient BEST', 'the best one that passes becomes BEST')),
    ]
    for row, (color, *words) in enumerate(steps):
        p.box(10, 10 + 114 * row, 380, color, *words)
        if row:
            p.arrow((200, 114 * row - 30), (200, 114 * row + 8))
    p.arrow((390, 503), (420, 503), (420, 161), (392, 161))
    p.text(450, 326, t('encore', 'again'))
    return p


if __name__ == '__main__':
    OUTPUT.mkdir(exist_ok=True)
    for draw in (whole, ways, loop):
        draw(lambda fr, en: fr).save(draw.__name__ + '-fr')
        draw(lambda fr, en: en).save(draw.__name__ + '-en')
