"""Build the original, 16px office room from the CC0 tile sheet."""
import json
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / 'src/renderer/src/assets/gba'
source = Image.open(ROOT / 'grayscale.png').convert('RGBA')
atlas = Image.new('RGBA', (640, 448), (0, 0, 0, 0))
palette = [(31, 46, 68), (67, 83, 112), (111, 150, 157), (224, 219, 166)]
for y in range(400):
    for x in range(640):
        r, g, b, a = source.getpixel((x, y))
        atlas.putpixel((x, y), (*palette[min(3, ((r + g + b) // 3) * 4 // 256)], a))

def tile(index, base, painter):
    x, y = (index % 40) * 16, (index // 40) * 16
    d = ImageDraw.Draw(atlas)
    d.rectangle((x, y, x + 15, y + 15), fill=base)
    painter(d, x, y)

navy, slate, teal, cream = palette
wood = (164, 105, 91)
mint = (125, 186, 141)
gold = (232, 186, 105)
tile(1000, (194, 205, 166), lambda d,x,y: d.line((x,y+15,x+15,y+15), fill=(169,184,148)))
tile(1001, (184, 199, 161), lambda d,x,y: d.point((x+3,y+4), fill=cream))
tile(1002, slate, lambda d,x,y: (d.rectangle((x,y+12,x+15,y+15),fill=navy), d.line((x,y+3,x+15,y+3),fill=teal)))
tile(1003, wood, lambda d,x,y: (d.rectangle((x+1,y+1,x+14,y+13),outline=navy),d.line((x+2,y+4,x+13,y+4),fill=gold)))
tile(1004, navy, lambda d,x,y: (d.rectangle((x+2,y+2,x+13,y+11),fill=teal,outline=cream),d.rectangle((x+5,y+12,x+10,y+14),fill=slate)))
tile(1005, navy, lambda d,x,y: (d.rectangle((x+2,y+2,x+13,y+11),fill=mint,outline=cream),d.rectangle((x+5,y+12,x+10,y+14),fill=slate)))
tile(1006, wood, lambda d,x,y: (d.ellipse((x+1,y+1,x+14,y+14),fill=gold,outline=navy),d.line((x+4,y+7,x+11,y+7),fill=cream)))
tile(1007, slate, lambda d,x,y: (d.rectangle((x+1,y+4,x+14,y+12),fill=wood,outline=navy),d.ellipse((x+5,y+2,x+10,y+7),fill=cream)))
tile(1008, slate, lambda d,x,y: (d.rectangle((x+2,y+2,x+13,y+14),fill=wood,outline=gold),d.line((x+3,y+7,x+12,y+7),fill=navy)))
tile(1009, (194,205,166), lambda d,x,y: (d.rectangle((x+5,y+10,x+10,y+15),fill=wood),d.ellipse((x+2,y+1,x+13,y+11),fill=mint,outline=navy)))
tile(1010, slate, lambda d,x,y: (d.rectangle((x+1,y+2,x+14,y+13),fill=cream,outline=navy),d.line((x+4,y+5,x+11,y+5),fill=wood)))
tile(1011, slate, lambda d,x,y: (d.ellipse((x+3,y+2,x+12,y+11),fill=cream,outline=navy),d.line((x+8,y+4,x+8,y+8),fill=navy)))
atlas.save(ROOT / 'gba-atlas.png')

w,h=34,22
floor=[1001 if (x+y)%7 else 1002 for y in range(h) for x in range(w)]
walls=[1003 if x in (0,w-1) or y in (0,h-1) else 0 for y in range(h) for x in range(w)]
below=[0]*(w*h); above=[0]*(w*h); collision=[0]*(w*h)
def put(layer,x,y,gid): layer[y*w+x]=gid
for y in range(h):
    for x in range(w):
        if x in (0,w-1) or y in (0,h-1): put(collision,x,y,1)
seats=[('desk-ceo',4,4)] + [(f'pc-{i+1}',2+4*i,12) for i in range(6)]
seats += [(name,x,18) for name,x in zip(['desk-chief-architect','desk-product-manager','desk-team-lead','desk-backend-engineer','desk-ui-ux-expert','desk-data-engineer','desk-project-manager','desk-market-researcher','desk-agent-organizer'],[2,5,8,11,14,17,20,23,26])]
for _,x,y in seats:
    put(below,x,y-2,1004)
    put(above,x,y-2,1005)
    put(below,x,y-1,1008)
    put(collision,x,y-2,1)
    put(collision,x,y-1,1)
for x,y in [(29,11),(30,11),(29,13),(30,13)]: put(below,x,y,1007)
for x,y,g in [(28,16,1008),(29,16,1008),(30,16,1008),(31,16,1009),(29,18,1009),(1,6,1010),(17,5,1010),(31,5,1010),(3,1,1011)]: put(below,x,y,g)
for x,y in [(28,16),(29,16),(30,16),(31,16),(29,18)]: put(collision,x,y,1)
points=seats + [('entrance',16,20),('cafe-seat-1',28,12),('cafe-seat-2',31,12),('cafe-seat-3',28,14),('cafe-seat-4',31,14),('cafe-stand-coffee',28,17),('cafe-stand-vending',31,17)]
def layer(name,data,i): return {'id':i,'name':name,'type':'tilelayer','data':data,'width':w,'height':h,'opacity':1,'visible':True,'x':0,'y':0}
def obj(name,x,y,width=0,height=0): return {'name':name,'x':x*16,'y':y*16,'width':width*16,'height':height*16,'visible':True,'point':not(width or height)}
layers=[layer('floor',floor,1),layer('walls',walls,2),layer('furniture-below',below,3),layer('furniture-above',above,4),layer('collision',collision,5),{'id':6,'name':'spawn-points','type':'objectgroup','objects':[obj(n,x,y) for n,x,y in points]},{'id':7,'name':'zones','type':'objectgroup','objects':[obj('boardroom',2,2,20,7),obj('cafeteria',27,9,6,10)]}]
game={'type':'map','version':'1.10','orientation':'orthogonal','renderorder':'right-down','width':w,'height':h,'tilewidth':16,'tileheight':16,'layers':layers,'tilesets':[{'firstgid':1,'name':'gba-atlas','image':'gba-atlas.png','imagewidth':640,'imageheight':448,'tilewidth':16,'tileheight':16,'columns':40,'tilecount':1120,'margin':0,'spacing':0}]}
(ROOT/'gba.tmj').write_text(json.dumps(game,separators=(',',':')),encoding='utf-8')
