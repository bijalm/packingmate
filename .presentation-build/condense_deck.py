from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import xml.etree.ElementTree as ET
from copy import deepcopy
import shutil
import json
from PIL import Image, ImageDraw

HERE=Path(__file__).resolve().parent
# Reuse the established palette, typography and measured text-layout helpers.
source=(HERE/'build_deck.py').read_text(encoding='utf8')
exec(source.split('# 1. Cover')[0])
PREV=HERE/'condensed-previews'
PREV.mkdir(exist_ok=True)

s=Slide('',dark=True,notes='Sources: SPEC.md, constitution.md, plan.md, tasks.md and the prior acceptance audit. This six-slide edition replaces the previous 16-slide deck. Constitution, plan and tasks were documented after the application existed. They formalize the approach for future work and must not be presented as an earlier historical artifact. Deployment remains unverified. Laundry access is excluded.')
s.text('PACKMATE',68,68,1000,40,22,True,'DCE7D5')
s.text('Spec-driven development\nand release planning',64,170,1140,180,58,True,'FFFFFF')
s.text('The specification, principles, plan and tasks\nconnect product decisions to release evidence',68,389,1100,100,30,False,'DEE8DC')
for i,label in enumerate(['Define','Plan','Build','Validate','Release']):
    x=68+i*236
    s.text(str(i+1).zfill(2),x,562,200,30,20,True,'E8BF85')
    s.text(label,x,605,200,45,28,True,'FFFFFF')

s=Slide('Four documents guide the work',notes='Sources: SPEC.md, constitution.md sections 1–7, plan.md introductory paragraph and tasks.md status convention. SPEC.md includes the approved decisions after five clarification questions: essentials, quantities/weather, custom item rules, replacement and persistence/usability. The constitution, initial plan and task breakdown were created retrospectively. Their workflow should be applied before future code changes.')
s.topic('SPEC.md: product behavior','Inputs, exact packing rules, edge cases and 16 measurable acceptance criteria',66,230)
s.topic('constitution.md: principles','Keep the app small, secure and accessible. Update the spec and validate changes before release',690,230)
s.topic('plan.md: technical approach','Static modules, versioned browser state, implementation order, risks and testing',66,426)
s.topic('tasks.md: testable work','28 dependency-ordered tasks, each with requirements, files and completion criteria',690,426)
footer(s,'The plan and task list reconstruct the intended process; they were documented after implementation')

s=Slide('Translate the plan into small components',notes='Sources: plan.md sections 1–3 and 8; tasks.md T01–T20; public/domain.js, storage.js and app.js. The application uses plain HTML/CSS/JavaScript ES modules, Node local tooling and no runtime dependencies. PackingState schemaVersion 1 contains formInputs, generatedFor and items. Progress is derived. Laundry access is explicitly outside plan/task scope.')
for x,title,body,task in [
    (66,'Packing rules','domain.js\nValidation, recommendations\nand progress','T01–T08: foundation and rules'),
    (465,'Saved state','storage.js\nOne versioned localStorage\nstate per profile and origin','T09–T10: storage and recovery'),
    (866,'Interface','HTML, CSS and app.js\nForms, checklist actions\nand replacement confirmation','T11–T18: interface behavior')]:
    s.text(title,x,235,340,45,30,True,GREEN)
    s.text(body,x,310,340,165,25,False,MUTE)
    s.text(task,x,505,340,78,23,True,GREEN)
footer(s,'Browser-only architecture. No backend, database or paid APIs. Laundry access is out of scope')

s=Slide('Connect each requirement to observable evidence',notes='Sources: SPEC.md AC-03, AC-05, AC-08 and AC-11. A 3-day Beach/Hot trip generates nine entries: Lightweight shirts ×3, Socks (pairs) ×3, Underwear (sets) ×3, Swimsuit ×1, Sunscreen ×1, Toothbrush ×1, Toothpaste ×1, Travel documents ×1 and Phone charger ×1. Progress counts entries regardless of quantities. Source and tests reside in public/domain.js, public/app.js, test/domain.test.js and test/app.test.js.')
s.text('Example: 3 days / Beach / Hot',66,222,1130,50,32,True,GREEN)
rows(s,[('AC-03 / Daily quantities','3 lightweight shirts, 3 sock pairs, 3 underwear sets'),('AC-05 / Weather','Lightweight shirts replace Shirts. Add Sunscreen'),('AC-08 / Progress','Packing all 3 shirts checks one of 9 entries: 11%'),('AC-11 / Replacement','Cancel preserves edits. Confirm creates a fresh list')],y=303,rowh=72,labelw=345)
footer(s,'Each task links the requirement to its implementation files and a checkable completion condition')

