# de EXR lineal a imagen: brillo alrededor de las luces y tono de película
import numpy as np, sys, os, cv2

def lee(f):
    import bpy
    im=bpy.data.images.load(f); im.colorspace_settings.name='Non-Color'; im.alpha_mode='CHANNEL_PACKED'; w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h,w,4)[::-1].copy()
def aces(x): return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def srgb(x): return np.where(x<=.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-8),1/2.4)-.055)
def brillo(c,k=1,u=1.1):
    w=c.shape[1]; l=c.max(2,keepdims=True); b=c*np.clip((l-u)/np.maximum(l,1e-4),0,1); b=np.minimum(b,14); o=np.zeros_like(c)
    for s,f in ((w*.004,.16),(w*.012,.09),(w*.035,.05)): o+=cv2.GaussianBlur(b,(0,0),s)*f
    return o*k
def tono(c,ex=1,sat=1.08):
    c=aces(c*ex*.72); l=(c*[.2126,.7152,.0722]).sum(2,keepdims=True); return np.clip(srgb(np.clip(l+(c-l)*sat,0,1)),0,1)
if __name__=='__main__':
    a=lee(sys.argv[1]); c=a[...,:3]; g=brillo(c); ex=float(sys.argv[3]) if len(sys.argv)>3 else 1; im=tono(c+g,ex); fondo=np.array([.05,.1,.28]) ; al=a[...,3:]; im=im*1+fondo*(1-al); cv2.imwrite(sys.argv[2],(np.clip(im,0,1)[...,::-1]*255).astype('uint8'))
