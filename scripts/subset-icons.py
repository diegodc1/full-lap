"""Recorta a fonte Material Symbols Rounded só com os ícones que o site usa.

A fonte completa tem ~4,8 MB; o recorte fica com poucos KB. Rode de novo sempre que usar um ícone novo:

    python scripts/subset-icons.py

Para só conferir se todo ícone usado está no recorte, sem regerar (falha se faltar algum):

    python scripts/subset-icons.py --check

Precisa de `npm ci` (lê a fonte de node_modules/material-symbols) e de `pip install fonttools brotli`.
"""
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'node_modules/material-symbols/material-symbols-rounded.woff2'
TARGET = ROOT / 'src/styles/fonts/material-symbols-rounded.woff2'

# Nomes que o código monta em tempo de execução e que a busca nos templates não encontra.
DYNAMIC_ICONS = {
    'home', 'calendar_month', 'emoji_events', 'flag', 'route', 'map',  # header.component.ts
    'search', 'light_mode', 'dark_mode',  # header.component.html (data-icon)
    'tv', 'smart_display', 'captive_portal',  # card-watch.component.ts
    'cloud',  # race.component.html (clima sem ícone)
}

ICON_IN_TEMPLATE = re.compile(r'material-symbols-rounded[^>]*>\s*([a-z0-9_]+)\s*<')


def icons_in_templates() -> set[str]:
    files = [*ROOT.glob('src/app/**/*.html'), *ROOT.glob('src/app/**/*.component.ts')]
    return {name for f in files for name in ICON_IN_TEMPLATE.findall(f.read_text(encoding='utf-8'))}


def ligature_glyphs(font: TTFont) -> dict[str, str]:
    """Maps each icon name to its glyph; some names are aliases (emoji_events draws trophy)."""
    char_of = {glyph: chr(code) for code, glyph in font.getBestCmap().items()}
    glyphs = {}
    for lookup in font['GSUB'].table.LookupList.Lookup:
        for table in lookup.SubTable:
            table = getattr(table, 'ExtSubTable', table)
            for first, ligatures in getattr(table, 'ligatures', {}).items():
                for lig in ligatures:
                    name = ''.join(char_of.get(g, '?') for g in [first, *lig.Component])
                    glyphs.setdefault(name, lig.LigGlyph)
    return glyphs


def used_icons() -> list[str]:
    return sorted(icons_in_templates() | DYNAMIC_ICONS)


def check() -> None:
    missing = [name for name in used_icons() if name not in ligature_glyphs(TTFont(TARGET))]
    if missing:
        sys.exit(f'Icones usados que faltam no recorte: {missing}. Rode python scripts/subset-icons.py')
    print('Todos os icones usados estao no recorte.')


def build_subset() -> None:
    icons = used_icons()
    font = TTFont(SOURCE)
    glyph_of = ligature_glyphs(font)
    missing = [name for name in icons if name not in glyph_of]
    if missing:
        sys.exit(f'Icones que nao existem na fonte: {missing}')

    options = subset.Options()
    options.layout_closure = False  # sem isso o recorte puxa todas as ligaduras de a-z
    options.layout_features = ['rlig', 'rclt', 'liga']
    subsetter = subset.Subsetter(options)
    letters = 'abcdefghijklmnopqrstuvwxyz0123456789_'
    subsetter.populate(glyphs=[glyph_of[name] for name in icons], unicodes=[ord(c) for c in letters])
    subsetter.subset(font)

    # FILL e GRAD não são usados no CSS; fixá-los no padrão (0) não muda o desenho.
    font = instancer.instantiateVariableFont(font, {'FILL': 0, 'GRAD': 0})

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = 'woff2'
    font.save(TARGET)
    print(f'{len(icons)} ícones, {TARGET.stat().st_size // 1024} KB: {", ".join(icons)}')


if __name__ == '__main__':
    check() if '--check' in sys.argv[1:] else build_subset()
