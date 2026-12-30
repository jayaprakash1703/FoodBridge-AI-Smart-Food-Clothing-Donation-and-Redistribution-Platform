import React,{useEffect,useState} from 'react';
import {api} from './api.js';

export function ReportBtn({food}){const [st,setSt]=useState('');
 const go=async()=>{const reason=window.prompt('What is wrong with this listing?');if(!reason)return;try{await api('/reports',{method:'POST',body:{food,reason}});setSt('Reported. Thank you.')}catch(e){setSt(e.message)}};
 return <p style={{fontSize:14}}>{st||<button className="btn alt" style={{padding:'6px 12px',fontSize:14}} onClick={go}>Report listing</button>}</p>}

const WORDS=['','Poor','Fair','Good','Very good','Excellent'];
export function Rate({id}){const [rating,setR]=useState(0),[hv,setH]=useState(0),[comment,setC]=useState(''),[st,setSt]=useState(''),[done,setDone]=useState(false);
 const go=async()=>{if(!rating)return setSt('Please tap a star first.');try{await api('/reviews',{method:'POST',body:{request:id,rating,comment}});setDone(true)}catch(e){setSt(e.message)}};
 if(done)return <p><b>🎉 Thank you! Your {rating}-star rating and feedback help keep donors trusted.</b></p>;
 return <div><div className="stars" role="radiogroup" aria-label="Rating" onMouseLeave={()=>setH(0)}>{[1,2,3,4,5].map(n=><button key={n} type="button" role="radio" aria-checked={rating===n} aria-label={n+' star'+(n>1?'s':'')} className={'star'+(n<=(hv||rating)?' on':'')} onMouseEnter={()=>setH(n)} onClick={()=>setR(n)}>★</button>)}</div>
  <p><b>{WORDS[hv||rating]||'Tap a star'}</b></p><label>Feedback (optional)<textarea rows={3} maxLength={500} placeholder="Was it on time? Fresh or clean? Was the donor helpful?" value={comment} onChange={e=>setC(e.target.value)}/></label>
  <button className="btn" style={{marginTop:10}} onClick={go}>Submit rating</button>{st&&<p className="err" role="alert">{st}</p>}</div>}

export function AdminReports(){const [rs,setRs]=useState([]),load=()=>api('/reports').then(setRs).catch(()=>{});useEffect(()=>{load()},[]);
 const act=(id,action)=>api('/reports/'+id,{method:'PUT',body:{action}}).then(load);
 return <><h3>Open reports</h3>{!rs.length&&<p>No open reports.</p>}<div className="grid">{rs.map(x=><div className="card" key={x._id}><b>{x.food?.name}</b> <span className="badge warn">{x.food?.status}</span>
  <p>“{x.reason}” — {x.reporter?.name}</p><div className="row"><button className="btn" onClick={()=>act(x._id,'cancel_listing')}>Remove listing</button><button className="btn alt" onClick={()=>act(x._id,'dismiss')}>Dismiss</button></div></div>)}</div></>}

export const About=()=><main><h2>About FoodBridge AI</h2>
 <p>Good food and usable clothes are thrown away every day while many people go hungry or cold. FoodBridge AI connects restaurants, shops, farms, families and individuals who have surplus food or spare clothing with NGOs, shelters and people who need them.</p>
 <div className="grid"><div className="card"><h3>Mission</h3><p>Share more, waste less, and make sure surplus food reaches people before it expires.</p></div>
 <div className="card"><h3>How it works</h3><p>Donors list food with a safe-use deadline. Verified receivers request it. Matching suggests the best fit, and pickups are tracked to completion.</p></div>
 <div className="card"><h3>Food safety</h3><p>Every listing shows preparation time, expiry, allergens and storage needs. Expired food cannot be requested, and clothing must be clean and wearable. Anyone can report a listing for admin review.</p></div></div>
 <p><em>Matching uses transparent rules, not a trained AI model.</em></p></main>;

export function Contact(){const [f,setF]=useState({}),[st,setSt]=useState(''),set=k=>e=>setF({...f,[k]:e.target.value});
 const go=async e=>{e.preventDefault();try{await api('/contact',{method:'POST',body:f});setSt('Message sent. We will get back to you.')}catch(e){setSt(e.message)}};
 return <main><h2>Contact us</h2><form onSubmit={go}><label>Name<input required onChange={set('name')}/></label><label>Email<input type="email" required onChange={set('email')}/></label>
  <label>Message<textarea rows={5} required onChange={set('message')}/></label>{st&&<p role="status">{st}</p>}<button className="btn">Send</button></form></main>}

export function Profile(){const [p,setP]=useState(null),[st,setSt]=useState('');useEffect(()=>{api('/users/profile').then(setP).catch(e=>setSt(e.message))},[]);
 if(!p)return <main><p>{st||'Loading…'}</p></main>;const set=k=>e=>setP({...p,[k]:e.target.value});
 const go=async e=>{e.preventDefault();try{await api('/users/profile',{method:'PUT',body:p});setSt('Saved.')}catch(e){setSt(e.message)}};
 return <main><h2>Your profile</h2><p>{p.email} · {p.role} {p.verified?<span className="badge">Verified</span>:<span className="badge warn">Not verified yet</span>}</p>
  <form onSubmit={go}><label>Name<input value={p.name||''} onChange={set('name')}/></label><label>Phone<input value={p.phone||''} onChange={set('phone')}/></label>
  <label>Organization<input value={p.organization||''} onChange={set('organization')}/></label><label>Address (private)<input value={p.address||''} onChange={set('address')}/></label>
  {st&&<p role="status">{st}</p>}<button className="btn">Save</button></form></main>}
