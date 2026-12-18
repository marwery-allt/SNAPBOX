const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idr=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const fdate=d=>new Date(d.length>10?+d:d+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const api=async(p,o={})=>{const r=await fetch('/api'+p,{method:o.method||'GET',headers:{'content-type':'application/json','x-requested-with':'snapbox'},body:o.body?JSON.stringify(o.body):undefined});
 let d={};try{d=await r.json()}catch{}if(!r.ok)throw Object.assign(new Error(d.error||'Terjadi kesalahan'),{status:r.status});return d};
let TPL=[],me=null;
const state=(t,m,b='')=>`<div class="state"><h2>${t}</h2><p class="mu">${m}</p>${b}</div>`;

/* ================= ENGINE KOMPOSISI (canvas) ================= */
const LAY={strip3:{n:3,label:'Strip vertikal 3 foto',d:'Klasik, tinggi'},strip4:{n:4,label:'Strip vertikal 4 foto',d:'Lebih panjang'},grid:{n:4,label:'Kolase 2×2',d:'Empat foto sekaligus'},custom:{n:4,label:'Bingkai custom',d:'1 foto besar + 3 kecil'}};
function geom(l){const P=30,F=130;let W,slots=[],y=P;
 if(l==='strip3'||l==='strip4'){W=500;const n=LAY[l].n;for(let i=0;i<n;i++){slots.push({x:P,y,w:440,h:330});y+=330+(i<n-1?20:0)}}
 else if(l==='grid'){W=700;const S=310;for(let i=0;i<4;i++)slots.push({x:P+(i%2)*(S+20),y:P+Math.floor(i/2)*(S+20),w:S,h:S});y=P+2*S+20}
 else{W=600;slots.push({x:P,y:P,w:540,h:405});const tw=(540-32)/3;for(let i=0;i<3;i++)slots.push({x:P+i*(tw+16),y:P+405+16,w:tw,h:tw*.75});y=P+405+16+(540-32)/3*.75}
 return{W,H:y+F,slots,fy:y,F}}
const FONT={serif:'italic 32px "DM Serif Display",Georgia,serif',sans:'600 26px "DM Sans",system-ui,sans-serif',hand:'500 38px Caveat,"Comic Sans MS",cursive',mono:'24px "Courier New",monospace'};
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function drawCover(t,src,w,h){const x=t.getContext('2d'),sw=src.width,sh=src.height;let cw=sw,ch=sw*h/w;if(ch>sh){ch=sh;cw=sh*w/h}x.drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,w,h)}
function applyFilter(t,type){if(type==='natural')return;const x=t.getContext('2d'),w=t.width,h=t.height,im=x.getImageData(0,0,w,h),d=im.data;
 for(let i=0;i<d.length;i+=4){let r=d[i],g=d[i+1],b=d[i+2];
  if(type==='bw'){const v=((.299*r+.587*g+.114*b)-128)*1.12+128;r=g=b=v}
  else if(type==='warm'){r=r*1.08+8;g=g*1.01+2;b=b*.88}
  else if(type==='soft'){r=(r-128)*.86+142;g=(g-128)*.86+138;b=(b-128)*.86+140}
  else if(type==='vintage'){const R=.393*r+.769*g+.189*b,G=.349*r+.686*g+.168*b,B=.272*r+.534*g+.131*b;r=R*.75+r*.25+14;g=G*.75+g*.25+10;b=B*.75+b*.25+16;
   const p=(i/4)%w,q=Math.floor(i/4/w),dx=p/w-.5,dy=q/h-.5,v=1-1.1*(dx*dx+dy*dy);r*=v;g*=v;b*=v}
  d[i]=r;d[i+1]=g;d[i+2]=b}
 x.putImageData(im,0,0)}
function seeded(s){return()=>(s=(s*1664525+1013904223)%4294967296)/4294967296}
function shape(c,k,x,y,s,col){c.fillStyle=col;c.beginPath();
 if(k==='dots')c.arc(x,y,s*.6,0,7);
 else if(k==='stars'){for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?s*.3:s;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}}
 else if(k==='hearts'){c.moveTo(x,y+s*.7);c.bezierCurveTo(x-s*1.3,y-s*.2,x-s*.5,y-s*1.1,x,y-s*.4);c.bezierCurveTo(x+s*.5,y-s*1.1,x+s*1.3,y-s*.2,x,y+s*.7)}
 else{c.save();c.translate(x,y);c.rotate(x*y);c.rect(-s*.7,-s*.3,s*1.4,s*.6);c.restore()}
 c.fill()}
