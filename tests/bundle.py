"""Build a portable file with exact inline content allowlisted by CSP."""
import base64,hashlib,pathlib,html,sys
p=pathlib.Path('site')
def get(name):
    return (p/name).read_text(encoding='utf8')
def digest(s):
    return "'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()+"'"
page=get('index.html')
style=get('atlas.css')
page=page.replace('<link rel="stylesheet" href="./atlas.css">','<style>'+style+'</style>')
scripts=[]
for f in ('kernel.js','examples.js','ui.js'):
    body=get(f)
    scripts.append(digest(body))
    page=page.replace(f'<script src="./{f}"></script>','<script>'+body+'</script>')
page=page.replace("style-src 'self'",'style-src '+digest(style)).replace("script-src 'self'",'script-src '+' '.join(scripts))
page=page.replace('href="./LICENSE.txt"','href="#license"').replace('</main>','<details id="license"><summary>License · 许可</summary><pre>'+html.escape(get('LICENSE.txt'))+'</pre></details></main>')
pathlib.Path(sys.argv[1]).write_text(page,encoding='utf8')
