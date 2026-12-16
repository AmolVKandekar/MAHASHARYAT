"""Race animals. Sections use (forward, half width, bottom, top) in metres."""
from math import sin, cos, pi, radians
import bmesh


def build_animal(api, horse):
    api['clear_scene']()
    empty, mat = api['create_empty'], api['make_mat']
    mesh, sphere = api['add_mesh_object'], api['add_sphere']
    tube, join = api['add_curved_tube'], api['join_descendant_meshes']
    tag = 'Horse' if horse else 'Bull'
    root = empty('MarwariHorseRoot' if horse else 'KhillarBullRoot')
    body = empty('Body_Torso', parent=root)
    coat = mat(tag+'_Coat', (.25, .095, .035) if horse else (.84, .78, .65), .64)
    hair = mat(tag+'_ManeTail', (.028, .014, .009), .84)
    leather = mat(tag+'_Leather', (.07, .025, .011), .62)
    gold = mat('Horse_Gold' if horse else 'Bull_Brass', (.93, .55, .13), .25, .77)
    red = mat('Horse_HarnessRed' if horse else 'Bull_FestivalRed', (.64, .012, .012), .76)
    cloth = mat('Horse_Saddle' if horse else 'Bull_Saffron', (.96, .16, .012), .92)
    eye = mat(tag+'_Eye', (.009, .005, .003), .12)
    iris = mat(tag+'_Iris', (.126,.055,.016), .21)
    pupil = mat(tag+'_Pupil', (.003,.0015,.001), .1)
    dark = mat(tag+'_Shadow', (.006,.003,.002), .74)
    glint = mat('Eye_Highlight',(.98,.98,.96), .11)
    skin = mat(tag+'_Lid',(.135,.065,.042), .7)
    snout = mat(tag+'_Snout', (.068, .046, .044), .4)
    hoof = mat(tag+'_Hoof', (.055, .04, .03), .53)
    pearl = mat('Ivory', (.93, .76, .49), .52)
    pink = mat('InnerEar', (.39, .16, .105), .83)

    def oval(parent, name, center, radii, material, angles=(0,0,0), res=12):
        return sphere(name, 1, res, max(5,res//2), material, center,
                      tuple(radians(a) for a in angles), radii, parent)

    def sweep(parent, name, path, radii, material, count=8):
        tube(name, path, radii if isinstance(radii, list) else [radii]*len(path),
             material, parent, segments=count)

    def loft(parent, name, sections, material, sides=20, vertical=False):
        # Catmull-Rom interpolation smooths transitions across the ribcage and
        # jaw. The knee sections use a perpendicular set of rings.
        bm = bmesh.new()
        rings = []
        for j in range((len(sections)-1)*2+1):
            k = j//2
            if j%2 == 0:
                along, width, lo, hi = sections[k]
            else:
                along, width, lo, hi = [
                    (-a + 9*b + 9*c - d)/16 for a,b,c,d in zip(
                        sections[max(k-1,0)], sections[k], sections[k+1],
                        sections[min(len(sections)-1,k+2)])]
            ring = []
            for i in range(sides):
                u = i * 2*pi / sides
                x = width*sin(u)
                z = (hi+lo)*.5 + (hi-lo)*.5*cos(u)
                p = (x,-z,along) if vertical else (x,-along,z)
                ring.append(bm.verts.new(p))
            if rings:
                prev = rings[-1]
                for i in range(sides):
                    bm.faces.new((prev[i-1],prev[i],ring[i],ring[i-1]))
            rings.append(ring)
        bm.faces.new(rings[0])
        bm.faces.new(list(reversed(rings[-1])))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        mesh(name,bm,material,parent=parent,smooth=True)

    # The rise at the withers continues into the crest of the neck.
    sections = [
        (-.97,.065,1.04,1.26),(-.90,.236,.86,1.39),(-.71,.354,.78,1.48),
        (-.49,.34,.82,1.455),(-.31,.32,.775,1.41),(-.06,.374,.70,1.402),
        (.18,.368,.71,1.417),(.34,.345,.747,1.47),(.525,.337,.78,1.50),
        (.67,.29,.85,1.43),(.77,.195,.987,1.40),(.84,.11,1.14,1.36)]
    if horse:
        sections = [(s,w*.945,lo+.10,hi+.11) for s,w,lo,hi in sections]
    loft(body,'Barrel',sections,coat,28)
    if horse:
        loft(body,'Crest',[(.32,.15,1.21,1.53),(.5,.23,1.12,1.66),
             (.665,.191,1.19,1.83),(.82,.15,1.415,1.965),(.955,.123,1.7,2.0),
             (1.03,.08,1.81,1.981)],coat)
        for i in range(19):
            t=i/18
            f=.34+.61*t
            h=1.54+.45*sin(t*1.4)
            sweep(body,'Mane',[(0,-f,h-.055),(.04,-f+.03,h+.04),
                  (.145,-f+.125,h-.046),(.18,-f+.195,h-.18-.065*sin(i*1.4))],
                  [.036,.04,.028,.003],hair,6)
    else:
        loft(body,'Withers',[(.05,.122,1.25,1.41),(.175,.16,1.225,1.53),
             (.30,.185,1.215,1.68),(.405,.174,1.20,1.73),(.5,.164,1.15,1.68),
             (.62,.213,1.018,1.516),(.8,.188,1.075,1.46),(.97,.128,1.182,1.44)],coat,24)
        loft(body,'Dewlap',[(.48,.09,.81,1.12),(.66,.074,.73,1.16),
             (.749,.045,.792,1.208),(.85,.039,.976,1.20),(.97,.045,1.15,1.24)],coat,12)
        for side in (-1,1):
            sweep(body,'Neck tendons',[(side*.126,-.93,1.28),(side*.205,-.731,1.18),
                (side*.265,-.59,1.02)], [.015,.033,.015],coat)

    # Woven jhul, piping, crossed stitches, tassels and belly band.
    back = 1.513 if horse else 1.403
    def drape(u,y,r=.392):
        r -= .038*max(0,y/.34)
        return (r*sin(u),y,back-.338+.36*cos(u))
    bm=bmesh.new()
    rows=[]
    for i in range(29):
        u=-2.05+4.1*i/28
        row=[bm.verts.new(drape(u,y)) for y in (-.10,.05,.2,.335)]
        if rows:
            for k in range(3):
                bm.faces.new((rows[-1][k],row[k],row[k+1],rows[-1][k+1]))
        rows.append(row)
    mesh('Woven jhul',bm,cloth,parent=body)
    for y in (-.098,-.06,.295,.33):
        sweep(body,'Trim',[drape(-2.05+4.1*i/32,y,.399) for i in range(33)],
              .013 if y in (-.098,.33) else .006, red if y in (-.098,.33) else gold,6)
    for side in (-1,1):
        for j in range(6):
            y=-.066+j*.072
            sweep(body,'Tassel',[drape(side*2.045,y),drape(side*2.20,y,.432)],
                  [.009,.023],red if j%2 else gold,6)
        for j in range(3):
            y=.0+j*.115
            sweep(body,'Embroidery',[drape(side*u,y+offset,.405) for u,offset in
                  [(1.3,0),(1.48,.052),(1.66,0),(1.48,-.052),(1.3,0)]],.007,pearl,5)

    # Brass bells sit on a sloped leather collar.
    def collar(u):
        return (.267*sin(u),-.73+.075*cos(u),1.189+(.16 if horse else 0)+.298*cos(u))
    sweep(body,'Collar',[collar(i*pi/18) for i in range(37)],.026,leather)
    for i in range(13):
        p=collar(1.12+i*.335)
        oval(body,'Ghunghroo',p,(.035,.041,.044),gold if i%3 else red,res=10)
        oval(body,'Bell stud',(p[0],p[1]-.034,p[2]-.008),(.012,.01,.012),leather,res=6)
    # Slight tension along the shoulder and the flank.
    for side in (-1,1):
        dz=.1 if horse else 0
        for k in range(3):
            sweep(body,'Cervical crease',[(side*.178,-.787,1.31+dz-k*.032),
                (side*.222,-.688,1.225+dz-k*.034),(side*.29,-.586,1.17+dz-k*.041)],
                [.007,.012,.003],coat,6)
    join(body,tag+'_TorsoMesh')

    head = empty('Head_Pivot',(0,-.9,1.82) if horse else (0,-.845,1.345),parent=root)
    if horse:
        profile=[(-.103,.07,-.08,.13),(.025,.151,-.18,.205),(.16,.156,-.18,.181),
                 (.265,.131,-.239,.09),(.427,.097,-.328,-.084),(.53,.105,-.378,-.185),
                 (.62,.072,-.366,-.242)]
        eye_pos=(.139,-.182,.026)
        mx,mz=.548,-.294
        sweep(head,'Blaze',[(0,-.121,.203),(0,-.258,.098),(0,-.425,-.08),(0,-.53,-.186)],
              [.032,.025,.017,.022],pearl)
    else:
        profile=[(-.075,.102,-.075,.102),(.028,.181,-.144,.193),(.162,.191,-.169,.163),
                 (.252,.155,-.161,.092),(.35,.12,-.166,.011),(.469,.114,-.218,-.048),
                 (.54,.091,-.18,-.081)]
        eye_pos=(.169,-.212,.042)
        mx,mz=.514,-.135
        horn=mat('Bull_Horn',(.16,.119,.083),.39)
        tip=mat('Bull_HornTip',(.75,.027,.006),.31,.1)
    loft(head,'Cheek and nose bridge',profile,coat,24)
    oval(head,'Muzzle',(0,-mx,mz),(.139 if not horse else .125,.109,.084),snout,res=18)
    sweep(head,'Lower lip',[(-.079,-mx-.065,mz-.042),(0,-mx-.087,mz-.052),
          (.079,-mx-.065,mz-.042)],.009,leather)
    for side in (-1,1):
        def mirror(p):
            return (side*p[0],p[1],p[2])
        def strand(name,pts,width,m,count=8):
            sweep(head,name,[mirror(p) for p in pts],width,m,count)
        ex,ey,ez=eye_pos
        # The cornea follows the cheek plane. Outer and inner corners taper
        # beneath a dark lash line, with a second small reflection low down.
        oval(head,'Socket',mirror((ex-.005,ey,ez)),(.023,.05,.032),skin,(0,0,-23*side),18)
        oval(head,'Eye',mirror((ex+.006,ey-.006,ez)),(.022,.037,.023),eye,(0,0,-23*side),20)
        oval(head,'Iris',mirror((ex+.024,ey-.014,ez)),(.006,.02,.018),iris,(0,0,-23*side),18)
        oval(head,'Pupil',mirror((ex+.029,ey-.016,ez)),(.003,.014,.007),pupil,(0,0,-23*side),16)
        oval(head,'Catchlight',mirror((ex+.029,ey-.022,ez+.007)),(.0035,.004,.0035),glint,res=10)
        oval(head,'Waterline',mirror((ex+.028,ey-.014,ez-.009)),(.0017,.004,.0013),pearl,res=8)
        for lid in (1,-1):
            line=[]
            for i in range(13):
                t=(i-6)/6
                line.append((ex+.022+.014*t-.013*t*t,ey-.012+.044*t,
                             ez+.005*t+lid*(.023 if lid>0 else .019)*(1-t*t)))
            strand('Eyelid',line,[.002+.004*sin(pi*i/12) for i in range(13)],skin)
            if lid==1:
                for i in range(2,11):
                    x,y,z=line[i]
                    strand('Eyelash',[(x,y,z),(x+.008,y+.002,z+.002),(x+.013,y+.006,z+.008)],
                           [.00165,.001,.00025],hair,4)
        strand('Brow',[(ex-.007,ey+.06,ez+.03),(ex+.008,ey+.01,ez+.05),
                        (ex-.017,ey-.07,ez+.037)],[.017,.025,.009],coat)
        oval(head,'Nostril rim',mirror((.074,-mx-.082,mz+.017)),(.038,.023,.027),snout,(0,18*side,28*side),16)
        oval(head,'Nostril',mirror((.077,-mx-.098,mz+.02)),(.026,.011,.017),dark,(0,24*side,28*side),16)
        for k in range(7):
            x=.082+.006*k
            y=mx+.067-.004*k
            z=mz-.028+.006*sin(k*4)
            strand('Whisker',[(x,-y,z),(x+.018,-y-.02,z-.004),(x+.03,-y-.032,z-.015)],
                   [.00094,.00068,.00016],pearl,4)
        if horse:
            strand('Incurved ear',[(.083,.003,.138),(.108,.011,.198),(.126,.013,.253),
                      (.131,.014,.315),(.121,.007,.363),(.103,.001,.393),(.066,-.012,.421)],
                      [.04,.052,.051,.042,.033,.020,.003],coat,16)
            strand('Ear inside',[(.115,-.035,.217),(.128,-.034,.257),(.131,-.025,.309),
                        (.123,-.022,.357),(.102,-.014,.388),(.074,-.014,.412)],
                      [.009,.025,.023,.016,.008,.001],pink,10)
        else:
            oval(head,'Ear',mirror((.25,.012,.046)),(.14,.047,.063),coat,(0,16*side,19*side))
            oval(head,'Ear inside',mirror((.266,-.023,.041)),(.1,.018,.045),pink,(0,16*side,19*side))
            strand('Ear fold',[(.186,-.047,.083),(.252,-.039,.098),(.328,-.009,.072),
                (.377,.03,.021)],[.009,.011,.009,.003],coat)
            for k in range(4):
                strand('Dewlap fold',[(.144,-.003,-.055),(.119,.024,-.11-k*.009),
                       (.072,.04,-.167-k*.012)],[.006,.009,.003],coat)
            strand('Swept horn',[(.114,-.024,.11),(.18,.009,.195),(.22,.027,.258),
                (.261,.039,.336),(.295,.048,.421),(.323,.049,.505),(.341,.034,.579),
                (.352,.005,.654)],[.072,.062,.055,.047,.04,.032,.026,.019],horn,16)
            strand('Painted horn tip',[(.351,.009,.642),(.354,-.032,.721),(.344,-.09,.78)],
                   [.023,.015,.002],tip,12)
            for j in range(3):
                x=.18+j*.011
                strand('Horn cuff',[(x,.009+j*.004,.195+j*.02),(x+.007,.012+j*.004,.207+j*.02)],
                       .063-j*.002,gold if j!=1 else red,12)
        strand('Bridle',[(.114,.039,.12),(.184,-.062,.012),(.191,-.127,-.044),
               (.173,-.207,-.08),(.14,-.312,mz+.042),(.123,-mx+.074,mz+.028)],.013,red)
        strand('Bit ring',[(.126,-mx+.066+.027*sin(i*pi/6),mz+.021+.027*cos(i*pi/6))
               for i in range(13)],.005,gold,6)
        oval(head,'Cheek buckle',mirror((.202,-.132,-.047)),(.012,.022,.021),gold,res=12)
    sweep(head,'Browband',[(-.17,-.103,.101),(-.085,-.183,.157),
            (0,-.202,.15),(.085,-.183,.157),(.17,-.103,.101)],.017,red)
    oval(head,'Medallion',(0,-.212,.151),(.033,.019,.039),gold)
    sweep(head,'Noseband',[(.122*sin(i*pi/14),-mx+.074-.038*cos(i*pi/14),
            mz+.013+.091*cos(i*pi/14)) for i in range(29)],.013,red)
    join(head,tag+'_HeadMesh')

    # Independent upper limb, cannon and hoof pivots allow a planted stance.
    for front in (True,False):
        for side in (-1,1):
            key=('F' if front else 'B')+('L' if side==1 else 'R')
            height=(1.135 if horse else 1.035) + (0 if front else .042)
            pivot=empty('Leg_'+key,(side*.218,-.524 if front else .632,height),parent=root)
            length=height*.505
            h=0 if front else -.09
            loft(pivot,'Forearm' if front else 'Haunch',[
                (.215,.068,-.104,.094),(.11,.128,-.18,.153),
                (-.09,.139 if front else .144,-.178,.177 if front else .237),
                (-.215,.113,-.121,.118 if front else .171),
                (-length+.103,.063,h-.058,h+.08),(-length,.056,h-.06,h+.057),
                (-length-.043,.034,h-.031,h+.037)],coat,14,True)
            join(pivot,tag+'_Upper_'+key)
            shin=empty('Shin_'+key,(0,-h,-length),parent=pivot)
            ground=height-length
            toe=.01 if front else .086
            loft(shin,'Cannon',[(.04,.042,-.038,.035),(0,.057,-.066,.057),
                 (-.078,.041,-.04,.039),(-ground+.207,.032,toe-.044,toe+.027),
                 (-ground+.144,.047,toe-.059,toe+.047),(-ground+.082,.041,toe-.018,toe+.067)],coat,12,True)
            for z,material in ((.218,red),(.25,gold)):
                oval(shin,'Anklet',(0,-toe+.01,z-ground),(.044,.046,.019),material,res=10)
            join(shin,tag+'_Cannon_'+key)
            foot=empty('Hoof_'+key,(0,-toe,-ground+.095),parent=shin)
            loft(foot,'Hoof',[(.026,.035,-.026,.052),(-.003,.05,-.031,.066),
                (-.071,.065,-.052,.113),(-.095,.062,-.045,.112)],hoof,12,True)
            if not horse:
                sweep(foot,'Cleft',[(0,-.065,-.006),(0,-.111,-.067),(0,-.114,-.09)],
                    [.003,.005,.004],dark,5)
            join(foot,tag+'_Foot_'+key)

    tail=empty('Tail_Pivot',(0,.89,1.418 if horse else 1.32),parent=root)
    if horse:
        for i in range(8):
            dx=.045*sin(i*2.39)
            sweep(tail,'Tail hair',[(0,0,0),(dx,.182,-.145),(dx*1.4,.235,-.48),
                 (dx*2,.28+.048*cos(i),-.858),(dx*1.5,.40,-1.015+.09*sin(i))],
                 [.022,.04,.039,.024,.003],hair,6)
    else:
        sweep(tail,'Tail',[(0,0,0),(0,.1,-.137),(0,.13,-.44),(.03,.166,-.784)],
              [.041,.031,.019,.017],coat)
        sweep(tail,'Switch',[(.03,.161,-.731),(.044,.185,-.863),(.02,.219,-1.041)],
              [.018,.043,.003],hair)
    join(tail,tag+'_TailMesh')
    api['export_asset']('marwari_horse' if horse else 'khillar_bull')
