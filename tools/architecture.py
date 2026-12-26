"""Draw the architecture pictures of the site, in French and in English.

python tools/architecture.py    writes site/architecture/<name>-<language>.svg

A picture is 360 units wide and is shown at about that width, on a phone as on a desktop: a size here is nearly a size in pixels.
"""
from pathlib import Path
from xml.sax.saxutils import escape

OUTPUT = Path('site/architecture')
WIDTH = 360
# Mint is kept for what the user writes. Everything else is quiet.
MINT, NAME, NOTE = '#6af2cd', '#f5f8ff', '#b0c2d4'
OUTLINE, FILL, ARROW = '#2b3c4d', '#0f1926', '#8fa4b8'


class Picture:
    def __init__(self, height, title):
        self.height, self.title, self.parts = height, title, []

    def text(self, x, y, words, size=14, color=NOTE, weight='normal', anchor='middle'):
        self.parts.append(f'<text x="{x:g}" y="{y:g}" font-size="{size}" fill="{color}" font-weight="{weight}" '
                          f'text-anchor="{anchor}">{escape(words)}</text>')

    def box(self, x, y, width, name, *notes, yours=False, height=0):
        """A box as high as its lines, or higher; `yours` marks what the user writes."""
        lines = 36 + 19 * len(notes)
        height = height or lines
        top = y + (height - lines) / 2
        self.parts.append(f'<rect x="{x + .5}" y="{y + .5}" width="{width - 1}" height="{height - 1}" rx="10" '
                          f'fill="{FILL}" stroke="{MINT if yours else OUTLINE}" stroke-width="1"/>')
        self.text(x + width / 2, top + 24, name, 16, MINT if yours else NAME, '600')
        for row, note in enumerate(notes):
            self.text(x + width / 2, top + 44 + 19 * row, note)

    def arrow(self, *points, both=False):
        path = ' '.join(f'{x},{y}' for x, y in points)
        start = ' marker-start="url(#tip)"' if both else ''
        self.parts.append(f'<polyline points="{path}" fill="none" stroke="{ARROW}" stroke-width="1" '
                          f'stroke-linejoin="round" marker-end="url(#tip)"{start}/>')

    def save(self, name):
        tip = (f'<marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" '
               f'orient="auto-start-reverse"><path d="M0 1 9 5 0 9z" fill="{ARROW}"/></marker>')
        (OUTPUT / f'{name}.svg').write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{self.height}" '
            f'viewBox="0 0 {WIDTH} {self.height}" font-family="\'Instrument Sans\', Arial, sans-serif" role="img">\n'
            f'<title>{escape(self.title)}</title>\n<defs>{tip}</defs>\n' + '\n'.join(self.parts) + '\n</svg>\n',
            encoding='utf-8')


def ways(t):
    p = Picture(400, t('Trois façons de brancher un programme', 'Three ways to connect a program'))
    p.box(0, 0, 150, t('Classe C++', 'C++ class'), 'Reset, Step', yours=True)
    p.box(0, 90, 150, t('Fichier Python', 'Python file'), 'make()', yours=True)
    p.box(0, 210, 150, t('Votre boucle', 'Your own loop'), 'Act, Learn', yours=True)
    p.box(210, 0, 150, 'ppokit-run', t('mène la boucle,', 'runs the loop,'), t('entraîne,', 'trains,'),
          t('fait passer', 'holds'), t('les examens', 'the exams'), height=145)
    p.box(0, 326, 360, t('Le moteur d’apprentissage', 'The learning engine'),
          t('PPO, MAPPO ou DQN : le même dans les trois cas', 'PPO, MAPPO or DQN: the same in the three cases'))
    p.arrow((152, 27), (208, 27), both=True)
    p.arrow((152, 117), (208, 117), both=True)
    p.arrow((285, 147), (285, 324), both=True)
    p.arrow((75, 267), (75, 324), both=True)
    p.text(85, 301, t('appels directs', 'direct calls'), anchor='start')
    return p


