"""Build two stationary vehicles. Coordinates in metres, +Y faces forward."""
from math import sin,cos,pi,sqrt
import json,pathlib
materials={
 'Paint':([.84,.87,.91],.4,.24),
 'Window':([.012,.034,.057],.45,.14),
 'Tire':([.012,.014,.018],.02,.77),
 'Black':([.019,.023,.029],.44,.34),
 'Alloy':([.53,.58,.64],.74,.22),
 'Red':([.85,.006,.012],.2,.2),
 'Light':([.8,.9,1],.4,.2)}
def plus(a,b):return tuple(i+j for i,j in zip(a,b))
def mul(a,k):return tuple(i*k for i in a)
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def unit(a):return mul(a,1/sqrt(sum(i*i for i in a)))
def loft(m,rows):
 v,f=data[m]
 n=len(rows[0]);base=len(v)
 for row in rows:v.extend(row)
 for i in range(len(rows)-1):
  for j in range(n):
   a=base+i*n+j;b=base+i*n+(j+1)%n
   f.append([a,b,b+n,a+n])
 for t in [0,len(rows)-1]:
  a=base+t*n
  for j in range(1,n-1):
   face=[a,a+j,a+j+1]
   f.append(face if t else face[::-1])
def rod(m,a,b,r,d=None,n=4):
 dir=unit(plus(b,mul(a,-1)))
 u=unit(cross(dir,(0,0,1) if abs(dir[2])<.95 else (0,1,0)));v=cross(dir,u)
 if n==4:uv=[(-1,-1),(1,-1),(1,1),(-1,1)]
 else:uv=[(cos(j*2*pi/n),sin(j*2*pi/n)) for j in range(n)]
 loft(m,[[plus(p,plus(mul(u,x*r),mul(v,y*(d or r)))) for x,y in uv] for p in (a,b)])
def box(m,x,y,z,w,l,h):rod(m,(x,y-l/2,z),(x,y+l/2,z),w/2,h/2)
def skin(m,rows):
 loft(m,[[(s*x,y,z) for s in (1,-1) for x,z in (side if s==1 else side[::-1])] for y,side in rows])
def interp(knots,y):
 for (a,w,h),(b,r,k) in zip(knots,knots[1:]):
  if a<=y<=b:return w+(r-w)*(y-a)/(b-a),h+(k-h)*(y-a)/(b-a)
