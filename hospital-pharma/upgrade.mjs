import fs from "node:fs"
import path from "node:path"
import assert from "node:assert/strict"
const root="frontend/src/", dir=root+"pharmaPlus/"
const read=f=>fs.readFileSync(root+f,"utf8").replaceAll("\r\n","\n")
const files={}
if(!fs.existsSync("backend/app.js")||fs.existsSync(dir))throw Error("Check project folder or previous install")
const core=String.raw`
export function quote(price,qty,discount,gst,included){
 if(![price,qty,discount,gst].every(Number.isSafeInteger)||price<0||qty<1||discount<0||discount>10000||gst<0||gst>10000)throw Error("Invalid amount or rate")
 const gross=BigInt(price)*BigInt(qty)
 const round=(n,d)=>(n+d/2n)/d
 const saving=round(gross*BigInt(discount),10000n)
 const amount=gross-saving
 const tax=round(amount*BigInt(gst),10000n+(included?BigInt(gst):0n))
 const total=included?amount:amount+tax
 if(gross>Number.MAX_SAFE_INTEGER||total>Number.MAX_SAFE_INTEGER)throw Error("Amount too large")
 return [Number(saving),Number(total-tax),Number(tax),Number(total)]
}
export function stats(sales,days,code,now=Date.now()){
 const start=new Date(now)
 start.setUTCHours(0,0,0,0)
 start.setUTCDate(start.getUTCDate()-days+1)
 const inside=d=>Date.parse(d)>=+start&&Date.parse(d)<=now
 const periods=new Map(),units=new Map()
 let gross=0,refunds=0,count=0
 function add(d,n){
  const key=new Date(d).toISOString().slice(0,days>90?7:10)
  periods.set(key,(periods.get(key)||0)+n)
 }
 for(const s of sales){
  if(s.currency!==code)continue
  if(inside(s.createdAt)){
   gross+=s.totalMinor;count++;add(s.createdAt,s.totalMinor)
   for(const i of s.items)units.set(i.name,(units.get(i.name)||0)+i.quantity)
  }
  for(const r of s.refunds||[])if(inside(r.at)){refunds+=r.amountMinor;add(r.at,-r.amountMinor)}
 }
 return {count,gross,refunds,net:gross-refunds,series:[...periods].sort(([a],[b])=>a.localeCompare(b)),top:[...units].sort((a,b)=>b[1]-a[1]).slice(0,5)}
}
export function orders(meds,batches,target){
 if(!Number.isSafeInteger(target)||target<0)throw Error("Check target")
 const map=new Map()
 for(const b of batches)if(b.status==="available"){
  const n=b.quantity??b.units??b.remaining
  if(!Number.isSafeInteger(n)||n<0)throw Error("Check batch quantity field")
  map.set(b.medicine,n+(map.get(b.medicine)||0))
 }
 return meds.map(m=>[m._id,target-(map.get(m._id)||0)]).filter(x=>x[1]>0)
}
export function parse(raw){
 const rows=raw.trim().split(/\r?\n/).filter(s=>s.trim())
 if(rows.length>100)throw Error("Limit 100 rows")
 const seen=new Set()
 return rows.map((s,i)=>{
  const cols=s.split("\t").map(x=>x.trim())
  const [name,strength,form,manufacturer,category,price,imageUrl]=cols
  const key=cols.slice(0,4).join("|").toLowerCase()
  if(cols.length<6||cols.length>7||cols.slice(0,6).some(x=>!x)||!/^\d+(\.\d{1,2})?$/.test(price)||Number(price)>1000000||seen.has(key)||(imageUrl&&!/^https:\/\/\S+$/i.test(imageUrl)))throw Error("Invalid or duplicate row "+(i+1))
  seen.add(key)
  return {name,strength,form,manufacturer,category,priceMinor:Math.round(Number(price)*100),...(imageUrl?{imageUrl}:{})}
 })
}
`
files[dir+"core.js"]=core
const helpers=await import("data:text/javascript,"+encodeURIComponent(core))
assert.deepEqual(helpers.quote(10000,2,1000,500,false),[2000,18000,900,18900])
assert.equal(helpers.quote(10500,1,0,500,true)[2],500)
assert.equal(helpers.parse("A\t10 mg\tTablet\tLab\tGeneral\t2.50")[0].priceMinor,250)
files[dir+"Tools.jsx"]=`
import {useState,useEffect} from "react"
import {usePortal} from "../context/PortalContext"
export default function Tools(){
 const {token}=usePortal()
 const [dark,toggle]=useState(()=>localStorage.getItem("pharmaNight")==="1")
 const [alerts,set]=useState(null)
 useEffect(()=>{
  document.documentElement.classList.toggle("pharmaNight",dark)
  localStorage.setItem("pharmaNight",dark?"1":"0")
  return ()=>document.documentElement.classList.remove("pharmaNight")
 },[dark])
 useEffect(()=>{
  const c=new AbortController()
  async function load(){
   try{
    const r=await fetch("/api/inventory/alerts",{signal:c.signal,headers:{Authorization:"Bearer "+token}})
    if(!r.ok)throw Error()
    const a=await r.json()
    set([["Low stock",a.low.length,"alerts"],["Expiring soon",a.upcoming.length,"upcoming"],["Expired",a.expired.length,"expired"]])
   }catch{if(!c.signal.aborted)set(false)}
  }
  load()
  const timer=setInterval(load,120000)
  return ()=>{clearInterval(timer);c.abort()}
 },[token])
 return <div className="plus tools hidePrint">
  <button onClick={()=>toggle(!dark)}>{dark?"Light":"Dark"} mode</button>
  <details><summary>Alerts · {alerts?alerts.reduce((s,a)=>s+a[1],0):alerts===false?"Unavailable":"…"}</summary>
  {alerts&&alerts.map(([name,n,tab])=><a key={tab} href={"#staff/inventory?"+tab} onClick={e=>e.currentTarget.parentElement.open=false}>{name} · {n}</a>)}</details>
 </div>
}
`

