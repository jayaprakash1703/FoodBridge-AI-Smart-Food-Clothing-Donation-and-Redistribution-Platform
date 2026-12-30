import React,{useEffect,useMemo,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {motion} from 'framer-motion';
import {MapContainer,TileLayer,Marker,Popup} from 'react-leaflet';
import {api,getUser,socket} from './api.js';
import {useLoc,dist} from './location.jsx';
import {ReportBtn} from './Pages3.jsx';
const hrs=d=>Math.max(0,Math.round((new Date(d)-Date.now())/36e5*10)/10);
const EM={food:'🍲',clothing:'🧥'};
const q2=(loc,extra={})=>{const p=new URLSearchParams(extra);if(loc){p.set('lat',loc.lat);p.set('lng',loc.lng);p.set('km',extra.km||25)}return p};
const withDist=(items,loc)=>items.map(f=>({...f,d:loc?dist(loc,{lat:f.location.coordinates[1],lng:f.location.coordinates[0]}):null}));

export function ClaimBtn({f,big}){const u=getUser(),[st,setSt]=useState(null),[err,setErr]=useState('');
 if(!u)return <Link className="btn" to="/login">Log in to claim</Link>;
 if(u.role!=='receiver')return null;
 const instant=f.instantClaim&&u.verified;
 const go=async e=>{e.preventDefault();e.stopPropagation();setErr('');try{setSt(await api('/requests',{method:'POST',body:{food:f._id,quantity:f.quantity}}))}catch(x){setErr(x.message)}};
 if(st)return <div className="ok"><b>{st.instant?'Claimed! It is yours.':'Request sent. The donor will confirm.'}</b>{st.pickupAddress&&<p>Pickup address: {st.pickupAddress}</p>}<Link to="/dashboard">See my requests</Link></div>;
 return <div><button className={'btn'+(big?' big':'')} onClick={go}>{instant?'⚡ Claim now':'Request this'}</button>
  {!instant&&!u.verified&&<p className="mut">Verified organizations can claim instantly.</p>}{err&&<p className="err" role="alert">{err}</p>}</div>}

function Card({f,i}){const food=f.type!=='clothing',urgent=food&&hrs(f.expiresAt)<3;
 return <motion.article className="card" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:Math.min(i,8)*.05}} whileHover={{y:-6}}>
  <Link to={`/${f.type==='clothing'?'clothes':'food'}/listing/${f._id}`} style={{textDecoration:'none'}}>{f.imageUrl?<img className="thumb" src={f.imageUrl} alt={f.name}/>:<div className="thumb ph">{EM[f.type]||'🎁'}</div>}
  <h3>{f.name}</h3></Link>
  <p><span className="badge">{f.type==='clothing'?'Clothing':'Food'}</span> <span className="badge">{f.quantity} {f.unit}</span> {f.d!=null&&<span className="badge">{f.d<1?'<1':f.d.toFixed(1)} km</span>} {f.instantClaim&&<span className="badge">⚡ Instant claim</span>}</p>
  <p>{f.donor?.organization||f.donor?.name} {f.donor?.verified&&<span className="badge">Verified</span>}{f.rating&&<span> ★ {f.rating.avg}</span>}</p>
  {food&&<p><span className={'badge'+(urgent?' warn':'')}>{hrs(f.expiresAt)}h left</span></p>}
  <ClaimBtn f={f}/></motion.article>}

