"""Turn the GIFs of the complete guides into small videos: run it after adding a GIF. It needs ffmpeg.

The guides keep their GIFs, which any Markdown reader shows. The site plays the videos instead (manual.js).
"""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path('site/manual/images')


def convert(gif):
    run = lambda *args: subprocess.run(args, check=True, capture_output=True, text=True).stdout
    size = run('ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', str(gif))
    even = 'scale=ceil(iw/2)*2:ceil(ih/2)*2:flags=neighbor'
    if not gif.with_suffix('.mp4').is_file():
        run('ffmpeg', '-v', 'error', '-y', '-i', str(gif), '-vf', even, '-pix_fmt', 'yuv420p', '-crf', '24',
            '-preset', 'slow', '-movflags', '+faststart', '-threads', '1', str(gif.with_suffix('.mp4')))
        run('ffmpeg', '-v', 'error', '-y', '-i', str(gif), '-frames:v', '1', '-q:v', '4', str(gif.with_suffix('.jpg')))
    return gif.relative_to(root).with_suffix('').as_posix(), [int(n) for n in size.strip().strip(',').split(',')]


with ThreadPoolExecutor(4) as pool:
    sizes = dict(pool.map(convert, sorted(root.rglob('*.gif'))))
(root / 'films.json').write_text(json.dumps(sizes, indent=1) + '\n')
print(len(sizes), 'films')
