from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import xml.etree.ElementTree as ET
import json

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'output'
P='http://schemas.openxmlformats.org/presentationml/2006/main'
A='http://schemas.openxmlformats.org/drawingml/2006/main'
R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG='http://schemas.openxmlformats.org/package/2006/relationships'
CT='http://schemas.openxmlformats.org/package/2006/content-types'
ET.register_namespace('p',P)
ET.register_namespace('a',A)
ET.register_namespace('r',R)

def encode(root):
    namespace = root.tag.split('}')[0].lstrip('{')
    if namespace in [PKG, CT]: ET.register_namespace('', namespace)
    return ET.tostring(root,encoding='utf-8',xml_declaration=True)

template=Path('C:/Program Files/Microsoft Office/root/Templates/1033/ClassicPhotoAlbum.potx')
with ZipFile(template) as z:
    parts={name:z.read(name) for name in z.namelist()}
with ZipFile(OUT/'PackMate-Spec-Driven-Workflow.pptx') as z:
    old={name:z.read(name) for name in z.namelist()}
content=json.loads((HERE/'deck-content.json').read_text(encoding='utf8'))

# Preserve the installed Office package's support parts, relationship conventions,
# and master hierarchy. Remove all template slide content and template metadata.
for name in list(parts):
    if name.startswith(('ppt/slides/','ppt/notesSlides/','docProps/')):
        del parts[name]
pres=ET.fromstring(parts['ppt/presentation.xml'])
ids=pres.find(f'{{{P}}}sldIdLst')
if ids is None:
    ids=ET.Element(f'{{{P}}}sldIdLst')
    pres.insert(2,ids)
else:
    for node in list(ids): ids.remove(node)
for i in range(16): ET.SubElement(ids,f'{{{P}}}sldId',{'id':str(256+i),f'{{{R}}}id':f'rIdPack{i+1}'})
size=pres.find(f'{{{P}}}sldSz')
size.set('cx','12192000');size.set('cy','6858000');size.set('type','screen16x9')
parts['ppt/presentation.xml']=encode(pres)
rels=ET.fromstring(parts['ppt/_rels/presentation.xml.rels'])
for rel in list(rels):
    if rel.get('Type').endswith('/slide'): rels.remove(rel)
for i in range(16): ET.SubElement(rels,f'{{{PKG}}}Relationship',{'Id':f'rIdPack{i+1}','Type':R+'/slide','Target':f'slides/slide{i+1}.xml'})
parts['ppt/_rels/presentation.xml.rels']=encode(rels)

rootrels=ET.fromstring(parts['_rels/.rels'])
for rel in list(rootrels):
    if rel.get('Target','').startswith('docProps/'): rootrels.remove(rel)
parts['_rels/.rels']=encode(rootrels)

group=ET.fromstring(old['ppt/slides/slide1.xml']).find(f'{{{P}}}cSld/{{{P}}}spTree')
grp=list(group)[:2]
note_template=None
with ZipFile(template) as z:
    note_template=ET.fromstring(z.read('ppt/notesSlides/notesSlide1.xml'))

