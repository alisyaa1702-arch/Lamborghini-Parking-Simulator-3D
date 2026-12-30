from pathlib import Path
import math,json
src=Path('src/tools/body.py').read_text()
for name,back,front,wind,rear,color in [
 ('aventador',.88,.17,1.31,1.98,[1,.15,.012]),
 ('urus',1.29,.49,1.22,2.22,[.01,.15,.52]),
 ('revuelto',.72,.32,1.23,1.63,[.3,.9,.015]),
 ('gallardo',.99,.29,1.31,1.86,[.66,.7,.76])]:
 exec(src.split('rings=[]')[0])
 suv=name=='urus'
 if suv:rows=[(-2.30,.86,.87),(-2.18,.96,.89),(-1.4,1,.86),(-.6,.96,.81),(.5,.96,.79),(1.4,1,.76),(2.13,.91,.71),(2.34,.79,.64)]
 elif name=='gallardo':rows=[(-2.3,.88,.806),(-2.14,.96,.826),(-1.4,1,.855),(-.6,.96,.766),(.51,.94,.72),(1.4,.975,.786),(2,.904,.614),(2.34,.77,.468)]
 elif name=='revuelto':rows=[(-2.3,.82,.8),(-2.1,.989,.85),(-1.52,1.04,.894),(-.89,1.015,.854),(-.45,.9,.75),(.5,.921,.68),(1.4,1,.75),(2.12,.86,.52),(2.34,.601,.42)]
 else:rows=[(-2.3,.88,.77),(-2.05,1.01,.832),(-1.52,1.044,.888),(-.55,.96,.765),(.2,.951,.69),(1.4,.991,.765),(2.17,.84,.53),(2.34,.68,.38)]
 code=src[src.index('rings=[]'):src.index("mesh('Glass'")].replace('rings,gold','rings,color')
 if suv:code=code.replace('.385','.432').replace('.386','.433').replace('j*.39','j*.44').replace('.34+math.sqrt','.297+.76*math.sqrt')
 exec(code)
 profiles=[(-rear,.77,.79,.9 if suv else .839),(-back,.808,.807,1.122),(-.39,.832,.755,1.19),(front,.841,.754,1.157),(wind,.861,.66,.773 if suv else .71)]
 mesh('Glass',[[[s*x,y,z] for s in (1,-1) for x,z in ([(w,.602),(w,b),(.95*w,h-.035),(.83*w,h)] if s==1 else [(.83*w,h),(.95*w,h-.035),(w,b),(w,.602)])] for y,w,b,h in profiles],[.009,.018,.029])
 mesh('Roof',[[[s*x,y,z] for s in (1,-1) for x,z in ([(w,h-.06),(w,h-.022),(w-.065,h)] if s==1 else [(w-.065,h),(w,h-.022),(w,h-.06)])] for y,w,h in [(-back-.07,.759,1.126),(-.39,.787,1.208),(front,.786,1.176),(front+.064,.781,1.15)]],color)
 out=Path('src/tools/blender_mcp/m-'+name)
 out.mkdir(exist_ok=True)
 (out/'model.json').write_text(json.dumps(dict(version=1,batches=[steps])))
