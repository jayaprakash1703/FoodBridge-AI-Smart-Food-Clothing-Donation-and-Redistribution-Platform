import React,{useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {MapContainer,TileLayer,Marker,Popup} from 'react-leaflet';
import {api,getUser,socket} from './api.js';
import {Rate,AdminReports} from './Pages3.jsx';
const LABEL={pending:'Waiting for donor',accepted:'Accepted',rejected:'Declined',picked_up:'Picked up',delivered:'Delivered',cancelled:'Cancelled',
 pickup_scheduled:'Pickup scheduled',in_progress:'On the way'};

export function Dashboard(){const u=getUser(),[reqs,setReqs]=useState([]),[foods,setFoods]=useState([]),[msg,setMsg]=useState('');
 const load=()=>{api('/requests/my').then(setReqs).catch(e=>setMsg(e.message));if(u?.role==='donor')api('/food/mine/all').then(setFoods).catch(()=>{})};
 useEffect(()=>{if(!u)return;load();socket.on('request:new',load);socket.on('request:status',load);return()=>{socket.off('request:new',load);socket.off('request:status',load)}},[]);
 if(!u)return <main><p>Please <Link to="/login">log in</Link> to see your dashboard.</p></main>;
 const act=async(fn)=>{try{await fn();load()}catch(e){setMsg(e.message)}};
 const setStatus=(id,status)=>act(()=>api(`/requests/${id}/status`,{method:'PUT',body:{status}}));
 const schedule=id=>act(()=>api('/deliveries',{method:'POST',body:{request:id}}));
 const delivered=reqs.filter(r=>r.status==='delivered').length;
 return <main><h2>{u.role==='donor'?'Donor dashboard':'My requests'}</h2>{msg&&<p className="err" role="alert">{msg}</p>}
  <div className="grid" style={{marginBottom:24}}>
   {u.role==='donor'&&<div className="card"><h3>{foods.length}</h3><p>listings posted</p></div>}
   <div className="card"><h3>{reqs.length}</h3><p>{u.role==='donor'?'requests received':'requests made'}</p></div>
   <div className="card"><h3>{delivered}</h3><p>delivered</p></div></div>
  {u.role==='donor'&&<><h3>Your listings</h3><div className="grid">{foods.map(f=><div className="card" key={f._id}><b>{f.name}</b><p>{f.quantity} {f.unit}</p><span className="badge">{f.status}</span>
   {f.status==='available'&&<p><button className="btn alt" onClick={()=>act(()=>api('/food/'+f._id,{method:'DELETE'}))}>Cancel listing</button></p>}</div>)}</div></>}
  <h3>{u.role==='donor'?'Requests':'Status'}</h3>{!reqs.length&&<p>No requests yet.</p>}
  <div className="grid">{reqs.map(r=><div className="card" key={r._id}><b>{r.food?.name}</b>
   <p>{u.role==='donor'?`From ${r.receiver?.organization||r.receiver?.name}`:''} <span className="badge">{LABEL[r.status]||r.status}</span></p>
   {u.role==='receiver'&&r.food?.pickupAddress&&<p>Pickup address: {r.food.pickupAddress}</p>}
   {u.role==='donor'&&r.status==='pending'&&<div className="row"><button className="btn" onClick={()=>setStatus(r._id,'accepted')}>Accept</button><button className="btn alt" onClick={()=>setStatus(r._id,'rejected')}>Decline</button></div>}
   {u.role==='donor'&&r.status==='accepted'&&<button className="btn" onClick={()=>schedule(r._id)}>Schedule pickup</button>}
   {u.role==='receiver'&&r.status==='pending'&&<button className="btn alt" onClick={()=>setStatus(r._id,'cancelled')}>Cancel request</button>}
   {['accepted','picked_up','delivered'].includes(r.status)&&<p><Link to={'/track/'+r._id}>Track delivery</Link></p>}
   {u.role==='receiver'&&r.status==='delivered'&&<Rate id={r._id}/>}</div>)}</div></main>}

export function Track(){const {id}=useParams(),[d,setD]=useState(null),[isDonor,setIsDonor]=useState(false),[msg,setMsg]=useState(''),[done,setDone]=useState(false);
 const load=()=>api('/deliveries/by-request/'+id).then(x=>{setDone(true);if(x){setD(x.delivery);setIsDonor(x.isDonor)}}).catch(e=>setMsg(e.message));
 useEffect(()=>{load();const on=u=>setD(p=>p&&{...p,status:u.status,lastLocation:u.lastLocation});socket.on('delivery:update',on);return()=>socket.off('delivery:update',on)},[id]);
 const send=body=>api(`/deliveries/${d._id}/location`,{method:'PUT',body}).then(setD).catch(e=>setMsg(e.message));
 const share=()=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>send({lat:p.coords.latitude,lng:p.coords.longitude}),()=>setMsg('Location permission was denied. Allow it in your browser to share your position.')):setMsg('This device cannot share its location.');
 const loc=d?.lastLocation;
 return <main><h2>Delivery tracking</h2>{msg&&<p className="err" role="alert">{msg}</p>}
  {done&&!d&&<p>No pickup has been scheduled yet. The donor will schedule it after accepting.</p>}
  {d&&<><p>Status: <span className="badge">{LABEL[d.status]||d.status}</span></p>
   {d.status==='delivered'&&!isDonor&&<div className="ok"><h3>How was your delivery?</h3><Rate id={id}/></div>}
   <p>{loc?.lat!=null?`Last known location, updated ${new Date(loc.at).toLocaleTimeString()}. This is not a live feed.`:'No location has been shared yet.'}</p>
   {loc?.lat!=null&&<MapContainer center={[loc.lat,loc.lng]} zoom={14} className="map"><TileLayer attribution="&copy; OpenStreetMap contributors" url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/><Marker position={[loc.lat,loc.lng]}><Popup>Last known position</Popup></Marker></MapContainer>}
   {isDonor&&d.status!=='delivered'&&<div className="row" style={{marginTop:16}}><button className="btn alt" onClick={share}>Share my current location</button>
    <button className="btn" onClick={()=>send({status:'picked_up'})}>Mark picked up</button><button className="btn" onClick={()=>send({status:'in_progress'})}>On the way</button><button className="btn" onClick={()=>send({status:'delivered'})}>Mark delivered</button></div>}</>}</main>}

