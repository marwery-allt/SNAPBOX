import express from 'express';
import {DatabaseSync} from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const R=path.dirname(fileURLToPath(import.meta.url)),env=process.env,PROD=env.NODE_ENV==='production';
for(const d of['data','uploads'])fs.mkdirSync(path.join(R,d),{recursive:true});
const db=new DatabaseSync(env.DB_PATH||path.join(R,'data/snapbox.db'));
db.exec(fs.readFileSync(path.join(R,'schema.sql'),'utf8'));
const q=(s,...p)=>db.prepare(s).all(...p),one=(s,...p)=>db.prepare(s).get(...p),run=(s,...p)=>db.prepare(s).run(...p);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const hashPw=pw=>{const s=crypto.randomBytes(16).toString('hex');return s+':'+crypto.scryptSync(pw,s,64).toString('hex')};
const checkPw=(pw,h)=>{const[s,k]=h.split(':');return crypto.timingSafeEqual(crypto.scryptSync(pw,s,64),Buffer.from(k,'hex'))};
const slugify=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'item';
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* ---- seed (hanya saat kosong). Semua data adalah CONTOH yang bisa diedit admin. ---- */
if(!one('SELECT id FROM packages')){
 [['Birthday','Birthday Basic',1500000,'Photobooth 2 jam untuk pesta ulang tahun.',['2 jam sesi','Cetak strip tanpa batas','Properti seru']],
  ['Birthday','Birthday Plus',2200000,'3 jam dengan backdrop tema pilihan.',['3 jam sesi','Backdrop tema','Album digital']],
  ['Wedding','Wedding Classic',3500000,'Photobooth elegan untuk resepsi.',['4 jam sesi','Template strip custom','Album digital','Petugas on-site']],
  ['Graduation','Graduation Day',1800000,'Rayakan kelulusan bersama teman.',['2 jam sesi','Properti toga','Strip bertema']],
  ['Corporate Event','Corporate Branded',4200000,'Booth dengan branding perusahaan.',['4 jam sesi','Logo di strip','Laporan sesi']],
  ['Private Party','Private Party Mini',1200000,'Paket ringkas untuk acara kecil.',['1,5 jam sesi','Cetak strip','Properti dasar']]]
  .forEach(([c,n,p,d,f])=>run('INSERT INTO packages(slug,category,name,price,description,features) VALUES(?,?,?,?,?,?)',slugify(n),c,n,p,d,JSON.stringify(f)));
 const T=(n,c,d,cfg)=>run('INSERT INTO templates(slug,name,category,description,config) VALUES(?,?,?,?,?)',slugify(n),n,c,d,JSON.stringify(cfg));
 T('Sepia Classic','Vintage','Nuansa krem hangat ala album lama.',{bg:'#f3e6cf',frame:'#8a6a3d',text:'#3b2a14',border:'double',deco:'none',font:'serif',filter:'vintage'});
 T('Old Postcard','Vintage','Bingkai tipis dengan titik-titik kartu pos.',{bg:'#efdcc0',frame:'#a0522d',text:'#4a2c17',border:'dashed',deco:'dots',font:'serif',filter:'vintage'});
 T('Clean White','Minimalist','Putih bersih, garis tipis, fokus ke foto.',{bg:'#ffffff',frame:'#1a1614',text:'#1a1614',border:'solid',deco:'none',font:'sans',filter:'natural'});
 T('Soft Cream','Minimalist','Krem lembut dengan hitam putih elegan.',{bg:'#fbf3e8',frame:'#1a1614',text:'#1a1614',border:'none',deco:'none',font:'sans',filter:'bw'});
 T('Pinky Pop','Cute','Pink manis dengan bintang kecil.',{bg:'#f9d3de',frame:'#e8879f',text:'#7a2840',border:'solid',deco:'stars',font:'hand',filter:'soft'});
 T('Sweet Heart','Cute','Hati-hati mungil di sekeliling strip.',{bg:'#fde6ec',frame:'#e8879f',text:'#8a3a55',border:'polaroid',deco:'hearts',font:'hand',filter:'soft'});
 T('Retro Diner','Retro','Warna hangat gaya diner 70-an.',{bg:'#f7d9a8',frame:'#c4472b',text:'#5a1f10',border:'double',deco:'dots',font:'serif',filter:'warm'});
 T('Polaroid 80s','Retro','Kartu polaroid dengan bayangan lembut.',{bg:'#f4ecdf',frame:'#2d6a6a',text:'#1f3d3d',border:'polaroid',deco:'none',font:'mono',filter:'warm'});
 T('Film Noir','Film','Strip film hitam dengan lubang sprocket.',{bg:'#161412',frame:'#f5efe6',text:'#f5efe6',border:'film',deco:'none',font:'mono',filter:'bw'});
 T('Kodak Warm','Film','Film hangat dengan tepi gelap.',{bg:'#2a1f17',frame:'#f0c27b',text:'#f5e6cf',border:'film',deco:'none',font:'mono',filter:'warm'});
 T('Confetti Night','Party','Konfeti warna-warni untuk pesta.',{bg:'#fff4f7',frame:'#e8879f',text:'#1a1614',border:'solid',deco:'confetti',font:'hand',filter:'natural'});
 T('Gold Gala','Party','Hitam dan emas untuk malam spesial.',{bg:'#1a1614',frame:'#e3c27a',text:'#f6e7c1',border:'double',deco:'stars',font:'serif',filter:'natural'});
 [['Contoh: Meja properti','Birthday'],['Contoh: Backdrop bunga','Wedding'],['Contoh: Foto toga','Graduation'],['Contoh: Booth branding','Corporate Event'],['Contoh: Sesi teman','Private Party'],['Contoh: Strip hasil cetak','Birthday']]
  .forEach(([c,k])=>run('INSERT INTO gallery(caption,category,image,created_at) VALUES(?,?,?,?)',c,k,null,Date.now()));
 const pw=env.ADMIN_PASSWORD||crypto.randomBytes(9).toString('base64url'),em=(env.ADMIN_EMAIL||'admin@snapbox.test').toLowerCase();
 run('INSERT INTO users(email,name,pass_hash,created_at) VALUES(?,?,?,?)',em,'Admin',hashPw(pw),Date.now());
 if(!env.ADMIN_PASSWORD)console.log(`[SNAPBOX] Admin dibuat: ${em} / ${pw} (dicetak sekali)`);
}

