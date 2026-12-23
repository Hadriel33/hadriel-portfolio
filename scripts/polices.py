#!/usr/bin/env python3
"""Allège les polices : seuls les caractères du site restent (français, ponctuation, flèches), sans les petites capitales
ni les variantes. Les originaux sont dans polices/ et node_modules. À relancer si un nouveau caractère apparaît.
    pip install fonttools brotli && python3 scripts/polices.py"""
import glob, os, subprocess, tempfile
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
txt = ''.join(open(f, errors='ignore').read() for f in glob.glob('src/**/*.ts', recursive=True) + glob.glob('src/*.css') + ['index.html', 'cv.html'])
u = set(map(ord, txt)) | set(range(0x20, 0x7f)) | set(range(0xa0, 0x100)) | {0x152, 0x153, 0x178, 0x131, 0x20ac, 0x2212, 0x2026, 0x202f, 0x2009, 0x200a, 0x2060, 0x2018, 0x2019, 0x201c, 0x201d, 0x2013, 0x2014, 0x2022, 0x2190, 0x2191, 0x2192, 0x2193, 0x2197}
L = ','.join(f'U+{x:X}' for x in sorted(u) if x >= 0x20)
def sub(i, o):
    subprocess.run(['pyftsubset', i, '--unicodes=' + L, '--layout-features=kern,liga,calt,clig,ccmp,locl,mark,mkmk,tnum,lnum', '--no-hinting', '--desubroutinize', '--flavor=woff2', '--output-file=' + o], check=True)
    print(o, os.path.getsize(i), '->', os.path.getsize(o))
os.makedirs('src/fonts/ronzino', exist_ok=True)
for n in ['Regular', 'Medium', 'Bold', 'Oblique']: sub(f'polices/ronzino/Ronzino-{n}.woff2', f'src/fonts/ronzino/Ronzino-{n}.woff2')
# les titres : l'italique, de 700 à 900, de 62 à 120 % de largeur (le site n'en sort jamais)
f = instancer.instantiateVariableFont(TTFont('node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-italic.woff2'), {'wght': (700, 900, 900), 'wdth': (62, 100, 120)})
f.flavor = None; t = tempfile.mktemp('.ttf'); f.save(t); sub(t, 'src/fonts/Anybody-Italic.woff2')
sub('node_modules/@fontsource/departure-mono/files/departure-mono-latin-400-normal.woff2', 'src/fonts/DepartureMono.woff2')