export function Admin(){const u=getUser(),[s,setS]=useState(null),[users,setUsers]=useState([]),[msg,setMsg]=useState('');
 const load=()=>{api('/admin/dashboard').then(setS).catch(e=>setMsg(e.message));api('/admin/users').then(setUsers).catch(()=>{})};
 useEffect(()=>{if(u?.role==='admin')load()},[]);
 if(u?.role!=='admin')return <main><p>This page is for administrators.</p></main>;
 const toggle=x=>api('/admin/verification/'+x._id,{method:'PUT',body:{verified:!x.verified}}).then(load).catch(e=>setMsg(e.message));
 const bar=(rows=[])=>rows.map(r=><div key={r._id} className="row"><span style={{width:110}}>{r._id}</span><div style={{background:'var(--g)',height:14,borderRadius:7,width:r.n*24+8}}/> {r.n}</div>);
 return <main><h2>Admin</h2>{msg&&<p className="err" role="alert">{msg}</p>}
  {s&&<div className="grid"><div className="card"><h3>{s.users}</h3><p>users</p></div><div className="card"><h3>{s.pendingVerification}</h3><p>awaiting verification</p></div>
   <div className="card"><b>Listings</b>{bar(s.foods)}</div><div className="card"><b>Requests</b>{bar(s.requests)}</div></div>}
  <AdminReports/><h3>Users</h3><div className="grid">{users.map(x=><div className="card" key={x._id}><b>{x.organization||x.name}</b><p>{x.role} · {x.email}</p>
   <span className={'badge'+(x.verified?'':' warn')}>{x.verified?'Verified':'Not verified'}</span>
   <p><button className="btn alt" onClick={()=>toggle(x)}>{x.verified?'Remove verification':'Verify'}</button></p></div>)}</div></main>}
