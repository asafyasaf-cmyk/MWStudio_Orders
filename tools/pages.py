#!/usr/bin/env python3
"""Builds the service pages, sitemap.xml and robots.txt. Run from the repository root: python3 tools/pages.py
The limits come from MW_LIMIT in materials.js and the bending table from tool() in bend.js; when they change, change them here too."""
import json,os,datetime,html
U='https://orders.mwstudio.ai/';TEL='053-6568342';DAY=datetime.date.today().isoformat()
NAV=[('laser-cutting','חיתוך לייזר'),('sheet-bending','כיפוף פחים'),('tube-laser-cutting','פרופילים וצינורות'),('laser-cutting-price','איך מחושב המחיר')]
BIZ={"@type":"LocalBusiness","@id":U+"#business","name":"MW STUDIO","legalName":"מאטל אנד ווד סטודיו בע\"מ","description":"חיתוך לייזר וכיפוף של פחים, וחיתוך לייזר של פרופילים וצינורות, בהזמנה אונליין.","url":U,"logo":U+"assets/icon-512.png","image":U+"assets/share.jpg","telephone":"+972-53-6568342","address":{"@type":"PostalAddress","streetAddress":"הגולן 61","addressLocality":"מושב גבעת כ\"ח","addressCountry":"IL"},"areaServed":{"@type":"Country","name":"ישראל"}}
def tbl(h,rows):return '<div class="tw"><table><tr>'+''.join(f'<th scope="col">{x}</th>' for x in h)+'</tr>'+''.join('<tr>'+''.join(f'<td>{x}</td>' for x in r)+'</tr>' for r in rows)+'</table></div>'
def qa(l):return '<h2>שאלות נפוצות</h2>'+''.join(f'<h3>{q}</h3><p>{a}</p>' for q,a in l)
L=lambda s,t:f'<a href="/{s}/">{t}</a>'
P={}
P['laser-cutting']=dict(title='חיתוך לייזר במתכת – מחיר אונליין לפי קובץ | MW STUDIO',desc='חיתוך לייזר בפלדה, נירוסטה, אלומיניום ופליז. מעלים קובץ DXF, DWG או STEP, בוחרים חומר ועובי, ורואים הדמיה ומחיר לכל חלק.',h1='חיתוך לייזר במתכת, עם מחיר לפי הקובץ שלכם',alt='חלקים מסודרים לחיתוך לייזר על פח נירוסטה',cta='העלאת קובץ וקבלת מחיר',
lead='מעלים קובץ DXF, DWG או STEP, בוחרים חומר ועובי, ורואים את החלקים מסודרים על הפח ואת המחיר של כל אחד מהם.',
body='<h2>חומרים ועוביים</h2><p>אלה המתכות שאפשר להזמין באתר, עם העובי המרבי לחיתוך בכל אחת.</p>'+tbl(['מתכת','סוג','עובי מרבי','מתי בוחרים'],[
['<b>פלדה שחורה</b>','St37 / S235JR','<span class=\"nw\">20 מ״מ</span>','חלקי מבנה ומסגרות. דורשת צבע או הגנה אחרת מחלודה.'],
['<b>פלדה מגולוונת</b>','DX51D Z275','<span class=\"nw\">18 מ״מ</span>','חלקים שצריכים עמידות לחלודה בלי צביעה.'],
['<b>נירוסטה 304</b>','AISI 304','<span class=\"nw\">10 מ״מ</span>','מטבחים, ריהוט וחלקים גלויים.'],
['<b>נירוסטה 316L</b>','AISI 316L','<span class=\"nw\">10 מ״מ</span>','סביבה ימית ולחות גבוהה.'],
['<b>אלומיניום</b>','5052, 6061','<span class=\"nw\">10 מ״מ</span>','חלקים קלים. 5052 מתאים לכיפוף, 6061 חזק יותר.'],
['<b>פליז</b>','MS63','<span class=\"nw\">6 מ״מ</span>','שלטים וחלקים דקורטיביים.']])+
'<p>מידות הפח: 1000×2000, ‏1250×2500 ו-1500×3000 מ״מ.</p>'
'<h2>איך מכינים קובץ לחיתוך</h2><ul><li>חלק שטוח שומרים ב-DXF או ב-DWG, בקנה מידה 1:1 ובמילימטרים. חלק מכופף אפשר לשמור ב-STEP, והמערכת פורסת אותו.</li><li>כל קו מתאר צריך להיות סגור, בלי קווים כפולים אחד על השני.</li><li>משאירים בקובץ רק את מה שחותכים: בלי מידות, מסגרת שרטוט או טקסט.</li><li>אותיות סגורות כמו ס או O ייפלו מהפח אחרי החיתוך. אם רוצים שהמרכז יישאר, משאירים גשר קטן.</li></ul>'
'<h2>מה עוד אפשר להזמין</h2><p>חלקים שנחתכו אפשר לכופף, לצבוע בגוון RAL, או לסמן בצריבת לייזר. על '+L('sheet-bending','כיפוף פחים')+' ועל '+L('tube-laser-cutting','חיתוך פרופילים וצינורות')+' יש עמודים נפרדים.</p>'+
qa([('אפשר להזמין חלק אחד?','כן. צריך לזכור שגם חלק אחד נחתך מפח שלם, ולכן שארית החומר מופיעה במחיר בשורה נפרדת.'),('יש לי רק תמונה או סקיצה. מה עושים?','לחיתוך צריך קובץ וקטורי. אפשר לשלוח לנו את הסקיצה עם המידות בוואטסאפ, ונגיד לכם מה נדרש כדי להכין ממנה קובץ.'),('איך מקבלים את החלקים?','במשלוח לכתובת שמציינים בהזמנה, או באיסוף עצמי ממושב גבעת כ״ח בתיאום מראש.')]))
P['sheet-bending']=dict(title='כיפוף פחים בהזמנה אונליין – הדמיה ומחיר | MW STUDIO',desc='כיפוף פחים אחרי חיתוך לייזר: מעלים STEP או פריסה ב-DXF ורואים את החלק מכופף בתלת מימד. כולל טבלת דופן מינימלית ומרחק חור מקו הכיפוף.',h1='כיפוף פחים, עם הדמיה של החלק המכופף',alt='הדמיה של מגש נירוסטה מחורר אחרי כיפוף',cta='העלאת קובץ לכיפוף',
lead='מעלים STEP של החלק המכופף והמערכת פורסת אותו לבד, או מעלים פריסה שטוחה ומסמנים את קווי הכיפוף. רואים את החלק בתלת מימד לפני שמזמינים.',
body='<h2>מידות מינימום לכיפוף ב-90°</h2><p>דופן קצרה מדי לא נשענת על הפריזמה, וחור קרוב מדי לקו הכיפוף נמשך ומתעוות. אלה הערכים לפלדה שחורה, במילימטרים.</p>'+tbl(['עובי הפח','רדיוס פנימי','דופן מינימלית, מידה חיצונית','מרחק חור מקו הכיפוף'],[['1','1.3','6','3.3'],['1.5','1.9','9','4.9'],['2','2.6','12','6.6'],['3','4','18.8','10'],['4','5.1','24','13.1'],['5','6.4','30','16.4'],['6','8','37.5','20']])+
'<p><small>ערכים מחושבים, למידה ראשונית. בנירוסטה הרדיוס גדול יותר ובאלומיניום 5052 מעט קטן יותר. המערכת מחשבת מחדש לפי החומר והעובי שבחרתם, ומתריעה אם משהו לא מתאים.</small></p>'
'<h2>איך מזמינים חלק מכופף</h2><ol><li>מעלים STEP של החלק המכופף, או את הפריסה השטוחה ב-DXF או DWG.</li><li>ב-STEP המערכת קוראת את קווי הכיפוף, הכיוון, הזווית והעובי, ופורסת את החלק לבד. בפריסה שטוחה מסמנים את קווי הכיפוף, וקווים שכבר נמצאים בקובץ מזוהים כהצעה.</li><li>בודקים את ההדמיה ואת השרטוט עם המידות.</li><li>רואים את המחיר ושולחים.</li></ol>'
'<h2>למה צריך שחרור כיפוף</h2><p>כשקו הכיפוף נגמר באמצע הפח, החומר בקצה שלו נקרע. חיתוך קטן בקצה הקו, שנקרא שחרור, מונע את זה. המערכת מציעה את השחרור המינימלי המומלץ, ואפשר לשנות את הסוג והגודל שלו.</p>'+
qa([('הפריסה שלי צריכה להתחשב בכיפוף?','אם מעלים STEP, לא. המערכת מחשבת את הפריסה לפי החומר והעובי שבחרתם. אם מעלים פריסה ב-DXF או DWG, כן: הפח מתארך בכיפוף, ולכן הפריסה קצרה מסכום המידות החיצוניות. ההדמיה מראה את המידות אחרי הכיפוף, כדי שתוכלו לוודא שזה מה שתכננתם.'),('איזה אלומיניום מתאים לכיפוף?','5052. סגסוגת 6061 חזקה יותר, אבל נסדקת ברדיוס קטן.'),('אפשר להזמין רק כיפוף, לפח שכבר חתוך?','ההזמנה באתר היא לחיתוך ולכיפוף יחד. לכיפוף בלבד דברו איתנו.')]))
P['tube-laser-cutting']=dict(title='חיתוך צינורות ופרופילים בלייזר – מחיר אונליין | MW STUDIO',desc='חיתוך לייזר של צינור מרובע, מלבני ועגול, זוויתן ופרופילי מתכת לפי קובץ STEP. חורים, פתחים וקצוות בזווית, עם הדמיה ומחיר.',h1='חיתוך צינורות ופרופילים בלייזר',alt='הדמיה של צינור מרובע 60×60×3 עם מידות',cta='העלאת קובץ STEP',
lead='מעלים קובץ STEP של חלק אחד או של מסגרת שלמה. המערכת מזהה את החלקים ואת האורך שלהם, ומחשבת כמה מוטות צריך.',
body='<h2>מה אפשר לחתוך</h2>'+tbl(['פרופיל','מידה מרבית'],[['<b>צינור מרובע ומלבני</b> (SHS, RHS)','צלע עד 160 מ״מ'],['<b>צינור עגול</b> (CHS)','קוטר חיצוני עד 220 מ״מ'],['<b>זוויתן, פס שטוח, מוט עגול</b>','צלע עד 160 מ״מ'],['<b>UPN, IPE, HEA, HEB</b>','גובה עד 160 מ״מ']])+
'<p>אורך מוט: 6 מטר. החומרים: פלדה שחורה, פלדה מגולוונת, נירוסטה, אלומיניום, פליז ונחושת, לפי סוג הפרופיל.</p>'
'<h2>למה בלייזר ולא במסור</h2><ul><li>חורים, חריצים ופתחים נחתכים יחד עם האורך, בלי קידוח נפרד.</li><li>קצוות בזווית ובצורת אוכף יוצאים מוכנים לריתוך.</li><li>אפשר לתכנן לשוניות וחריצים שמחברים את המסגרת במקום הנכון לפני הריתוך.</li></ul>'
'<h2>איך מכינים את הקובץ</h2><ul><li>שומרים STEP מתוכנת התלת מימד, במילימטרים.</li><li>מסגרת אפשר להעלות כקובץ אחד. היא מתפרקת לחלקים לבד.</li><li>מידת הפרופיל בקובץ צריכה להתאים למידה שבוחרים מהקטלוג, כולל עובי הדופן.</li></ul>'+
qa([('אין לי קובץ תלת מימד. אפשר להזמין?','לחיתוך ישר בלי חורים מספיקה רשימת אורכים. שלחו לנו אותה בוואטסאפ.'),('מה קורה עם שארית המוט?','החלקים מסודרים על המוטות כך שתישאר כמה שפחות שארית. השארית מופיעה במחיר בשורה נפרדת.'),('אתם גם מרתכים?','כן, אפשר לבקש הצעת מחיר לריתוך ולהרכבה בנפרד.')]))
P['laser-cutting-price']=dict(title='מחיר חיתוך בלייזר – ממה הוא מורכב ואיך להוזיל | MW STUDIO',desc='כמה עולה חיתוך בלייזר? המחיר מורכב מחומר גלם, אורך החיתוך, מספר הפריצות, כיפופים וצבע. כך מחשבים אותו, וכך אפשר להוזיל.',h1='כמה עולה חיתוך בלייזר?',alt='מסך המחיר במערכת ההזמנות של MW STUDIO',cap='<figcaption>דוגמה: 10 מגשי נירוסטה, לפני מע״מ ושארית חומר</figcaption>',cta='חישוב מחיר לקובץ שלי',
lead='אין מחיר אחד למטר, כי כל חלק שונה. אלה הדברים שקובעים את המחיר, ומה אפשר לעשות כדי להוריד אותו.',
body='<h2>ממה מורכב המחיר</h2>'+tbl(['מרכיב','איך הוא נמדד'],[['<b>חומר גלם</b>','משקל החלק כפול מחיר לק״ג של אותה מתכת'],['<b>חיתוך</b>','אורך כל הקווים בחלק, כולל החורים'],['<b>פריצות</b>','מספר הפעמים שהקרן חודרת לפח: פעם אחת לכל חור או קו מתאר'],['<b>כיפוף</b>','מספר הכיפופים בחלק'],['<b>צבע</b>','השטח הצבוע, אם הוזמנה צביעה'],['<b>שארית חומר</b>','מה שנשאר מהפח או מהמוט אחרי החיתוך']])+
'<h2>איך להוזיל</h2><ul><li><b>לאחד הזמנות.</b> כשכמה חלקים מאותו חומר ועובי נחתכים מאותו פח, נשארת פחות שארית.</li><li><b>לצמצם חורים קטנים.</b> כל חור מוסיף פריצה ואורך חיתוך.</li><li><b>לבדוק עובי דק יותר.</b> כיפוף בקצה מקשיח את החלק, ולפעמים מאפשר לרדת בעובי.</li><li><b>לבחור את החומר לפי הצורך.</b> נירוסטה 316L מוצדקת ליד הים. בתוך הבית 304 מספיקה בדרך כלל.</li></ul>'
'<h2>איך רואים מחיר באתר</h2><ol><li>בוחרים סוג חיתוך, חומר ועובי.</li><li>מעלים קובץ ומסמנים כמות.</li><li>רואים את המחיר של כל חלק ואת הסכום להזמנה, לפני מע״מ ואחריו.</li></ol><p>אם אין מחיר מוכן לחומר מסוים, או שהקובץ דורש בדיקה, נחזיר מחיר אחרי שנבדוק אותו.</p>'+
qa([('צריך להירשם כדי לראות מחיר?','לא. אפשר להיכנס כלקוח מזדמן.'),('המחיר באתר סופי?','המחיר מחושב מהקובץ שהעליתם. אנחנו עוברים על כל הזמנה לפני הייצור, ואם משהו משתנה נעדכן אתכם קודם.')]))
def page(s,p):
    nav=''.join(f'<a href="/{k}/"'+(' aria-current="page"' if k==s else '')+f'>{t}</a>' for k,t in NAV);name=dict(NAV)[s]
    ld=[{"@type":"Service","name":name if s!='laser-cutting-price' else 'חיתוך לייזר',"description":p['desc'],"url":U+s+'/',"areaServed":"ישראל","provider":{"@id":U+"#business"}},BIZ,{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"MW STUDIO","item":U},{"@type":"ListItem","position":2,"name":name,"item":U+s+'/'}]}]
    e=lambda x:html.escape(x,quote=True);from_img=os.path.join('assets/pages',s+'.webp')
    from PIL import Image
    w,h=Image.open(from_img).size
    return f'''<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><title>{e(p['title'])}</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="{e(p['desc'])}"><link rel="canonical" href="{U}{s}/">
<meta property="og:type" content="website"><meta property="og:site_name" content="MW Studio"><meta property="og:locale" content="he_IL"><meta property="og:url" content="{U}{s}/"><meta property="og:title" content="{e(p['title'])}"><meta property="og:description" content="{e(p['desc'])}"><meta property="og:image" content="{U}assets/share.jpg?v=2">
<meta name="theme-color" content="#164A8A"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" sizes="192x192" href="/assets/icon-192.png"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600&display=swap" rel="stylesheet"><link rel="stylesheet" href="/pages.css?v=1">
<script type="application/ld+json">{json.dumps({"@context":"https://schema.org","@graph":ld},ensure_ascii=False)}</script></head>
<body{' class="price"' if s=='laser-cutting-price' else ''}>
<header><div class="w"><a href="/" aria-label="MW STUDIO – מערכת ההזמנות"><img src="/assets/logo-white.png" alt="MW STUDIO"></a><nav aria-label="שירותים">{nav}</nav></div></header>
<main class="w"><div class="hero"><div><h1>{p['h1']}</h1><p class="lead">{p['lead']}</p><a class="cta" href="/">{p['cta']}</a></div><figure><img src="/assets/pages/{s}.webp" width="{w}" height="{h}" alt="{e(p['alt'])}">{p.get('cap','')}</figure></div>
{p['body']}
<p><a class="cta" href="/">{p['cta']}</a></p></main>
<footer><div class="w">MW STUDIO · מאטל אנד ווד סטודיו בע״מ<br>הגולן 61, מושב גבעת כ״ח · טלפון <a href="tel:+972536568342" dir="ltr">{TEL}</a> · <a href="https://wa.me/972536568342">וואטסאפ</a></div></footer>
</body></html>
'''
for s,p in P.items():
    os.makedirs(s,exist_ok=True);open(s+'/index.html','w',encoding='utf8').write(page(s,p));print(s,len(p['title']),len(p['desc']))
open('sitemap.xml','w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{U}{x}</loc><lastmod>{DAY}</lastmod></url>\n' for x in ['']+[k+'/' for k,_ in NAV])+'</urlset>\n')
open('robots.txt','w').write(f'User-agent: *\nAllow: /\n\nSitemap: {U}sitemap.xml\n')
i=open('index.html',encoding='utf8').read();a='<script type="application/ld+json" id="ldBiz">';j=a+json.dumps({"@context":"https://schema.org",**BIZ},ensure_ascii=False)+'</script>'
if a in i:q=i.index(a);i=i[:q]+j+i[i.index('</script>',q)+9:]
else:i=i.replace('<meta name="viewport"',j+'\n<meta name="viewport"',1)
open('index.html','w',encoding='utf8').write(i)