function compose(photos,o){const S=o.scale||2,g=geom(o.layout),cf=o.cfg,cv=document.createElement('canvas');cv.width=g.W*S;cv.height=g.H*S;
 const c=cv.getContext('2d');c.scale(S,S);c.fillStyle=cf.bg;c.fillRect(0,0,g.W,g.H);
 if(cf.border==='film'){c.fillStyle=cf.frame;c.globalAlpha=.8;for(let y=14;y<g.H-10;y+=30){rr(c,9,y,12,16,3);c.fill();rr(c,g.W-21,y,12,16,3);c.fill()}c.globalAlpha=1}
 if(cf.deco!=='none'){const R=seeded(7),pal=[cf.frame,'#f6c8d3','#f3d27a','#9ad0c2'];c.globalAlpha=.7;
  for(let i=0;i<46;i++){const left=R()<.5,x=left?4+R()*22:g.W-26+R()*22,y=R()*g.H;shape(c,cf.deco,x,y,3+R()*3,cf.deco==='confetti'?pal[i%4]:cf.frame)}
  for(let i=0;i<16;i++)shape(c,cf.deco,10+R()*(g.W-20),g.fy+8+R()*(g.F-16),3+R()*3,cf.deco==='confetti'?pal[i%4]:cf.frame);c.globalAlpha=1}
 if(cf.border==='dashed'){c.strokeStyle=cf.frame;c.lineWidth=2;c.setLineDash([9,7]);rr(c,10,10,g.W-20,g.H-20,14);c.stroke();c.setLineDash([])}
 const rad=cf.border==='film'||cf.border==='polaroid'?3:12;
 g.slots.forEach((s,i)=>{
  if(cf.border==='polaroid'){c.save();c.shadowColor='rgba(0,0,0,.25)';c.shadowBlur=10;c.shadowOffsetY=3;c.fillStyle='#fff';rr(c,s.x-9,s.y-9,s.w+18,s.h+24,3);c.fill();c.restore()}
  const t=document.createElement('canvas');t.width=Math.round(s.w*S);t.height=Math.round(s.h*S);
  if(photos[i]){drawCover(t,photos[i],t.width,t.height);applyFilter(t,cf.filter)}else{const x=t.getContext('2d');x.fillStyle='#e9dfd0';x.fillRect(0,0,t.width,t.height)}
  c.save();rr(c,s.x,s.y,s.w,s.h,rad);c.clip();c.drawImage(t,s.x,s.y,s.w,s.h);c.restore();
  c.strokeStyle=cf.frame;if(cf.border==='solid'){c.lineWidth=3;rr(c,s.x,s.y,s.w,s.h,rad);c.stroke()}
  if(cf.border==='double'){c.lineWidth=1.5;rr(c,s.x-5,s.y-5,s.w+10,s.h+10,rad+4);c.stroke();c.lineWidth=3;rr(c,s.x,s.y,s.w,s.h,rad);c.stroke()}});
 c.fillStyle=cf.text;c.textAlign='center';let y=g.fy+g.F*.34;
 if(o.caption){c.font=FONT[cf.font];c.fillText(o.caption,g.W/2,y,g.W-80);y+=34}
 if(o.date){c.font='500 15px "DM Sans",sans-serif';c.fillText(o.date,g.W/2,y);y+=26}
 c.font='600 12px "DM Sans",sans-serif';c.globalAlpha=.7;c.fillText('S N A P B O X',g.W/2,Math.max(y+4,g.fy+g.F-24));c.globalAlpha=1;return cv}
const sample=(i,h)=>{const c=document.createElement('canvas');c.width=400;c.height=300;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,400,300);gr.addColorStop(0,`hsl(${(h+i*38)%360} 55% 72%)`);gr.addColorStop(1,`hsl(${(h+i*38+50)%360} 45% 48%)`);x.fillStyle=gr;x.fillRect(0,0,400,300);
 x.fillStyle='rgba(60,40,40,.55)';x.beginPath();x.arc(200,125,48,0,7);x.fill();x.beginPath();x.ellipse(200,300,95,95,0,Math.PI,0);x.fill();return c};
const tplById=s=>TPL.find(t=>t.slug===s)||TPL[0];
const today=()=>new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
const fontsReady=()=>Promise.race([document.fonts?.ready,sleep(1500)]);
const previewOf=(t,layout,scale=.6)=>compose([0,1,2,3].map(i=>sample(i,(t.id*47)%360)),{layout,cfg:t.config,scale,caption:t.name,date:'12 Januari 2026'});

/* ================= KAMERA / BOOTH ================= */
const B={layout:'strip3',photos:[],idx:null,facing:'user',mirror:true,stream:null,busy:false,tpl:null,cfg:null,date:true,caption:'',fmt:'png'};
function stopCam(){B.stream?.getTracks().forEach(t=>t.stop());B.stream=null;B.busy=false}
const camErr=e=>({NotAllowedError:'Izin kamera ditolak. Aktifkan izin kamera lewat ikon gembok di address bar, lalu coba lagi.',SecurityError:'Izin kamera ditolak oleh browser.',NotSupportedError:'Browser atau perangkat ini tidak bisa membuka kamera (izin belum diberikan atau tidak didukung). Periksa izin kamera di pengaturan browser.',NotFoundError:'Kamera tidak ditemukan di perangkat ini.',OverconstrainedError:'Kamera yang diminta tidak tersedia.',NotReadableError:'Kamera sedang dipakai aplikasi lain atau tidak bisa dibuka. Tutup aplikasi lain lalu coba lagi.',Insecure:'Kamera hanya bisa dipakai lewat HTTPS atau localhost. Buka situs ini dengan alamat yang aman.'}[e.name]||'Kamera gagal dibuka: '+(e.message||e.name));
async function openCam(){stopCam();if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw{name:'Insecure'};
 B.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:B.facing},width:{ideal:1280},height:{ideal:960}}});
 const st=B.stream.getVideoTracks()[0].getSettings();B.mirror=st.facingMode?st.facingMode==='user':B.facing==='user';
 B.cams=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='videoinput').length}
