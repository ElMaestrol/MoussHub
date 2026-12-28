#!/usr/bin/env python3
"""Génère la version Google Apps Script (dist/Code.gs, dist/Index.html, dist/appsscript.json)
à partir de index.html, de shim.js, de seed.json et de perso.json
(données perso, gardées hors de GitHub)."""
import base64, json, os, re, shutil

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
dist = os.path.join(here, 'dist')
os.makedirs(dist, exist_ok=True)

html = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
shim = open(os.path.join(here, 'shim.js'), encoding='utf-8').read()
icon = base64.b64encode(open(os.path.join(root, 'icon-192.png'), 'rb').read()).decode()

html = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?', '', html)
# Section « Développement perso » : code dans perso/, inséré dans le script et le style principaux
pdir = os.path.join(root, 'perso')
pjs = '\n'.join(open(os.path.join(pdir, f), encoding='utf-8').read() for f in ('data.js', 'fig.js', 'avatar.js', 'perso.js'))
pcss = open(os.path.join(pdir, 'perso.css'), encoding='utf-8').read()
assert html.count('/*@@PERSO@@*/') == 1 and html.count('/*@@PERSOCSS@@*/') == 1, 'repères perso introuvables'
assert '</script' not in pjs.lower(), 'perso : </script> interdit dans le code'
html = html.replace('/*@@PERSO@@*/', pjs).replace('/*@@PERSOCSS@@*/', pcss)
html = html.replace('src="icon-192.png"', 'src="data:image/png;base64,' + icon + '"')
marker = '<script>\n{\nconst main='
assert html.count(marker) == 1, 'repère du script principal introuvable'
perso_path = os.path.join(here, 'perso.json')
perso = open(perso_path, encoding='utf-8').read() if os.path.exists(perso_path) else 'null'
perso = perso.replace('</', '<\\/')
html = html.replace(marker, '<script>\n' + shim + '\nwindow.MH_PERSO = ' + perso + ';\n</script>\n' + marker)
# Dans les scripts intégrés, écrire https:\/\/ au lieu de https:// (même valeur en JavaScript)
html = re.sub(r'(<script>)(.*?)(</script>)', lambda m: m.group(1) + m.group(2).replace('https://', 'https:\\/\\/') + m.group(3), html, flags=re.S)
open(os.path.join(dist, 'Index.html'), 'w', encoding='utf-8').write(html)

seed = json.load(open(os.path.join(here, 'seed.json'), encoding='utf-8'))
code = open(os.path.join(here, 'Code.gs.tpl'), encoding='utf-8').read()
code = code.replace('__SEED__', json.dumps(seed, ensure_ascii=False, indent=1))
open(os.path.join(dist, 'Code.gs'), 'w', encoding='utf-8').write(code)
shutil.copy(os.path.join(here, 'appsscript.json'), os.path.join(dist, 'appsscript.json'))
print('OK :', ', '.join(sorted(os.listdir(dist))))