def whole(t):
    p = Picture(536, t('Les programmes et les fichiers de PPOStudio', 'The programs and the files of PPOStudio'))
    p.box(0, 0, 360, 'ppokit-studio', t('dessine, lance et suit les entraînements', 'designs, starts and follows the trainings'))
    p.box(0, 98, 160, t('Votre projet', 'Your project'), t('des fichiers JSON', 'JSON files'), yours=True)
    p.box(200, 98, 160, t('Votre programme', 'Your program'), t('C++ ou Python', 'C++ or Python'), yours=True)
    p.box(0, 216, 360, 'ppokit-run', t('mène l’entraînement', 'runs the training'))
    p.box(0, 334, 160, t('Le moteur', 'The engine'), t('PPO, MAPPO ou DQN', 'PPO, MAPPO or DQN'))
    p.box(200, 334, 160, 'ppokit-viewer', t('montre la simulation', 'shows the simulation'))
    p.box(0, 462, 172, 'checkpoints/', t('courbes, sauvegardes,', 'curves, saves,'), t('meilleur agent', 'best agent'))
    p.box(188, 462, 172, 'agent.h', t('l’agent seul, en C,', 'the agent alone, in C,'), t('sans PPOStudio', 'without PPOStudio'))
    p.arrow((60, 57), (60, 96))
    p.text(70, 81, t('modifie', 'edits'), anchor='start')
    p.arrow((180, 57), (180, 214))
    p.text(190, 81, t('lance, arrête', 'starts, stops'), anchor='start')
    p.arrow((60, 155), (60, 214))
    p.text(70, 189, t('lu par', 'read by'), anchor='start')
    p.arrow((345, 155), (345, 214), both=True)
    p.text(335, 178, 'actions', anchor='end')
    p.text(335, 198, t('observations, points', 'observations, points'), anchor='end')
    p.arrow((60, 273), (60, 332), both=True)
    p.text(70, 307, t('apprendre', 'learn'), anchor='start')
    p.arrow((300, 273), (300, 332))
    p.text(290, 307, t('images', 'frames'), anchor='end')
    p.arrow((180, 273), (180, 426), (86, 426), (86, 460))
    p.arrow((180, 426), (274, 426), (274, 460))
    p.text(284, 448, 'export', anchor='start')
    return p


def loop(t):
    p = Picture(536, t('Un entraînement, étape par étape', 'A training, step by step'))
    steps = [
        (t('1. Préparer', '1. Prepare'), t('lire le projet, charger le programme,', 'read the project, load the program,'),
         t('construire le réseau', 'build the network')),
        (t('2. Agir', '2. Act'), t('l’IA choisit une action,', 'the AI chooses an action,'),
         t('votre programme répond', 'your program answers')),
        (t('3. Apprendre', '3. Learn'), t('après beaucoup de pas,', 'after many steps,'),
         t('PPO, MAPPO ou DQN corrige l’IA', 'PPO, MAPPO or DQN corrects the AI')),
        (t('4. Écrire', '4. Write'), t('un point sur les courbes,', 'one point on the curves,'),
         t('et parfois une sauvegarde', 'and sometimes a save')),
        (t('5. Examiner', '5. Exam'), t('parfois, sur des épisodes fixes :', 'sometimes, on fixed episodes:'),
         t('le meilleur agent reçu est gardé', 'the best one that passes is kept')),
    ]
    for row, words in enumerate(steps):
        y = 115 * row
        p.box(0, y, 290, *words, yours=row == 1)
        if row:
            p.arrow((145, y - 39), (145, y - 2))
    p.arrow((291, 497), (306, 497), (306, 152), (292, 152))
    p.text(313, 329, t('encore', 'again'), anchor='start')
    return p


if __name__ == '__main__':
    OUTPUT.mkdir(exist_ok=True)
    for draw in (whole, ways, loop):
        draw(lambda fr, en: fr).save(draw.__name__ + '-fr')
        draw(lambda fr, en: en).save(draw.__name__ + '-en')
