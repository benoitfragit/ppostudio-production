"""Give the scripts and styles of a deployment their own addresses, so that a browser never mixes two versions.

python tools/stamp.py [folder]    adds ?v=<hash of the site's files> to them in every page, before the deployment
"""
import hashlib
import re
import sys
from pathlib import Path

site = Path(sys.argv[1] if len(sys.argv) > 1 else 'site')
digest = hashlib.sha256()
for path in sorted(site.rglob('*')):
    if path.suffix in {'.js', '.css', '.html'}:
        digest.update(path.relative_to(site).as_posix().encode() + path.read_bytes())
version = digest.hexdigest()[:10]
count = 0
for page in site.glob('*.html'):
    text, found = re.subn(r'((?:src|href)="(?![a-z]+:|/)[^"?]+\.(?:js|css))(?:\?v=\w+)?"', rf'\1?v={version}"', page.read_text(encoding='utf-8'))
    page.write_text(text, encoding='utf-8')
    count += found
    assert found, page
print(count, 'addresses of scripts and styles carry', version)
