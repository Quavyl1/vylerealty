from pathlib import Path
import base64
import shutil
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
OUT = ROOT / "design" / "figma-import"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1440, 1000
PAPER = "#F7F6F2"
WHITE = "#FFFFFF"
INK = "#2B2D29"
MUTED = "#74766F"
SAGE = "#7B8475"
SAGE_LIGHT = "#EEF0EB"
LINE = "#E5E2DA"
STONE = "#B9B3A8"


def head(title):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="{escape(title)}">
<title>{escape(title)}</title><rect width="1440" height="1000" fill="{WHITE}"/>'''

def end():
    return "</svg>"

def rect(x,y,w,h,fill=WHITE,stroke="none",sw=1,rx=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'

def line(x1,y1,x2,y2,stroke=LINE,sw=1):
    return f'<path d="M{x1} {y1} L{x2} {y2}" fill="none" stroke="{stroke}" stroke-width="{sw}"/>'

def text(x,y,value,size=14,fill=INK,family="Arial, Helvetica, sans-serif",weight="400",spacing=None,anchor=None,italic=False):
    attrs = f'x="{x}" y="{y}" font-family="{family}" font-size="{size}" font-weight="{weight}" fill="{fill}"'
    if spacing is not None: attrs += f' letter-spacing="{spacing}"'
    if anchor: attrs += f' text-anchor="{anchor}"'
    if italic: attrs += ' font-style="italic"'
    return f'<text {attrs}>{escape(str(value))}</text>'

def img(path,x,y,w,h,radius=0):
    raw = base64.b64encode(Path(path).read_bytes()).decode("ascii")
    clip_id = f"photo-clip-{str(x).replace('.', '-')}-{str(y).replace('.', '-')}-{str(w).replace('.', '-')}-{str(h).replace('.', '-')}"
    clip = f'<defs><clipPath id="{clip_id}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}"/></clipPath></defs>' if radius else ""
    clip_attr = f' clip-path="url(#{clip_id})"' if radius else ""
    return clip + f'<image x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMid slice"{clip_attr} href="data:image/jpeg;base64,{raw}"/>'

def brand_header():
    parts = [rect(0,0,W,86,WHITE), line(0,85,W,85,LINE)]
    # Minimal roof / doorway mark and wordmark, built from vector shapes for clean import.
    parts += [
      '<path d="M76 46 L97 28 L118 46 M82 44 V69 H112 V44 M92 69 V53 Q97 46 103 53 V69" fill="none" stroke="#2B2D29" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
      '<path d="M97 69 Q95 75 86 78" fill="none" stroke="#7B8475" stroke-width="2" stroke-linecap="round"/>',
      text(132,61,"vylerealty",27,INK,"Georgia, 'Times New Roman', serif", "400", -0.5),
      text(610,53,"Buy",12,"#555850","Arial, Helvetica, sans-serif","600"), text(676,53,"Rent",12,"#555850","Arial, Helvetica, sans-serif","600"),
      text(745,53,"New builds",12,"#555850","Arial, Helvetica, sans-serif","600"), text(892,53,"Insights",12,"#555850","Arial, Helvetica, sans-serif","600"),
      text(986,53,"Saved  0",12,"#555850","Arial, Helvetica, sans-serif","600"),
      rect(1226,25,138,37,WHITE,"#B9B3A8",1,18), text(1295,49,"List a property",11,INK,"Arial, Helvetica, sans-serif","600",None,"middle")
    ]
    return "".join(parts)

def pill(x,y,w,label,bg=WHITE,fg=MUTED,stroke=LINE):
    return rect(x,y,w,28,bg,stroke,1,14) + text(x+w/2,y+18,label,9,fg,"Arial, Helvetica, sans-serif","500",0.8,"middle")

def button(x,y,w,h,label,dark=True):
    bg = INK if dark else WHITE
    fg = WHITE if dark else INK
    stroke = INK if dark else LINE
    return rect(x,y,w,h,bg,stroke,1,round(h/2)) + text(x+w/2,y+h/2+4,label,11,fg,"Arial, Helvetica, sans-serif","500",None,"middle")

def svg_home():
    p=[head("vylerealty — Home"),brand_header(),img(ASSETS/"hero.jpg",0,86,W,640)]
    p += ['<defs><linearGradient id="home-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#222722" stop-opacity="0.80"/><stop offset="55%" stop-color="#222722" stop-opacity="0.54"/><stop offset="100%" stop-color="#222722" stop-opacity="0.18"/></linearGradient><linearGradient id="home-bottom-shade" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#141613" stop-opacity="0.36"/><stop offset="100%" stop-color="#141613" stop-opacity="0"/></linearGradient></defs>',
          '<rect x="0" y="86" width="1440" height="640" fill="url(#home-shade)"/>',
          '<rect x="0" y="86" width="1440" height="640" fill="url(#home-bottom-shade)"/>']
    p += [text(76,265,"Find a place",61,WHITE,"Georgia, 'Times New Roman', serif","400",-1.8),
          text(76,326,"to belong.",61,"#D6DED0","Georgia, 'Times New Roman', serif","400",-1.8),
          text(78,373,"Thoughtfully presented homes, apartments and new",15,"#F1F2EE"),
          text(78,397,"developments across Nairobi.",15,"#F1F2EE")]
    p += ['<rect x="76" y="455" width="640" height="142" rx="24" fill="#F7F6F2" fill-opacity="0.68" stroke="#FFFFFF" stroke-opacity="0.5"/>',
          text(98,485,"BUY",10,SAGE,"Arial, Helvetica, sans-serif","600",1.3),line(97,499,134,499,SAGE,2),
          text(151,485,"RENT",10,MUTED,"Arial, Helvetica, sans-serif","500",1.3),line(76,505,716,505,"#D6D3CB"),
          text(98,532,"LOCATION",8,MUTED,"Arial, Helvetica, sans-serif","600",1.1),text(98,557,"Nairobi",12,INK),line(244,517,244,575,LINE),
          text(261,532,"PROPERTY TYPE",8,MUTED,"Arial, Helvetica, sans-serif","600",1.1),text(261,557,"Any property",12,INK),line(406,517,406,575,LINE),
          text(423,532,"BUDGET",8,MUTED,"Arial, Helvetica, sans-serif","600",1.1),text(423,557,"Any budget",12,INK),
          rect(568,539,130,40,INK,INK,1,20),text(633,563,"Explore homes  ↗",10,WHITE,"Arial, Helvetica, sans-serif","600",None,"middle")]
    p += [text(76,755,"Property search, with a little more thought.",13,MUTED,"Georgia, 'Times New Roman', serif","400"),
          line(76,784,1364,784,LINE),text(82,827,"01",9,SAGE,"Arial, Helvetica, sans-serif","600",1),text(105,827,"Thoughtful listings",11,MUTED),text(419,827,"02",9,SAGE,"Arial, Helvetica, sans-serif","600",1),text(442,827,"Local neighbourhood insight",11,MUTED),text(826,827,"03",9,SAGE,"Arial, Helvetica, sans-serif","600",1),text(849,827,"Clear seller profiles",11,MUTED),text(1305,827,"How it works  ↗",10,INK,"Arial, Helvetica, sans-serif","500",None,"end"),line(76,854,1364,854,LINE)]
    p += [text(76,907,"A FEW PLACES TO BEGIN",9,SAGE,"Arial, Helvetica, sans-serif","600",1.5),text(76,955,"A few homes to explore",32,INK,"Georgia, 'Times New Roman', serif","400",-0.6),text(1362,953,"View all properties  ↗",10,INK,"Arial, Helvetica, sans-serif","500",None,"end")]
    p += [end()]
    return "".join(p)

def svg_search():
    p=[head("vylerealty — Search results"),brand_header()]
    p += [text(76,124,"HOME   /   PROPERTIES IN NAIROBI",9,MUTED,"Arial, Helvetica, sans-serif","500",0.8),
          text(76,181,"Homes for sale in Nairobi",40,INK,"Georgia, 'Times New Roman', serif","400",-0.7),
          text(77,210,"A thoughtful selection, from neighbourhood homes to new developments.",11,MUTED),
          text(1363,201,"SORT BY     Recommended  ▾",10,MUTED,"Arial, Helvetica, sans-serif","500",0.4,"end"),line(76,231,1364,231,LINE)]
    p += [rect(76,253,244,680,WHITE,LINE,1,18),text(96,284,"Refine your search",13,INK,"Arial, Helvetica, sans-serif","600"),text(296,284,"Clear",9,MUTED,"Arial, Helvetica, sans-serif","400",None,"end"),line(96,301,300,301,LINE),
          text(96,327,"LOCATION",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(96,339,204,36,WHITE,LINE,1,8),text(108,362,"⌖   Nairobi",10,INK),
          text(96,410,"PROPERTY TYPE",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(96,422,204,36,WHITE,LINE,1,8),text(108,445,"Any property   ▾",10,INK),
          text(96,493,"PRICE RANGE · KES",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(96,505,97,36,WHITE,LINE,1,8),text(107,519,"MIN",7,MUTED,"Arial, Helvetica, sans-serif","600",0.5),text(107,535,"Any",9,INK),rect(203,505,97,36,WHITE,LINE,1,8),text(214,519,"MAX",7,MUTED,"Arial, Helvetica, sans-serif","600",0.5),text(214,535,"No limit",9,INK),text(96,553,"Monthly for rent · total for sale",8,MUTED),
          text(96,586,"BEDROOMS",8,MUTED,"Arial, Helvetica, sans-serif","600",1),pill(96,599,42,"Any",SAGE_LIGHT,INK,"#AEB5A8"),pill(145,599,35,"1+"),pill(185,599,35,"2+"),pill(225,599,35,"3+"),pill(265,599,35,"4+"),
          text(96,658,"BATHROOMS",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(96,670,204,36,WHITE,LINE,1,8),text(108,693,"Any number   ▾",10,INK),
          text(96,737,"MINIMUM FLOOR AREA",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(96,749,204,36,WHITE,LINE,1,8),text(108,772,"Any size   ▾",10,INK),
          text(96,816,"READINESS",8,MUTED,"Arial, Helvetica, sans-serif","600",1),text(100,839,"□  Ready to move in",9,MUTED),text(100,862,"□  Off-plan / ongoing",9,MUTED),button(96,878,204,42,"Show properties  ↗",True)]
    p += [text(352,274,"3 homes to explore",10,MUTED),text(1362,274,"Share this search  ↗",10,MUTED,"Arial, Helvetica, sans-serif","400",None,"end"),pill(352,287,74,"For sale",SAGE_LIGHT,INK,"#DDE1D8")]
    cards=[("karen","A quiet family home in Karen","Karen, Nairobi","KES 48,000,000","4 beds  ·  3 baths  ·  280 m²",ASSETS/"house.jpg","For sale"),
           ("kilimani","A considered apartment in Kilimani","Kilimani, Nairobi","From KES 13,800,000","2 beds  ·  2 baths  ·  104 m²",ASSETS/"apartment.jpg","Off-plan / ongoing"),
           ("kileleshwa","Sunlit apartment in Kileleshwa","Kileleshwa, Nairobi","KES 24,500,000","3 beds  ·  2 baths  ·  156 m²",ASSETS/"apartment.jpg","For sale")]
    y=322
    for _id,title,loc,price,facts,path,badge in cards:
        p += [rect(352,y,1012,190,WHITE,LINE,1,16),img(path,363,y+10,255,170,12),rect(630,y+22,97,23,WHITE,"#E5E2DA",1,12),text(678,y+37,badge.upper(),8,SAGE,"Arial, Helvetica, sans-serif","500",0.6,"middle"),
              text(746,y+42,"{}  ·  {}".format("DEVELOPMENT" if "Off-plan" in badge else ("APARTMENT" if "apartment" in title else "HOUSE"),loc.upper()),8,MUTED,"Arial, Helvetica, sans-serif","500",1),
              text(746,y+80,title,22,INK,"Georgia, 'Times New Roman', serif","400",-0.3),text(746,y+108,facts,10,MUTED),line(746,y+131,1338,y+131,LINE),text(746,y+158,price,14,INK,"Arial, Helvetica, sans-serif","600"),text(1337,y+158,"VIEW DETAILS  ↗",8,SAGE,"Arial, Helvetica, sans-serif","600",0.8,"end")]
        y += 205
    p += [end()]
    return "".join(p)

def svg_detail():
    p=[head("vylerealty — Property detail"),brand_header(),text(76,122,"HOME   /   NAIROBI   /   KAREN",9,MUTED,"Arial, Helvetica, sans-serif","500",0.8),
       text(76,179,"A quiet family home in Karen",36,INK,"Georgia, 'Times New Roman', serif","400",-0.7),text(76,207,"⌖   Karen, Nairobi",10,MUTED),'<circle cx="1293" cy="170" r="19" fill="#FFFFFF" stroke="#E5E2DA"/>',text(1293,176,"♡",17,MUTED,"Arial, Helvetica, sans-serif","400",None,"middle"),'<circle cx="1341" cy="170" r="19" fill="#FFFFFF" stroke="#E5E2DA"/>',text(1341,176,"↗",16,MUTED,"Arial, Helvetica, sans-serif","400",None,"middle")]
    p += [img(ASSETS/"house.jpg",76,235,806,385,14),rect(76,235,806,385,"none",LINE,1,14),rect(892,235,472,385,PAPER,"none",1,14),pill(918,264,70,"01 / 01",WHITE,MUTED,LINE),text(918,329,"A CLOSER LOOK",9,SAGE,"Arial, Helvetica, sans-serif","600",1.2),text(918,371,"Sample photograph",24,INK,"Georgia, 'Times New Roman', serif","400"),text(918,405,"This is an illustrative sample image.",10,MUTED),text(918,427,"Seller-provided galleries can be added",10,MUTED),text(918,449,"after the listing images are reviewed.",10,MUTED)]
    p += [text(76,674,"4",22,INK,"Georgia, 'Times New Roman', serif"),text(76,696,"BEDROOMS",8,MUTED,"Arial, Helvetica, sans-serif","500",0.8),line(170,665,170,710,LINE),text(194,674,"3",22,INK,"Georgia, 'Times New Roman', serif"),text(194,696,"BATHROOMS",8,MUTED,"Arial, Helvetica, sans-serif","500",0.8),line(302,665,302,710,LINE),text(326,674,"280 m²",22,INK,"Georgia, 'Times New Roman', serif"),text(326,696,"INTERNAL AREA",8,MUTED,"Arial, Helvetica, sans-serif","500",0.8),line(469,665,469,710,LINE),text(493,674,"READY",18,INK,"Georgia, 'Times New Roman', serif"),text(493,696,"AVAILABILITY",8,MUTED,"Arial, Helvetica, sans-serif","500",0.8)]
    p += [text(76,764,"THE PROPERTY",9,SAGE,"Arial, Helvetica, sans-serif","600",1.3),text(76,800,"Room to settle into Karen.",24,INK,"Georgia, 'Times New Roman', serif","400"),text(76,830,"Set among mature greenery, this welcoming home brings together generous",11,MUTED),text(76,850,"living spaces, natural materials and a private garden.",11,MUTED),line(76,876,882,876,LINE),text(76,906,"AT A GLANCE",9,SAGE,"Arial, Helvetica, sans-serif","600",1.1),pill(76,919,110,"Private garden"),pill(196,919,118,"Mature greenery"),pill(324,919,150,"Generous living space")]
    p += [rect(916,654,448,330,WHITE,LINE,1,18),text(944,687,"FOR SALE",9,SAGE,"Arial, Helvetica, sans-serif","600",1.2),text(944,729,"KES 48,000,000",27,INK,"Georgia, 'Times New Roman', serif","400"),text(944,751,"Asking price · KES",9,MUTED),line(944,773,1336,773,LINE),text(944,799,"Ask a question or preview a viewing request.",10,MUTED),text(944,817,"Contact actions are not live in this sample.",10,MUTED),button(944,830,392,38,"Preview a private enquiry  ↗",True),button(944,876,392,36,"Share listing via WhatsApp",False),text(1140,930,"Your details are not sent from this preview.",8,MUTED,"Arial, Helvetica, sans-serif","400",None,"middle"),text(1140,957,"Seller review planned · sample is not verified",8,MUTED,"Arial, Helvetica, sans-serif","400",None,"middle")]
    p += [end()]
    return "".join(p)

def svg_seller():
    p=[head("vylerealty — Seller onboarding"),brand_header(),rect(0,86,1440,914,PAPER)]
    p += [text(78,180,"FOR LANDLORDS, AGENTS & DEVELOPERS",9,SAGE,"Arial, Helvetica, sans-serif","600",1.5),text(78,259,"Put your property",52,INK,"Georgia, 'Times New Roman', serif","400",-1.2),text(78,316,"in good company.",52,SAGE,"Georgia, 'Times New Roman', serif","400",-1.2),text(80,365,"Join the Nairobi pilot and manage your listing with",13,MUTED),text(80,387,"a little more clarity. There is no charge during the pilot.",13,MUTED)]
    benefits=["Reach people actively looking in Nairobi.","Keep control of your contact preferences.","Review your listing before it goes live."]
    y=457
    for i,item in enumerate(benefits,1):
        p += [line(80,y-21,508,y-21,LINE),text(81,y+3,f"0{i}",9,SAGE,"Arial, Helvetica, sans-serif","600",1),text(117,y+3,item,11,MUTED)]
        y+=48
    p += [rect(570,132,794,804,WHITE,LINE,1,18),text(600,168,"01",9,WHITE,"Arial, Helvetica, sans-serif","600"),'<circle cx="608" cy="164" r="12" fill="#2B2D29"/>',text(654,168,"02",9,MUTED),'<circle cx="662" cy="164" r="12" fill="#FFFFFF" stroke="#E5E2DA"/>',text(708,168,"03",9,MUTED),'<circle cx="716" cy="164" r="12" fill="#FFFFFF" stroke="#E5E2DA"/>',text(1336,168,"PROFILE  /  PROPERTY  /  REVIEW",8,MUTED,"Arial, Helvetica, sans-serif","500",0.7,"end"),line(600,192,1334,192,LINE)]
    p += [text(600,229,"FIRST, TELL US WHO YOU ARE",9,SAGE,"Arial, Helvetica, sans-serif","600",1.2),text(600,263,"Create your seller profile",26,INK,"Georgia, 'Times New Roman', serif","400"),text(600,285,"Preview only; seller details are not saved.",10,MUTED)]
    roles=[("LANDLORD","One or more properties"),("AGENT","Independent or agency"),("DEVELOPER","Projects and units")]
    x=600
    for i,(title,sub) in enumerate(roles):
        p += [rect(x,308,228,82,SAGE_LIGHT if i==0 else WHITE,"#AEB5A8" if i==0 else LINE,1,12),text(x+17,334,["⌂","◫","▤"][i],16,SAGE),text(x+17,356,title,10,INK,"Arial, Helvetica, sans-serif","600",0.5),text(x+17,374,sub,8,MUTED)]
        x+=242
    p += [text(600,421,"YOUR NAME",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(600,431,350,39,WHITE,LINE,1,8),text(613,456,"e.g. Wanjiku Kamau",10,"#A5A69F"),text(970,421,"PHONE NUMBER",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(970,431,364,39,WHITE,LINE,1,8),text(983,456,"+254 7XX XXX XXX",10,"#A5A69F"),
          text(600,500,"EMAIL ADDRESS",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(600,510,734,39,WHITE,LINE,1,8),text(613,535,"you@example.com",10,"#A5A69F"),text(600,579,"PUBLIC PROFILE NAME  ·  OPTIONAL",8,MUTED,"Arial, Helvetica, sans-serif","600",1),rect(600,589,734,39,WHITE,LINE,1,8),text(613,614,"How you would like to appear",10,"#A5A69F"),
          text(602,658,"□  I agree to the pilot terms and privacy notice.",9,MUTED),button(600,685,734,46,"Continue to property details  →",True),text(967,754,"Private contact and verification details are not shown publicly by default.",8,MUTED,"Arial, Helvetica, sans-serif","400",None,"middle"),line(600,791,1334,791,LINE),text(600,820,"LISTING REVIEW",8,SAGE,"Arial, Helvetica, sans-serif","600",1.1),text(600,846,"A review step is planned before publishing.",10,MUTED),text(600,871,"This preview does not store a seller draft.",10,MUTED)]
    p += [end()]
    return "".join(p)

screens = {
    "01-home.svg": svg_home(),
    "02-search-results.svg": svg_search(),
    "03-property-detail.svg": svg_detail(),
    "04-seller-onboarding.svg": svg_seller(),
}
for name, content in screens.items():
    (OUT / name).write_text(content, encoding="utf-8")
shutil.copy2(ASSETS / "vylerealty-logo.svg", OUT / "vylerealty-logo.svg")
print(f"Wrote {len(screens)} Figma-importable SVG screens and the vylerealty logo to {OUT}")
