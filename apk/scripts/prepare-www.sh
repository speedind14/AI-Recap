#!/usr/bin/env bash
# apk/ ထဲကနေ run တယ်။ Website (repo root) ကို www/ ထဲ ကူးပြီး native-bridge.js ထည့်တယ်။
set -e
rm -rf www && mkdir -p www
tar -C .. \
  --exclude='./apk' --exclude='./.github' --exclude='./.git' --exclude='./node_modules' \
  --exclude='./vercel.json' --exclude='./*.md' --exclude='./README-NARA.txt' \
  --exclude='./Text Color Effects preview.png' \
  -cf - . | tar -C www -xf -

[ -f www/index.html ] || { echo "ERROR: www/index.html မတွေ့ပါ"; exit 1; }
cp native/native-bridge.js www/native-bridge.js

python3 - <<'PY'
import re
p = 'www/index.html'
t = open(p, encoding='utf-8').read()
tag = '<script src="native-bridge.js"></script>'
if 'native-bridge.js' not in t:
    t, n = re.subn(r'(<head[^>]*>)', lambda m: m.group(1) + '\n' + tag, t, count=1, flags=re.I)
    if n == 0:
        t = tag + '\n' + t
    open(p, 'w', encoding='utf-8').write(t)
print('native-bridge.js injected into www/index.html')
PY
