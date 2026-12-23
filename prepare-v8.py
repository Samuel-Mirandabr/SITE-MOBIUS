from pathlib import Path
import cv2,numpy as np
from PIL import Image,ImageDraw
base=Path(__file__).resolve().parent
src=base.parent/'IMAGENS DE REFERÊNCIA'
out=base/'public'/'v8';out.mkdir(exist_ok=True)
for prefix,name in [('01','diagonal'),('06','frente'),('07','lateral'),('08','traseira')]:
 p=next(src.glob(prefix+'-*.webp'))
 im=cv2.imdecode(np.frombuffer(p.read_bytes(),np.uint8),cv2.IMREAD_COLOR)
 h,w=im.shape[:2]
 gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
 mask=np.full((h,w),cv2.GC_PR_BGD,np.uint8)
 mask[gray<155]=cv2.GC_PR_FGD
 mask[gray<95]=cv2.GC_FGD
 mask[gray>195]=cv2.GC_BGD
 mask[int(h*.93):,:]=cv2.GC_BGD
 mask[:8,:]=cv2.GC_BGD;mask[:,:8]=cv2.GC_BGD;mask[:,-8:]=cv2.GC_BGD
 bg=np.zeros((1,65),np.float64);fg=np.zeros((1,65),np.float64)
 cv2.grabCut(im,mask,None,bg,fg,5,cv2.GC_INIT_WITH_MASK)
 a=np.where((mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD),255,0).astype('uint8')
 n,labels,stats,_=cv2.connectedComponentsWithStats(a)
 a=np.where(labels==1+np.argmax(stats[1:,cv2.CC_STAT_AREA]),255,0).astype('uint8')
 a=cv2.GaussianBlur(a,(3,3),.65)
 ys,xs=np.where(a>20)
 x0,x1=max(0,xs.min()-12),min(w,xs.max()+13)
 y0,y1=max(0,ys.min()-12),min(h,ys.max()+13)
 rgba=cv2.cvtColor(im,cv2.COLOR_BGR2BGRA);rgba[:,:,3]=a
 rgba=rgba[y0:y1,x0:x1]
 ok,encoded=cv2.imencode('.webp',rgba,[cv2.IMWRITE_WEBP_QUALITY,94]); (out/(name+'.webp')).write_bytes(encoded.tobytes())
 print(name,rgba.shape)