s=Slide('Separate implementation from verified completion',notes='Sources: tasks.md T01–T28 status definitions and previous acceptance audit. 74 tests passed during the previous audit: 60 domain, 5 controller, 7 storage and 2 static-hosting tests. No new test run is claimed by this presentation. One audit defect involved fractional strings rounded to integers by Number conversion. A failing regression preceded the precision fix. Tasks T01–T20 mark existing artifacts, not complete browser or production acceptance. T21 collision regression gap, T22 release regression rerun, T23 browser lifecycle and T24 accessibility/privacy remain open. T25–T28 are release review and deployment verification.')
s.text('74',66,224,360,110,84,True,GREEN)
s.text('Tests passed in the prior audit',66,347,490,85,29,True)
s.text('A precision defect was reproduced,\ncovered by a failing regression,\nfixed and retested',66,462,500,120,25,False,MUTE)
s.rect(610,225,2,354,LINE)
s.text('20 tasks have existing artifacts',688,230,520,80,29,True,GREEN)
s.text('T01–T20: implementation and tests',688,319,520,50,23,False,MUTE)
s.text('8 tasks remain open',688,409,520,50,29,True,ORANGE)
s.text('T21–T24: regression and browser checks\nT25–T28: release and deployment evidence',688,486,520,100,24,False,MUTE)
footer(s,'A checked implementation task does not establish complete browser or production acceptance')

s=Slide('Release only after the evidence is complete',notes='Sources: constitution.md sections 1, 6 and 7; plan.md sections 7–8; tasks.md T21–T28; vercel.json. Workflow shown is planned and has not been verified against a production deployment. Before release, resolve local validation gaps and obtain release authorization. Vercel configuration uses framework null, outputDirectory public and buildCommand npm test && npm run check. After authorized deployment, verify public HTTPS without login, browser-profile isolation, stable URL updates triggered by main pushes and retention of the last successful site during a controlled failed deployment. No deployment is performed by editing this presentation.')
for i,(title,body) in enumerate([
    ('Review','Approved spec, focused diff\nand acceptance evidence'),
    ('Validate','npm test\nnpm run check\nBrowser and regression checks'),
    ('Deploy','Authorized push to main\nVercel build serves public/'),
    ('Verify','Public HTTPS and isolated lists\nAutomatic updates and\nfailed-release retention')]):
    x=66+i*298
    s.rect(x,238,42,42,GREEN,ellipse=True)
    s.text(str(i+1),x+13,245,28,30,22,True,'FFFFFF')
    if i<3:s.rect(x+60,258,205,2,LINE)
    s.text(title,x,322,260,50,30,True,GREEN)
    s.text(body,x,406,263,160,24,False,MUTE)
footer(s,'Production deployment remains unverified. Future functionality changes must update SPEC.md first')

for i,s in enumerate(slides,1):
    im=Image.new('RGB',(W,H),'#'+s.background);draw=ImageDraw.Draw(im)
    for item in s.items:
        x,y,w,h=[item[k] for k in ('x','y','w','h')]
        if item['kind']=='shape':
            (draw.ellipse if item.get('ellipse') else draw.rectangle)((x,y,x+w,y+h),fill='#'+item['fill'])
        else:
            f=font(item['size'],item['bold'])
            for j,line in enumerate(item['text'].split('\n')):draw.text((x,y+j*item['size']*1.22),line,font=f,fill='#'+item['color'],anchor='lt')
    im.save(PREV/f'slide-{i:02}.png',optimize=True)

target=OUT/'PackMate-Workflow-Fixed.pptx'
backup=HERE/'PackMate-Workflow-before-condensing.pptx'
if not backup.exists():shutil.copy2(target,backup)
with ZipFile(backup) as z:parts={name:z.read(name) for name in z.namelist()}
P='http://schemas.openxmlformats.org/presentationml/2006/main'
AN='http://schemas.openxmlformats.org/drawingml/2006/main'
RN='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PK='http://schemas.openxmlformats.org/package/2006/relationships'
CT='http://schemas.openxmlformats.org/package/2006/content-types'
ET.register_namespace('p',P);ET.register_namespace('a',AN);ET.register_namespace('r',RN)
def enc(root):
    ns=root.tag.split('}')[0].lstrip('{')
    if ns in (PK,CT):ET.register_namespace('',ns)
    return ET.tostring(root,encoding='utf8',xml_declaration=True)