for i in range(1,17):
    # Raster slide content avoids dependence on custom text-layout XML. The
    # supplied speaker notes remain native PowerPoint text.
    slide=ET.Element(f'{{{P}}}sld')
    cs=ET.SubElement(slide,f'{{{P}}}cSld')
    tree=ET.SubElement(cs,f'{{{P}}}spTree')
    for node in grp: tree.append(ET.fromstring(ET.tostring(node)))
    pic=ET.SubElement(tree,f'{{{P}}}pic')
    nv=ET.SubElement(pic,f'{{{P}}}nvPicPr')
    ET.SubElement(nv,f'{{{P}}}cNvPr',{'id':'2','name':f'PackMate slide {i}','descr':'PackMate spec-driven workflow slide'})
    locks=ET.SubElement(nv,f'{{{P}}}cNvPicPr')
    ET.SubElement(locks,f'{{{A}}}picLocks',{'noChangeAspect':'1'})
    ET.SubElement(nv,f'{{{P}}}nvPr')
    blipfill=ET.SubElement(pic,f'{{{P}}}blipFill')
    ET.SubElement(blipfill,f'{{{A}}}blip',{f'{{{R}}}embed':'rIdImage'})
    stretch=ET.SubElement(blipfill,f'{{{A}}}stretch');ET.SubElement(stretch,f'{{{A}}}fillRect')
    sppr=ET.SubElement(pic,f'{{{P}}}spPr')
    xfrm=ET.SubElement(sppr,f'{{{A}}}xfrm')
    ET.SubElement(xfrm,f'{{{A}}}off',{'x':'0','y':'0'})
    ET.SubElement(xfrm,f'{{{A}}}ext',{'cx':'12192000','cy':'6858000'})
    geom=ET.SubElement(sppr,f'{{{A}}}prstGeom',{'prst':'rect'});ET.SubElement(geom,f'{{{A}}}avLst')
    cmap=ET.SubElement(slide,f'{{{P}}}clrMapOvr');ET.SubElement(cmap,f'{{{A}}}masterClrMapping')
    parts[f'ppt/slides/slide{i}.xml']=encode(slide)
    sr=ET.Element(f'{{{PKG}}}Relationships')
    for rid,typ,target in [('rIdLayout','slideLayout','../slideLayouts/slideLayout1.xml'),('rIdImage','image',f'../media/packmate-{i}.png'),('rIdNotes','notesSlide',f'../notesSlides/notesSlide{i}.xml')]:
        ET.SubElement(sr,f'{{{PKG}}}Relationship',{'Id':rid,'Type':R+'/'+typ,'Target':target})
    parts[f'ppt/slides/_rels/slide{i}.xml.rels']=encode(sr)
    parts[f'ppt/media/packmate-{i}.png']=(HERE/'previews'/f'slide-{i:02}.png').read_bytes()
    note=ET.fromstring(ET.tostring(note_template))
    for sp in note.findall(f'.//{{{P}}}sp'):
        ph=sp.find(f'{{{P}}}nvSpPr/{{{P}}}nvPr/{{{P}}}ph')
        if ph is not None and ph.get('type')=='body':
            body=sp.find(f'{{{P}}}txBody')
            for node in list(body):
                if node.tag==f'{{{A}}}p':body.remove(node)
            para=ET.SubElement(body,f'{{{A}}}p');run=ET.SubElement(para,f'{{{A}}}r')
            ET.SubElement(run,f'{{{A}}}t').text=content[i-1]['notes']
    parts[f'ppt/notesSlides/notesSlide{i}.xml']=encode(note)
    nr=ET.Element(f'{{{PKG}}}Relationships')
    for rid,typ,target in [('rId1','notesMaster','../notesMasters/notesMaster1.xml'),('rId2','slide',f'../slides/slide{i}.xml')]:
        ET.SubElement(nr,f'{{{PKG}}}Relationship',{'Id':rid,'Type':R+'/'+typ,'Target':target})
    parts[f'ppt/notesSlides/_rels/notesSlide{i}.xml.rels']=encode(nr)

ct=ET.fromstring(parts['[Content_Types].xml'])
for node in list(ct):
    name=node.get('PartName','').lstrip('/')
    if name and (name not in parts or name.startswith(('ppt/slides/', 'ppt/notesSlides/'))): ct.remove(node)
    if name=='ppt/presentation.xml':node.set('ContentType','application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml')
for i in range(1,17):
    for kind in ['slide','notesSlide']:
        path=f'/ppt/{"slides" if kind=="slide" else "notesSlides"}/{kind}{i}.xml'
        ET.SubElement(ct,f'{{{CT}}}Override',{'PartName':path,'ContentType':f'application/vnd.openxmlformats-officedocument.presentationml.{kind}+xml'})
if not any(n.get('Extension')=='png' for n in ct): ET.SubElement(ct,f'{{{CT}}}Default',{'Extension':'png','ContentType':'image/png'})
parts['[Content_Types].xml']=encode(ct)

target=OUT/'PackMate-Workflow-Fixed.pptx'
with ZipFile(target,'w',ZIP_DEFLATED) as z:
    for name,data in parts.items():z.writestr(name,data)
print(target)
