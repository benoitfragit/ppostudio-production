"""Validate the public exercise data and build the matching student downloads."""
import ast
import json
import re
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path('site/examples')
projects = 'pong starbot starteam flappy catch walker cart lander flappyteam apex storm booster'.split()
assert {p.stem for p in root.glob('*.json')} == set(projects)
for name in projects:
    project = json.loads((root / (name + '.json')).read_text())
    assert {'project.json', 'network.json', 'task.json', 'training.json', 'README.md'} <= project.keys()
    project['LICENSE.txt'] = Path('site/LICENSE.txt').read_text()
    archive = root / (name + '.zip')
    with ZipFile(archive, 'w') as z:
        for path, content in project.items():
            f = Path(path)
            assert not f.is_absolute() and '..' not in f.parts and '\\' not in path and ':' not in path
            assert f.suffix in {'.c','.cpp','.hpp','.xml','.py','.md','.txt','.json'} or path == 'LICENSE-dm_control'
            if f.suffix == '.json':
                json.loads(content)
            if f.suffix == '.py':
                ast.parse(content)
            info = ZipInfo(name + '/' + path)
            z.writestr(info, content.encode(), compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as z:
        assert not z.testzip()
        for path, content in project.items():
            assert z.read(name + '/' + path).decode() == content
print(len(projects), 'public example kits verified')

def localized(value):
    assert isinstance(value, list) and len(value) == 2 and all(isinstance(s, str) and s.strip() for s in value)

total = 0
for name in ['starbot', 'starteam', 'pong', 'flappy', 'apex', 'storm']:
    lesson = json.loads(Path('site/lessons',name+'.json').read_text())
    localized(lesson['title'])
    localized(lesson['summary'])
    project = json.loads((root / (name+'.json')).read_text())
    for step in lesson['steps']:
        for field in ('title','body','check'):
            localized(step[field])
        assert 1 <= len(step['instructions']) <= 4
        for instruction in step['instructions']:
            localized(instruction)
        if 'file' in step:
            assert step['file'] in project
        if 'image' in step:
            assert Path('site/figures',step['image']).is_file()
        for film, _, words in step.get('films', []):
            assert all(Path('site/replays', film + end).is_file() for end in ('.webm', '.mp4', '.jpg'))
            localized(words)
        total += 1
entries = json.loads(Path('site/lessons/reference.json').read_text())
assert len({r['id'] for r in entries}) == len(entries)
for entry in entries:
    localized(entry['title'])
    localized(entry['body'])
    assert entry['group'] in ('cli','cpp','files','troubleshooting')
lessons = {n: json.loads(Path('site/lessons', n + '.json').read_text())['steps'] for n in ('starbot', 'starteam', 'pong', 'flappy', 'apex', 'storm')}
assert all(sum('curve' in step for step in steps) == sum('network' in step for step in steps) == 1 for steps in lessons.values())
curves = json.loads(Path('site/models.json').read_text()) | json.loads(Path('site/curves-advanced.json').read_text())
assert set(projects) | {'pilot', 'copilot', 'flight', 'plates'} == set(curves)
for name, data in curves.items():
    times = [point[0] for point in data['curve']]
    assert times == sorted(times) and data['updates'] > 0 and abs(times[-1] - data['seconds']) <= 1, name
print(total, 'steps,', len(entries), 'bilingual reference entries')

# The upstream repository is private, and version 2 has other headers: the site must not send anyone there.
for path in Path('site').rglob('*'):
    if path.suffix not in {'.html', '.js', '.json', '.txt', '.md'} or path.name == 'LICENSE.txt':
        continue
    text = path.read_text()
    for old in ('github.com/benoitfragit/PpoStudio', 'git clone', 'PPOStudio 1.3'):
        assert old not in text, f'{path}: {old}'
    if path.name not in ('reference.json', 'compatibility.md', 'compatibility.fr.md', 'troubleshooting.md', 'troubleshooting.fr.md'):  # they explain the move from 1.x
        assert 'runtime/collector.hpp' not in text and 'runtime/rollout.hpp' not in text, path
print('No link to the private repository, no 1.x header')

# The racing guide prints whole files: they are those of the kit.
guide = (root.parent / 'manual/tutorials/car-racing.md').read_text(encoding='utf-8')
kit = json.loads((root / 'apex.json').read_text(encoding='utf-8'))
blocks = re.findall(r'```(python|json|c)\n(.*?)\n```', guide, re.S)
python = [text for kind, text in blocks if kind == 'python']
assert '\n\n'.join(python[:-1]).split() == kit['game.py'].split('\n', 2)[2].split() and python[-1].split() == kit['drive_with_c.py'].split()
assert [text for kind, text in blocks if kind == 'c'][0].split() == kit['pilot.c'].split()
order = ('task.json', 'network.json', 'project.json', 'training.json', 'eval/apex_validation.json', 'eval/apex_confirmation.json')
assert [json.loads(text) for kind, text in blocks if kind == 'json'] == [json.loads(kit[name]) for name in order]
print('The racing guide holds the files of its kit')

# So does the guide of the storm.
guide = (root.parent / 'manual/tutorials/storm-lstm.md').read_text(encoding='utf-8')
kit = json.loads((root / 'storm.json').read_text(encoding='utf-8'))
blocks = re.findall(r'```(python|json|cpp|cmake|c)\n(.*?)\n```', guide, re.S)
plain = lambda text: re.sub(r'\A(?:(?://|#) SPDX-[^\n]*\n)+', '', text).split()
written = {kind: [text for one, text in blocks if one == kind] for kind, _ in blocks}
assert ' '.join(written['cpp'][:4]).split() == plain(kit['environment.cpp'])
for text, name in zip(written['cpp'][4:] + written['cmake'] + written['c'] + written['python'], ('visualiser.cpp', 'CMakeLists.txt', 'pilot.c', 'read_memory.py'), strict=True):
    assert text.split() == plain(kit[name]), name
order = ('task.json', 'project.json', 'network.json', 'training.json', 'eval/storm_validation.json', 'eval/storm_confirmation.json', 'without_lstm/network.json')
assert [json.loads(text) for text in written['json'][:7]] == [json.loads(kit[name]) for name in order]
assert len(written['json']) == 8 and '"sequence_length": 8,' in written['json'][7]
print('The storm guide holds the files of its kit')

# The size and the check of the C99 file are given for every model, and agree with the page of the trained models.
sizes = {name: int(size) for name, size in re.findall(r'^  (\w+): (\d+),$', (root.parent / 'export.js').read_text(encoding='utf-8'), re.M)}
assert set(sizes) == set(curves)
for name, data in curves.items():
    assert data.get('bytes', sizes[name]) == sizes[name], name
print('The C99 file of the', len(sizes), 'models has its size')

# The complete projects of the developers' pages, with their archive.
def bundle(name):
    folder = Path('site/api', name)
    files = {f.relative_to(folder).as_posix(): f.read_text(encoding='utf-8') for f in sorted(folder.rglob('*')) if f.is_file()}
    files['LICENSE.txt'] = Path('site/LICENSE.txt').read_text()
    with ZipFile(folder.with_suffix('.zip'), 'w') as z:
        for path, content in files.items():
            z.writestr(ZipInfo(name + '/' + path), content.encode(), compress_type=ZIP_DEFLATED)
    return {name: ' '.join(text.split()) for name, text in files.items()}

def printed(page):
    """The blocks of code of a page, the same in both languages."""
    blocks, french = (re.findall(r'```(cpp|json|cmake|sh|powershell)\n(.*?)\n```', Path('site/manual', page + end).read_text(encoding='utf-8'), re.S) for end in ('.md', '.fr.md'))
    assert blocks == french, page
    return blocks

# The page on the library prints files of the rover, whole or in part.
flat, blocks = bundle('rover'), printed('reference/your-library')
for name in ('environment.cpp', 'task.json', 'CMakeLists.txt'):
    assert flat[name] in {' '.join(text.split()) for _, text in blocks}, name
# Four examples are not in the rover: writing by name, a level, a teacher, the functions of a team.
own = [text for kind, text in blocks if kind in ('cpp', 'json', 'cmake') and not any(' '.join(text.split()) in whole for whole in flat.values())]
assert len(own) == 4, own
print('The page on the library holds the files of the rover')

# The tutorial prints the files of the drone, and one line of its own: the reader adds it for a check, then removes it.
flat, blocks = bundle('drone'), printed('tutorials/connect-your-simulation')
code = {' '.join(text.split()) for kind, text in blocks if kind in ('cpp', 'json')}
for name in ('drone.hpp', 'task.json', 'environment.cpp', 'network.json', 'eval/validation.json', 'visualiser.cpp', 'curriculum.json', 'fly.cpp'):
    assert flat[name] in code, name
own = [text for text in code if not any(text in whole for whole in flat.values())]
assert len(own) == 1 and own[0].startswith('std::printf('), own
print('The tutorial on a simulation holds the files of the drone')
bundle('drone-debug')  # The copy with three mistakes, for the tutorial on debugging.