pres=ET.fromstring(parts['ppt/presentation.xml'])
ids=pres.find(f'{{{P}}}sldIdLst')
for child in list(ids)[6:]:ids.remove(child)
parts['ppt/presentation.xml']=enc(pres)
pr=ET.fromstring(parts['ppt/_rels/presentation.xml.rels'])
for rel in list(pr):
    if rel.get('Type').endswith('/slide') and int(Path(rel.get('Target')).stem[5:])>6:pr.remove(rel)
parts['ppt/_rels/presentation.xml.rels']=enc(pr)
for i in range(1,17):
    if i>6:
        for key in [f'ppt/slides/slide{i}.xml',f'ppt/slides/_rels/slide{i}.xml.rels',f'ppt/notesSlides/notesSlide{i}.xml',f'ppt/notesSlides/_rels/notesSlide{i}.xml.rels',f'ppt/media/packmate-{i}.png']:parts.pop(key,None)
        continue
    parts[f'ppt/media/packmate-{i}.png']=(PREV/f'slide-{i:02}.png').read_bytes()
    note=ET.fromstring(parts[f'ppt/notesSlides/notesSlide{i}.xml'])
    for sp in note.findall(f'.//{{{P}}}sp'):
        ph=sp.find(f'{{{P}}}nvSpPr/{{{P}}}nvPr/{{{P}}}ph')
        if ph is not None and ph.get('type')=='body':
            body=sp.find(f'{{{P}}}txBody')
            for child in list(body):
                if child.tag==f'{{{AN}}}p':body.remove(child)
            para=ET.SubElement(body,f'{{{AN}}}p');run=ET.SubElement(para,f'{{{AN}}}r');ET.SubElement(run,f'{{{AN}}}t').text=slides[i-1].notes
    parts[f'ppt/notesSlides/notesSlide{i}.xml']=enc(note)

# Remove unused support layouts and their original sample imagery. Retain the
# referenced layout/master structures, colors and fonts from the working file.
for name in list(parts):
    if not name.endswith('.rels') or '/slideMasters/' not in name:continue
    rr=ET.fromstring(parts[name]);removed=set()
    for rel in list(rr):
        if rel.get('Type').endswith('/slideLayout') and not rel.get('Target').endswith('/slideLayout1.xml'):
            removed.add(rel.get('Id'));rr.remove(rel)
    parts[name]=enc(rr)
    mastername=name.replace('/_rels/','/').removesuffix('.rels')
    master=ET.fromstring(parts[mastername])
    layoutids=master.find(f'{{{P}}}sldLayoutIdLst')
    if layoutids is not None:
        for child in list(layoutids):
            if child.get(f'{{{RN}}}id') in removed:layoutids.remove(child)
    parts[mastername]=enc(master)

# Traverse internal relationships from the package root to drop orphaned parts.
import posixpath
reachable={'[Content_Types].xml','_rels/.rels'};queue=['_rels/.rels']
while queue:
    relfile=queue.pop()
    base='' if relfile=='_rels/.rels' else posixpath.dirname(posixpath.dirname(relfile))
    for rel in ET.fromstring(parts[relfile]):
        if rel.get('TargetMode')=='External':continue
        dest=posixpath.normpath(posixpath.join(base,rel.get('Target',''))).lstrip('/')
        if dest not in parts:raise ValueError(f'Missing relationship target: {dest}')
        if dest in reachable:continue
        reachable.add(dest)
        rp=posixpath.join(posixpath.dirname(dest),'_rels',posixpath.basename(dest)+'.rels')
        if rp in parts and rp not in reachable:reachable.add(rp);queue.append(rp)
parts={name:data for name,data in parts.items() if name in reachable}
ct=ET.fromstring(parts['[Content_Types].xml'])
for node in list(ct):
    if node.get('PartName') and node.get('PartName').lstrip('/') not in parts:ct.remove(node)
parts['[Content_Types].xml']=enc(ct)
candidate=HERE/'PackMate-condensed-candidate.pptx'
with ZipFile(candidate,'w',ZIP_DEFLATED) as z:
    for name,data in parts.items():z.writestr(name,data)
montage=Image.new('RGB',(1280,1080),'#D6DED2')
for i in range(6):montage.paste(Image.open(PREV/f'slide-{i+1:02}.png').resize((640,360)),((i%2)*640,(i//2)*360))
montage.save(HERE/'condensed-montage.png')
(HERE/'condensed-content.json').write_text(json.dumps([{'slide':i+1,'notes':s.notes,'text':[v['text'] for v in s.items if v['kind']=='text']} for i,s in enumerate(slides)],indent=2),encoding='utf8')
print(json.dumps({'candidate':str(candidate),'slides':len(slides),'bytes':candidate.stat().st_size,'originalBytes':backup.stat().st_size}))