files[dir+"Insights.jsx"]=String.raw`
import {useState} from "react"
import {stats} from "./core"
import {usePortal} from "../context/PortalContext"
import {money,currency} from "../services/portal"
export default function Insights(){
 const {data,token}=usePortal()
 const [days,set]=useState(30),[code,pick]=useState(currency),[log,show]=useState([])
 const codes=[...new Set([currency,...data.sales.map(s=>s.currency).filter(Boolean)])]
 const s=stats(data.sales,days,code)
 const max=Math.max(1,...s.series.map(x=>Math.abs(x[1])))
 const fmt=n=>money(n,code)
 function download(){
  const rows=[["UTC period","Net "+code],...s.series.map(([d,n])=>[d,n/100]),[],["Medicine","Gross units"],...s.top]
  const csv=rows.map(row=>row.map(v=>'"'+(typeof v==="string"&&/^\s*[=+@-]/.test(v)?"'":"")+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n")
  const a=document.createElement("a")
  a.href=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}))
  a.download="sales-"+days+"d-"+code+".csv";a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 async function activity(){
  try{
   const r=await fetch("/api/audit?limit=10",{headers:{Authorization:"Bearer "+token}})
   if(!r.ok)throw Error()
   const result=await r.json()
   show(result.items.map(a=>[a.createdAt,a.method,a.path,a.status].join(" · ")))
  }catch{show(["Activity unavailable"])}
 }
 return <section className="plus sheet padded">
  <div className="tools"><h2>Sales overview</h2>
   <select aria-label="Period" value={days} onChange={e=>set(+e.target.value)}>
    {[1,7,30,365].map(n=><option value={n} key={n}>{n===1?"Today":"Last "+n+" days"}</option>)}
   </select>
   <select aria-label="Currency" value={code} onChange={e=>pick(e.target.value)}>{codes.map(c=><option key={c}>{c}</option>)}</select>
   <button onClick={download}>CSV for Excel</button><button onClick={()=>window.print()}>Print / PDF</button>
  </div>
  <div className="metrics">{[["Sales",s.count],["Gross",fmt(s.gross)],["Returns",fmt(s.refunds)],["Net",fmt(s.net)]].map(([k,v])=><div key={k}>{k}<strong>{v}</strong></div>)}</div>
  <p>Net revenue · UTC periods with activity</p>
  <div className="bars">{s.series.map(([d,n])=><button type="button" key={d} title={d+" "+fmt(n)} aria-label={d+" "+fmt(n)} onClick={()=>show([d+" · "+fmt(n)])} style={{height:Math.max(4,96*Math.abs(n)/max),background:n<0?"#c4465a":"#3268ed"}}/>)}
  {!s.series.length&&"No transactions in this period."}</div>
  <h3>Top medicines by units sold before returns</h3>
  {s.top.map(([name,n])=><p key={name}>{name} · {n}</p>)}
  <button onClick={activity}>Recent activity</button>
  {log.map((x,i)=><p key={i}>{x}</p>)}
 </section>
}
`
files[dir+"Estimate.jsx"]=String.raw`
import {useState} from "react"
import {quote} from "./core"
import {money,currency} from "../services/portal"
export default function Estimate({rows}){
 const [rates,set]=useState({}),[discount,change]=useState("0"),[included,toggle]=useState(true)
 const [narrow,width]=useState(false)
 const pct=x=>{
   if(!/^\d+(\.\d{1,2})?$/.test(x)||Number(x)>100)throw Error("Enter a rate between 0 and 100")
   return Math.round(Number(x)*100)
 }
 let lines=[],problem=""
 try{lines=rows.map(r=>quote(r.price,Number(r.qty),pct(discount),pct(rates[r.id]??"0"),included))}
 catch(e){problem=e.message}
 const sum=k=>money(lines.reduce((n,l)=>n+l[k],0))
 function print(){
   document.body.classList.add("estimatePrint")
   try{window.print()}finally{document.body.classList.remove("estimatePrint")}
 }
 return <details className={"plus sheet padded estimate "+(narrow?"narrow":"")}>
   <summary>Discount and GST estimate</summary>
   <h2>Estimate only · {currency}</h2>
   <p>Checkout uses original catalog prices. No payment is taken here.</p>
   <div className="metrics">
    <label>Demo patient reference<input maxLength={60}/></label>
    <label>Prescription reference<input maxLength={60}/></label>
    <label>Intended payment<select><option>Cash</option><option>UPI</option><option>Card</option></select></label>
    <label>Discount %<input inputMode="decimal" value={discount} onChange={e=>change(e.target.value)}/></label>
   </div>
   <label><input type="checkbox" checked={included} onChange={e=>toggle(e.target.checked)}/> Catalog prices include GST</label>
   {rows.map((r,i)=><div key={r.id} className="tools"><span>{r.name} × {r.qty} · {money(r.price)} each</span>
    <label>GST %<input inputMode="decimal" value={rates[r.id]??"0"} onChange={e=>set({...rates,[r.id]:e.target.value})}/></label>
    {lines[i]&&<strong>{money(lines[i][3])}</strong>}
   </div>)}
   {problem?<p role="alert">{problem}</p>:<><p>Discount {sum(0)} · Taxable {sum(1)} · GST {sum(2)}</p>
     <h2>Estimated total {sum(3)}</h2>
     <div className="hidePrint"><button type="button" onClick={()=>width(!narrow)}>{narrow?"Full page":"80 mm receipt"}</button>
     <button type="button" onClick={print}>Print estimate</button></div></>}
 </details>
}
`