/* ---- app ---- */
const app=express();app.disable('x-powered-by');
app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin',
 'Permissions-Policy':'camera=(self), microphone=(), geolocation=()',
 'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'"});next()});
app.use(express.json({limit:'3mb'}));
app.use((req,res,next)=>{req.user=null;const m=/(?:^|; )sid=([a-f0-9]{64})/.exec(req.headers.cookie||'');
 if(m){req.sid=sha(m[1]);req.user=one('SELECT u.id,u.email,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?',req.sid,Date.now())||null}next()});
app.use('/api',(req,res,next)=>{if(req.method!=='GET'&&req.get('x-requested-with')!=='snapbox')return res.status(403).json({error:'Permintaan ditolak'});next()});
const hits=new Map();
const limit=(n,ms)=>(req,res,next)=>{const k=req.ip+req.path,now=Date.now(),h=(hits.get(k)||[]).filter(t=>now-t<ms);if(h.length>=n)return res.status(429).json({error:'Terlalu banyak percobaan, coba lagi nanti'});h.push(now);hits.set(k,h);next()};
const admin=(req,res,next)=>req.user?next():res.status(401).json({error:'Silakan masuk sebagai admin'});
const bad=(res,m)=>res.status(400).json({error:m});
const str=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max?v.trim():null;
const COL=/^#[0-9a-fA-F]{6}$/,BORDERS=['solid','double','dashed','film','polaroid','none'],DECOS=['none','dots','stars','hearts','confetti'],FONTS=['serif','sans','hand','mono'],FILTERS=['natural','vintage','bw','warm','soft'];
const TCATS=['Vintage','Minimalist','Cute','Retro','Film','Party'],ECATS=['Birthday','Wedding','Graduation','Corporate Event','Private Party'];
const pj=r=>r?{...r,features:r.features?JSON.parse(r.features):undefined,config:r.config?JSON.parse(r.config):undefined}:r;

