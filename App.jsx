import React,{useEffect,useState} from 'react';
import {Routes,Route,NavLink,Link,useNavigate,useLocation} from 'react-router-dom';
import {motion,AnimatePresence} from 'framer-motion';import {Leaf,MapPin} from 'lucide-react';
import {MapContainer,TileLayer,Marker,Popup} from 'react-leaflet';
import L from 'leaflet';import {api,getUser,logout,socket} from './api.js';
import {Dashboard,Track,Admin} from './Pages2.jsx';
import {About,Contact,Profile} from './Pages3.jsx';
import {Home} from './Pages4.jsx';
import {Dept} from './Dept.jsx';
import {LocationBar,useLoc,getSavedLoc} from './location.jsx';
L.Icon.Default.mergeOptions({iconUrl:'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',shadowUrl:'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'});
const CENTER=[13.06,80.25];
const hoursLeft=d=>Math.max(0,Math.round((new Date(d)-Date.now())/36e5*10)/10);

function Nav(){const u=getUser(),nav=useNavigate();
 useEffect(()=>{socket.on('connect',()=>u&&socket.emit('join',u.id));socket.connect();if(u){socket.on('request:new',d=>alert('New request for '+d.food));socket.on('request:status',d=>alert('Request '+d.status))}return()=>socket.off()},[]);
 const L=(to,t)=><NavLink className={({isActive})=>'link'+(isActive?' active':'')} to={to} end={to==='/'}>{t}</NavLink>;
 return <nav aria-label="Main"><Link to="/" className="logo"><Leaf/>FoodBridge AI</Link>
  {L('/','Home')}{L('/food','🍲 Food')}{L('/clothes','👕 Clothes')}{u&&u.role!=='admin'&&L('/dashboard','Dashboard')}{L('/about','About')}{L('/contact','Contact')}{u&&L('/profile','Profile')}{u?.role==='admin'&&L('/admin','Admin')}
  {u?<><span>{u.name}</span><button className="btn alt" onClick={()=>{logout();nav('/');location.reload()}}>Log out</button></>:<><Link className="link" to="/login">Login</Link><Link className="btn" to="/signup">Sign up</Link></>}</nav>}

function Auth({mode}){const nav=useNavigate(),[f,setF]=useState({role:'receiver'}),[err,setErr]=useState('');
 const set=k=>e=>setF({...f,[k]:e.target.value});
 const go=async e=>{e.preventDefault();setErr('');
  try{const loc=mode==='signup'?getSavedLoc():{};
   const d=await api('/auth/'+(mode==='signup'?'register':'login'),{method:'POST',body:{...f,...loc}});
   localStorage.setItem('fb_token',d.token);localStorage.setItem('fb_user',JSON.stringify(d.user));nav('/food');location.reload()}catch(e){setErr(e.message)}};
 return <main><h2>{mode==='signup'?'Create your account':'Welcome back'}</h2><form onSubmit={go}>
  {mode==='signup'&&<><label>Full name<input required onChange={set('name')}/></label><label>Phone<input onChange={set('phone')}/></label><label>Organization (optional)<input onChange={set('organization')}/></label>
  <label>I want to<select onChange={set('role')}><option value="receiver">Find food</option><option value="donor">Donate</option></select></label>{f.role==='receiver'&&<label>We are<select onChange={set('orgType')}><option value="individual">An individual or family</option><option value="ashram">Ashram</option><option value="trust">Trust</option><option value="orphanage">Orphanage</option><option value="old-age home">Old-age home</option><option value="shelter">Shelter / NGO</option></select></label>}</>}
  <label>Email<input type="email" required onChange={set('email')}/></label><label>Password<input type="password" minLength={8} required onChange={set('password')}/></label>
  {err&&<p className="err" role="alert">{err}</p>}<button className="btn">{mode==='signup'?'Sign up':'Log in'}</button></form></main>}

function LiveMap(){const {loc}=useLoc(),[items,setItems]=useState([]);useEffect(()=>{api('/food').then(setItems).catch(()=>{})},[]);
 return <main><h2>Live map</h2><MapContainer center={loc?[loc.lat,loc.lng]:CENTER} zoom={12} className="map"><TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
  {loc&&<Marker position={[loc.lat,loc.lng]}><Popup>You are here</Popup></Marker>}{items.map(f=><Marker key={f._id} position={[f.location.coordinates[1],f.location.coordinates[0]]}><Popup><b>{f.name}</b><br/>{f.quantity} {f.unit}<br/>{f.type==='clothing'?'Clothing':hoursLeft(f.expiresAt)+'h left'}</Popup></Marker>)}</MapContainer>
  <p><MapPin size={16}/> Pins show approximate donor areas. Delivery GPS tracking is not live yet.</p></main>}

export default function App(){const loc=useLocation();
 useEffect(()=>{if(getUser())api('/auth/me').then(u=>localStorage.setItem('fb_user',JSON.stringify(u))).catch(()=>{})},[]);
 return <><Nav/><LocationBar/><AnimatePresence mode="wait"><motion.div key={loc.pathname.split('/')[1]} initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.22}}>
 <Routes location={loc}><Route path="/" element={<Home/>}/><Route path="/login" element={<Auth mode="login"/>}/><Route path="/signup" element={<Auth mode="signup"/>}/>
 <Route path="/food/*" element={<Dept kind="food"/>}/><Route path="/clothes/*" element={<Dept kind="clothes"/>}/><Route path="/map" element={<LiveMap/>}/>
 <Route path="/dashboard" element={<Dashboard/>}/><Route path="/track/:id" element={<Track/>}/><Route path="/admin" element={<Admin/>}/>
 <Route path="/about" element={<About/>}/><Route path="/contact" element={<Contact/>}/><Route path="/profile" element={<Profile/>}/></Routes></motion.div></AnimatePresence></>}
