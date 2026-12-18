"""E2E SNAPBOX (Chromium + kamera palsu). Server harus jalan: lihat README. python3 tests/e2e.py"""
import os, sys, json, base64, hashlib, datetime
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE","http://localhost:3101"); PW=os.environ.get("ADMIN_PASSWORD","AdminPass123"); AD="admin@snapbox.test"
H={"x-requested-with":"snapbox","content-type":"application/json"}; res=[]
def t(n,ok,i=""): res.append((n,bool(ok))); print("PASS" if ok else "FAIL",n,i)
tmr=(datetime.date.today()+datetime.timedelta(days=30)).isoformat()
import time
def wf(pg,expr,timeout=15000):  # polling lewat evaluate (wait_for_function memakai eval, yang diblokir CSP ketat aplikasi)
    end=time.time()+timeout/1000
    while time.time()<end:
        if pg.evaluate(expr): return
        time.sleep(.15)
    raise TimeoutError(expr)
def api(c,m,u,d=None): return getattr(c.request,m)(BASE+u,data=json.dumps(d) if d is not None else None,headers=H)
def shoot(pg,n):
    for i in range(n):
        pg.click("#sh"); pg.wait_for_selector("#cd b"); 
        if i==0: t("Countdown tampil (3)",pg.inner_text("#cd b")=="3")
        wf(pg,f"document.querySelectorAll('#thumbs .th.f').length>={min(i+1,n)} || document.querySelector('#pv')",timeout=8000)