/* publik */
app.get('/api/packages',(_q,res)=>res.json(q('SELECT * FROM packages WHERE active=1 ORDER BY id').map(pj)));
app.get('/api/templates',(_q,res)=>res.json(q('SELECT * FROM templates WHERE active=1 ORDER BY id').map(pj)));
app.get('/api/gallery',(_q,res)=>res.json(q('SELECT id,caption,category,image FROM gallery ORDER BY id DESC')));
app.get('/api/meta',(_q,res)=>res.json({eventTypes:ECATS,templateCategories:TCATS}));
const today=()=>new Date().toISOString().slice(0,10);
app.post('/api/bookings',limit(6,6e4),(req,res)=>{const b=req.body||{};
 const name=str(b.name,2,80),email=str(b.email,5,120),phone=str(b.phone,8,20),loc=str(b.location,3,200),key=str(b.key,16,64),notes=typeof b.notes==='string'?b.notes.trim().slice(0,1000):'';
 if(!key||!/^[\w-]+$/.test(key))return bad(res,'Permintaan tidak valid, muat ulang halaman');
 const prior=one('SELECT ref,status FROM bookings WHERE idem_key=?',key);if(prior)return res.json({...prior,duplicate:true});
 if(!name)return bad(res,'Nama minimal 2 karakter');if(!email||!EMAIL.test(email))return bad(res,'Format email tidak valid');
 if(!phone||!/^\+?[\d\s-]{8,20}$/.test(phone)||phone.replace(/\D/g,'').length<8)return bad(res,'Nomor telepon tidak valid');
 if(!ECATS.includes(b.event_type))return bad(res,'Pilih jenis acara');
 if(typeof b.event_date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(b.event_date)||isNaN(Date.parse(b.event_date)))return bad(res,'Tanggal acara tidak valid');
 const max=new Date();max.setFullYear(max.getFullYear()+2);
 if(b.event_date<=today())return bad(res,'Tanggal acara harus setelah hari ini');if(b.event_date>max.toISOString().slice(0,10))return bad(res,'Tanggal terlalu jauh (maks. 2 tahun)');
 if(!loc)return bad(res,'Lokasi acara wajib diisi');
 const pkg=b.package_id?one('SELECT id FROM packages WHERE id=? AND active=1',+b.package_id):null;if(b.package_id&&!pkg)return bad(res,'Paket tidak tersedia');
 const ref='SB-'+crypto.randomBytes(4).toString('hex').toUpperCase();
 run('INSERT INTO bookings(ref,idem_key,name,email,phone,event_type,event_date,location,package_id,notes,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)',ref,key,name,email.toLowerCase(),phone,b.event_type,b.event_date,loc,pkg?pkg.id:null,notes,Date.now());
 res.json({ref,status:'pending'})});
app.post('/api/bookings/status',limit(10,6e4),(req,res)=>{const r=one('SELECT ref,status,event_type,event_date FROM bookings WHERE ref=? AND email=?',String(req.body.ref||'').trim().toUpperCase(),String(req.body.email||'').trim().toLowerCase());
 r?res.json(r):res.status(404).json({error:'Booking tidak ditemukan. Periksa kode dan email.'})});

/* auth admin */
app.post('/api/auth/login',limit(8,6e4),(req,res)=>{const u=typeof req.body.email==='string'?one('SELECT * FROM users WHERE email=?',req.body.email.trim().toLowerCase()):null;
 if(!u||typeof req.body.password!=='string'||!checkPw(req.body.password,u.pass_hash))return res.status(401).json({error:'Email atau password salah'});
 const t=crypto.randomBytes(32).toString('hex');run('INSERT INTO sessions VALUES(?,?,?)',sha(t),u.id,Date.now()+864e5);
 res.append('Set-Cookie',`sid=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=86400${PROD?'; Secure':''}`);res.json({email:u.email,name:u.name})});
