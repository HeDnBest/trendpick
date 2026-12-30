"""Build both offline and GitHub Pages versions with only the standard library."""
from base64 import b64encode
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / 'src'
html = (src / 'index.html').read_text(encoding='utf-8')
image = b64encode((src / 'products.png').read_bytes()).decode()
css = (src / 'style.css').read_text(encoding='utf-8').replace('PRODUCTS', image)
js = '\n'.join((src / f'{part}.js').read_text(encoding='utf-8') for part in ('model', 'app', 'dialogs'))
page = html.replace('/*STYLE*/', css).replace('/*SCRIPT*/', js)
(root / 'TrendPick.html').write_text(page, encoding='utf-8')
(root / 'docs').mkdir(exist_ok=True)
(root / 'docs/index.html').write_text(page, encoding='utf-8')
