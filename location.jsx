import React,{createContext,useContext,useState} from 'react';
const Ctx=createContext(null);export const useLoc=()=>useContext(Ctx);
export const dist=(a,b)=>{const t=x=>x*Math.PI/180,d=Math.sin(t(b.lat-a.lat)/2)**2+Math.cos(t(a.lat))*Math.cos(t(b.lat))*Math.sin(t(b.lng-a.lng)/2)**2;return 12742*Math.asin(Math.sqrt(d))};
export const getSavedLoc=()=>{try{const l=JSON.parse(localStorage.getItem('fb_loc')||'null');return l?{lat:l.lat,lng:l.lng}:{}}catch{return{}}};
const NOM='https://nominatim.openstreetmap.org/';
const short=a=>[a.suburb||a.neighbourhood||a.village||a.town,a.city||a.state_district||a.county,a.state].filter(Boolean).slice(0,2).join(', ');
export function LocationProvider({children}){
 const [loc,setLoc]=useState(()=>{try{return JSON.parse(localStorage.getItem('fb_loc')||'null')}catch{return null}}),[status,setStatus]=useState('');
 const save=l=>{setLoc(l);try{localStorage.setItem('fb_loc',JSON.stringify(l))}catch{}};
 const locate=()=>{if(!navigator.geolocation){setStatus('This device cannot share its location. Type your area instead.');return}
  setStatus('Finding you…');
  navigator.geolocation.getCurrentPosition(async p=>{const {latitude:lat,longitude:lng,accuracy}=p.coords;let label='Your location';
   try{const d=await (await fetch(`${NOM}reverse?format=jsonv2&zoom=15&lat=${lat}&lon=${lng}`)).json();label=short(d.address||{})||d.display_name||label}catch{}
   save({lat,lng,label,accuracy:Math.round(accuracy),gps:true});setStatus('')},
  e=>setStatus(e.code===1?'Location permission was denied. Allow it in your browser, or type your area.':'Could not get your location. Type your area instead.'),{enableHighAccuracy:true,timeout:15000})};
 const search=async q=>{if(!q.trim())return;setStatus('Searching…');
  try{const d=await (await fetch(`${NOM}search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`)).json();
   if(!d[0]){setStatus('We could not find that place. Try a nearby area or a pincode.');return}
   save({lat:+d[0].lat,lng:+d[0].lon,label:short(d[0].address||{})||q,gps:false});setStatus('')}catch{setStatus('Search is unavailable right now. Try “Use my location”.')}};
 return <Ctx.Provider value={{loc,status,locate,search,clear:()=>{setLoc(null);try{localStorage.removeItem('fb_loc')}catch{}}}}>{children}</Ctx.Provider>}
export function LocationBar(){const {loc,status,locate,search,clear}=useLoc(),[q,setQ]=useState(''),[edit,setEdit]=useState(false);
 return <div className="locbar" role="region" aria-label="Your location">
  {loc&&!edit?<><span>📍 <b>{loc.label}</b>{loc.gps&&loc.accuracy>1000?` (approximate, ±${Math.round(loc.accuracy/1000)} km)`:''}</span><button className="btn alt sm" onClick={()=>setEdit(true)}>Change</button></>
  :<><span>📍 {loc?'Change location':'Find help near you'}</span><button className="btn sm" onClick={()=>{locate();setEdit(false)}}>Use my location</button>
   <form onSubmit={e=>{e.preventDefault();search(q).then(()=>setEdit(false))}} className="row" style={{display:'flex',gap:8}}><input aria-label="Area or pincode" placeholder="Or type your area / pincode" value={q} onChange={e=>setQ(e.target.value)}/><button className="btn alt sm">Search</button></form>
   {loc&&<button className="btn alt sm" onClick={()=>{clear();setEdit(false)}}>Clear</button>}</>}
  {status&&<span role="status" className="err">{status}</span>}</div>}
