import numpy as np,cv2,sys
def grade(src,dst,exp=1.,bloom=.11,tint=(1,1,1),q=88,contrast=1.06,sat=1.08,vig=.25):
    a=np.load(src).astype(np.float32)*exp;h,w=a.shape[:2];a=np.nan_to_num(a);b=np.clip(a-.7,0,12);b=cv2.resize(b,(w//4,h//4),interpolation=cv2.INTER_AREA);g=np.zeros_like(b)
    for s,k in((w/900,.45),(w/280,.3),(w/90,.18),(w/32,.12)): g+=k*cv2.GaussianBlur(b,(0,0),s)
    a=a+bloom*4*cv2.resize(g,(w,h),interpolation=cv2.INTER_LINEAR)
    a*=np.array(tint,np.float32); l=a@np.array([.2126,.7152,.0722],np.float32); a=l[...,None]+(a-l[...,None])*sat; a=np.maximum(a,0)
    a=a*.75; a=(a*(2.51*a+.03))/(a*(2.43*a+.59)+.14)
    y,x=np.mgrid[-1:1:h*1j,-1:1:w*1j].astype(np.float32); a*= (1-vig*np.clip(x*x*.6+y*y*.5,0,1))[...,None]
    a=np.clip(a,0,1)**(1/2.2); a=np.clip((a-.5)*contrast+.49,0,1); rng=np.random.default_rng(1); a+=rng.normal(0,.007,a.shape[:2])[...,None]
    cv2.imwrite(dst,(np.clip(a[...,::-1],0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY if dst.endswith('webp') else cv2.IMWRITE_JPEG_QUALITY,q])
if __name__=='__main__': grade(sys.argv[1],sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else 1.)