function setTpl(slug){const t=tplById(slug);B.tpl=t.slug;B.cfg={...t.config};try{localStorage.setItem('sb_tpl',t.slug)}catch{}}
const stage=()=>$('#stage');
function boothSetup(msg=''){stopCam();B.photos=[];B.idx=null;
 stage().innerHTML=`<h2 style="font-size:30px">1. Pilih layout</h2><div class="opts" role="group" aria-label="Layout">${Object.entries(LAY).map(([k,v])=>`<button class="opt" data-l="${k}" aria-pressed="${k===B.layout}"><b>${v.label}</b><span class="mu">${v.d}</span></button>`).join('')}</div>
 <p class="note" style="margin-top:18px">Kamera baru diminta izinnya setelah kamu menekan tombol di bawah. Foto diproses di perangkatmu dan <b>tidak diunggah</b> ke mana pun.</p>
 <div class="err" id="ce" role="alert">${esc(msg)}</div><button class="btn pink" id="go">MULAI KAMERA</button>`;
 stage().querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{B.layout=b.dataset.l;boothSetup()});
 $('#go').onclick=async e=>{e.target.disabled=true;try{await openCam();boothCam()}catch(x){e.target.disabled=false;$('#ce').textContent=camErr(x)}}}
function thumbs(){const n=LAY[B.layout].n;return`<div class="thumbs" id="thumbs">${Array.from({length:n},(_,i)=>B.photos[i]?`<button class="th f ${B.idx===i?'cur':''}" data-r="${i}" aria-label="Ulangi foto ${i+1}"></button>`:`<div class="th ${B.idx===null&&B.photos.filter(Boolean).length===i?'cur':''}">${i+1}</div>`).join('')}</div>`}
function fillThumbs(){$('#thumbs')?.querySelectorAll('[data-r]').forEach(b=>{const c=document.createElement('canvas');c.width=152;c.height=114;c.getContext('2d').drawImage(B.photos[+b.dataset.r],0,0,152,114);b.appendChild(c);b.onclick=()=>{if(B.busy)return;B.idx=+b.dataset.r;redrawCam()}})}
function redrawCam(){const t=$('#thumbs');if(t){t.outerHTML=thumbs();fillThumbs()};$('#hint').textContent=B.idx!==null?`Mengulang foto ${B.idx+1}`:`Foto berikutnya: ${B.photos.filter(Boolean).length+1} dari ${LAY[B.layout].n}`}
function boothCam(){const n=LAY[B.layout].n;
 stage().innerHTML=`<div class="vwrap"><video id="v" playsinline muted autoplay class="${B.mirror?'mir':''}"></video><div class="count" id="cd" aria-hidden="true"></div><div class="flash" id="fl"></div></div>
 <p id="hint" class="mu" aria-live="polite" style="margin:10px 0 0"></p>${thumbs()}
 <div class="ctl"><button class="shutter" id="sh" aria-label="Ambil foto (hitung mundur 3 detik)"></button><button class="btn ghost sm" id="sw">Ganti kamera</button><button class="btn ghost sm" id="rs">Ulangi sesi</button></div><div class="err" id="ce" role="alert"></div><div class="sr" id="live" aria-live="assertive" style="position:absolute;left:-999px"></div>`;
 const v=$('#v');v.srcObject=B.stream;v.play().catch(()=>{});fillThumbs();redrawCam();
 $('#sh').onclick=shoot;$('#rs').onclick=()=>boothSetup();
 $('#sw').onclick=async()=>{const old=B.facing;B.facing=old==='user'?'environment':'user';try{await openCam();boothCam()}catch(x){B.facing=old;try{await openCam();boothCam()}catch{};$('#ce').textContent='Tidak bisa ganti kamera: '+camErr(x)}}}
async function shoot(){if(B.busy)return;B.busy=true;$('#sh').disabled=true;const cd=$('#cd'),live=$('#live');
 for(let k=3;k>0;k--){cd.innerHTML=`<b>${k}</b>`;live.textContent=String(k);await sleep(1000);if(!$('#v'))return}
 cd.innerHTML='';const v=$('#v'),vw=v.videoWidth,vh=v.videoHeight;if(!vw){B.busy=false;$('#sh').disabled=false;$('#ce').textContent='Kamera belum siap, coba lagi.';return}
 let sw=vw,sh=vw*3/4;if(sh>vh){sh=vh;sw=vh*4/3}const c=document.createElement('canvas');c.width=1024;c.height=768;const x=c.getContext('2d');
 if(B.mirror){x.translate(1024,0);x.scale(-1,1)}x.drawImage(v,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,1024,768);
 $('#fl').classList.remove('go');void $('#fl').offsetWidth;$('#fl').classList.add('go');
 const n=LAY[B.layout].n,i=B.idx!==null?B.idx:B.photos.filter(Boolean).length;B.photos[i]=c;B.idx=null;B.busy=false;
 if(B.photos.filter(Boolean).length>=n&&B.photos.length>=n&&B.photos.every(Boolean)){stopCam();boothReview()}else{$('#sh').disabled=false;redrawCam()}}
