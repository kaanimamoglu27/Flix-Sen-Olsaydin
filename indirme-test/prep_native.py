"""Test only: takes the ad script out of the app's web copy (no ad requests from CI) and adds a script that plays and opens the real share sheet."""
import pathlib, sys
d = pathlib.Path(sys.argv[1]); p = d / 'index.html'; h = p.read_text(encoding='utf-8')
assert '<script src="ads.js"></script>' in h; h = h.replace('<script src="ads.js"></script>', '')
h = h.replace('</body>', '<script>' + pathlib.Path(sys.argv[2]).read_text(encoding='utf-8') + '</script></body>') if '</body>' in h else h + '<script>' + pathlib.Path(sys.argv[2]).read_text(encoding='utf-8') + '</script>'
p.write_text(h, encoding='utf-8')