export function Browse({type}){const {loc}=useLoc(),[items,setItems]=useState([]),[q,setQ]=useState({type:type||'',diet:'',age:'',km:'25',sort:'near'}),[msg,setMsg]=useState(''),[loading,setL]=useState(true);
 const load=()=>{const e={};if(q.type)e.type=q.type;if(q.diet)e.diet=q.diet;if(q.age)e.ageGroup=q.age;e.km=q.km;api('/food?'+q2(loc,e)).then(x=>{setItems(x);setL(false)}).catch(x=>{setMsg(x.message);setL(false)})};
 useEffect(()=>{load();socket.on('food:new',load);socket.on('food:update',load);return()=>{socket.off('food:new',load);socket.off('food:update',load)}},[q.type,q.diet,q.age,q.km,loc]);
 const rows=useMemo(()=>{const r=withDist(items,loc);return q.sort==='urgent'?r.sort((a,b)=>(a.expiresAt?+new Date(a.expiresAt):9e15)-(b.expiresAt?+new Date(b.expiresAt):9e15)):r},[items,loc,q.sort]);
 const set=k=>e=>setQ({...q,[k]:e.target.value});
 return <main><h2>{type==='clothing'?'Clothes available':type==='food'?'Food available':'Available donations'}</h2>
  {!loc&&<p className="ok">Set your location above to see what is nearest to you.</p>}
  <div className="row" style={{marginBottom:20}}>{!type&&<select aria-label="Type" value={q.type} onChange={set('type')}><option value="">Food and clothing</option><option value="food">Food</option><option value="clothing">Clothing</option></select>}
   {type!=='clothing'&&<div className="tg" role="group" aria-label="Diet">{[['','All'],['veg','🌱 Veg'],['non-veg','🍗 Non-veg']].map(([v,l])=><button key={v} type="button" className={'tgb'+(q.diet===v?' on':'')} onClick={()=>setQ({...q,diet:v})}>{l}</button>)}</div>}{type==='clothing'&&<div className="tg" role="group" aria-label="For">{[['','All'],['baby','👶 Baby'],['child','🧒 Child'],['adult','🧑 Adult'],['senior','🧓 Senior']].map(([v,l])=><button key={v} type="button" className={'tgb'+(q.age===v?' on':'')} onClick={()=>setQ({...q,age:v})}>{l}</button>)}</div>}
   {loc&&<select aria-label="Distance" value={q.km} onChange={set('km')}>{[5,10,25,50].map(k=><option key={k} value={k}>Within {k} km</option>)}</select>}
   <select aria-label="Sort" value={q.sort} onChange={set('sort')}><option value="near">Nearest first</option><option value="urgent">Expiring soonest</option></select></div>
  {msg&&<p className="err" role="alert">{msg}</p>}{loading&&<p>Loading…</p>}
  {!loading&&!rows.length&&<p>Nothing available{loc?` within ${q.km} km of ${loc.label}`:''} right now. New listings appear here automatically.</p>}
  <div className="grid">{rows.map((f,i)=><Card key={f._id} f={f} i={i}/>)}</div></main>}