for suv in [True,False]:
 data={m:([],[]) for m in materials}
 name='toyota_fortuner' if suv else 'nissan_gtr'
 if suv:
  prof=[(-2.37,.819,1.23),(-2.24,.925,1.25),(-1.41,.948,1.24),(-.6,.918,1.174),(.1,.91,1.14),(.98,.93,1.116),(1.4,.944,1.105),(2.1,.91,1.058),(2.34,.799,.991)]
  cabin=[(-2.319,.844,1.18,1.263),(-1.977,.848,1.209,1.74),(-1.51,.855,1.207,1.79),(.13,.86,1.09,1.8),(.525,.863,1.084,1.737),(1.13,.876,1.057,1.113)]
  R=.383;ax=1.381;low=.249
 else:
  prof=[(-2.295,.82,1.006),(-2.145,.922,1.026),(-1.42,.951,1.039),(-.604,.908,.959),(.58,.907,.912),(1.35,.94,.9),(1.926,.898,.797),(2.284,.74,.688)]
  cabin=[(-1.87,.81,.924,1.033),(-.827,.838,.93,1.364),(-.415,.85,.909,1.398),(.175,.851,.87,1.379),(1.047,.855,.831,.917)]
  R=.344;ax=1.37;low=.149
 rear=prof[0][0];front=prof[-1][0]
 arc=R+.044
 ys=set(row[0] for row in prof)
 for s in (-1,1):
  ys.update([s*ax+arc*cos(pi*j/12) for j in range(13)])
  ys.update([s*ax+t*(arc+.012) for t in [-1,1]])
 sections=[]
 for y in sorted(ys):
  w,h=interp(prof,y);a=abs(abs(y)-ax)
  floor=R+sqrt(max(0,arc**2-a*a)) if a<arc+.003 else low
  sections.append((y,[(.56,low),(.626,floor),(w-.032,floor),(w,max(floor+.017,h-.20)),(w-.018,h-.082),(w-.083,h-.019),(.45,h+.009)]))
 skin('Paint',sections)
 skin('Window',[(y,[(w-.044,z-.094),(w,z),(w-.111,h-.048),(w-.17,h-.012),(.41,h)]) for y,w,z,h in cabin])
 skin('Paint',[(y,[(w-.085,h-.059),(w-.115,h+.006),(w-.217,h+.033),(.37,h+.043)]) for y,w,z,h in cabin[1:-1]])
 box('Black',0,0,low,1.59,4.47,.055)
 for s in [-1,1]:
  for y in [-ax,ax]:
   def wheel(m,r,a,b,n=24):rod(m,(s*a,y,R),(s*b,y,R),r,n=n)
   wheel('Tire',R,.653,.951)
   wheel('Alloy',R*.763,.948,.957)
   wheel('Black',R*.719,.955,.959)
   wheel('Alloy',R*.166,.956,.971,12)
   for j in range(6 if suv else 10):
    a=2*pi*j/(6 if suv else 10)
    rod('Alloy',(s*.961,y+.044*cos(a),R+.044*sin(a)),(s*.961,y+R*.733*cos(a+.17),R+R*.733*sin(a+.17)),.011,.023 if suv else .014)
   if suv:
    for j in range(12):
     def p(k):return (s*.933,y+(arc+.014)*cos(k*pi/12),R+(arc+.014)*sin(k*pi/12))
     rod('Black',p(j),p(j+1),.019,.026)
  box('Black',s*.916,0,low+.034,.108,1.96,.088)
  box('Alloy',s*.971,0,low+.061,.016,1.87,.016)
  box('Paint',s*1.011,.743,1.217 if suv else .999,.224,.143,.108)
  box('Window',s*1.023,.667,1.217 if suv else .999,.171,.014,.075)
  rod('Black',(s*.821,.81,1.124 if suv else .89),(s*1.02,.748,1.213 if suv else .98),.033,.032)
  for y,w,z,h in (cabin[1],cabin[-2]):
   end=cabin[0] if y<0 else cabin[-1]
   rod('Paint',(s*(w-.119),y,h-.025),(s*(end[1]-.025),end[0],end[3]-.042),.081 if y<0 else .041,.043)
  for p,q in zip(cabin,cabin[1:]):
   rod('Alloy',(s*p[1],p[0],p[2]),(s*q[1],q[0],q[2]),.012)
  rod('Black',(s*.858,-.38,1.128 if suv else .925),(s*.747,-.454,1.776 if suv else 1.374),.051,.024)
  box('Alloy',s*.918,-.183,1.066 if suv else .841,.023,.171,.031)
  box('Black',s*.915,-.348,.687 if suv else .52,.009,.012,.74 if suv else .56)
  if suv:
   rod('Black',(s*.85,-1.421,1.2),(s*.751,-1.45,1.758),.064,.028)
   box('Alloy',s*.926,-1.087,1.124,.023,.175,.033)
   box('Black',s*.64,-.612,1.832,.059,1.88,.073)
   box('Alloy',s*.64,-.612,1.871,.05,1.885,.024)
   box('Black',s*.592,front+.014,.873,.435,.043,.154)
   box('Light',s*.603,front+.042,.896,.404,.018,.067)
   box('Black',s*.68,front+.012,.533,.201,.038,.232)
   box('Light',s*.68,front+.044,.515,.128,.014,.042)
   box('Red',s*.62,rear-.019,1.082,.435,.051,.129)
   box('Light',s*.62,rear-.049,1.09,.289,.014,.026)
   rod('Alloy',(s*.469,front+.034,.948),(s*.321,front+.055,.547),.041,.027)
  else:
   box('Paint',s*.557,-2.061,1.074,.082,.157,.149)
   for j in [0,1]:
    x=s*(.46+.253*j)
    def tail(m,r,l,d):rod(m,(x,rear-l,.813),(x,rear-d,.813),r,n=20)
    tail('Black',.123,.004,.032)
    tail('Red',.104,.031,.042)
    tail('Black',.066,.041,.05)
    tail('Red',.044,.049,.054)
    x=s*(.531+.164*j)
    rod('Alloy',(x,rear,.283),(x,rear-.086,.283),.079,n=14)
    rod('Tire',(x,rear-.087,.283),(x,rear-.094,.283),.06,n=14)
   rod('Black',(s*.477,2.291,.621),(s*.814,1.841,.816),.111,.049)
   rod('Light',(s*.477,2.313,.667),(s*.816,1.84,.869),.053,.024)
   box('Black',s*.638,2.272,.353,.252,.082,.144)
 if suv:
  box('Black',0,front+.019,.749,.838,.063,.421)
  for j in range(4):box('Alloy',0,front+.055,.602+j*.099,.682+j*.074,.019,.028)
  box('Black',0,front+.005,.358,1.329,.055,.131)
  box('Paint',0,-2.025,1.783,1.566,.31,.061)
  box('Alloy',0,rear-.03,1.056,.935,.074,.071)
  box('Black',0,rear-.012,.362,1.656,.061,.131)
 else:
  box('Black',0,front+.017,.421,.977,.077,.487)
  box('Black',0,front+.011,.16,1.654,.104,.057)
  box('Paint',0,-2.066,1.163,1.677,.221,.052)
  box('Black',0,rear-.017,.31,1.62,.082,.239)
  for j in range(6):box('Black',0,front+.058,.236+j*.064,.814,.023,.023)
 steps=[]
 for m,(verts,faces) in data.items():
  col,metal,rough=materials[m]
  steps.append(dict(op='mesh_edit',args=dict(op='set_geometry',objects=[m],verts=verts,faces=faces)))
  steps.append(dict(op='material',args=dict(name=m+'Finish',objects=[m],base_color=col,metallic=metal,roughness=rough)))
 folder=pathlib.Path('src/tools/blender_mcp/m-'+name)
 folder.mkdir(exist_ok=True)
 (folder/'model.json').write_text(json.dumps(dict(version=1,batches=[steps])))
 print(name,sum(len(v) for v,f in data.values()),sum(len(f) for v,f in data.values()))
