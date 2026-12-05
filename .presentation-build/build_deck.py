"""Create an editable OOXML deck with local previews; no application changes."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape
from PIL import Image, ImageDraw, ImageFont
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BUILD = Path(__file__).resolve().parent
OUT = ROOT / 'output'
OUT.mkdir(exist_ok=True)
PREV = BUILD / 'previews'
PREV.mkdir(exist_ok=True)
W, H, EMU = 1280, 720, 9525
GREEN, INK, PAPER, MUTE, ORANGE, LINE, SAGE = '244F46', '243D36', 'F5F5ED', '66756C', 'B86243', 'D6DED2', 'E4EBDE'
FONT = Path('C:/Windows/Fonts/arial.ttf')
BOLD = Path('C:/Windows/Fonts/arialbd.ttf')
NS = 'http://schemas.openxmlformats.org/presentationml/2006/main'
A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
slides = []

def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), int(size))

def wrap(text, width, size, bold=False):
    f = font(size, bold)
    lines = []
    for para in text.split('\n'):
        current = ''
        for word in para.split():
            candidate = current + (' ' if current else '') + word
            if current and f.getlength(candidate) > width:
                lines.append(current)
                current = word
            else:
                current = candidate
        lines.append(current)
    return lines

class Slide:
    def __init__(self, title, step='', dark=False, notes=''):
        self.items = []
        self.background = GREEN if dark else PAPER
        self.notes = notes
        self.dark = dark
        slides.append(self)
        if title:
            self.text(title, 64, 70, 1152, 100, 44, True, 'FFFFFF' if dark else INK)
            if step:
                self.text(step.upper(), 66, 32, 1100, 25, 14, True, 'D8E4D5' if dark else ORANGE)
            self.rect(64, 184, 1152, 2, '507369' if dark else LINE)
        self.text(str(len(slides)), 1176, 670, 40, 22, 14, False, 'D8E4D5' if dark else MUTE)

    def text(self, text, x, y, w, h, size=26, bold=False, color=INK):
        lines = wrap(text, w-4, size, bold)
        if len(lines) * size * 1.22 > h + 2:
            raise ValueError(f'Slide {len(slides)} overflow: {text!r}, {len(lines)} lines in {h}px')
        self.items.append(dict(kind='text', text='\n'.join(lines), x=x, y=y, w=w, h=h, size=size, bold=bold, color=color))
        return self

    def rect(self, x, y, w, h, fill, ellipse=False):
        self.items.append(dict(kind='shape', x=x, y=y, w=w, h=h, fill=fill, ellipse=ellipse))
        return self

    def topic(self, title, body, x, y, w=510, size=25):
        self.text(title, x, y, w, 40, 28, True, 'FFFFFF' if self.dark else GREEN)
        self.text(body, x, y+52, w, 120, size, False, 'DEE8DC' if self.dark else MUTE)

def footer(s, text):
    s.text(text, 64, 622, 1100, 36, 18, False, 'DEE8DC' if s.dark else MUTE)

def rows(s, data, y=225, labelw=330, bodyw=745, rowh=83):
    for i, (label, body) in enumerate(data):
        yy=y+i*rowh
        s.text(label, 66, yy, labelw, rowh-12, 24, True, GREEN)
        s.text(body, 430, yy, bodyw, rowh-12, 23, False, MUTE)
        if i<len(data)-1: s.rect(66, yy+rowh-17, 1150, 1, LINE)

# 1. Cover
s=Slide('', dark=True, notes='Purpose: explain the actual PackMate process and the planned deployment gate. Sources: SPEC.md, README.md, application and test files, project conversation. At the last audit 74 tests passed. Current local commit: 4dd9caa. No Vercel deployment is claimed or performed by creating this deck.')
s.text('PACKMATE', 68, 68, 650, 40, 22, True, 'DCE7D5')
s.text('Spec-driven development\nand deployment', 64, 173, 1130, 180, 58, True, 'FFFFFF')
s.text('A step-by-step case study', 67, 390, 1000, 65, 32, False, 'E2EADD')
s.rect(68, 506, 72, 5, 'E8BF85')
s.text('Approved requirements, implementation, test evidence\nand a controlled release plan', 67, 540, 1050, 90, 25, False, 'DEE8DC')

# 2. Overview
s=Slide('The PackMate workflow', notes='Nine steps organize the project history. Steps 1 through 8 were carried out. Step 9 is a planned release, still subject to deployment approval. Requirements were reviewed before application code was written. The public-hosting requirement was added to SPEC.md before implementation.')
stages=[('01','Draft','Initial SPEC.md'),('02','Clarify','Five essential questions'),('03','Approve','Testable business rules'),('04','Update scope','GitHub and Vercel'),('05','Design','Static app and schema'),('06','Implement','Scoped browser features'),('07','Test','Automated evidence'),('08','Audit and fix','Regression verified'),('09','Release','Pending approval')]
for i,(num,title,desc) in enumerate(stages):
    x=66+(i%3)*397; y=224+(i//3)*126
    s.text(num,x,y,70,38,28,True,ORANGE if i==8 else GREEN)
    s.text(title,x+62,y,310,38,27,True)
    s.text(desc,x+62,y+43,310,50,20,False,MUTE)
footer(s,'The specification remained the reference throughout implementation and review')

# 3. Draft
s=Slide('Define the product before writing code','Step 01 / Draft',notes='Source: original and current SPEC.md. Initial inputs: duration 1–30, Beach/City/Hiking/Business, Hot/Mild/Cold. Outputs: categorized checklist, quantities, percentage progress. Initial scope excluded accounts, multiple saved trips, cloud storage, live weather and AI recommendations.')
s.topic('Inputs','1–30 travel days\nBeach, City, Hiking or Business\nHot, Mild or Cold',66,229)
s.topic('Outputs','Categorized checklist\nRecommended quantities\nPacking progress',690,229)
s.topic('Initial requirements','Daily clothing, activity additions, weather rules and saved state',66,430)
s.topic('Scope boundaries','One saved list per browser. No accounts, live weather, cloud sync or AI recommendations',690,430)

# 4. Clarify
s=Slide('Resolve ambiguity with five questions','Step 02 / Clarify',notes='Source: conversation clarification round. User approved default categories and essentials; quantity 1 for unspecified items; Hot replaces Shirts with Lightweight shirts; custom item name/category/positive integer quantity; duplicate matching after trim/lowercase; destructive regeneration confirmation; browser/device persistence; viewport and keyboard requirements. These decisions preceded the document update and implementation.')
rows(s,[('1. Essentials','Agree the base items and five categories'),('2. Quantities and weather','Default to one. Hot replaces the daily shirts'),('3. Custom items','Require name, category and whole-number quantity'),('4. Replacement','Confirm before discarding edits and packed state'),('5. Storage and usability','Save in this browser. Set measurable viewport checks')],y=213,rowh=78)

# 5. Approve
s=Slide('Turn decisions into observable behavior','Step 03 / Approve',notes='Source: SPEC.md AC-01, AC-05, AC-08, AC-11. Examples demonstrate how ambiguous requirements became objectively testable. Progress is packed entry count divided by all entries, rounded to nearest whole percent with half up. A quantity of 7 still counts as one checklist entry.')
rows(s,[('Input validation','AC-01: accept 1 and 30. Reject 0, 1.5 and 31'),('Weather recommendation','AC-05: Hot includes Lightweight shirts and Sunscreen'),('Progress calculation','AC-08: 1 of 3 = 33%. 2 of 3 = 67%'),('Regeneration','AC-11: cancel preserves the list. Confirm resets it')],rowh=92)
footer(s,'Acceptance criteria became both an implementation guide and a review checklist')

# 6. Hosting change
s=Slide('Record the hosting change in the specification','Step 04 / Update scope',notes='Source: user request to add public hosting, followed by SPEC.md Technical Constraints and Deployment, Persistence, AC-13 through AC-16 and revised Out of Scope. Public hosting was added before code implementation. Sharing the website URL never shares a packing list. main is the intended production branch, configured later in Vercel project settings.')
s.topic('New delivery requirements','Maintain code and SPEC.md in GitHub. Host a public HTTPS website on Vercel',66,230)
s.topic('Automatic deployment','Pushes to main should trigger deployment. Successful releases keep the production URL',690,230)
s.topic('Preserved application scope','HTML, CSS and JavaScript. No backend, database, serverless functions or paid APIs',66,432)
s.topic('Browser-local data','Each browser profile and origin owns its list. Sharing the URL shares the app only',690,432)

# 7. Design
s=Slide('Choose architecture that matches the scope','Step 05 / Design',notes='Source: SPEC.md Suggested Data Schema, public/domain.js, public/storage.js, public/app.js. PackingState: schemaVersion, formInputs, generatedFor, items. PackingItem: id, name, category, quantity, isPacked, source, recommendationKey. Separate formInputs and generatedFor prevents edited form values from relabeling an existing list. Progress is derived rather than persisted.')
s.text('Browser interface',66,230,335,44,30,True,GREEN)
s.text('HTML and CSS\nAccessible forms and checklist',66,293,335,100,25,False,MUTE)
s.rect(437,230,2,300,LINE)
s.text('Packing rules',482,230,325,44,30,True,GREEN)
s.text('domain.js\nValidation, generation\nand progress',482,293,325,130,25,False,MUTE)
s.rect(835,230,2,300,LINE)
s.text('Saved state',882,230,330,44,30,True,GREEN)
s.text('storage.js\nVersioned localStorage\nOne current packing state',882,293,330,130,25,False,MUTE)
s.rect(66,493,1150,2,LINE)
s.text('formInputs',66,527,300,40,25,True)
s.text('Current valid form values',66,573,400,40,22,False,MUTE)
s.text('generatedFor',630,527,400,40,25,True)
s.text('Inputs that produced the existing list',630,573,580,40,22,False,MUTE)

# 8. Implement
s=Slide('Implement features with traceable ownership','Step 06 / Implement',notes='Source: public/domain.js, public/app.js, public/storage.js, index.html, styles.css and vercel.json. Each module has clear responsibility. Tests are separate from public output. No external runtime dependencies. The visual design uses forest green, ivory, travel illustration and responsive layout. No application code is changed by this presentation.')
rows(s,[('domain.js','AC-01–05, AC-08: input validation and packing rules'),('app.js','AC-06–07, AC-11: item actions and replacement flow'),('storage.js','AC-09, AC-12, AC-14: saved state and safe recovery'),('HTML and CSS','AC-10: labeled controls and responsive travel interface')],rowh=92)
footer(s,'The implementation stays within the documented feature set')

# 9. Example
s=Slide('A concrete example makes the rules visible',notes='Source: SPEC.md generation tables. A 3-day Beach/Hot trip produces 9 entries: Lightweight shirts ×3, Socks (pairs) ×3, Underwear (sets) ×3, Toothbrush ×1, Toothpaste ×1, Travel documents ×1, Phone charger ×1, Swimsuit ×1, Sunscreen ×1. One packed entry out of nine is 11%, regardless of quantity. This is a rule illustration, not a screenshot.')
s.text('3 days / Beach / Hot',66,223,1100,50,32,True,GREEN)
left=[('Lightweight shirts','3'),('Socks (pairs)','3'),('Underwear (sets)','3'),('Swimsuit','1'),('Sunscreen','1')]
right=[('Toothbrush','1'),('Toothpaste','1'),('Travel documents','1'),('Phone charger','1')]
for x,items in [(66,left),(690,right)]:
    for i,(name,q) in enumerate(items):
        yy=303+i*53
        s.text(name,x,yy,430,38,25)
        s.text('×'+q,x+450,yy,60,38,25,True,GREEN)
        s.rect(x,yy+40,510,1,LINE)
footer(s,'9 checklist entries. Packing all 3 shirts checks one entry, so progress becomes 11%')

# 10. Test
s=Slide('Build evidence at four test layers','Step 07 / Test',notes='Source: test/domain.test.js (60 tests), test/app.test.js (5), test/storage.test.js (7), test/static.test.js (2). Total 74 after the final audit. Domain scenarios cover 4 trip types × 3 weather options × 3 durations = 36 exact-output tests, plus validation and state rules. Controller tests use a small DOM double, not a real browser engine. npm run check validates browser module syntax.')
data=[('60','Domain','Exact packing rules, boundary validation, progress and replacement'),('5','Controller','Real event handlers with a DOM test double'),('7','Storage','Round trips, isolation, invalid data and storage failures'),('2','Static hosting','HTTP assets, local references and public output checks')]
for i,(n,title,body) in enumerate(data):
    x=66+i*298
    s.text(n,x,238,250,95,72,True,GREEN)
    s.text(title,x,348,255,45,28,True)
    s.text(body,x,414,250,157,24,False,MUTE)
footer(s,'74 tests passed in the latest audit. Browser and deployment checks remain separate')

# 11. Audit defect
s=Slide('Use the specification to find and fix a defect','Step 08 / Audit and fix',notes='Source: public/domain.js positiveInteger and test/domain.test.js regression test named reject fractional strings even when floating-point conversion rounds them to integers. Reproduced duration 1.0000000000000001 and quantity 2.0000000000000001 incorrectly accepted due to Number rounding. New regression failed before the code change, passed after it. All 74 tests, syntax checks and whitespace checks then passed. Requirements were unchanged.')
s.text('Requirement: reject fractional durations and quantities',66,221,1130,50,28,True,GREEN)
s.rect(66,301,1150,100,SAGE)
s.text('"1.0000000000000001" became 1 during conversion',88,326,1100,55,29,True)
for i,(label,body) in enumerate([('Reproduce','Confirm the invalid value was accepted'),('Test','Add a regression test that fails'),('Fix','Check precision before accepting an integer'),('Verify','Rerun the complete suite: 74 passed')]):
    x=66+i*298
    s.text(label,x,443,265,40,27,True,GREEN)
    s.text(body,x,499,255,110,24,False,MUTE)

# 12. Audit status
s=Slide('Report verified behavior and remaining gaps',notes='Source: acceptance audit in the conversation and current git state. AC-01–09, AC-11, AC-12 and AC-16 have local passing evidence: 12 criteria. AC-10 needs complete 320/1280 keyboard/layout checks. AC-13 needs public HTTPS access. AC-14 needs real production-profile isolation checks. AC-15 needs verified remote source and deployment behavior. During the audit source was untracked. At presentation creation it is committed locally as 4dd9caa. GitHub push and Vercel deployment were not verified. No full-browser or production coverage is implied by passing controller tests.')
s.text('12',66,224,470,115,88,True,GREEN)
s.text('Criteria with local passing evidence',66,351,505,86,30,True)
s.text('AC-01–09, AC-11, AC-12 and AC-16',66,469,505,90,26,False,MUTE)
s.rect(606,228,2,344,LINE)
s.text('4',690,224,450,115,88,True,ORANGE)
s.text('Criteria needing further verification',690,351,510,86,30,True)
s.text('AC-10: browser layout and keyboard\nAC-13–15: production and deployment',690,469,520,100,24,False,MUTE)
footer(s,'Source is now committed locally. Remote deployment behavior remains unverified')

# 13. Pipeline
s=Slide('Prepare the deployment pipeline','Step 09 / Release plan',notes='Source: vercel.json, package.json and SPEC.md Technical Constraints and Deployment, AC-13–16. Config: framework null, buildCommand npm test && npm run check, outputDirectory public. main production branch and repository connection must be configured in Vercel. The build command must pass before a new production deployment succeeds. Failed deployments are expected to preserve the previous successful site, but this has not been verified live. This diagram shows a planned flow, not a completed deployment.')
pipeline=[('1','GitHub main','Approved source and SPEC.md'),('2','Build checks','npm test\nnpm run check'),('3','Static output','Publish public/\nNo runtime backend'),('4','Production URL','Public HTTPS\nBrowser-local lists')]
for i,(n,title,body) in enumerate(pipeline):
    x=66+i*298
    s.rect(x,247,43,43,GREEN,ellipse=True)
    s.text(n,x+13,254,30,30,22,True,'FFFFFF')
    if i<3: s.rect(x+61,267,210,2,LINE)
    s.text(title,x,328,270,55,29,True,GREEN)
    s.text(body,x,410,255,150,25,False,MUTE)
footer(s,'Planned behavior: successful pushes update the stable URL. Failed builds retain the last release')

# 14. Gates
s=Slide('Complete release checks before deployment',notes='Source: remaining audit gaps and user instruction not to deploy. Current local commit 4dd9caa contains application source, tests, SPEC.md and configuration. No remote push, Vercel project setup, public access verification or failure-retention test was performed for this presentation. Recheck current repository and hosting state before any future action. Pushing main may trigger deployment once integration is active, so obtain release approval first.')
rows(s,[('Local verification','Finish keyboard, focus and 320px/1280px layout checks'),('Release approval','Confirm permission before pushing or deploying'),('GitHub and Vercel','Verify remote commit, Git connection and main branch'),('Production verification','Check public access, isolated lists and automatic updates')],rowh=92)
footer(s,'Also verify that a failed deployment preserves the last successful production site')

# 15. Reusable process
s=Slide('A repeatable spec-driven process',dark=True,notes='Synthesis of the PackMate project process. Requirements preceded code. Clarifications became business rules and measurable acceptance criteria. The hosting change was added to the specification before implementation. Implementation was traced to modules and tests. An audit led to a regression test, validation fix and successful rerun. Deployment remains a distinct, approval-controlled step. Local commands: npm start, npm test, npm run check. README.md includes full local instructions.')
s.text('For each change',66,237,1050,50,31,True,'FFFFFF')
for i,line in enumerate(['Update and approve the specification','Implement the documented behavior','Test the rules and record acceptance evidence','Fix defects, then rerun checks','Approve release and verify the deployed website']):
    s.text(str(i+1).zfill(2),66,318+i*52,60,39,24,True,'E8BF85')
    s.text(line,140,318+i*52,1060,40,27,False,'FFFFFF')
footer(s,'Local commands: npm start     npm test     npm run check')

# 16. Evidence
s=Slide('Project evidence and presentation notes',notes='Project files were read from C:/Users/02bij/packingmate. Git history checked while creating the deck: 466833e Update specification file; 67f4d35 Merge GitHub initial commit with local specification; 4dd9caa Implement and validate PackMate v1. Test outcomes are from the completed audit in this conversation. The presentation describes the current local project and the future release plan. No external asset or external source is required to understand the deck.')
rows(s,[('Requirements','SPEC.md: generation, editing, storage, AC-01–16'),('Implementation','public/domain.js, app.js, storage.js, index.html and styles.css'),('Verification','test/domain.test.js, app.test.js, storage.test.js and static.test.js'),('Delivery preparation','README.md, package.json, vercel.json and local commit 4dd9caa')],rowh=92)
footer(s,'Speaker notes provide slide-level sources and distinguish observed results from planned behavior')

def xml(text): return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+text
def esc(text): return escape(str(text), {'"':'&quot;'})
def rels(items):
    return xml(f'<Relationships xmlns="{PKG}">'+''.join(f'<Relationship Id="{rid}" Type="{R}/{typ}" Target="{target}"/>' for rid,typ,target in items)+'</Relationships>')
GROUP='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
def shape(item, i):
    x,y,w,h=[round(item[k]*EMU) for k in ('x','y','w','h')]
    geom='ellipse' if item.get('ellipse') else 'rect'
    head=f'<p:sp><p:nvSpPr><p:cNvPr id="{i}" name="{esc(item.get("text", "Shape")[:55])}"/><p:cNvSpPr'+(' txBox="1"' if item['kind']=='text' else '')+'/><p:nvPr/></p:nvSpPr>'
    transform=f'<a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{w}" cy="{h}"/></a:xfrm>'
    if item['kind']=='shape':
        return head+f'<p:spPr>{transform}<a:prstGeom prst="{geom}"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="{item["fill"]}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>'
    size=round(item['size']*75)
    rpr=f'<a:rPr lang="en-US" sz="{size}" b="{int(item["bold"])}"><a:solidFill><a:srgbClr val="{item["color"]}"/></a:solidFill><a:latin typeface="Arial"/><a:ea typeface="Arial"/><a:cs typeface="Arial"/></a:rPr>'
    paras=''.join(f'<a:p><a:pPr><a:lnSpc><a:spcPct val="122000"/></a:lnSpc><a:spcAft><a:spcPts val="0"/></a:spcAft></a:pPr><a:r>{rpr}<a:t xml:space="preserve">{esc(line)}</a:t></a:r><a:endParaRPr lang="en-US" sz="{size}"/></a:p>' for line in item['text'].split('\n'))
    return head+f'<p:spPr>{transform}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/><a:ln><a:noFill/></a:ln></p:spPr><p:txBody><a:bodyPr wrap="none" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></a:bodyPr><a:lstStyle/>{paras}</p:txBody></p:sp>'

def slide_xml(s):
    return xml(f'<p:sld xmlns:a="{A}" xmlns:r="{R}" xmlns:p="{NS}"><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="{s.background}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>{GROUP}'+''.join(shape(item,i+2) for i,item in enumerate(s.items))+'</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>')

theme=xml(f'''<a:theme xmlns:a="{A}" name="PackMate"><a:themeElements><a:clrScheme name="PackMate"><a:dk1><a:srgbClr val="{INK}"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="{GREEN}"/></a:dk2><a:lt2><a:srgbClr val="{PAPER}"/></a:lt2>'''+''.join(f'<a:accent{i}><a:srgbClr val="{color}"/></a:accent{i}>' for i,color in enumerate([GREEN,ORANGE,'D7B885','869C7D','6F8D87','78816F'],1))+'''<a:hlink><a:srgbClr val="244F46"/></a:hlink><a:folHlink><a:srgbClr val="B86243"/></a:folHlink></a:clrScheme><a:fontScheme name="Arial"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="PackMate"><a:fillStyleLst>'''+('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'*3)+'''</a:fillStyleLst><a:lnStyleLst>'''+('<a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln>'*3)+'''</a:lnStyleLst><a:effectStyleLst>'''+('<a:effectStyle><a:effectLst/></a:effectStyle>'*3)+'''</a:effectStyleLst><a:bgFillStyleLst>'''+('<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'*3)+'''</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>''')
clrmap='<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
master=xml(f'<p:sldMaster xmlns:p="{NS}" xmlns:a="{A}" xmlns:r="{R}"><p:cSld><p:spTree>{GROUP}</p:spTree></p:cSld>{clrmap}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst><p:txStyles><p:titleStyle/><p:bodyStyle/><p:otherStyle/></p:txStyles></p:sldMaster>')
layout=xml(f'<p:sldLayout xmlns:p="{NS}" xmlns:a="{A}" xmlns:r="{R}" type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>{GROUP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>')
notesmaster=xml(f'<p:notesMaster xmlns:p="{NS}" xmlns:a="{A}" xmlns:r="{R}"><p:cSld><p:spTree>{GROUP}</p:spTree></p:cSld>{clrmap}<p:notesStyle/></p:notesMaster>')
parts={
    '_rels/.rels': rels([('rId1','officeDocument','ppt/presentation.xml'),('rId2','extended-properties','docProps/app.xml')]),
    'ppt/theme/theme1.xml':theme,
    'ppt/slideMasters/slideMaster1.xml':master,
    'ppt/slideMasters/_rels/slideMaster1.xml.rels':rels([('rId1','slideLayout','../slideLayouts/slideLayout1.xml'),('rId2','theme','../theme/theme1.xml')]),
    'ppt/slideLayouts/slideLayout1.xml':layout,
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels':rels([('rId1','slideMaster','../slideMasters/slideMaster1.xml')]),
    'ppt/notesMasters/notesMaster1.xml':notesmaster,
    'ppt/notesMasters/_rels/notesMaster1.xml.rels':rels([('rId1','theme','../theme/theme1.xml')]),
    'docProps/app.xml':xml(f'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>PackMate</Application><PresentationFormat>On-screen Show (16:9)</PresentationFormat><Slides>{len(slides)}</Slides><Notes>{len(slides)}</Notes></Properties>'),
}
parts['ppt/presentation.xml']=xml(f'<p:presentation xmlns:p="{NS}" xmlns:a="{A}" xmlns:r="{R}"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst><p:sldIdLst>'+''.join(f'<p:sldId id="{256+i}" r:id="rId{i+3}"/>' for i in range(len(slides)))+f'</p:sldIdLst><p:sldSz cx="{W*EMU}" cy="{H*EMU}" type="screen16x9"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>')
parts['ppt/_rels/presentation.xml.rels']=rels([('rId1','slideMaster','slideMasters/slideMaster1.xml'),('rId2','notesMaster','notesMasters/notesMaster1.xml')]+[(f'rId{i+3}','slide',f'slides/slide{i+1}.xml') for i in range(len(slides))])
for i,s in enumerate(slides,1):
    parts[f'ppt/slides/slide{i}.xml']=slide_xml(s)
    parts[f'ppt/slides/_rels/slide{i}.xml.rels']=rels([('rId1','slideLayout','../slideLayouts/slideLayout1.xml'),('rId2','notesSlide',f'../notesSlides/notesSlide{i}.xml')])
    noteitem=dict(kind='text',text=s.notes,x=60,y=80,w=600,h=500,size=16,bold=False,color=INK)
    noteshape=shape(noteitem,2).replace('<p:nvPr/>','<p:nvPr><p:ph type="body" idx="1"/></p:nvPr>')
    parts[f'ppt/notesSlides/notesSlide{i}.xml']=xml(f'<p:notes xmlns:p="{NS}" xmlns:a="{A}" xmlns:r="{R}"><p:cSld><p:spTree>{GROUP}{noteshape}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>')
    parts[f'ppt/notesSlides/_rels/notesSlide{i}.xml.rels']=rels([('rId1','slide',f'../slides/slide{i}.xml'),('rId2','notesMaster','../notesMasters/notesMaster1.xml')])

types={'presentation':'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml','slide':'application/vnd.openxmlformats-officedocument.presentationml.slide+xml','slideMaster':'application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml','slideLayout':'application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml','notesSlide':'application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml','notesMaster':'application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml','theme':'application/vnd.openxmlformats-officedocument.theme+xml'}
overrides=[]
for path in parts:
    if path.endswith('.rels'): continue
    if path=='docProps/app.xml': typ='application/vnd.openxmlformats-officedocument.extended-properties+xml'
    else:
        name=Path(path).stem
        typ=next((v for k,v in sorted(types.items(),key=lambda kv:-len(kv[0])) if name.startswith(k)),None)
        if not typ: raise ValueError(path)
    overrides.append(f'<Override PartName="/{path}" ContentType="{typ}"/>')
parts['[Content_Types].xml']=xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+''.join(overrides)+'</Types>')
# Use Office's installed support-part structure for native compatibility.
# All visible slide elements and speaker notes above remain authored OOXML.
with ZipFile('C:/Program Files/Microsoft Office/root/Templates/1033/ClassicPhotoAlbum.potx') as office:
    parts['ppt/theme/theme1.xml'] = office.read('ppt/theme/theme1.xml').decode('utf8')
    for part in ['ppt/slideMasters/slideMaster1.xml', 'ppt/notesMasters/notesMaster1.xml']:
        root = ET.fromstring(office.read(part))
        tree = root.find(f'{{{NS}}}cSld/{{{NS}}}spTree')
        for child in list(tree): tree.remove(child)
        for child in ET.fromstring(f'<p:spTree xmlns:p="{NS}" xmlns:a="{A}">{GROUP}</p:spTree>'): tree.append(child)
        layouts = root.find(f'{{{NS}}}sldLayoutIdLst')
        if layouts is not None:
            for child in list(layouts): layouts.remove(child)
            ET.SubElement(layouts, f'{{{NS}}}sldLayoutId', {'id':'2147483649', f'{{{R}}}id':'rId1'})
        parts[part] = ET.tostring(root, encoding='unicode')
PPTX=OUT/'PackMate-Spec-Driven-Workflow-v2.pptx'
for path,content in parts.items(): ET.fromstring(content)
with ZipFile(PPTX,'w',ZIP_DEFLATED) as z:
    for path,content in parts.items(): z.writestr(path,content)

# Previews use the same explicit line breaks, fonts, positions and colors as the deck.
for i,s in enumerate(slides,1):
    im=Image.new('RGB',(W,H),'#'+s.background)
    draw=ImageDraw.Draw(im)
    for item in s.items:
        x,y,w,h=[item[k] for k in ('x','y','w','h')]
        if item['kind']=='shape':
            method=draw.ellipse if item.get('ellipse') else draw.rectangle
            method((x,y,x+w,y+h),fill='#'+item['fill'])
        else:
            f=font(item['size'],item['bold'])
            for j,line in enumerate(item['text'].split('\n')):
                draw.text((x,y+j*item['size']*1.22),line,font=f,fill='#'+item['color'],anchor='lt')
    im.save(PREV/f'slide-{i:02}.png')
thumbw=384; thumbh=216
montage=Image.new('RGB',(thumbw*4,thumbh*4),'#D6DED2')
for i in range(len(slides)):
    im=Image.open(PREV/f'slide-{i+1:02}.png').resize((thumbw,thumbh))
    montage.paste(im,((i%4)*thumbw,(i//4)*thumbh))
montage.save(BUILD/'montage.png')
(BUILD/'deck-content.json').write_text(json.dumps([{'slide':i+1,'text':[v['text'] for v in s.items if v['kind']=='text'],'notes':s.notes} for i,s in enumerate(slides)],indent=2),encoding='utf8')
print(json.dumps({'file':str(PPTX),'slides':len(slides),'previews':str(PREV),'bytes':PPTX.stat().st_size}))
