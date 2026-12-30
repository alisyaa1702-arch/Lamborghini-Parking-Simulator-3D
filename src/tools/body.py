import math,json
steps=[]
def mesh(name,rings,color):
 n=len(rings[0])
 faces=[[j+i*n,(j+1)%n+i*n,(j+1)%n+(i+1)*n,j+(i+1)*n] for i in range(len(rings)-1) for j in range(n)]
 for k in [0,len(rings)-1]:
  for j in range(n//2-1):
   f=[k*n+i for i in [j,j+1,n-2-j,n-1-j]]
   faces.append(f if k else f[::-1])
 steps.append(dict(op='mesh_edit',args=dict(op='set_geometry',objects=[name],verts=sum(rings,[]),faces=faces)))
 steps.append(dict(op='material',args=dict(name=name+'Mat',objects=[name],base_color=color,metallic=.35,roughness=.21)))
gold=[1,.49,.002]
rows=[(-2.30,.86,.79),(-2.19,.99,.84),(-1.86,1.02,.85),(-1.4,1.03,.86),(-.9,1,.8),(-.6,.96,.74),(0,.94,.69),(.89,.96,.71),(1.4,.99,.765),(1.82,.96,.695),(2.18,.91,.52),(2.34,.69,.46)]
def dimensions(y):
 for (a,w,h),(b,u,v) in zip(rows,rows[1:]):
  if a<=y<=b:return w+(u-w)*(y-a)/(b-a),h+(v-h)*(y-a)/(b-a)
rings=[]
for y in sorted(set([r[0] for r in rows]+[s*1.4+.385*math.cos(i*math.pi/16) for s in (-1,1) for i in range(17)]+[s*1.4+j*.39 for s in (-1,1) for j in (-1,1)])):
 w,h=dimensions(y)
 a=abs(abs(y)-1.4)
 b=.34+math.sqrt(max(0,.385**2-a*a)) if a<=.386 else .15
 e=max(h,b+.045)
 side=[(.61,.145),(.69,b),(w-.036,b),(w,max(b+.02,e-.155)),(w-.015,e-.034),(.85*w,e),(.62*w,h-.048),(.36*w,h-.018)]
 rings.append([[s*x,y,z] for s in (1,-1) for x,z in (side if s==1 else side[::-1])])
mesh('Giallo',rings,gold)
mesh('Glass',[[[s*x,y,z] for s in (1,-1) for x,z in ([(w,.6),(w,b),(.95*w,h-.035),(.83*w,h)] if s==1 else [(.83*w,h),(.95*w,h-.035),(w,b),(w,.6)])] for y,w,b,h in [(-1.82,.75,.76,.846),(-.68,.795,.79,1.155),(-.42,.81,.77,1.19),(.22,.83,.72,1.164),(1.15,.86,.68,.7)]],[.009,.018,.029])
mesh('Roof',[[[s*x,y,z] for s in (1,-1) for x,z in ([(w,h-.06),(w,h-.022),(w-.065,h)] if s==1 else [(w-.065,h),(w,h-.022),(w,h-.06)])] for y,w,h in [(-.82,.754,1.132),(-.45,.776,1.208),(.18,.79,1.188),(.29,.782,1.148)]],gold)
json.dump(dict(version=1,batches=[steps]),open('src/tools/blender_mcp/m-veloce/model.json','w'))
