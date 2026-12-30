import {io} from 'socket.io-client';
export const getUser=()=>JSON.parse(localStorage.getItem('fb_user')||'null');
export const logout=()=>{localStorage.removeItem('fb_token');localStorage.removeItem('fb_user')};
export async function api(path,{method='GET',body}={}){
  const r=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+(localStorage.getItem('fb_token')||'')},body:body&&JSON.stringify(body)});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.message||'Something went wrong');return d}
export const socket=io('/',{autoConnect:false});