app.post('/api/auth/logout',(req,res)=>{if(req.sid)run('DELETE FROM sessions WHERE token=?',req.sid);res.append('Set-Cookie','sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');res.json({ok:true})});
app.get('/api/me',(req,res)=>res.json(req.user));

/* admin */
const A='/api/admin';
app.get(`${A}/stats`,admin,(_q,res)=>res.json({total:one('SELECT COUNT(*) n FROM bookings').n,...Object.fromEntries(['pending','confirmed','completed','cancelled'].map(s=>[s,one('SELECT COUNT(*) n FROM bookings WHERE status=?',s).n])),packages:one('SELECT COUNT(*) n FROM packages').n,templates:one('SELECT COUNT(*) n FROM templates').n}));
app.get(`${A}/bookings`,admin,(_q,res)=>res.json(q('SELECT b.*,p.name package FROM bookings b LEFT JOIN packages p ON p.id=b.package_id ORDER BY b.id DESC')));
app.patch(`${A}/bookings/:id`,admin,(req,res)=>{if(!['pending','confirmed','completed','cancelled'].includes(req.body.status))return bad(res,'Status tidak valid');
 run('UPDATE bookings SET status=? WHERE id=?',req.body.status,+req.params.id).changes?res.json({ok:true}):res.status(404).json({error:'Booking tidak ditemukan'})});
app.get(`${A}/packages`,admin,(_q,res)=>res.json(q('SELECT * FROM packages ORDER BY id').map(pj)));
function pkgIn(b){const n=str(b.name,2,80),d=str(b.description,3,300),price=Number(b.price);if(!n||!d)return'Nama dan deskripsi wajib diisi';if(!ECATS.includes(b.category))return'Kategori tidak valid';
 if(!Number.isInteger(price)||price<0||price>1e9)return'Harga harus bilangan bulat >= 0';return{n,d,price,c:b.category,f:(Array.isArray(b.features)?b.features:[]).map(x=>String(x).trim().slice(0,80)).filter(Boolean).slice(0,10),a:b.active?1:0}}
app.post(`${A}/packages`,admin,(req,res)=>{const i=pkgIn(req.body);if(typeof i==='string')return bad(res,i);let s=slugify(i.n);if(one('SELECT 1 x FROM packages WHERE slug=?',s))s+='-'+crypto.randomBytes(2).toString('hex');
 res.json({id:run('INSERT INTO packages(slug,category,name,price,description,features,active) VALUES(?,?,?,?,?,?,?)',s,i.c,i.n,i.price,i.d,JSON.stringify(i.f),i.a).lastInsertRowid})});
app.put(`${A}/packages/:id`,admin,(req,res)=>{const i=pkgIn(req.body);if(typeof i==='string')return bad(res,i);
 run('UPDATE packages SET category=?,name=?,price=?,description=?,features=?,active=? WHERE id=?',i.c,i.n,i.price,i.d,JSON.stringify(i.f),i.a,+req.params.id).changes?res.json({ok:true}):res.status(404).json({error:'Paket tidak ditemukan'})});
app.delete(`${A}/packages/:id`,admin,(req,res)=>{run('DELETE FROM packages WHERE id=?',+req.params.id);res.json({ok:true})});
app.get(`${A}/templates`,admin,(_q,res)=>res.json(q('SELECT * FROM templates ORDER BY id').map(pj)));
function tplIn(b){const n=str(b.name,2,50),d=str(b.description,3,200),c=b.config||{};if(!n||!d)return'Nama dan deskripsi wajib diisi';if(!TCATS.includes(b.category))return'Kategori tidak valid';
 if(![c.bg,c.frame,c.text].every(x=>COL.test(String(x))))return'Warna harus format #rrggbb';
 if(!BORDERS.includes(c.border)||!DECOS.includes(c.deco)||!FONTS.includes(c.font)||!FILTERS.includes(c.filter))return'Pilihan bingkai/dekorasi/font/filter tidak valid';
 return{n,d,c:b.category,cfg:{bg:c.bg,frame:c.frame,text:c.text,border:c.border,deco:c.deco,font:c.font,filter:c.filter},a:b.active?1:0}}