function boothReview(){const opts=(a,sel)=>a.map(([v,l])=>`<option value="${v}" ${v===sel?'selected':''}>${l}</option>`).join('');
 stage().innerHTML=`<canvas id="pv" class="prev" aria-label="Pratinjau hasil photo strip"></canvas>
 <p class="mu" style="margin:12px 0 4px">Ulangi satu foto:</p><div class="ctl">${B.photos.map((_,i)=>`<button class="btn ghost sm" data-r="${i}">Foto ${i+1}</button>`).join('')}<button class="btn ghost sm" id="rs">Mulai ulang</button></div><div class="err" id="ce" role="alert"></div>`;
 $('#side').innerHTML=`<label>Template<select id="t">${opts(TPL.map(t=>[t.slug,t.name]),B.tpl)}</select></label>
 <div><b style="font-size:14px">Filter</b><div class="fchips" role="group" aria-label="Filter">${[['natural','Natural'],['vintage','Vintage'],['bw','Hitam putih'],['warm','Warm'],['soft','Soft']].map(([k,l])=>`<button class="chip" data-f="${k}" aria-pressed="${B.cfg.filter===k}">${l}</button>`).join('')}</div></div>
 <label>Bingkai<select id="b">${opts([['none','Tanpa bingkai'],['solid','Garis tunggal'],['double','Garis ganda'],['dashed','Putus-putus'],['film','Strip film'],['polaroid','Polaroid']],B.cfg.border)}</select></label>
 <label>Warna latar<span style="display:flex;gap:8px;align-items:center"><input type="color" id="bg" value="${B.cfg.bg}">${['#ffffff','#fbf3e8','#f6c8d3','#1a1614'].map(c=>`<button class="chip" data-c="${c}" style="background:${c};width:34px;height:34px;padding:0" aria-label="Latar ${c}"></button>`).join('')}</span></label>
 <label>Keterangan (maks. 30 karakter)<input id="cap" maxlength="30" value="${esc(B.caption)}" placeholder="mis. Sahabat 2026"></label>
 <label style="display:flex;gap:8px;align-items:center;flex-direction:row"><input type="checkbox" id="dt" ${B.date?'checked':''}> Tampilkan tanggal</label>
 <label>Format<select id="fm">${opts([['png','PNG (kualitas terbaik)'],['jpeg','JPEG (lebih kecil)']],B.fmt)}</select></label>
 <button class="btn pink" id="dl">UNDUH HASIL</button><p class="mu" style="font-size:13px;margin:0">Diproses di perangkatmu. Tidak ada foto yang diunggah.</p>`;
 const draw=async()=>{await fontsReady();const c=compose(B.photos,{layout:B.layout,cfg:B.cfg,caption:B.caption,date:B.date?today():'',scale:2}),p=$('#pv');if(!p)return;p.width=c.width;p.height=c.height;p.getContext('2d').drawImage(c,0,0);p.style.aspectRatio=c.width+'/'+c.height;p.dataset.ready='1'};
 draw();const $s=$('#side');
 $('#t').onchange=e=>{setTpl(e.target.value);boothReview()};
 $s.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{B.cfg.filter=b.dataset.f;$s.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
 $('#b').onchange=e=>{B.cfg.border=e.target.value;draw()};
 const setBg=c=>{B.cfg.bg=c;$('#bg').value=c;const dark=parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.6+parseInt(c.slice(5,7),16)*.1<110;B.cfg.text=dark?'#f6f0e6':'#1a1614';draw()};
 $('#bg').oninput=e=>setBg(e.target.value);$s.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>setBg(b.dataset.c));
 $('#cap').oninput=e=>{B.caption=e.target.value.slice(0,30);draw()};$('#dt').onchange=e=>{B.date=e.target.checked;draw()};$('#fm').onchange=e=>{B.fmt=e.target.value};
 $('#dl').onclick=async()=>{await draw();const p=$('#pv'),mime=B.fmt==='png'?'image/png':'image/jpeg';
  p.toBlob(bl=>{if(!bl){$('#ce').textContent='Gagal membuat gambar.';return}const u=URL.createObjectURL(bl),a=document.createElement('a');a.href=u;a.download=`snapbox-${Date.now()}.${B.fmt==='png'?'png':'jpg'}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)},mime,.92)};
 stage().querySelectorAll('[data-r]').forEach(b=>b.onclick=async()=>{B.idx=+b.dataset.r;try{await openCam();$('#side').innerHTML=sideIdle();boothCam()}catch(x){$('#ce').textContent=camErr(x)}});
 $('#rs').onclick=()=>{$('#side').innerHTML=sideIdle();boothSetup()}}
const sideIdle=()=>`<h3>Tips</h3><ul class="f"><li>Cari cahaya depan yang cukup.</li><li>Tekan tombol bulat, lalu bersiap saat hitung mundur 3 detik.</li><li>Ketuk foto kecil untuk mengulangnya.</li></ul>`;
async function booth(){if(!B.tpl&&TPL.length){let s;try{s=localStorage.getItem('sb_tpl')}catch{}setTpl(s||TPL[0].slug)}
 app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,60px)">Online Photobooth</h1><div class="booth"><div class="stage" id="stage"></div><aside class="panel" id="side">${sideIdle()}</aside></div></section>`;
 B.photos=[];B.idx=null;boothSetup()}

/* ================= HALAMAN ================= */
async function home(){app.innerHTML=`<section class="hero"><div class="wrap"><div><h1>YOUR MOMENTS, YOUR LITTLE MEMORIES.</h1><p>Capture spontaneous moments and turn them into beautiful photo strips.</p>
 <div class="row"><a class="btn pink" href="#/booth">START PHOTOBOOTH</a><a class="btn ghost" href="#/book">BOOK YOUR EVENT</a></div></div><div class="strips" id="st" aria-hidden="true"></div></div></section>
 <section class="wrap"><h2>Tiga langkah, satu strip</h2><div class="steps"><div><h3>Ambil foto</h3><p class="mu">Izinkan kamera, hitung mundur 3 detik, ambil 3 atau 4 pose.</p></div><div><h3>Atur gaya</h3><p class="mu">Pilih template, filter, warna latar, tanggal, dan keterangan.</p></div><div><h3>Unduh</h3><p class="mu">Simpan sebagai PNG atau JPEG. Semua terjadi di perangkatmu.</p></div></div></section>
 <section class="cream"><div class="wrap"><h2>Butuh photobooth untuk acara?</h2><p class="mu" style="max-width:55ch">Lihat paket untuk ulang tahun, pernikahan, wisuda, acara kantor, dan pesta pribadi.</p><div class="row"><a class="btn" href="#/services">LIHAT PAKET</a><a class="btn ghost" href="#/templates">JELAJAH TEMPLATE</a></div></div></section>`;
 await fontsReady();const pick=[['strip3',0],['strip4',4],['grid',8]];pick.forEach(([l,i])=>{const t=TPL[i%TPL.length];if(!t||!$('#st'))return;const c=previewOf(t,l,.5);$('#st').appendChild(c)})}
async function templates(m,qs){const cats=['Semua','Vintage','Minimalist','Cute','Retro','Film','Party'];let cat=cats.includes(qs.get('c'))?qs.get('c'):'Semua';let sel=B.tpl;
 app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,60px)">Template Gallery</h1><p class="mu">Pilih template. Pilihanmu langsung dipakai di Online Booth.</p><div class="chips" id="cc"></div><div class="grid" id="tg"></div></section>`;
 const draw=async()=>{await fontsReady();$('#cc').innerHTML=cats.map(c=>`<button class="chip" data-c="${c}" aria-pressed="${c===cat}">${c}</button>`).join('');
  $('#tg').innerHTML='';TPL.filter(t=>cat==='Semua'||t.category===cat).forEach(t=>{const el=document.createElement('article');el.className='card rv';el.innerHTML=`<span class="pill">${esc(t.category)}</span><h3>${esc(t.name)}</h3><p class="mu" style="margin:0">${esc(t.description)}</p><button class="btn ${t.slug===sel?'pink':'ghost'} sm" data-s="${esc(t.slug)}">${t.slug===sel?'DIPILIH':'PILIH TEMPLATE'}</button>`;
   el.prepend(previewOf(t,'strip3',.4));$('#tg').appendChild(el)});
  $('#cc').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{cat=b.dataset.c;draw()});
  $('#tg').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{setTpl(b.dataset.s);sel=b.dataset.s;location.hash='#/booth'})};draw()}
