import sys,glob,struct,json,os
sys.path.insert(0,'deps')
import numpy as np, cv2 as cv
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
kit=Path('Paint Kit V1.4')
f=open(next(kit.glob('*/*.glb')),'rb');f.seek(12)
a=json.loads(f.read(struct.unpack('<II',f.read(8))[0]));f.read(8);buf=f.read()
def read(i):
 c=a['accessors'][i];v=a['bufferViews'][c['bufferView']]
 return np.frombuffer(buf,{5126:'<f4',5123:'<u2',5125:'<u4'}[c['componentType']],count=c['count']*{'SCALAR':1,'VEC3':3,'VEC2':2}[c['type']],offset=v.get('byteOffset',0)+c.get('byteOffset',0)).reshape(c['count'],-1)
def mesh(p):
 pos=read(p['attributes']['POSITION']); uv=read(p['attributes']['TEXCOORD_0'])
 return pos,uv,read(p['indices']).reshape(-1,3)
ps=a['meshes'][3]['primitives']
import subprocess
root=Path(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1]!='preview' else Path('Project4'); out=root/'PackageSources/SimObjects/Airplanes/c750/liveries/bearair/vesper'
tex=out/'texture.fuselage'; thumb=out/'thumbnail'
for d in [tex,thumb,root/'PackageDefinitions']:d.mkdir(parents=True,exist_ok=True)
(root/'Vesper.xml').write_text(r'<Project Version="2" Name="bearair-c750-vesper" FolderName="Packages" MetadataFolderName="PackagesMetadata"><OutputDirectory>.</OutputDirectory><TemporaryOutputDirectory>_PackageInt</TemporaryOutputDirectory><Packages><Package>PackageDefinitions\bearair-c750-vesper.xml</Package></Packages></Project>')
(root/'PackageDefinitions/bearair-c750-vesper.xml').write_text(r'<AssetPackage Version="1.0.0"><ItemSettings><ContentType>LIVERY</ContentType><Title>BearAir Vesper</Title><Manufacturer>Textron Aviation</Manufacturer><Creator>BearAir</Creator></ItemSettings><Flags><VisibleInStore>false</VisibleInStore><CanBeReferenced>false</CanBeReferenced></Flags><PackageOrderHint>CUSTOM_SIMOBJECTS_PATCH</PackageOrderHint><AssetGroups><AssetGroup Name="bearair-c750"><Type Version="0">ModularSimObject</Type><Flags><FSXCompatibility>false</FSXCompatibility></Flags><AssetDir>PackageSources\SimObjects\Airplanes\c750\</AssetDir><OutputDir>SimObjects\Airplanes\c750\</OutputDir></AssetGroup></AssetGroups></AssetPackage>')
(out/'livery.cfg').write_text('[Version]\nmajor = 1\nminor = 0\n\n[Panel_DynamicParameters]\nparam.0 = "exterior_registration_number_color,transparent"\n\n[GENERAL]\nName = BearAir Vesper D-BEAR2\n')
def save(n,pic):
 assert cv.imwrite(str(tex/n),pic,[cv.IMWRITE_PNG_COMPRESSION,2])
 (tex/(n+'.xml')).write_text('<BitmapConfiguration><BitmapSlot>MTL_BITMAP_DECAL0</BitmapSlot></BitmapConfiguration>')
for n in ['engine_logo_decal_baseColor','tail_logo_decal_baseColor','CESSNA-LOGO','LIVERY_STRIPES_COLOR_DOOR_MARKING_ALBD','LIVERY_STRIPES_COLOR_1_ALBD','LIVERY_STRIPES_COLOR_2_ALBD']:
 save(n+'.png',np.zeros((64,64,4),np.uint8))
subprocess.run(['node', 'lettering.js'], check=True)
def art(n):
 b=cv.imread(n+'.png' if n in ('Vesper','RegV') else '../Grafik/'+n+'.png',-1)
 xx,yy,w,h=cv.boundingRect(b[:,:,3]);return b[yy:yy+h,xx:xx+w]
bear,paw,word,name=map(art,['Faulmann2','Tatze','Schrift','Vesper'])
def proj(uv,xyz,idx,H,W):
 q=uv[idx].astype(np.float32)
 a,b,c=q.transpose(1,0,2);b=b-a;c=c-a
 det=b[:,0]*c[:,1]-b[:,1]*c[:,0];ok=np.abs(det)>.001
 mp=np.full((H,W),-1,np.int32)
 lo=np.maximum(np.ceil(q.min(axis=1)).astype(int),0)
 hi=np.minimum(np.floor(q.max(axis=1)).astype(int),[W-1,H-1])
 wh=np.maximum(0,hi-lo+1);count=wh[:,0]*wh[:,1]*ok
 ends=count.cumsum();start=0
 while start<len(idx):
  end=max(start+1,np.searchsorted(ends,ends[start]-count[start]+500000,side='right'))
  j=np.repeat(np.arange(start,end),count[start:end])
  steps=np.arange(len(j))+(ends[start]-count[start])-(ends[j]-count[j])
  x=lo[j,0]+steps%wh[j,0];y=lo[j,1]+steps//wh[j,0];start=end
  d=x-a[j,0];e=y-a[j,1]
  s=(d*c[j,1]-e*c[j,0])/det[j];t=(e*b[j,0]-d*b[j,1])/det[j]
  good=(s>=-.00001)&(t>=-.00001)&(s+t<=1.00001)
  mp[y[good],x[good]]=j[good]
 for r in range(0,H,128):
  y,x=np.where(mp[r:r+128]>=0);y+=r;j=mp[y,x]
  d=x-a[j,0];e=y-a[j,1]
  s=(d*c[j,1]-e*c[j,0])/det[j];t=(e*b[j,0]-d*b[j,1])/det[j]
  good=(s>=-.0001)&(t>=-.0001)&(s+t<=1.0001)
  j=j[good];s=s[good,None];t=t[good,None]
  A,B,C=xyz[idx[j]].transpose(1,0,2)
  yield y[good],x[good],A+(B-A)*s+(C-A)*t
