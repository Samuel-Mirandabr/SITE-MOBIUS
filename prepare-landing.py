from PIL import Image
import math, pathlib, shutil
base=pathlib.Path('SITE/public/landing')
base.mkdir(parents=True,exist_ok=True)
im=Image.open('DESIGNER/LIBERDADE QUE MOVE VOCÊ.png').convert('RGBA')
pix=im.load()
for y in range(im.height):
    for x in range(im.width):
        r,g,b,a=pix[x,y]
        if x<815 or x>1305 or y<55 or y>725:
            pix[x,y]=(r,g,b,0)
            continue
        # Remove the orange backdrop, preserving dark tire and frame details.
        orange=max(0,min(1,(r-max(g,b)-25)/55))
        if x < 995-0.55*y+3 or x > 1795-0.55*y-3:
            orange=1
        alpha=int(255*(1-orange))
        pix[x,y]=(r,g,b,alpha)
im=im.crop((815,55,1306,726))
# Remove sujeira solta do recorte (pixels desconectados da silhueta da bike).
from collections import deque
pix=im.load(); w,h=im.size
seen=set(); components=[]
for y in range(h):
    for x in range(w):
        if pix[x,y][3]<=8 or (x,y) in seen: continue
        comp=[]; q=deque([(x,y)]); seen.add((x,y))
        while q:
            cx,cy=q.popleft(); comp.append((cx,cy))
            for nx,ny in ((cx+1,cy),(cx-1,cy),(cx,cy+1),(cx,cy-1)):
                if 0<=nx<w and 0<=ny<h and (nx,ny) not in seen and pix[nx,ny][3]>8:
                    seen.add((nx,ny)); q.append((nx,ny))
        components.append(comp)
if components:
    largest=max(components,key=len)
    main=set(largest)
    stray=[p for comp in components if comp is not largest for p in comp]
    for x,y in stray:
        for dy in range(-3,4):
            for dx in range(-3,4):
                nx,ny=x+dx,y+dy
                if 0<=nx<w and 0<=ny<h and (nx,ny) not in main and pix[nx,ny][3]<=24:
                    pix[nx,ny]=(0,0,0,0)
        pix[x,y]=(0,0,0,0)
im.save(base/'v8-pro-recorte.webp',quality=94)
src=pathlib.Path('DESIGNER/IMAGENS D CARROCEL')
for i,p in enumerate(sorted(src.iterdir())):
    if p.is_file():
        image=Image.open(p).convert('RGB')
        image.thumbnail((1100,850))
        image.save(base/f'carrossel-{i+1}.webp',quality=85)