async function services(){const [pk,gl]=await Promise.all([api('/packages'),api('/gallery')]);
 app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,60px)">Event Photobooth Services</h1><p class="mu" style="max-width:60ch">Layanan photobooth profesional untuk acaramu: perangkat, operator, dan strip bertema. Paket dan harga di bawah adalah <b>contoh data</b> yang dapat diedit admin.</p></section>
 <section class="wrap"><h2>Paket</h2><div class="grid">${pk.map(p=>`<article class="card rv"><span class="pill">${esc(p.category)}</span><h3>${esc(p.name)}</h3><div class="price">${idr(p.price)}</div><p class="mu" style="margin:0">${esc(p.description)}</p><ul class="f">${p.features.map(f=>`<li>${esc(f)}</li>`).join('')}</ul><a class="btn sm" href="#/book?pkg=${esc(p.slug)}" style="margin-top:auto">PILIH PAKET</a></article>`).join('')}</div></section>
 <section class="cream"><div class="wrap"><h2>Galeri acara</h2><div class="grid">${gl.slice(0,3).map(tile).join('')}</div><p><a class="btn ghost sm" href="#/gallery">LIHAT SEMUA</a></p></div></section>`}
const tile=g=>`<div class="tile">${g.image?`<img src="${esc(g.image)}" alt="${esc(g.caption)}" loading="lazy">`:`<span>${esc(g.caption)}<small>Contoh tampilan, belum ada foto asli</small></span>`}</div>`;
async function gallery(){const gl=await api('/gallery');app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,60px)">Gallery</h1><p class="mu">Kotak bertanda “Contoh tampilan” adalah placeholder. Foto asli diunggah admin dari dashboard.</p>${gl.length?`<div class="grid">${gl.map(g=>`<figure style="margin:0">${tile(g)}<figcaption class="mu" style="font-size:14px">${esc(g.category)}</figcaption></figure>`).join('')}</div>`:state('Galeri kosong','Belum ada foto acara.')}</section>`}
function contact(){app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,60px)">Contact</h1><p class="note">Informasi kontak di bawah masih placeholder.</p><p>Email: halo@snapbox.example<br>WhatsApp: +62 000 0000 0000<br>Instagram: @snapbox.example<br>Alamat: placeholder</p><a class="btn pink" href="#/book">AJUKAN BOOKING</a> <a class="btn ghost" href="#/status">CEK STATUS BOOKING</a></section>`}
async function book(m,qs){const [pk,meta]=await Promise.all([api('/packages'),api('/meta')]);let key;try{key=sessionStorage.getItem('sb_key')||(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2));sessionStorage.setItem('sb_key',key)}catch{key='k'+Date.now()+Math.random().toString(16).slice(2)}
 const pre=pk.find(p=>p.slug===qs.get('pkg')),min=new Date(Date.now()+864e5).toISOString().slice(0,10);
 app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,60px)">Book Your Event</h1><p class="note">Ini mengirim <b>permintaan booking</b> ke server. Statusnya menunggu konfirmasi admin; belum ada email otomatis yang dikonfigurasi.</p>
 <form class="form" id="bf" novalidate style="margin-top:18px"><div class="two"><label>Nama<input name="name" autocomplete="name"></label><label>Email<input name="email" type="email" autocomplete="email"></label></div>
 <div class="two"><label>Telepon<input name="phone" type="tel" autocomplete="tel" placeholder="+62…"></label><label>Jenis acara<select name="event_type"><option value="">Pilih…</option>${meta.eventTypes.map(e=>`<option>${esc(e)}</option>`).join('')}</select></label></div>
 <div class="two"><label>Tanggal acara<input name="event_date" type="date" min="${min}"></label><label>Paket<select name="package_id"><option value="">Belum memilih</option>${pk.map(p=>`<option value="${p.id}" ${pre&&pre.id===p.id?'selected':''}>${esc(p.name)} (${idr(p.price)})</option>`).join('')}</select></label></div>
 <label>Lokasi acara<input name="location" autocomplete="street-address"></label><label>Catatan tambahan<textarea name="notes" maxlength="1000"></textarea></label>
 <div class="err" id="be" role="alert"></div><button class="btn pink" id="bb">KIRIM PERMINTAAN BOOKING</button></form></section>`;
 $('#bf').onsubmit=async e=>{e.preventDefault();const f=e.target,o=$('#be');o.textContent='';const v=n=>f[n].value.trim();
  const er=[];if(v('name').length<2)er.push('Nama minimal 2 karakter');if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email')))er.push('Format email tidak valid');
  if(!/^\+?[\d\s-]{8,20}$/.test(v('phone')))er.push('Nomor telepon tidak valid');if(!v('event_type'))er.push('Pilih jenis acara');
  if(!v('event_date'))er.push('Tanggal acara wajib diisi');else if(v('event_date')<min)er.push('Tanggal acara harus setelah hari ini');if(v('location').length<3)er.push('Lokasi acara wajib diisi');
  if(er.length){o.textContent=er.join('. ');return}
  $('#bb').disabled=true;$('#bb').textContent='MENGIRIM…';
  try{const r=await api('/bookings',{method:'POST',body:{key,name:v('name'),email:v('email'),phone:v('phone'),event_type:v('event_type'),event_date:v('event_date'),location:v('location'),package_id:v('package_id')||null,notes:v('notes')}});
   try{sessionStorage.removeItem('sb_key')}catch{}
   app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,56px)">Permintaan diterima server</h1><div class="note" style="max-width:560px"><p>Kode booking: <b style="font-size:22px" id="ref">${esc(r.ref)}</b></p><p>Status: <b>Menunggu konfirmasi</b>. Admin akan meninjau permintaanmu; ini belum berarti booking dikonfirmasi.</p><p>Simpan kode ini dan email yang kamu pakai untuk mengecek status.</p></div><p><a class="btn" href="#/status?ref=${esc(r.ref)}">CEK STATUS</a></p></section>`}
  catch(x){$('#bb').disabled=false;$('#bb').textContent='KIRIM PERMINTAAN BOOKING';o.textContent='Booking BELUM terkirim: '+x.message}}}
