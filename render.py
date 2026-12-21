from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
import json,subprocess as sp,pathlib
for n,f in zip('rb',['segoeui','segoeuib']):fm.registerFont(TTFont(n,'C:/Windows/Fonts/'+f+'.ttf'))
frames=json.load(open('frames.json',encoding='utf8'))
ink='#20221f';o='#c44809';g='#08684e';grey='#535959';w='#ffffff';bg='#fff6e9'
W,H=1440,810
def box(x,y,a,b,col,d=0):
 c.setFillColor(HexColor(col));c.roundRect(x,H-y-b,a,b,d,fill=1,stroke=0)
def t(x,y,s,z=24,b=0,col=ink):
 f='b' if b else 'r';c.setFillColor(HexColor(col));c.setFont(f,z);c.drawString(x,H-y,s)
 if fm.stringWidth(s,f,z)+x>W:print('overflow',s)
def para(x,y,s,width,z=24,b=0,col=ink,lh=None):
 line=''
 for word in s.split():
  if fm.stringWidth((line+' '+word).strip(),'b' if b else 'r',z)>width:
   t(x,y,line,z,b,col);y+=lh or z*1.36;line=''
  line=(line+' '+word).strip()
 t(x,y,line,z,b,col);return y
def photo(x,y,a,b):
 c.saveState();p=c.beginPath();p.rect(x,H-y-b,a,b);c.clipPath(p,stroke=0);s=max(a,b);c.drawImage('food.png',x+(a-s)/2,H-y-b+(b-s)/2,s,s);c.restoreState()
def screen(i,x,y,k):
 c.saveState();c.translate(x,H-y-k*H);c.scale(k,k)
 for v in frames[i]:
  if v[0]=='t':t(*v[1:])
  if v[0]=='r':box(*v[1:])
  if v[0]=='image':photo(*v[1:])
 c.restoreState()
def raster(src,prefix,width):
 sp.run(['pdftoppm','-scale-to',str(width),'-png',src,prefix],check=True)
def movie():
 global c
 c=canvas.Canvas('story.pdf',pagesize=(W,H))
 shots=[(0,'Dinner is already paid for.','Tonight’s mess serves aloo jeera, rice and roti. I have ₹70 left for a side.','Find sides within my limit'),(1,'Paneer costs ₹100 solo.','The bowl costs ₹60. Sharing the ₹40 delivery fee with four others brings my total to ₹68.','Select paneer tikka'),(2,'Two more students needed','Two hostel mates have already joined. I take the third spot in a 30-minute cart.','Simulate a student joining'),(3,'One spot left','Everyone sees the same pickup point and time. If we fall short, nobody pays.','Simulate the fifth student'),(4,'Five students, one drop','The cart is full. Each student can now check their own share before paying.','Review my share'),(5,'₹2 under my limit','My ₹60 bowl plus ₹8 delivery comes to ₹68. I can leave the cart or confirm.','Confirm ₹68 in demo'),(6,'Pickup at the main gate','The kitchen labels each box. I show my code at 7:30 pm and collect mine.','₹32 saved compared with ordering solo'),(9,'What if the cart stalls?','In a second run I choose raita. Only three students join before the window closes.','End window early'),(10,'No surprise charges','The cart closes at ₹0. I can try again or eat what the mess serves.','MessMate  /  NIT Patna')]
 for j,(i,title,desc,cta) in enumerate(shots):
  box(0,0,W,H,bg);t(88,104,'MessMate',38,1,o);t(88,170,'SWIGGY FOOD FOR THOUGHT 2.0     /     SIMULATED DEMO',19,1,grey)
  yy=para(88,307,title,760,65,1,ink,74);para(88,yy+80,desc,720,34);t(88,670,cta,28,1,g);t(88,752,str(j+1).zfill(2)+'   /   09',22,1,grey)
  screen(i,937,15,1);c.showPage()
 c.save();sp.run(['pdftoppm','-scale-to','1440','-jpeg','-jpegopt','quality=96','story.pdf','step'])
 exe=r'C:\Users\infinix\AppData\Local\ms-playwright\ffmpeg-1011\ffmpeg-win64.exe'
 p=sp.Popen([exe,'-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','2','-vcodec','mjpeg','-i','pipe:0','-c:v','libvpx','-b:v','1800k','-pix_fmt','yuv420p','MessMate.webm'],stdin=sp.PIPE)
 for j in range(9):p.stdin.write(pathlib.Path('step-%d.jpg'%(j+1)).read_bytes()*12)
 p.stdin.close();assert p.wait()==0
if __name__=='__main__':movie()


