'use client'
import {useState,useEffect,useRef} from 'react'
import {Soup,MapPin,RotateCcw,ArrowRight,Minus,Plus,Check,Terminal,Clock3,ChevronDown,Users,ArrowLeft,ReceiptText,PackageCheck,ShieldCheck,Utensils,Radio,CodeXml} from 'lucide-react'
import {initial,menus,bowls} from './model'

export default function Home(){
 const [s,set]=useState(initial),[menu,pick]=useState(0),[now,time]=useState(0),[error,fail]=useState(false)
 const id=useRef(''),busy=useRef(false)
 async function send(action:string,value=0){
  if(busy.current)return
  busy.current=true
  try{
   const res=await fetch('/api/batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:id.current,action,value})})
   if(!res.ok)throw Error()
   const data=await res.json()
   id.current=data.id;set(data.state);time(Date.now());fail(false)
   if(action==='init')pick(0)
  }catch{fail(true)}finally{busy.current=false}
 }
 const {stage,cap,trace,deadline,rescueAt,rescued,paidAt}=s
 useEffect(()=>{send('init')},[])
 useEffect(()=>{
  if(!['pay','lobby','pass'].includes(stage)||error)return
  const timer=setInterval(()=>{
   const t=Date.now();time(t)
   if(stage!=='pass'&& (t>=deadline||(rescueAt&&t>=rescueAt)))send('tick')
  },250)
  return ()=>clearInterval(timer)
 },[stage,deadline,rescueAt,error])
 const secs=Math.max(0,Math.ceil((deadline-now)/1000))
 const timer=<b className="timer"><Clock3 size={17}/>{Math.floor(secs/60).toString().padStart(2,'0')}:{String(secs%60).padStart(2,'0')}</b>
 const budget=<div className="row budget"><div><strong>My budget</strong><small>Includes tax and delivery</small></div><div className="step"><button aria-label="Lower budget" disabled={cap<=80} onClick={()=>send('budget',cap-10)}><Minus/></button>₹{cap}<button aria-label="Raise budget" disabled={cap>=140} onClick={()=>send('budget',cap+10)}><Plus/></button></div></div>
 const dish=bowls[s.sku]
 const step=stage==='menu'?1:stage==='browse'?2:stage==='lobby'?3:stage==='pay'?4:5
 return <>
 <header><nav><div className="logo"><i><Soup/></i>MessMate</div><span className="location"><MapPin size={17}/>NIT Patna</span><button className="reset" onClick={()=>send('init')}><RotateCcw size={16}/> Reset demo</button></nav></header>
 <main><section>
 <div className="hero"><label><Clock3 size={15}/> 7:30 PM · MAIN GATE</label><h1>Keep the mess meal.<br/><em>Add a side.</em></h1><p>Split delivery with hostel mates.</p></div>
 <article>
 <div className="row"><label>STEP 0{step} / 05</label><div className="progress">{[1,2,3,4,5].map(n=><u key={n} className={step>=n?'on':''}/>)}</div></div>
 {error&&<p role="alert">Session unavailable. Reset the demo to reconnect.</p>}
 {stage==='menu'&&<>
 <h2>What’s on the mess menu?</h2>
 {menus.map((m,i)=><button key={m} aria-pressed={menu===i} className={'option '+(menu===i?'active':'')} onClick={()=>pick(i)}><span className="radio">{menu===i&&<Check size={14} strokeWidth={3}/>}</span>{m}</button>)}
 {budget}
 <button className="cta" onClick={()=>send('browse',menu)}>Find sides within my budget <ArrowRight/></button>
 </>}
 {stage==='browse'&&<>
 <h2>Pick a side</h2><p>For {menus[s.menu].toLowerCase()} · Best match first</p>
 {cap<92?<p className="notice">No sides fit ₹{cap}. The lowest total is ₹92. Raise your budget or stick with the mess meal.</p>:
 [[0,1,2],[2,1,0],[1,0,2]][s.menu].map(i=>{
 const b=bowls[i]
 return <button className="option" key={i} onClick={()=>send('join',i)}><span><strong>{b.name}</strong><small>{b.kitchen} · {b.portion} · <b className={b.veg?'green':'red'}>{b.veg?'Veg':'Non-veg'}</b></small></span><b className="price">₹92 <ArrowRight size={16}/></b></button>})}
 <small>₹80 food + ₹4 GST + ₹8 delivery · ₹130 solo estimate</small>
 {budget}<button className="link" onClick={()=>send('back')}><ArrowLeft size={16}/> Change dinner</button></>}
 {(stage==='lobby'||stage==='pay')&&<>
 <div className="row"><h2>{stage==='lobby'?'2 more to go':'Confirm your share'}</h2>{timer}</div>
 <p>{dish.name} · {dish.kitchen}</p>
 {stage==='lobby'?<>
 <div className="people">{['AK','RS','You','+','+'].map((v,i)=><span key={i}>{v}</span>)}</div>
 <strong>3 of 5 joined · ₹400 food minimum</strong><p>Two waitlist spots available. If the batch falls short, you pay ₹0.</p>
 <button className="cta" onClick={()=>send('fill')}>Simulate 2 more joining <Users/></button>
 <button className="secondary" onClick={()=>send('expire')}>Simulate window expiry</button>
 </>:<>
 <div className="receipt">{['Food','GST','Shared delivery','Your total'].map((item,i)=><div className="row" key={item}>{item}<strong>₹{[80,4,8,92][i]}</strong></div>)}</div>
 <p className="green" role="status">{rescueAt?'Finding a replacement…':rescued?'Waitlist #1 joined. Back to 5 of 5!':'5 of 5 joined · ₹'+(cap-92)+' under budget'}</p>
 <button disabled={!!rescueAt} className="cta" onClick={()=>send('pay')}>Confirm ₹92 via UPI <ShieldCheck/></button>
 {!rescued&&<button disabled={!!rescueAt} className="secondary" onClick={()=>send('drop')}>Simulate 1 payment dropout</button>}
 </>}
 </>}
 {stage==='closed'&&<><h2>Batch closed · ₹0 charged</h2><p>{trace.some(t=>t.method==='update_food_cart')?'Payment time ran out.':'Only 3 of 5 students joined in time.'} Your budget is untouched.</p><button className="cta" onClick={()=>send('init')}>Start again</button></>}
 {stage==='pass'&&<><h2>Gate pickup pass</h2><p>{dish.name} · ₹92 paid in demo</p>
 <div className="ticket row">Bag #3 <span>OTP 4829</span></div>
 {['Batch confirmed','7:05 PM · Kitchen preparing','7:30 PM · Main Gate shelf ready'].map((t,i)=><p className={now-paidAt>=i*3200?'green':''} key={t}>{now-paidAt>=i*3200?'✓ ':'○ '}{t}</p>)}
 <small>Demo clock · Rider waits 10 minutes, then leaves the bag on the insulated shelf. No refund for missed pickup.</small>
 <button className="secondary" onClick={()=>send('init')}>Try another dinner</button></>}
 </article></section>
 <aside><div className="row"><h3><Terminal/> MCP Inspector</h3><span className="live">● Live trace</span></div>
 <p>Simulated Swiggy calls and local batch events</p>
 <div className="legend"><b>Swiggy Food MCP</b><b>MessMate</b></div>
 <div className="feed" key={trace.length}>
 {trace.map((t,i)=><details key={i} open={i===0} className={t.food?'food':''}>
 <summary><label>{t.food?'SWIGGY FOOD · SIMULATED':'MESSMATE · BATCH SERVICE'}</label><span>{t.method}<ChevronDown size={16}/></span></summary>
 <pre>{JSON.stringify(t.food?{jsonrpc:'2.0',id:trace.length-i,method:'tools/call',params:{name:t.method,arguments:t.params}}:t.params,null,2)}</pre>
 <label>RESULT</label><pre>{JSON.stringify(t.result,null,2)}</pre>
 </details>)}</div>
 <footer><CodeXml size={16}/> Sandbox · No real orders or payments</footer>
 </aside></main></>
}
