import sys,re,pathlib
B=pathlib.Path(__file__).parent
out=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else B.parent/'index.html')
sh=(B/'shell.html').read_text()
sprite=(B/'icons.svg').read_text()
sprite=re.sub(r'<!--.*?-->','',sprite,flags=re.S).strip()
js='\n'.join((B/f).read_text() for f in ['geo.js','data.js','app.js'])
html=sh.replace('/*CSS*/',(B/'styles.css').read_text()).replace('<!--SPRITE-->',sprite).replace('/*JS*/',js)
out.parent.mkdir(parents=True,exist_ok=True); out.write_text(html); print(out,len(html))
