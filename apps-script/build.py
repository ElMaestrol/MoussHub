#!/usr/bin/env python3
"""Génère la version Google Apps Script (dist/Code.gs, dist/Index.html, dist/appsscript.json)
à partir de index.html, de shim.js, de seed.json et de perso.json
(données perso, gardées hors de GitHub)."""
import base64, hashlib, json, os, re, shutil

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
pjs = '\n'.join(open(os.path.join(pdir, f), encoding='utf-8').read() for f in ('data.js', 'fig.js', 'room.js', 'avatar.js', 'perso.js'))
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
esc_https = lambda h: re.sub(r'(<script>)(.*?)(</script>)', lambda m: m.group(1) + m.group(2).replace('https://', 'https:\\/\\/') + m.group(3), h, flags=re.S)

# Démarrage en deux temps :
#  Index.html (léger) : écran de chargement + chargeur ; il s'affiche tout de suite.
#  App.html (l'appli) : demandée au serveur, puis gardée en cache sur l'appareil (IndexedDB)
#  et réutilisée tant que la version ne change pas.
def cut(h, a, b):
    i, j = h.index(a), h.index(b)
    return h[i + len(a):j], h[:i] + h[j + len(b):]
splash_css, app = cut(html, '<!--@@SPLASH-CSS-->', '<!--@@/SPLASH-CSS-->')
splash_body, app = cut(app, '<!--@@SPLASH-->', '<!--@@/SPLASH-->')
app = esc_https(app)
ver = hashlib.sha1(app.encode('utf-8')).hexdigest()[:12]
sprite_path = os.path.join(here, 'splash.webp')
if os.path.exists(sprite_path):
    splash_body = splash_body.replace('@@SPRITE@@', 'data:image/webp;base64,' + base64.b64encode(open(sprite_path, 'rb').read()).decode())
boot_js = open(os.path.join(here, 'boot.js'), encoding='utf-8').read().replace('@@VER@@', ver)
boot = ('<!DOCTYPE html>\n<html lang="fr" style="background:#0f1115">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>MoussHub</title>\n'
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Bricolage+Grotesque:opsz,wght@12..96,500..800&display=swap">\n'
        + splash_css + '\n</head>\n<body style="margin:0;background:#0f1115">\n' + splash_body + '\n<script>\n' + boot_js + '\n</script>\n</body>\n</html>\n')
boot = esc_https(boot)
open(os.path.join(dist, 'Index.html'), 'w', encoding='utf-8').write(boot)
open(os.path.join(dist, 'App.html'), 'w', encoding='utf-8').write(app)

seed = json.load(open(os.path.join(here, 'seed.json'), encoding='utf-8'))
code = open(os.path.join(here, 'Code.gs.tpl'), encoding='utf-8').read()
code = code.replace('__SEED__', json.dumps(seed, ensure_ascii=False, indent=1))
open(os.path.join(dist, 'Code.gs'), 'w', encoding='utf-8').write(code)
shutil.copy(os.path.join(here, 'appsscript.json'), os.path.join(dist, 'appsscript.json'))
print('OK :', ', '.join(sorted(os.listdir(dist))))
