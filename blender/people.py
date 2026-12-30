"""In-game character meshes. Dimensions are in metres in Blender Z-up."""
import math
from math import sin, cos, pi, exp, sqrt
import bmesh
from mathutils import Vector

TAU = 2*pi
X, Y, Z = Vector((1,0,0)), Vector((0,1,0)), Vector((0,0,1))


class Sculpt:
    """Build many small features in a single multi-material mesh."""
    def __init__(self, api):
        self.api = api
        self.bm = bmesh.new()
        self.slots = []

    def strip(self, rows, material, closed=True, caps=True):
        if material not in self.slots:
            self.slots.append(material)
        slot = self.slots.index(material)
        prev = None
        for row in rows:
            ring = [self.bm.verts.new(p) for p in row]
            if prev:
                for j in range(0 if closed else 1,len(ring)):
                    face = self.bm.faces.new((prev[j-1],prev[j],ring[j],ring[j-1]))
                    face.material_index = slot
            elif caps:
                self.bm.faces.new(ring).material_index = slot
            prev = ring
        if caps:
            self.bm.faces.new(list(reversed(prev))).material_index = slot

    def tube(self, path, radii, material, sides=6, across=None, depth=1):
        path = list(map(Vector,path))
        rows = []
        for i,p in enumerate(path):
            axis = (path[min(i+1,len(path)-1)] - path[max(i-1,0)]).normalized()
            if across is None or abs(across.dot(axis))>.991:
                across = axis.orthogonal().normalized()
            b = axis.cross(across).normalized()
            across = b.cross(axis).normalized()
            rows.append([p + radii[i]*(across*cos(j*TAU/sides)+b*depth*sin(j*TAU/sides)) for j in range(sides)])
        self.strip(rows,material)

    def oval(self, c, radii, material, n=10, axes=(X,Y,Z)):
        u,v,w = (axis*r for axis,r in zip(axes,radii))
        rows = []
        for i in range(n//2+1):
            t = (i/(n//2)-.5)*3.08
            center = Vector(c)+w*sin(t)
            rows.append([center+(u*sin(j*TAU/n)+v*cos(j*TAU/n))*cos(t) for j in range(n)])
        self.strip(rows,material)

    def finish(self, parent, name):
        bmesh.ops.recalc_face_normals(self.bm,faces=self.bm.faces[:])
        obj = self.api['add_mesh_object'](name,self.bm,self.slots[0],parent=parent)
        for m in self.slots[1:]:
            obj.data.materials.append(m)
        return obj


def make_face(api, ctx):
    s = Sculpt(api)
    skin, hair, accent = ctx['m_skin'],ctx['m_hair'],ctx['m_accent']
    hero, lady = ctx['is_jockey'] or ctx['pose']=='walk',ctx['is_female']
    parent = ctx['hroot']
    center = Vector(ctx['head_c'])
    mat = api['make_mat']
    iris = mat('Human_Iris',(.084,.031,.012),.24)
    pupil = mat('Human_Pupil',(.003,.0016,.001),.18)
    sclera = mat('Human_Sclera',(.69,.59,.46),.36)
    catch = mat('Eye_Highlight',(.99,.98,.92),.1)
    lip = mat('Human_Lips',(.315,.091,.063),.56)
    shade = mat('Human_Crease',(.148,.055,.032),.72)
    gold = mat('Pheta_Gold',(.86,.48,.094),.26,.63)
    vermilion = mat('Kumkum',(.64,.019,.009),.76)
    # profile rows are height, temple half-width, forward depth and rear depth
    face = [(-.122,.012,.075,-.045),(-.113,.037,.093,-.024),
        (-.10,.051,.099,.008),(-.081,.065,.097,.04),(-.061,.071,.099,.06),
        (-.045,.075,.098,.079),(-.025,.08,.097,.092),(-.008,.084,.096,.099),
        (.012,.083,.094,.104),(.03,.082,.098,.105),(.054,.083,.096,.103),
        (.075,.08,.089,.091),(.096,.068,.072,.077),(.115,.044,.047,.056),(.123,.01,.009,.01)]
    def profile(z):
        for a,b in zip(face,face[1:]):
            if z <= b[0]:
                t = (z-a[0])/(b[0]-a[0])
                return tuple(v+(w-v)*t for v,w in zip(a[1:],b[1:]))
        return face[-1][1:]

    def shape(x,z):
        u=abs(x)
        def blob(x0,z0,w,h):
            return exp(-((u-x0)/w)**2-((z-z0)/h)**2)
        return (.016*blob(.002,-.013,.012,.036) + .021*blob(0,-.031,.014,.012) +
                .012*blob(.014,-.032,.008,.007) - .008*blob(.034,.006,.023,.014) +
                .006*blob(.044,-.021,.026,.017) + .007*blob(.032,.025,.03,.01) +
                .004*blob(.012,-.06,.024,.012) - .004*blob(.031,-.063,.01,.019))
    def front(x,z,rise=0):
        w,d,r = profile(z)
        co=sqrt(max(0,1-(x/w)**2))
        return center+Vector((x,-(d+r)*co*.5-(d-r)*.5-shape(x,z)*co-rise,z))

    rows=[]
    segments=72 if hero else 24
    for a,b in zip(face,face[1:]):
        for i in range(5 if hero else 2):
            z=a[0]+(b[0]-a[0])*i/(5 if hero else 2)
            w,d,r=profile(z)
            row=[]
            for j in range(segments):
                t=(2*j/segments-1)
                ang=pi*(.46*t+.54*t**3)
                x=w*sin(ang)
                y=-(d+r)*cos(ang)*.5-(d-r)*.5-shape(x,z)*max(cos(ang),0)
                row.append(center+Vector((x,y,z)))
            rows.append(row)
    s.strip(rows,skin)
    s.oval(center+Vector((0,.021,.043)),(.088,.101,.093),hair,22 if hero else 14)
    # Framing hairline above the temples and swept locks into the bun.
    if ctx['headwear']=='bun_gajra':
        for side in (-1,1):
            for k in range(6):
                s.tube([center+Vector((side*x,y,z)) for x,y,z in [
                    (.001,-.085+.008*k,.066+.009*k),(.05,-.066+.006*k,.081+.006*k),
                    (.08,-.032+.011*k,.053+.008*k),(.082,.014+.009*k,.024+.009*k),
                    (.054,.075,.013),(.01,.111,-.002)]],[.012,.017,.018,.016,.019,.014],hair,7)
    else:
        for side in (-1,1):
            s.tube([center+Vector((.076*side,-.016,z)) for z in (.079,.04,.008,-.023)],
                   [.019,.015,.011,.005],hair,7)
    for sign in (-1,1):
        def line(points,radii,material,n=6):
            s.tube([front(x*sign,z,offset) for x,z,offset in points],radii,material,n)
        s.oval(center+Vector((sign*.082,.003,-.009)),(.013,.017,.031),skin,12 if hero else 8)
        s.oval(center+Vector((sign*.089,-.009,-.008)),(.006,.006,.016),shade,8)
        if lady:
            s.oval(center+Vector((sign*.088,-.004,-.046)),(.009,.008,.013),gold,8)
        if hero:
            s.tube([center+Vector((sign*x,y,z)) for x,y,z in
                [(.088,-.006,-.022),(.096,-.007,.004),(.092,.005,.019),(.087,.015,.009)]],
                [.002,.003,.0035,.002],skin)
        # Almond-shaped eye surface, with the pupil seated below the upper lid.
        def eye_point(t,v,offset=0):
            x=(.033+.0156*t)*sign
            z=.005+.0012*t+(.0054 if v>=0 else .0037)*v*(1-t*t)
            return front(x,z,.002+.005*(1-t*t)*(1-.5*v*v)+offset)
        ts=[-.997+1.994*i/(14 if hero else 8) for i in range(15 if hero else 9)]
        s.strip([[eye_point(t,v) for t in ts] for v in (-1,-.45,0,.55,1)],sclera,False,False)
        axes=(Vector((.938,.347*sign,0)),Vector((-.347*sign,.938,0)),Z)
        s.oval(eye_point(-.035,.04,.0013),(.0066,.002,.0052),iris,16 if hero else 8,axes)
        s.oval(eye_point(-.035,.05,.0032),(.0033,.001,.0034),pupil,12 if hero else 6,axes)
        s.oval(eye_point(-.16,.38,.00435),(.0012,.00065,.0011),catch,6,axes)
        for v in (-1,1):
            points=[eye_point(t,v) for t in ts]
            s.tube(points,[.0011 if v>0 else .00065]*len(ts),hair if v>0 else shade,5)
            if hero:
                s.tube([p+Z*v*.0028 for p in points],[.0021]*len(ts),skin,6)
        line([(.012,.021,.001),(.025,.025,.002),(.043,.026,.002),(.055,.021,.001),(.061,.016,0)],
             [.0018,.0034,.0032,.0021,.0005],hair,8)
        s.oval(front(sign*.0105,-.037,.001),(.0041,.0018,.0021),shade,8)
        if hero:
            line([(.016,-.002,.0004),(.03,-.006,.0003),(.044,-.005,.0003),(.052,-.002,.0001)],
                [.00015,.00043,.0004,.00012],shade,4)
            for i in range(6):
                x=.017+i*.006
                line([(x,.023,.002),(x+.006,.028,.002),(x+.009,.028,.001)],[.0006,.00065,.00015],hair,4)
        line([(0,-.058,.002),(.009,-.056,.002),(.019,-.059,.001),(.027,-.061,.001)],
             [.002,.0038,.0026,.0009],lip)
        line([(0,-.065,.002),(.014,-.064,.002),(.027,-.061,.001)],[.004,.003,.0008],lip)
        line([(0,-.061,.0035),(.012,-.061,.003),(.027,-.061,.0015)],[.0014,.0011,.0007],shade)
        if ctx['mustache'] and not lady:
            line([(.001,-.048,.003),(.01,-.048,.005),(.022,-.052,.005),
                  (.033,-.057,.004),(.043,-.055,.002),(.05,-.049,.002)],
                 [.003,.0067,.006,.0048,.0028,.0004],hair,8)
            if hero:
                for i in range(7):
                    x=.003+i*.004
                    line([(x,-.043-i*.0015,.004),(x+.006,-.052-i*.0015,.01),
                        (x+.012,-.056-i*.0012,.003)],[.00045,.0008,.0002],hair,4)
    # Fine hair on the jaw, shorter than the dressed moustache.
    if hero:
        import random
        rng=random.Random(481)
        stubble=mat('Human_Stubble',(.084,.042,.02),.92)
        for i in range(350):
            x=rng.uniform(-.066,.066)
            z=rng.uniform(-.109,-.038)
            if abs(x)>profile(z)[0]*.96 or z>-.081+abs(x)*.42:
                continue
            p=front(x,z,.00027)
            s.tube([p,p+Vector((.00022,.00008,-.00088))],[.00023,.00009],stubble,3)
    s.oval(front(0,.034,.001),(.0038,.0017,.004 if lady else .012),vermilion,8)
    if ctx['headwear']=='pheta':
        # Folded cloth wraps, a gathered fan and a gold-trimmed trailing end.
        for i in range(5 if hero else 3):
            steps=38 if hero else 18
            path=[]
            for k in range(steps+1):
                a=TAU*k/steps
                r=.104 + .005*sin(i*1.4)
                path.append(center+Vector((r*cos(a),.008+(r+.018)*sin(a),
                    .075+i*(.013 if hero else .023)+.021*cos(a+i*.82))))
            s.tube(path,[.017]*len(path),accent,8)
            if i==0 or i==2:
                s.tube([p-Z*.016 for p in path],[.0024]*len(path),gold,5)
        s.oval(center+Vector((0,.002,.12)),(.11,.121,.053),accent,18 if hero else 10)
        folds=[]
        for i in range(5):
            row=[]
            for j in range(13):
                a=j/12
                p=Vector((.05+(a-.5)*(.03+.034*i),-.042+.014*i+(.012 if j%2 else 0),
                          .105+i*(.041-.013*(a-.46)**2)))
                row.append(center+p)
            folds.append(row)
        s.strip(folds,accent,False,False)
        s.tube(folds[-1],[.003]*13,gold,5)
        tail=[]
        for i in range(10):
            tail.append([center+Vector((.015+j*.013+.042*sin(i*.6),
                .09+.023*i+.01*sin(j*2),.124-.04*i+.005*sin(j))) for j in range(7)])
        s.strip(tail,accent,False,False)
        s.tube(tail[-1],[.003]*7,gold,5)
    elif ctx['headwear']=='topi':
        api['add_box']('GandhiTopi',(.176,.238,.092),bevel=.025,mat=ctx['m_white'],
           location=center+Z*.095,rotation=(-.12,0,0),parent=parent,smooth=True)
    else:
        s.oval(center+Y*.113-Z*.012,(.059,.059,.059),hair,10)
        for i in range(8):
            a=TAU*i/8
            s.oval(center+Vector((.059*cos(a),.096,-.015+.059*sin(a))),(.015,.015,.015),sclera,6)
    s.finish(parent,ctx['prefix']+'_Portrait')


def make_body(api,ctx):
    s=Sculpt(api)
    hero, lady = ctx['is_jockey'] or ctx['pose']=='walk',ctx['is_female']
    h,lean,z,sw = ctx['hip_z'],ctx['lean_y'],ctx['shoulder_z'],ctx['shoulder_w']
    skin, shirt, accent = ctx['m_skin'],ctx['m_shirt'],ctx['m_accent']
    outer=ctx['m_vest'] or shirt
    gold=api['make_mat']('Pheta_Gold',(.86,.48,.094),.26,.63)
    n=46 if hero else 20

    def garment(shape,material,folds):
        rows=[]
        for y,depth,w,level in shape:
            row=[]
            for i in range(n):
                t=TAU*i/n
                drape=1+folds*(sin(t*9+level*4)+.6*sin(t*15-level*3))
                row.append((w*sin(t)*drape,y-depth*cos(t)*drape,level))
            rows.append(row)
        s.strip(rows,material)
    # Flare at the hem and taper from ribcage into the waist.
    if not lady:
        garment([(.014,.166,.232,h-.177),(.018,.169,.23,h-.16),
            (.017,.165,.235,h-.093),(.018,.152,.214,h+.02),(lean*.2,.124,.17,h+.075)],shirt,.026)
    garment([(.012,.133,.17,h-.016),(lean*.22,.116,.155,h+.09),
             (lean*.32,.118,.15,h+.14),(lean*.38,.129,.165,h+.165),
             (lean*.49,.118,.165,h+.22),(lean*.65,.139,.185,z-.16),
             (lean*.86,.151,.202,z-.1),(lean,.113,sw+.012,z-.028),
             (lean,.084,sw-.022,z+.02),(lean,.07,.08,z+.05)],outer,.018)
    garment([(lean,.075,.083,z+.015),(lean,.072,.079,z+.065)],outer,.01)
    for sign in (-1,1):
        s.oval((sign*(sw-.009),lean,z-.023),(.076,.085,.076),shirt,14 if hero else 8)
    if lady:
        s.tube([(-.142,-.065,h+.02),(-.03,-.133,h+.21),(.1,-.155,z-.09),(.15,-.081,z+.026)],
            [.061,.057,.06,.053],accent,8,X,.36)
    else:
        garment([(lean*.14,.152,.204,h+.035),(lean*.16,.147,.199,h+.052),
            (lean*.25,.131,.178,h+.107),(lean*.297,.13,.17,h+.114)],accent,.025)
    if hero:
        for side in (-1,1):
            # Raised stitch line and rolled edging of the front placket.
            path=[(side*.019,lean*.3-.126,h+.113),(side*.018,lean*.48-.133,h+.18),
                (side*.018,lean*.60-.145,h+.256),(side*.018,lean*.86-.155,z-.102),
                (side*.017,lean-.12,z-.029),(side*.017,lean-.078,z+.05)]
            s.tube(path,[.0024]*len(path),accent)
            # Panel seams, woven borders and rolled folds of the waist sash.
            s.tube([(side*.106,lean*.15+.111,h+.036),(side*.102,lean*.4+.099,h+.205),
                    (side*.124,lean*.8+.111,z-.122),(side*.124,lean+.081,z+.016)],
                    [.003]*4,accent)
        for level,depth in ((h+.158,-.192),(h+.236,-.218),(h+.321,-.257),(h+.381,-.266),(h+.432,-.244)):
            if ctx['pose']=='walk': depth = -.13 if level < h+.3 else -.15
            s.oval((0,depth,level),(.009,.011,.009),gold,10)
        for i in range(3):
            path=[(.038+.014*j+.013*sin(i+j*.7),.123+.011*j,h+.074-.049*j+.007*i) for j in range(6)]
            s.tube(path,[.024,.022,.024,.024,.021,.019],accent,8,X,.35)

    walking = ctx['pose']=='walk'
    if walking:
        s.finish(ctx['hroot'],ctx['prefix']+'_Tunic')
    for side, shoulder, elbow, grip in [('L',ctx['sL'],ctx['eL'],ctx['hL']),('R',ctx['sR'],ctx['eR'],ctx['hR'])]:
        if walking: s = Sculpt(api)
        a,e,g=map(Vector,(shoulder,elbow,grip))
        sign=1 if side=='L' else -1
        d=(g-e).normalized()
        closed=ctx['pose'] not in ('stand','cheer','seated_cheer') and not (ctx['pose']=='flag' and side=='L')
        # Palm frame follows the wrist. Raised hands present the palm outwards.
        normal=Vector((-sign,0,0)) if closed else Vector((0,-1,0))
        sidevec=normal.cross(d).normalized()
        normal=d.cross(sidevec).normalized()
        # Left/right thumbs oppose the fingers on the inside of the grip.
        if not closed:
            sidevec*=sign
        elif side=='L':
            sidevec *= -1
        seg=14 if hero else 8
        s.tube([a,a.lerp(e,.24),a.lerp(e,.5),a.lerp(e,.63),a.lerp(e,.7),
                a.lerp(e,.83),e,e+d*.025],
            [.069,.078,.072,.073,.067,.061,.06,.055],shirt,seg)
        s.oval(e,(.059,.06,.059),shirt,12 if hero else 8)
        s.tube([e-d*.009,e+d*.013,e+d*.032],[.062,.066,.058],shirt,seg)
        def point(w,lift,palm):
            return g+sidevec*w+d*lift+normal*palm
        # Continuous wrist and metacarpal transition.
        path=[e+d*.016,e.lerp(g,.30),e.lerp(g,.51),g-d*.078,g-d*.055,
            g-d*.038,g-d*.021,g,g+d*.019,g+d*.033,g+d*.038]
        widths=[.046,.048,.041,.033,.031,.029,.035,.04,.042,.039,.032]
        depths=[.043,.041,.035,.029,.025,.021,.021,.02,.018,.016,.010]
        rings=[]
        for pt,w,thick in zip(path,widths,depths):
            rings.append([pt+sidevec*(w*cos(TAU*i/seg))+normal*(thick*sin(TAU*i/seg)) for i in range(seg)])
        s.strip(rings,skin)
        if lady or hero:
            for k in range(2):
                pt=g-d*(.051+.009*k)
                s.tube([pt,pt+d*.006],[.033,.033],gold if k else accent,10,sidevec,.86)

        # Four fingers, independent proximal and distal bends. The thumb
        # opposes the fingers around a rein, staff or drumstick.
        for j,length in enumerate((.071,.078,.072,.056)):
            w=(j-1.5)*.0197
            start=.028-(.006 if j==3 else 0)
            if closed:
                path=[point(w,start-.011,-.003),point(w,.044-.002*j,-.003),point(w,.053,.018),
                      point(w,.039,.037),point(w,.016,.033)]
            else:
                path=[point(w,start,0),point(w*1.18,start+length*.43,.002),
                      point(w*1.32,start+length*.73,.006),point(w*1.4,start+length*.95,.01),
                      point(w*1.4,start+length,.012)]
            if hero:
                curved=[path[0]]
                for k in range(1,4):
                    curved.extend([path[k].lerp(path[k-1],.22),path[k],path[k].lerp(path[k+1],.22)])
                curved.extend([path[4],path[4]+(path[4]-path[3]).normalized()*.004])
                s.tube(curved,[.011,.0103,.0107,.0101,.009,.0096,.009,.008,.0082,.0077,.006,.002],skin,12,sidevec)
            else:
                s.tube(path,[.0106,.0098,.0089,.0079,.004],skin,6,sidevec)
            if hero:
                nail=api['make_mat']('Human_Nail',(.58,.335,.24),.43)
                s.oval(path[3]+normal*(.007 if closed else -.007),(.006,.002,.007),
                       nail,8,(sidevec,normal,d))
        thumb=[point(-.018,-.023,.003),point(-.033,-.002,.009),
               point(-.042,.020,.015),point(-.035,.039,.027)] if closed else [
                point(-.022,-.02,0),point(-.042,.003,.012),point(-.058,.019,.017),point(-.07,.038,.016)]
        s.tube(thumb,[.018,.016,.012,.009],skin,8 if hero else 6)
        s.oval(thumb[-1],(.009,.009,.009),skin,8 if hero else 6)
        if walking: s.finish(ctx['hroot'],ctx['prefix']+'_Arm_'+side)
    if not walking: s.finish(ctx['hroot'],ctx['prefix']+'_Garments_and_hands')