app.post(`${A}/templates`,admin,(req,res)=>{const i=tplIn(req.body);if(typeof i==='string')return bad(res,i);let s=slugify(i.n);if(one('SELECT 1 x FROM templates WHERE slug=?',s))s+='-'+crypto.randomBytes(2).toString('hex');
 res.json({id:run('INSERT INTO templates(slug,name,category,description,config,active) VALUES(?,?,?,?,?,?)',s,i.n,i.c,i.d,JSON.stringify(i.cfg),i.a).lastInsertRowid})});
app.put(`${A}/templates/:id`,admin,(req,res)=>{const i=tplIn(req.body);if(typeof i==='string')return bad(res,i);
 run('UPDATE templates SET name=?,category=?,description=?,config=?,active=? WHERE id=?',i.n,i.c,i.d,JSON.stringify(i.cfg),i.a,+req.params.id).changes?res.json({ok:true}):res.status(404).json({error:'Template tidak ditemukan'})});
app.delete(`${A}/templates/:id`,admin,(req,res)=>{if(one('SELECT COUNT(*) n FROM templates WHERE active=1').n<=1&&one('SELECT active FROM templates WHERE id=?',+req.params.id)?.active)return bad(res,'Minimal harus ada satu template aktif');run('DELETE FROM templates WHERE id=?',+req.params.id);res.json({ok:true})});
app.post(`${A}/upload`,admin,(req,res)=>{const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.data||''));if(!m)return bad(res,'Hanya PNG, JPG, atau WebP');
 const b=Buffer.from(m[2],'base64');if(b.length>2e6)return bad(res,'Maksimal 2 MB');const h=b.subarray(0,12);
 const ext=h.subarray(0,4).equals(Buffer.from([0x89,0x50,0x4e,0x47]))?'png':h.subarray(0,3).equals(Buffer.from([0xff,0xd8,0xff]))?'jpg':h.subarray(0,4).toString()==='RIFF'&&h.subarray(8,12).toString()==='WEBP'?'webp':null;
 if(!ext)return bad(res,'Isi berkas bukan gambar yang valid');const n=crypto.randomBytes(12).toString('hex')+'.'+ext;fs.writeFileSync(path.join(R,'uploads',n),b);res.json({url:'/uploads/'+n})});
app.post(`${A}/gallery`,admin,(req,res)=>{const c=str(req.body.caption,2,100);if(!c)return bad(res,'Keterangan minimal 2 karakter');if(!ECATS.includes(req.body.category))return bad(res,'Kategori tidak valid');
 const img=req.body.image?String(req.body.image):null;if(img&&!/^\/uploads\/[a-f0-9]{24}\.(png|jpg|webp)$/.test(img))return bad(res,'URL gambar tidak valid');
 res.json({id:run('INSERT INTO gallery(caption,category,image,created_at) VALUES(?,?,?,?)',c,req.body.category,img,Date.now()).lastInsertRowid})});
app.delete(`${A}/gallery/:id`,admin,(req,res)=>{run('DELETE FROM gallery WHERE id=?',+req.params.id);res.json({ok:true})});

app.use('/uploads',express.static(path.join(R,'uploads'),{index:false,dotfiles:'deny'}));
app.use(express.static(path.join(R,'public')));
app.use('/api',(_q,res)=>res.status(404).json({error:'Tidak ditemukan'}));
app.use((e,_q,res,_n)=>{console.error(e);res.status(500).json({error:'Terjadi kesalahan server'})});
app.listen(env.PORT||3000,()=>console.log(`SNAPBOX berjalan di http://localhost:${env.PORT||3000}`));
