from playwright.sync_api import sync_playwright
BASE="http://localhost:3101"
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,exp in [("NotAllowedError","Izin kamera ditolak"),("NotFoundError","Kamera tidak ditemukan"),("NotReadableError","sedang dipakai"),("NotSupportedError","tidak bisa membuka kamera")]:
        c=b.new_context(); pg=c.new_page()
        pg.add_init_script(f"navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('x','{name}'))")
        pg.goto(BASE+"/#/booth"); pg.wait_for_selector("#go"); pg.click("#go"); pg.wait_for_function if False else None
        pg.wait_for_selector("#ce:not(:empty)"); msg=pg.inner_text("#ce"); ok=exp in msg and pg.locator("#go:not([disabled])").count()==1
        print("PASS" if ok else "FAIL",name,"->",msg[:70],"| tombol aktif lagi:",pg.locator('#go:not([disabled])').count()==1)
    b.close()
