from pathlib import Path
import base64,subprocess
p=Path.cwd()
d=''.join(f.read_text().strip() for f in sorted(p.glob('part*.txt'),key=lambda f:int(f.stem[4:])))
print(len(d))
Path('food.png').write_bytes(base64.b64decode(d))
for i,exe in enumerate([r'C:\Program Files\Google\Chrome\Application\chrome.exe',r'C:\Users\infinix\AppData\Local\ms-playwright\chromium_headless_shell-1234\chrome-headless-shell-win64\chrome-headless-shell.exe']):
 try:
  print(subprocess.run([exe,'--headless','--disable-crashpad-for-testing','--single-process','--disable-gpu','--disable-crash-reporter','--no-first-run','--disable-extensions','--user-data-dir='+str(p/('browser'+str(i))),'--screenshot='+str(p/'test.png'),(p/'test.html').as_uri()],capture_output=True,timeout=15))
  if Path('test.png').exists():break
 except Exception as e:print(e)