def sig(pg): return hashlib.md5(pg.evaluate("document.querySelector('#pv').toDataURL()").encode()).hexdigest()
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream"])
    ctx=b.new_context(permissions=["camera"],accept_downloads=True); pg=ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)[:150]))
    pg.goto(BASE); pg.wait_for_selector(".strips canvas"); t("1 Homepage + preview strip",pg.locator(".strips canvas").count()==3 and "YOUR MOMENTS" in pg.inner_text("h1"))
    for h,k in [("booth","Online Photobooth"),("templates","Template Gallery"),("services","Event Photobooth"),("gallery","Gallery"),("contact","Contact")]:
        pg.click(f".menu a[href='#/{h}']"); pg.wait_for_selector("h1"); pg.wait_for_timeout(200); t(f"2 Nav -> {h}",k in pg.inner_text("h1"))
    # booth strip3
    pg.goto(BASE+"/#/booth"); pg.wait_for_selector("#go"); t("3a Kamera TIDAK diminta sebelum tombol ditekan",pg.evaluate("!document.querySelector('video')"))
    pg.click("#go"); pg.wait_for_selector("#v"); wf(pg,"document.querySelector('#v').videoWidth>0"); t("3 Izin kamera + preview live",True)
    shoot(pg,3); pg.wait_for_selector("#pv[data-ready]"); w3,h3=pg.evaluate("[pv.width,pv.height]"); t("4 3 foto -> strip 3 (1000x2380)",(w3,h3)==(1000,2380),f"{w3}x{h3}")
    # filters
    sigs=set()
    for f in ["natural","vintage","bw","warm","soft"]:
        pg.click(f"[data-f={f}]"); pg.wait_for_timeout(500); sigs.add(sig(pg))
    t("5 Lima filter menghasilkan gambar berbeda",len(sigs)==5,str(len(sigs)))
    # customization
    a=sig(pg); pg.fill("#cap","Halo Dunia"); pg.wait_for_timeout(400); t("6a Keterangan mengubah komposisi",sig(pg)!=a)
    a=sig(pg); pg.uncheck("#dt"); pg.wait_for_timeout(400); t("6b Tanggal bisa dimatikan",sig(pg)!=a)
    a=sig(pg); pg.click("[data-c='#f6c8d3']"); pg.wait_for_timeout(400); t("6c Warna latar berubah",sig(pg)!=a)
    a=sig(pg); pg.select_option("#b","polaroid"); pg.wait_for_timeout(400); t("6d Bingkai berubah",sig(pg)!=a)
    # download png & jpeg
    with pg.expect_download() as d: pg.click("#dl")
    path=d.value.path(); bts=open(path,"rb").read(); t("7a Unduh PNG valid",bts[:8]==b"\x89PNG\r\n\x1a\n" and len(bts)>50000,f"{len(bts)} B, {d.value.suggested_filename}")
    pg.select_option("#fm","jpeg")
    with pg.expect_download() as d: pg.click("#dl")
    bts=open(d.value.path(),"rb").read(); t("7b Unduh JPEG valid",bts[:3]==b"\xff\xd8\xff" and d.value.suggested_filename.endswith(".jpg"))
    # retake
    old=sig(pg); pg.click("[data-r='1']"); pg.wait_for_selector("#v"); wf(pg,"document.querySelector('#v').videoWidth>0")
    t("8a Retake: kamera kembali, foto lain tetap",pg.locator("#thumbs .th.f").count()==3 and "Mengulang foto 2" in pg.inner_text("#hint"))
    shoot(pg,1); pg.wait_for_selector("#pv[data-ready]"); t("8b Retake selesai -> kembali ke hasil",pg.locator("#pv").count()==1)
    pg.click("#rs"); pg.wait_for_selector("#go"); t("8c Restart sesi",pg.locator("[data-l]").count()==4)
    # camera switching
    pg.click("#go"); pg.wait_for_selector("#v"); wf(pg,"document.querySelector('#v').videoWidth>0"); pg.click("#sw"); pg.wait_for_selector("#v"); wf(pg,"document.querySelector('#v').videoWidth>0")
    t("9 Ganti kamera: preview tetap hidup",True); pg.click("#rs")
    # layouts
    for lay,exp in [("strip4",(1000,3080)),("grid",(1400,1600)),("custom",None)]:
        pg.click(f"[data-l={lay}]"); pg.click("#go"); pg.wait_for_selector("#v"); wf(pg,"document.querySelector('#v').videoWidth>0"); shoot(pg,4); pg.wait_for_selector("#pv[data-ready]")
        d=tuple(pg.evaluate("[pv.width,pv.height]")); t(f"10 Layout {lay}",(d==exp) if exp else (d[0]==1200 and d[1]>1000),str(d)); pg.click("#rs"); pg.wait_for_selector("#go")
    # templates
    pg.goto(BASE+"/#/templates"); pg.wait_for_selector("#tg canvas"); n=pg.locator("#tg .card").count(); pg.click("[data-c=Film]"); pg.wait_for_timeout(500); nf=pg.locator("#tg .card").count()
    t("11a Filter kategori template",0<nf<n,f"{n}->{nf}")
    pg.click("[data-s=film-noir]"); pg.wait_for_selector("#go"); pg.click("[data-l=strip3]"); pg.click("#go"); pg.wait_for_selector("#v"); wf(pg,"document.querySelector('#v').videoWidth>0"); shoot(pg,3); pg.wait_for_selector("#pv[data-ready]")
    px=pg.evaluate("Array.from(pv.getContext('2d').getImageData(2,2,1,1).data).slice(0,3)"); t("11 Template dipilih mengubah komposisi (latar Film Noir gelap)",px[0]<40 and pg.input_value("#t")=="film-noir",str(px))
    # izin ditolak
    c2=b.new_context(); p2=c2.new_page(); p2.goto(BASE+"/#/booth"); p2.wait_for_selector("#go")
    b2=p.chromium.launch(args=["--use-fake-device-for-media-stream"]); c3=b2.new_context(); p3=c3.new_page(); p3.goto(BASE+"/#/booth"); p3.wait_for_selector("#go"); p3.click("#go"); p3.wait_for_timeout(1500)
    t("12 Kamera ditolak/gagal -> pesan jelas",bool(p3.inner_text("#ce").strip()),p3.inner_text("#ce")[:80]); b2.close()
    # booking
    pg.goto(BASE+"/#/book"); pg.wait_for_selector("#bf"); pg.click("#bb"); t("13a Validasi wajib isi",pg.inner_text("#be").count("minimal")>0 and "Pilih jenis" in pg.inner_text("#be"))
    old=api(ctx,"post","/api/bookings",{"key":"k"*20,"name":"Tes","email":"t@x.co","phone":"+62 812 3456 789","event_type":"Wedding","event_date":datetime.date.today().isoformat(),"location":"Gedung"}); t("13b Tanggal hari ini/lampau ditolak server",old.status==400)
    pg.fill("[name=name]","Rina Tester"); pg.fill("[name=email]","rina@test.dev"); pg.fill("[name=phone]","+62 812 0000 1111"); pg.select_option("[name=event_type]","Birthday"); pg.fill("[name=event_date]",tmr); pg.fill("[name=location]","Bandung"); pg.click("#bb"); pg.wait_for_selector("#ref")
    ref=pg.inner_text("#ref"); t("13 Booking tersimpan di server + status menunggu",ref.startswith("SB-") and "Menunggu konfirmasi" in pg.inner_text("#app"),ref)
    body={"key":"dup-key-1234567890","name":"Dup","email":"dup@x.co","phone":"+62 812 0000 2222","event_type":"Wedding","event_date":tmr,"location":"Jakarta"}
    r1=api(ctx,"post","/api/bookings",body).json(); r2=api(ctx,"post","/api/bookings",body).json(); t("13c Duplikat (kunci sama) tidak membuat booking ganda",r1["ref"]==r2["ref"] and r2.get("duplicate"))
    pg.goto(BASE+f"/#/status?ref={ref}"); pg.fill("[name=email]","rina@test.dev"); pg.click("#sf button"); pg.wait_for_selector("#sr .note"); t("13d Cek status",ref in pg.inner_text("#sr"))
    pg.fill("[name=email]","orang@lain.id"); pg.click("#sf button"); pg.wait_for_selector("#se:not(:empty)"); t("13e Status dengan email salah ditolak",True)
    # admin
    an=b.new_context(); t("14a Admin API anonim ditolak",api(an,"get","/api/admin/bookings").status==401 and api(an,"post","/api/admin/packages",{}).status==401 and api(an,"patch","/api/admin/bookings/1",{"status":"confirmed"}).status==401)
    t("14b CSRF: tanpa header khusus ditolak",an.request.post(BASE+"/api/auth/login",data="{}",headers={"content-type":"application/json"}).status==403)
    t("14c Login salah ditolak",api(an,"post","/api/auth/login",{"email":AD,"password":"salah"}).status==401)
    ad=b.new_context(); t("14 Login admin",api(ad,"post","/api/auth/login",{"email":AD,"password":PW}).ok)
    bk=api(ad,"get","/api/admin/bookings").json(); bid=[x for x in bk if x["ref"]==ref][0]["id"]; t("15a Admin melihat booking",True)
    t("15 Ubah status booking",api(ad,"patch",f"/api/admin/bookings/{bid}",{"status":"confirmed"}).ok and api(ctx,"post","/api/bookings/status",{"ref":ref,"email":"rina@test.dev"}).json()["status"]=="confirmed")
    pk=api(ad,"post","/api/admin/packages",{"name":"Paket Uji","category":"Wedding","price":999000,"description":"uji","features":["a"],"active":True}); t("16a Tambah paket",pk.ok)
    pid=pk.json()["id"]; t("16b Edit paket",api(ad,"put",f"/api/admin/packages/{pid}",{"name":"Paket Uji 2","category":"Wedding","price":1000000,"description":"uji","features":[],"active":False}).ok)
    t("16c Paket nonaktif tak tampil publik",all(x["id"]!=pid for x in api(an,"get","/api/packages").json()))
    t("16d Validasi paket (harga negatif)",api(ad,"post","/api/admin/packages",{"name":"x1","category":"Wedding","price":-1,"description":"abc"}).status==400); t("16e Hapus paket",api(ad,"delete",f"/api/admin/packages/{pid}").ok)
    cfg={"bg":"#ffffff","frame":"#000000","text":"#000000","border":"solid","deco":"none","font":"sans","filter":"natural"}
    tp=api(ad,"post","/api/admin/templates",{"name":"Tpl Uji","category":"Party","description":"uji","config":cfg,"active":True}); t("17a Tambah template",tp.ok); 
    t("17b Template warna invalid ditolak",api(ad,"post","/api/admin/templates",{"name":"Bad","category":"Party","description":"uji","config":{**cfg,"bg":"red"}}).status==400); api(ad,"delete",f"/api/admin/templates/{tp.json()['id']}")
    t("18a Upload non-gambar ditolak",api(ad,"post","/api/admin/upload",{"data":"data:image/png;base64,"+base64.b64encode(b"<?php x ?>").decode()}).status==400)
    png=base64.b64encode(base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==")).decode()
    up=api(ad,"post","/api/admin/upload",{"data":"data:image/png;base64,"+png}); t("18 Upload gambar valid + tambah galeri",up.ok and api(ad,"post","/api/admin/gallery",{"caption":"Foto uji","category":"Wedding","image":up.json()["url"]}).ok)
    # UI admin
    pg.goto(BASE+"/#/admin"); pg.wait_for_selector("#lf"); pg.fill("[name=email]",AD); pg.fill("[name=password]",PW); pg.click("#lf button"); pg.wait_for_selector("text=Total booking"); t("19 Dashboard admin via UI",True)
    pg.goto(BASE+"/#/admin?t=bookings"); pg.wait_for_selector("[data-bs]"); t("19b Tabel booking",pg.locator("[data-bs]").count()>=2)
    # mobile
    bad=[]
    for w in (360,390,820):
        m=b.new_context(viewport={"width":w,"height":800},permissions=["camera"]); mp=m.new_page()
        for h in ("/","/#/booth","/#/templates","/#/services","/#/gallery","/#/book","/#/contact"):
            mp.goto(BASE+h); mp.wait_for_timeout(700); ov=mp.evaluate("document.documentElement.scrollWidth-innerWidth")
            if ov>0: bad.append((w,h,ov))
        m.close()
    t("20 Tanpa overflow horizontal (360/390/820 px, 7 halaman)",not bad,str(bad))
    mm=b.new_context(viewport={"width":390,"height":800},permissions=["camera"]).new_page(); mm.goto(BASE); mm.click("#burger"); mm.click(".menu a[href='#/booth']"); mm.wait_for_selector("#go")
    mm.click("#go"); mm.wait_for_selector("#v"); wf(mm,"document.querySelector('#v').videoWidth>0"); bx=mm.evaluate("(()=>{const r=document.querySelector('.vwrap').getBoundingClientRect();return [r.width,r.height]})()")
    t("21 Menu mobile + preview kamera 4:3 di HP",abs(bx[0]/bx[1]-4/3)<.02 and bx[0]<=390,str(bx))
    t("Tidak ada error JS",not errs,str(errs)); b.close()
f=[n for n,o in res if not o]; print(f"\n{len(res)-len(f)}/{len(res)} lulus"); print("GAGAL:",f) if f else None; sys.exit(1 if f else 0)
