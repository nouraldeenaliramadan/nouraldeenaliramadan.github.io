import sys,os,json,numpy as np,bpy
from collections import defaultdict
R=os.environ.get('VDIR','./')  # folder holding bp/obj, bp/*_element_parts.txt and web/m
E=defaultdict(set)
for f in('partof_element_parts.txt','isa_element_parts.txt'):
    for l in open(R+'bp/'+f,encoding='utf8',errors='ignore').read().split('\n')[1:]:
        p=l.strip().split('\t')
        if len(p)>=3:E[p[0]].add(p[2])
E['EX']={'FJ1299','FJ1350'}
G={'art':(['FMA3941','FMA4058','FMA3949','FMA4062','FMA3932','FMA45623','FMA49894','FMA3734'],['FMA49893','FMA66326'],120000),'vei':(['FMA45626','FMA44323','FMA78204'],['FMA12846'],60000),'teeth':(['FMA12516'],[],24000),'skull':(['FMA46565'],['FMA52748','FMA12514','FMA12515','FMA12516','EX'],90000),'mandible':(['FMA52748'],[],14000),
'cortex':(['FMA50801','FMA242180','FMA242182','FMA83874','FMA70676','FMA67957'],['FMA67944','FMA67943','FMA62004','FMA61993','FMA242787','FMA78448','FMA78454','FMA78469','FMA260791','FMA260794'],120000),'cerebellum':(['FMA67944'],[],40000),
'pons':(['FMA67943'],[],8000),'medulla':(['FMA62004'],[],8000),'midbrain':(['FMA61993'],[],10000),
'skin':(['FMA7163'],[],70000),'heart':(['FMA7088'],['FMA20394x'],50000),'aorta':(['FMA3734'],[],12000),
'carotid':(['FMA3941','FMA4058','FMA3949','FMA4062'],[],14000),
'vert':(['FMA3958','FMA4066'],['FMA50518'],14000),'basilar':(['FMA50542'],['FMA50544','FMA50573'],10000),
'pica':(['FMA50518'],[],8000),'aica':(['FMA50544'],[],6000),'sca':(['FMA50573'],[],6000),
'recti':(['FMA49035','FMA49036','FMA49037','FMA49038'],[],9000),'eyes':(['FMA12514','FMA12515'],[],16000)}
names=sys.argv[1].split(',')
for n in names:
    inc,exc,tgt=G[n];ids=set().union(*[E[i] for i in inc])-set().union(set(),*[E[i] for i in exc])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    V=[];F=[];o=0;got=0
    for i in sorted(ids):
        fn=R+f'bp/obj/{i}.obj'
        if not os.path.exists(fn):fn=R+f'bp/obj2/{i}.obj'
        if not os.path.exists(fn):continue
        got+=1;v=[];
        for l in open(fn):
            if l.startswith('v '):v.append([float(x) for x in l.split()[1:4]])
            elif l.startswith('f '):
                q=[int(x.split('/')[0])-1+o for x in l.split()[1:]]
                for k in range(1,len(q)-1):F.append((q[0],q[k],q[k+1]))
        V+=v;o+=len(v)
    if not V:print(n,'EMPTY',len(ids));continue
    me=bpy.data.meshes.new(n);me.from_pydata(V,[],F);ob=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
    nf=len(F)
    w=ob.modifiers.new('w','WELD');w.merge_threshold=.01
    if nf>tgt:
        d=ob.modifiers.new('d','DECIMATE');d.ratio=tgt/nf
    if n in('cortex','cerebellum','pons','medulla','midbrain','skin','heart'):
        s=ob.modifiers.new('s','SMOOTH');s.factor=.5;s.iterations=2
    m=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();m.calc_loop_triangles()
    co=np.empty(len(m.vertices)*3,'f4');m.vertices.foreach_get('co',co);co=co.reshape(-1,3)
    ix=np.empty(len(m.loop_triangles)*3,'i4');m.loop_triangles.foreach_get('vertices',ix)
    P=np.stack([co[:,0],co[:,2],-co[:,1]],1).astype('f4')
    np.array([len(P),len(ix)],'u4').tofile(open(R+f'web/m/{n}.bin','wb'))
    with open(R+f'web/m/{n}.bin','ab') as f:P.tofile(f);ix.astype('u4').tofile(f)
    print(n,got,'/',len(ids),nf,'->',len(ix)//3,'min',P.min(0).round(),'max',P.max(0).round(),flush=True)