export function Detail(){const {id}=useParams(),{loc}=useLoc(),[f,setF]=useState(null),[err,setErr]=useState('');
 useEffect(()=>{api('/food/'+id).then(setF).catch(e=>setErr(e.message))},[id]);
 if(err)return <main><p className="err">{err}</p><Link to="/food">Back to donations</Link></main>;if(!f)return <main><p>Loading…</p></main>;
 const food=f.type!=='clothing',pos=[f.location.coordinates[1],f.location.coordinates[0]],d=loc?dist(loc,{lat:pos[0],lng:pos[1]}):null;
 return <main><Link to={f.type==='clothing'?'/clothes':'/food'}>← Back</Link><div className="detail">
  <div>{f.imageUrl?<img className="thumb big-img" src={f.imageUrl} alt={f.name}/>:<div className="thumb ph big-img">{EM[f.type]}</div>}
   <MapContainer center={pos} zoom={14} className="map" style={{height:260,marginTop:16}} scrollWheelZoom={false}><TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/><Marker position={pos}><Popup>Pickup area</Popup></Marker></MapContainer></div>
  <div><h2>{f.name}</h2><p><span className="badge">{f.quantity} {f.unit}</span> <span className="badge">{f.category}</span> {d!=null&&<span className="badge">{d.toFixed(1)} km from {loc.label}</span>}</p>
   <p>{f.donor?.organization||f.donor?.name} {f.donor?.verified&&<span className="badge">Verified donor</span>}{f.rating&&<span> ★ {f.rating.avg} ({f.rating.n})</span>}</p>
   {food?<><p>{f.diet==='veg'?'Vegetarian':'Non-vegetarian'} · <span className="badge warn">{hrs(f.expiresAt)}h left</span></p><p>Prepared: {new Date(f.preparedAt).toLocaleString()}</p><p>Safe to eat until: {new Date(f.expiresAt).toLocaleString()}</p>
    {f.allergens?.length>0&&<p>Allergens: {f.allergens.join(', ')}</p>}{f.storage&&<p>Storage: {f.storage}</p>}</>
   :<p>{f.clothingType} · for {f.ageGroup} · size {f.size||'-'} · condition {f.condition} · season {f.season}</p>}
   <p className="mut">The street address is shared after your claim is accepted.</p><p><a className="btn alt sm" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${pos[0]},${pos[1]}${loc?`&origin=${loc.lat},${loc.lng}`:''}`}>🧭 Directions in Google Maps</a></p><ClaimBtn f={f} big/><ReportBtn food={f._id}/></div></div></main>}

const shrink=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const s=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.78))};im.onerror=()=>rej(new Error('That image could not be read'));im.src=r.result};r.readAsDataURL(file)});
export function Post({type}){const u=getUser(),{loc,locate,status}=useLoc(),nav=useNavigate(),[img,setImg]=useState(''),[err,setErr]=useState(''),
 [f,setF]=useState({type:type||'food',diet:'veg',unit:type==='clothing'?'items':'meals',ageGroup:'adult',gender:'unisex',condition:'good',season:'any',instantClaim:true});
 if(!u||u.role!=='donor')return <main><p>Please <Link to="/login">log in</Link> with a donor account to post a donation.</p></main>;
 const set=k=>e=>setF({...f,[k]:e.target.value}),cl=f.type==='clothing',opts=a=>a.map(o=><option key={o}>{o}</option>);
 const go=async e=>{e.preventDefault();setErr('');if(!loc)return setErr('Set the pickup location first.');
  try{const d=await api('/food',{method:'POST',body:{...f,imageUrl:img,lat:loc.lat,lng:loc.lng,allergens:(f.allergens||'').split(',').map(s=>s.trim()).filter(Boolean)}});nav(`/${f.type==='clothing'?'clothes':'food'}/listing/${d._id}`)}catch(x){setErr(x.message)}};
 return <main><h2>Donate to people in need</h2><form onSubmit={go}>
  
  <label>Photo<input type="file" accept="image/*" onChange={async e=>{try{setImg(await shrink(e.target.files[0]))}catch(x){setErr(x.message)}}}/></label>{img&&<img className="thumb" src={img} alt="Preview"/>}
  <label>Name<input required onChange={set('name')}/></label><label>Quantity<input type="number" min="1" required onChange={set('quantity')}/></label>
  {cl?<><p>Clothes must be clean and in wearable condition.</p><label>Type<input placeholder="Shirts, Saris, Jackets" onChange={set('clothingType')}/></label>
   <label>For<select value={f.ageGroup} onChange={set('ageGroup')}>{opts(['baby','child','teen','adult','senior'])}</select></label><label>Size<input onChange={set('size')}/></label>
   <label>Condition<select value={f.condition} onChange={set('condition')}>{opts(['new','like new','good'])}</select></label></>
  :<><label>Category<input required placeholder="Cooked meals, Bakery, Produce" onChange={set('category')}/></label><label>Diet<select value={f.diet} onChange={set('diet')}><option value="veg">Vegetarian</option><option value="non-veg">Non-vegetarian</option></select></label>
   <label>Allergens (comma separated)<input onChange={set('allergens')}/></label><label>Storage<input onChange={set('storage')}/></label>
   <label>Prepared at<input type="datetime-local" required onChange={set('preparedAt')}/></label><label>Safe to eat until<input type="datetime-local" required onChange={set('expiresAt')}/></label></>}
  <label>Pickup address (private until a claim is accepted)<input required onChange={set('pickupAddress')}/></label>
  <p>Pickup pin: {loc?<b>{loc.label}</b>:'not set'} <button type="button" className="btn alt sm" onClick={locate}>Use my current location</button> {status}</p>
  <label className="chk"><input type="checkbox" checked={f.instantClaim} onChange={e=>setF({...f,instantClaim:e.target.checked})}/> Let verified ashrams, trusts and shelters claim instantly</label>
  {err&&<p className="err" role="alert">{err}</p>}<button className="btn">Publish</button></form></main>}

export function Home(){const {loc}=useLoc(),[n,setN]=useState(null);
 useEffect(()=>{api('/food?'+q2(loc)).then(x=>setN(x.length)).catch(()=>setN(null))},[loc]);
 const R=[['🍲','Food department','Donate, request and map surplus food.','/food'],['👕','Clothes department','Donate, request and map clothes.','/clothes'],['🛕','Ashram, trust or shelter?','Register, get verified, then claim instantly.','/signup']];
 return <main><motion.section className="hero2" initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}>
  <h1>Every meal and every coat matters.</h1><p>Surplus food and clothing, matched to the ashrams, trusts and families nearest to it.</p>
  {n!=null&&<p className="live"><span className="dot"/> {n} donation{n===1?'':'s'} available {loc?`within 25 km of ${loc.label}`:'right now'}</p>}</motion.section>
  <div className="grid">{R.map(([e,t,d,to],i)=><motion.div key={to} initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*.1}} whileHover={{y:-8,rotate:-.6}}>
   <Link to={to} className="card role"><span style={{fontSize:44}}>{e}</span><h3>{t}</h3><p>{d}</p><b>Continue →</b></Link></motion.div>)}</div>
  <h2 style={{marginTop:48}}>How claiming works</h2><div className="grid">{['Set your location','Open a donation','Claim now (verified) or request','Get the address and collect','Track until delivered'].map((s,i)=><div className="card" key={s}><span className="badge">{i+1}</span> {s}</div>)}</div></main>}
