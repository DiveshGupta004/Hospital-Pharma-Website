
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