files[dir+"BatchTools.jsx"]=String.raw`
import {useState} from "react"
import {usePortal} from "../context/PortalContext"
import {orders,parse} from "./core"
export default function BatchTools({onAdd}){
 const {data,send,admin}=usePortal()
 const batches=data["inventory/batches"]
 const [code,set]=useState(""),[msg,note]=useState(""),[target,goal]=useState(20)
 const [raw,edit]=useState(""),[busy,lock]=useState(false)
 const list=code.trim()?batches.filter(b=>b.batchNumber.toUpperCase()===code.trim().toUpperCase()):[]
 let plan=[],error="",preview=[],invalid=""
 try{plan=orders(data.medicines,batches,target)}catch(e){error=e.message}
 try{preview=parse(raw)}catch(e){invalid=e.message}
 async function scan(e){
   const file=e.target.files[0]
   if(!file)return
   set("")
   let bitmap
   try{
     if(!window.BarcodeDetector)throw Error("Use a USB scanner or type the batch number in this browser.")
     bitmap=await createImageBitmap(file)
     const hits=await new window.BarcodeDetector().detect(bitmap)
     if(hits.length!==1)throw Error("Choose an image with one code")
     set(hits[0].rawValue);note("")
   }catch(err){note(err.message)}finally{bitmap?.close();e.target.value=""}
 }
 async function submit(){
   if(!preview.length||invalid||busy||!window.confirm("Add "+preview.length+" medicines? This does not create stock."))return
   lock(true)
   let done=0
   try{
     for(const row of preview){await send("medicines",row);done++}
     note(done+" medicines created")
   }catch(e){note(done+" created. Check the catalog before retrying the remaining rows. "+e.message)}
   finally{edit(raw.trim().split(/\r?\n/).filter(s=>s.trim()).slice(done).join("\n"));lock(false)}
 }
 return <section className="plus sheet padded">
  <div className="tools"><label>Batch scanner<input type="search" value={code} placeholder="Scan or type batch number" onKeyDown={e=>{if(e.key==="Enter")e.preventDefault()}} onChange={e=>set(e.target.value)}/></label>
   <label>Barcode or QR photo<input type="file" accept="image/*" capture="environment" onChange={scan}/></label></div>
  {code&&!list.length&&<p>No matching batch. The code must contain the batch number.</p>}
  {list.map(b=><p key={b._id}>{data.drug(b.medicine)} · {b.status} · {String(b.expiryDate).slice(0,10)}
    {onAdd&&b.status==="available"&&data.meds.get(b.medicine)?.priceMinor>0&&<button type="button" onClick={()=>onAdd(b)}>Add to sale</button>}</p>)}
  {msg&&<p role="status">{msg}</p>}
  {!onAdd&&<details><summary>Reorder suggestions</summary>
   <label>Target units per medicine<input type="number" min="0" value={target} onChange={e=>goal(Number(e.target.value))}/></label>
   <p>Based on available units only. Check outstanding orders before buying.</p>
   {error||plan.map(([id,n])=><p key={id}>{data.drug(id)} · Order {n}</p>)}
   {!error&&!plan.length&&"All targets met."}
  </details>}
  {!onAdd&&admin&&<details><summary>Bulk catalog import</summary>
   <p>Paste Excel cells without headings. Use name, strength, form, manufacturer, category, price and optional HTTPS image URL in that order. Up to 100 rows.</p>
   <textarea aria-label="Medicine rows" rows={5} disabled={busy} value={raw} onChange={e=>edit(e.target.value)}/>
   {invalid||preview.map((m,i)=><p key={i}>{m.name} · {m.strength} · {(m.priceMinor/100).toFixed(2)}</p>)}
   <button type="button" disabled={!!invalid||!preview.length||busy} onClick={submit}>{busy?"Adding…":"Confirm import"}</button>
  </details>}
 </section>
}
`
files[dir+"theme.css"]=`
.portal .plus{margin:12px 0 20px;overflow-wrap:anywhere}
.portal .plus button,.portal .plus summary,.portal .plus a{cursor:pointer;color:#2256b8;padding:8px 12px;font-weight:700;background:#eef4ff;border-radius:10px}
.portal .plus button:disabled{cursor:default;opacity:.5}
.portal .plus summary{display:list-item}
.portal .plus a{display:block;margin:4px}
.portal .plus p,.portal .plus h3,.portal .plus details{margin:8px 0}
.portal .plus input:not([type=checkbox]),.portal .plus select,.portal .plus textarea{border:1px solid #cbd8ea;border-radius:9px;padding:9px;display:block;max-width:100%;min-width:0;background:white;color:#132343}
.portal .plus textarea{width:100%}
.portal .tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.portal .tools>*{min-width:0}
.portal .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr));gap:10px;margin:14px 0}
.portal .metrics>*{background:#f4f8ff;border-radius:12px;padding:14px;min-width:0}
.portal .metrics strong{display:block;font-size:1.3rem}
.portal .bars{display:flex;gap:4px;align-items:end;overflow:auto;min-height:110px;margin-bottom:14px}
.portal .bars button{flex:1;min-width:12px;max-width:50px;padding:0;border-radius:5px}
.portal .bars button:hover{opacity:.72}
.portal .desk>p[role=status]{border-radius:12px;padding:24px;background:linear-gradient(100deg,#ecf2fb,#fff,#ecf2fb);background-size:220%;animation:pharmaLoad 1.5s linear infinite}
@keyframes pharmaLoad{to{background-position:220%}}
@media(prefers-reduced-motion:reduce){.portal .desk>p[role=status]{animation:none}}
@media screen{
.pharmaNight .portal :is(.workspace,.desk,.sheet,.topbar,.metrics>*,th,td,dialog,input,textarea,select){background:#132339!important;color:#e6eefc!important;border-color:#334b6a!important}
.pharmaNight .portal :is(h1,h2,h3,p,small,span,label,strong){color:#e6eefc}
.pharmaNight .portal .badge{background:#215344}
.pharmaNight .portal .badge.bad{background:#752b3c}
.pharmaNight .portal .desk>p[role=status]{background:#233856}
}
@media(max-width:680px){
.portal .plus.tools{align-items:start}
.portal .plus .tools>*{max-width:100%}
.portal .desk .overflow-x-auto{max-width:100%;overflow-x:auto}
.portal .desk .overflow-x-auto th{position:sticky;top:0}
}
@media print{
.portal .rail,.portal .topbar,.portal .plus button,.portal .hidePrint,.portal .plus summary{display:none!important}
.portal .workspace{margin:0!important;width:100%!important}
.portal .desk{padding:0!important}
.portal .plus .bars button{display:block!important;print-color-adjust:exact}
.estimatePrint .portal *:not(:has(.estimate),.estimate,.estimate *){display:none!important}
.estimatePrint .estimate{box-shadow:none;width:100%;margin:0;padding:0}
.estimatePrint .estimate.narrow{max-width:72mm;font-size:11px}
.estimatePrint .estimate .metrics{display:block}
.estimatePrint .estimate input,.estimatePrint .estimate select{padding:0;border:none}
}
`