green=[36,48,11];gold=[84,169,223];ivory=[214,234,248]
def stamp(img,pic,d,y,x,left,top,width,height=None,reverse=False,mask=True):
 h,w=pic.shape[:2];height=height or width*h/w
 u=(d-left)/width;v=(top-y)/height
 if reverse:u=np.where(x<0,1-u,u)
 k=(u>=0)&(u<1)&(v>=0)&(v<1)&mask
 g=pic[(v[k]*h).astype(int),(u[k]*w).astype(int)].astype(float);al=g[:,3:]/255
 img[k]=img[k]*(1-al)+g[:,:3]*al
reg=art('RegV')
def paint(m,X):
 x,y,z=X.T;d=-z;w=np.abs(x)
 col=np.full((len(y),3),ivory,np.float32)
 if m==5:
  col[:]=green
  stamp(col,bear,d-.19*(y-2.0)+.57*np.maximum(1.63-y,0),y,x,15.76,2.83,1.77,1.91,mask=w<.45)
  stamp(col,paw,d,y,x,11.38,.98,.62,mask=w>1.3)
  col[(w>1.3)&(abs(d-10.69)<.019)]=gold
 else:
  line=-.39-.16*np.exp(-((d+.9)/2.9)**2)+.91*np.clip((d-7.5)/8,0,1)**2+1.1*np.clip((d-11.4)/2.3,0,1)**2
  dist=y-line
  col[dist<0]=green
  col[(abs(dist)<.013)|(abs(dist+.065)<.005)]=gold
  stamp(col,name,d,y,x,1.28,.065,.91,.222,True)
  stamp(col,reg,d,y,x,8.85,.478,1.20,.201,True)
  stamp(col,word,d,y,x,4.27,.874,1.65,.242,True)
 return col
def render():
 for p in ps[:4]:
  m=p['material'];n='exterior_'+a['materials'][m]['name']+'_BaseColor.png'
  print(n,flush=True)
  P,U,I=mesh(p);N=4096
  base=cv.imread(str(kit/'textures'/n),-1);mask=np.zeros((N,N),np.uint8)
  for y,x,X in proj(U*N-.5,P,I,N,N):
   color=paint(m,X)
   src=base[y,x,:3].astype(float);value=src.mean(axis=1)
   ok=(value>82)&(np.ptp(src,axis=1)<30)
   base[y[ok],x[ok],:3]=np.clip(color[ok]*(.82+.18*value[ok,None]/177),0,255)
   mask[y,x]=1
  _,labels=cv.distanceTransformWithLabels(1-mask,cv.DIST_L2,5,labelType=cv.DIST_LABEL_PIXEL)
  pad=(cv.dilate(mask,np.ones((25,25),np.uint8))>mask)
  base[pad]=base[mask==1][labels[pad]-1]
  save(n,base)
if 'preview' not in sys.argv:render()
def preview(side):
 scale=120;H,W=732,2820
 img=np.full((H,W,4),[42,33,23,0],np.uint8)
 depth=np.full((H,W),-20.)
 for p in ps:
  m=p['material'];n='exterior_'+a['materials'][m]['name']+'_BaseColor.png'
  pic=cv.imread(str((tex if m!=6 else kit/'textures')/n))
  P,U,I=mesh(p);x,y,z=P.T
  order=np.argsort(x[I].mean(axis=1)*side)
  screen=np.stack([(-z+1.6)*scale,(4-y)*scale],axis=1)
  for Y,X,vals in proj(screen,np.column_stack([x*side,y,U]),I[order],H,W):
   D,h,u,v=vals.T;ok=depth[Y,X]<D
   col=pic[np.clip((v*4096).astype(int),0,4095),np.clip((u*4096).astype(int),0,4095)]
   light=np.clip(.88+h*.17,.62,1.05)
   img[Y[ok],X[ok],:3]=np.clip(col[ok]*light[ok,None],0,255)
   img[Y[ok],X[ok],3]=255;depth[Y[ok],X[ok]]=D[ok]
 if side<0:img=img[:,::-1].copy()
 for label,w,h in [('thumbnail',720,344),('thumbnail_button',830,260),('thumbnail_side',930,340)]:
  if side>0:continue
  card=np.full((h,w,4),0,np.uint8);a1=int(w*.95);b1=int(a1*H/W)
  card[(h-b1)//2:(h-b1)//2+b1,(w-a1)//2:(w-a1)//2+a1]=cv.resize(img,(a1,b1),interpolation=cv.INTER_AREA)
  cv.imwrite(str(thumb/(label+'.png')),card)
 img[img[:,:,3]==0,:3]=[73,60,44]
 return cv.resize(img[:,:,:3],(1250,324),interpolation=cv.INTER_AREA)
assert cv.imwrite(str(root/'sides4.jpg') if len(sys.argv)>1 and sys.argv[1]!='preview' else 'sides4.jpg',np.vstack([preview(1),preview(-1)]),[cv.IMWRITE_JPEG_QUALITY,96])

