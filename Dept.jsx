import React,{useEffect,useState} from 'react';
import {NavLink,Link,Routes,Route,useLocation} from 'react-router-dom';
import {motion} from 'framer-motion';
import L from 'leaflet';
import {MapContainer,TileLayer,Marker,Popup,Circle,Polyline,useMap} from 'react-leaflet';
import {api,socket} from './api.js';
import {useLoc} from './location.jsx';
import {Browse,Detail,Post} from './Pages4.jsx';
import {Dashboard} from './Pages2.jsx';
const FOODS=['🍲','🥖','🍛','🥕','🍎','🥗','🍚','🥛'];
function Backdrop({kind}){return <div className={'bd bd-'+kind} aria-hidden="true">{kind==='food'
 ?FOODS.concat(FOODS).map((e,i)=><span key={i} className="fl" style={{left:(i*6.5+3)%96+'%',animationDelay:-i*1.7+'s',animationDuration:12+i%5*3+'s',fontSize:26+i%4*10}}>{e}</span>)
 :Array.from({length:7}).map((_,i)=><span key={i} className="cloud" style={{top:(i*13+4)%78+'%',animationDelay:-i*6+'s',animationDuration:40+i%3*18+'s',scale:String(.6+i%3*.4)}}/>)}</div>}
const pin=e=>L.divIcon({html:`<span class="mpin">${e}</span>`,className:'',iconSize:[40,40],iconAnchor:[20,20]});
const hrs=d=>Math.max(0,Math.round((new Date(d)-Date.now())/36e5*10)/10);
function Follow({p,on}){const m=useMap();useEffect(()=>{if(p&&on)m.setView(p)},[p&&p[0],p&&p[1],on]);return null}
function DeptMap({kind}){const {loc}=useLoc(),food=kind==='food',[items,setItems]=useState([]),[live,setLive]=useState(null),[watch,setWatch]=useState(false),[msg,setMsg]=useState(''),[upd,setUpd]=useState(null),[route,setRoute]=useState(null);
 const load=()=>api('/food?'+new URLSearchParams({type:food?'food':'clothing',...(loc?{lat:loc.lat,lng:loc.lng,km:50}:{})})).then(x=>{setItems(x);setUpd(new Date())}).catch(()=>{});
 useEffect(()=>{load();socket.on('food:new',load);socket.on('food:update',load);const t=setInterval(load,60000);return()=>{socket.off('food:new',load);socket.off('food:update',load);clearInterval(t)}},[loc]);
 useEffect(()=>{if(!watch)return;if(!navigator.geolocation){setMsg('Live location is not supported on this device.');setWatch(false);return}
  const id=navigator.geolocation.watchPosition(p=>{setLive({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy)});setMsg('')},
   e=>{setMsg(e.code===1?'Location permission was denied. Allow it in your browser.':'Could not read your live location.');setWatch(false)},{enableHighAccuracy:true,maximumAge:5000});
  return()=>navigator.geolocation.clearWatch(id)},[watch]);
 const me=live||loc,c=me?[me.lat,me.lng]:[20.59,78.96];
 const go=async f=>{if(!me){setMsg('Set your location first to see a route.');return}setMsg('');try{const d=await (await fetch(`https://router.project-osrm.org/route/v1/driving/${me.lng},${me.lat};${f.location.coordinates[0]},${f.location.coordinates[1]}?overview=full&geometries=geojson`)).json();const r=d.routes&&d.routes[0];if(!r)return setMsg('No road route found.');setRoute({name:f.name,km:r.distance/1000,min:Math.round(r.duration/60),pts:r.geometry.coordinates.map(([x,y])=>[y,x])})}catch{setMsg('Route service is unavailable right now. Use the Google Maps directions link.')}};
 return <main><div className="row" style={{alignItems:'center',marginBottom:12}}><span className="livepill"><span className="dot"/> Live · {items.length} {food?'food':'clothing'} listing{items.length===1?'':'s'}{upd&&` · updated ${upd.toLocaleTimeString()}`}</span>
  <button className={'btn sm'+(watch?'':' alt')} onClick={()=>setWatch(w=>!w)}>{watch?'📡 Following your live location (tap to stop)':'📡 Follow my live location'}</button></div>
  {route&&<p className="ok">🚗 {route.name}: {route.km.toFixed(1)} km, about {route.min} min by road</p>}{msg&&<p className="err" role="alert">{msg}</p>}{!me&&<p className="ok">Set your location above to centre the map on you.</p>}
  <MapContainer center={c} zoom={me?13:5} className="map" scrollWheelZoom><TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
   <Follow p={me&&[me.lat,me.lng]} on={watch}/>
   {me&&<Marker position={[me.lat,me.lng]} icon={pin('🧍')}><Popup>You are here{live?` (live, ±${live.acc} m)`:''}</Popup></Marker>}{live&&<Circle center={[live.lat,live.lng]} radius={live.acc}/>}
   {route&&<Polyline positions={route.pts} pathOptions={{weight:6}}/>}{items.map(f=><Marker key={f._id} position={[f.location.coordinates[1],f.location.coordinates[0]]} icon={pin(food?'🍲':'👕')} eventHandlers={{click:()=>go(f)}}><Popup><b>{f.name}</b><br/>{f.quantity} {f.unit}<br/>{food?`${hrs(f.expiresAt)}h left`:`${f.ageGroup||''} · size ${f.size||'-'}`}<br/><Link to={`/${kind}/listing/${f._id}`}>Open</Link><br/><a target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${f.location.coordinates[1]},${f.location.coordinates[0]}`}>Directions in Google Maps</a></Popup></Marker>)}</MapContainer>
  <p className="mut">Each department has its own map. Pins are donation pickup areas; street addresses stay private until a claim is accepted.</p></main>}
export function Dept({kind}){const food=kind==='food',base='/'+kind,type=food?'food':'clothing',loc=useLocation();
 const T=[[base,'Browse & request'],[base+'/donate','Donate'],[base+'/map','Live map'],[base+'/requests','My requests']];
 return <div className={'dept dept-'+kind}><Backdrop kind={kind}/>
  <div className="dhead"><motion.span className="dbig" animate={{rotate:[0,8,-8,0]}} transition={{repeat:Infinity,duration:5}}>{food?'🍲':'👕'}</motion.span>
   <div><h1>{food?'Food department':'Clothes department'}</h1><p>{food?'Surplus meals, bakery and produce, shared while fresh.':'Clean, wearable clothes for every age, shared with dignity.'}</p></div></div>
  <nav className="dtabs" aria-label="Department">{T.map(([to,l])=><NavLink key={to} to={to} end className={({isActive})=>'dt'+(isActive?' on':'')}>{l}</NavLink>)}</nav>
  <motion.div key={loc.pathname} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><Routes><Route index element={<Browse type={type}/>}/><Route path="donate" element={<Post type={type}/>}/>
   <Route path="map" element={<DeptMap kind={kind}/>}/><Route path="requests" element={<Dashboard/>}/><Route path="listing/:id" element={<Detail/>}/></Routes></motion.div></div>}