const layout="layouts/AdminLayout.jsx",bill="pages/admin/Billing.jsx"
const marker='<View key={page + String(alerts)} alerts={alerts} />'
const a=read(layout),b=read(bill)
if(a.includes("pharmaPlus/")||a.split(marker).length!==2||!a.includes("PortalContext.Provider"))throw Error("Check AdminLayout.jsx version")
files[root+layout]=`import Tools from "../pharmaPlus/Tools"
import Insights from "../pharmaPlus/Insights"
import BatchTools from "../pharmaPlus/BatchTools"
import "../pharmaPlus/theme.css"
`+a.replace(marker,`<>
  <Tools />
  {page==="reports" && admin && <Insights />}
  {page==="inventory" && <BatchTools />}
  ${marker}
</>`)
const anchor=b.lastIndexOf("\n  return (")
const end=b.lastIndexOf("\n  );")
if(anchor<0||end<=anchor||!b.includes("if (bill)")||anchor<b.indexOf("if (bill)")||!b.includes("function change(b, n)")||b.includes("pharmaPlus/")||!b.slice(anchor,end).includes("Review sale")||b.slice(end).trim()!==");\n}")throw Error("Check Billing.jsx version")
files[root+bill]=`import Estimate from "../../pharmaPlus/Estimate"
import BatchTools from "../../pharmaPlus/BatchTools"
`+b.slice(0,anchor)+`
  return (<>
    <BatchTools onAdd={b=>change(b,cart[b._id]??1)}/>
    {chosen.length>0 && <Estimate rows={chosen.map(b=>({
      id:b._id,name:data.drug(b.medicine)+" "+b.batchNumber,price:price(b),qty:cart[b._id]
    }))}/>}
    {`+b.slice(b.indexOf("(",anchor)+1,end)+`}
  </>);
}
`
console.log("Ready",Object.keys(files))
if(!process.argv.includes("--apply"))console.log("Preview only. Use --apply to write files.")
else{
 const backup="pharma-backup-"+Date.now()+"/"
 for(const name of Object.keys(files))if(fs.existsSync(name)){
   fs.mkdirSync(path.dirname(backup+name),{recursive:true})
   fs.copyFileSync(name,backup+name)
 }
 console.log("Originals saved in",backup)
 fs.mkdirSync(dir,{recursive:true})
 for(const [name,content] of Object.entries(files))fs.writeFileSync(name,content)
 console.log("Installed. Run the frontend build and test in demo mode.")
}