function status(m,qs){app.innerHTML=`<section class="wrap"><h1 style="font-size:clamp(34px,6vw,56px)">Status Booking</h1><form class="form" id="sf"><label>Kode booking<input name="ref" value="${esc(qs.get('ref')||'')}" placeholder="SB-XXXXXXXX"></label><label>Email<input name="email" type="email"></label><div class="err" id="se" role="alert"></div><button class="btn">CEK</button></form><div id="sr"></div></section>`;
 $('#sf').onsubmit=async e=>{e.preventDefault();$('#se').textContent='';try{const r=await api('/bookings/status',{method:'POST',body:{ref:e.target.ref.value,email:e.target.email.value}});
  $('#sr').innerHTML=`<div class="note" style="margin-top:18px"><b>${esc(r.ref)}</b> · ${esc(r.event_type)} · ${fdate(r.event_date)}<br>Status: <b>${{pending:'Menunggu konfirmasi',confirmed:'Dikonfirmasi',completed:'Selesai',cancelled:'Dibatalkan'}[r.status]}</b></div>`}catch(x){$('#sr').innerHTML='';$('#se').textContent=x.message}}}

/* ---- admin ---- */
async function adminV(m,qs){if(!me){app.innerHTML=`<section class="wrap"><h1 style="font-size:44px">Admin</h1><form class="form" id="lf"><label>Email<input name="email" type="email" autocomplete="username"></label><label>Password<input name="password" type="password" autocomplete="current-password"></label><div class="err" id="le" role="alert"></div><button class="btn">MASUK</button></form></section>`;
  $('#lf').onsubmit=async e=>{e.preventDefault();try{me=await api('/auth/login',{method:'POST',body:{email:e.target.email.value,password:e.target.password.value}});route()}catch(x){$('#le').textContent=x.message}};return}
 const tab=qs.get('t')||'overview',tabs=[['overview','Ringkasan'],['bookings','Booking'],['packages','Paket'],['templates','Template'],['gallery','Galeri']],eid=+qs.get('e')||0;let body='';
 const sel=(n,a,v)=>`<select name="${n}">${a.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select>`;
 if(tab==='overview'){const s=await api('/admin/stats');body=`<div class="grid">${[['Total booking',s.total],['Menunggu',s.pending],['Dikonfirmasi',s.confirmed],['Selesai',s.completed],['Dibatalkan',s.cancelled],['Paket',s.packages],['Template',s.templates]].map(([k,v])=>`<div class="card"><span class="mu">${k}</span><h2 style="margin:0">${v}</h2></div>`).join('')}</div>`}
 if(tab==='bookings'){const bs=await api('/admin/bookings');body=bs.length?`<div class="scroll"><table class="tbl"><tr><th>Kode</th><th>Pelanggan</th><th>Acara</th><th>Paket</th><th>Status</th></tr>${bs.map(b=>`<tr><td>${esc(b.ref)}</td><td>${esc(b.name)}<br><span class="mu">${esc(b.email)} · ${esc(b.phone)}</span></td><td>${esc(b.event_type)}<br>${fdate(b.event_date)}<br><span class="mu">${esc(b.location)}</span>${b.notes?`<br><i>${esc(b.notes)}</i>`:''}</td><td>${esc(b.package||'-')}</td><td><select data-bs="${b.id}" aria-label="Status ${esc(b.ref)}">${['pending','confirmed','completed','cancelled'].map(s=>`<option ${s===b.status?'selected':''}>${s}</option>`).join('')}</select></td></tr>`).join('')}</table></div>`:state('Belum ada booking','Permintaan booking akan muncul di sini.')}
 if(tab==='packages'){const ps=await api('/admin/packages'),f=qs.get('new')?{features:[]}:ps.find(p=>p.id===eid);body=`<div class="scroll"><table class="tbl"><tr><th>Paket</th><th>Harga</th><th>Aktif</th><th></th></tr>${ps.map(p=>`<tr><td>${esc(p.name)}<br><span class="mu">${esc(p.category)}</span></td><td>${idr(p.price)}</td><td>${p.active?'Ya':'Tidak'}</td><td><a class="btn sm ghost" href="#/admin?t=packages&e=${p.id}">Edit</a> <button class="btn sm danger" data-del="packages" data-id="${p.id}">Hapus</button></td></tr>`).join('')}</table></div><p><a class="btn sm" href="#/admin?t=packages&new=1">+ Paket baru</a></p>
  ${f?`<form class="form" id="pf"><h2>${f.id?'Edit':'Tambah'} paket</h2><label>Nama<input name="name" value="${esc(f.name)}"></label><label>Kategori ${sel('category',['Birthday','Wedding','Graduation','Corporate Event','Private Party'],f.category)}</label><label>Harga (IDR)<input name="price" type="number" min="0" value="${f.price??''}"></label><label>Deskripsi<textarea name="description">${esc(f.description)}</textarea></label><label>Fitur (satu per baris)<textarea name="features">${esc((f.features||[]).join('\n'))}</textarea></label><label style="flex-direction:row;display:flex;gap:8px"><input type="checkbox" name="active" ${f.active!==0?'checked':''}> Aktif</label><div class="err" id="fe" role="alert"></div><button class="btn">SIMPAN</button></form>`:''}`}
 if(tab==='templates'){const ts=await api('/admin/templates'),f=qs.get('new')?{config:{bg:'#ffffff',frame:'#1a1614',text:'#1a1614',border:'solid',deco:'none',font:'sans',filter:'natural'}}:ts.find(p=>p.id===eid),c=f?.config||{};
  body=`<div class="scroll"><table class="tbl"><tr><th>Template</th><th>Kategori</th><th>Aktif</th><th></th></tr>${ts.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td>${p.active?'Ya':'Tidak'}</td><td><a class="btn sm ghost" href="#/admin?t=templates&e=${p.id}">Edit</a> <button class="btn sm danger" data-del="templates" data-id="${p.id}">Hapus</button></td></tr>`).join('')}</table></div><p><a class="btn sm" href="#/admin?t=templates&new=1">+ Template baru</a></p>
  ${f?`<form class="form" id="tf"><h2>${f.id?'Edit':'Tambah'} template</h2><label>Nama<input name="name" value="${esc(f.name)}"></label><label>Kategori ${sel('category',['Vintage','Minimalist','Cute','Retro','Film','Party'],f.category)}</label><label>Deskripsi<input name="description" value="${esc(f.description)}"></label>
  <div class="two"><label>Latar<input type="color" name="bg" value="${c.bg}"></label><label>Warna bingkai<input type="color" name="frame" value="${c.frame}"></label><label>Warna teks<input type="color" name="text" value="${c.text}"></label><label>Bingkai ${sel('border',['solid','double','dashed','film','polaroid','none'],c.border)}</label><label>Dekorasi ${sel('deco',['none','dots','stars','hearts','confetti'],c.deco)}</label><label>Font ${sel('font',['serif','sans','hand','mono'],c.font)}</label><label>Filter ${sel('filter',['natural','vintage','bw','warm','soft'],c.filter)}</label></div>
  <label style="flex-direction:row;display:flex;gap:8px"><input type="checkbox" name="active" ${f.active!==0?'checked':''}> Aktif</label><div class="err" id="fe" role="alert"></div><button class="btn">SIMPAN</button></form>`:''}`}
 if(tab==='gallery'){const gl=await api('/gallery');body=`<div class="grid">${gl.map(g=>`<div>${tile(g)}<p style="margin:6px 0">${esc(g.caption)} <button class="btn sm danger" data-del="gallery" data-id="${g.id}">Hapus</button></p></div>`).join('')}</div>
  <form class="form" id="gf" style="margin-top:24px"><h2>Tambah foto galeri</h2><label>Keterangan<input name="caption"></label><label>Kategori ${sel('category',['Birthday','Wedding','Graduation','Corporate Event','Private Party'],'Birthday')}</label><label>Gambar (PNG/JPG/WebP, maks. 2 MB)<input name="img" type="file" accept="image/png,image/jpeg,image/webp"></label><div class="err" id="fe" role="alert"></div><button class="btn">TAMBAH</button></form>`}
 app.innerHTML=`<section class="wrap"><h1 style="font-size:44px">Admin</h1><div class="tabs">${tabs.map(([k,l])=>`<a class="btn sm ${k===tab?'':'ghost'}" href="#/admin?t=${k}">${l}</a>`).join('')}<button class="btn sm ghost" id="lo">Keluar</button></div>${body}</section>`;
 $('#lo').onclick=async()=>{await api('/auth/logout',{method:'POST'});me=null;route()};
 app.querySelectorAll('[data-bs]').forEach(s=>s.onchange=async()=>{try{await api('/admin/bookings/'+s.dataset.bs,{method:'PATCH',body:{status:s.value}})}catch(x){alert(x.message);route()}});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{if(!confirm('Hapus item ini?'))return;try{await api(`/admin/${b.dataset.del}/${b.dataset.id}`,{method:'DELETE'});route()}catch(x){alert(x.message)}});
 const go=(id,fn)=>{const f=$(id);if(f)f.onsubmit=async e=>{e.preventDefault();$('#fe').textContent='';try{await fn(e.target);location.hash='#/admin?t='+tab}catch(x){$('#fe').textContent=x.message}}};
 go('#pf',f=>api(eid?'/admin/packages/'+eid:'/admin/packages',{method:eid?'PUT':'POST',body:{name:f.name.value,category:f.category.value,price:f.price.value===''?NaN:+f.price.value,description:f.description.value,features:f.features.value.split('\n'),active:f.active.checked}}));
 go('#tf',f=>api(eid?'/admin/templates/'+eid:'/admin/templates',{method:eid?'PUT':'POST',body:{name:f.name.value,category:f.category.value,description:f.description.value,active:f.active.checked,config:Object.fromEntries(['bg','frame','text','border','deco','font','filter'].map(k=>[k,f[k].value]))}}));
 go('#gf',async f=>{let image=null;const file=f.img.files[0];if(file){const data=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)});image=(await api('/admin/upload',{method:'POST',body:{data}})).url}
  await api('/admin/gallery',{method:'POST',body:{caption:f.caption.value,category:f.category.value,image}})})}

/* ================= router ================= */
const routes=[[/^\/$/,home],[/^\/booth$/,booth],[/^\/templates$/,templates],[/^\/services$/,services],[/^\/gallery$/,gallery],[/^\/contact$/,contact],[/^\/book$/,book],[/^\/status$/,status],[/^\/admin$/,adminV]];
function setMenu(o){$('#menu').classList.toggle('open',o);$('#burger').setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':''}
async function route(){stopCam();const h=location.hash.slice(1)||'/',[path,query]=h.split('?'),qs=new URLSearchParams(query||'');setMenu(false);
 document.querySelectorAll('.menu a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+path));
 for(const[re,fn]of routes){const m=re.exec(path);if(m){app.innerHTML='<section class="wrap"><div class="skel"></div></section>';
  try{await fn(m,qs)}catch(e){app.innerHTML=`<section class="wrap">${state('Gagal memuat',esc(e.message),'<button class="btn" id="rt">Coba lagi</button>')}</section>`;$('#rt').onclick=route}scrollTo(0,0);return}}
 app.innerHTML=`<section class="wrap">${state('404','Halaman tidak ada.','<a class="btn" href="#/">Beranda</a>')}</section>`}
$('#burger').onclick=()=>setMenu($('#burger').getAttribute('aria-expanded')!=='true');
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});addEventListener('pagehide',stopCam);addEventListener('hashchange',route);
(async()=>{try{TPL=await api('/templates');me=await api('/me')}catch{}route()})();
