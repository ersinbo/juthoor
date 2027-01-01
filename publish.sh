#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ ${1:-} == --rebuild ]]; then
  desktop="${2:?Provide the desktop project directory}"
  for script in build.py prepare.py graded.py corpus.py recordings.py align.py voice.py; do
    "$desktop/.venv311/bin/python" -B "$script" "$desktop"
  done
fi
python3 lessons.py
for script in coverage lessons sentences profiles word-index word-sound; do node --check "dist/$script.js"; done
node --check dist/dialogue.js
node --check dist/listen.js
node --check dist/practice.js
node --check dist/narration.js
node --check dist/syntax.js
node --check dist/fiqh.js
node --check dist/app.js
node --check dist/anki.js
node --check dist/text-review.js
node --check dist/study.js
node --check dist/tools.js
node --check dist/formation.js
node --check dist/sw.js
node check.cjs
node syntax_test.cjs --index
# Hash static assets so a new release never reuses a previous offline cache.
python3 - <<'PY'
from pathlib import Path
import hashlib,re
root=Path('dist')
digest=hashlib.sha256()
for p in sorted(root.rglob('*')):
 if not p.is_file():continue
 data=p.read_bytes()
 if p.name in ('sw.js','app.js'):data=re.sub(rb'juthoor-v[a-z0-9]+',b'juthoor-v',data)
 digest.update(p.as_posix().encode());digest.update(data)
for p in [root/'app.js',root/'sw.js']:
 p.write_text(re.sub('juthoor-v[a-z0-9]+','juthoor-v'+digest.hexdigest()[:14],p.read_text()))
PY
if [[ ${1:-} == --check ]]; then exit 0; fi
git add -u -- dist
if ! git diff --cached --quiet -- dist; then git commit -m "Update static learning library" -- dist; fi
if [[ ${1:-} != --check ]]; then
  git push git@github.com:ersinbo/juthoor.git HEAD:main
fi
