"use client";
import { useState, useMemo } from "react";
import { Transaction } from "@/lib/types";
import { useCurrency } from "@/context/CurrencyContext";

interface Props{transactions:Transaction[];}

export default function SpendingChart({transactions}:Props){
  const { currency, formatAmount } = useCurrency();
  const [view,setView]=useState<"daily"|"weekly">("daily");

  const {bars,labels,maxVal,total,prevTotal}=useMemo(()=>{
    const now=new Date();
    if(view==="daily"){
      const days:Record<string,number>={};
      const dayLabels:string[]=[];
      for(let i=6;i>=0;i--){
        const d=new Date(now);d.setDate(d.getDate()-i);
        const key=d.toISOString().split("T")[0];
        const label=i===0?"Today":["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()];
        days[key]=0;dayLabels.push(label);
      }
      transactions.forEach(t=>{const k=t.created_at.split("T")[0];if(k in days)days[k]+=t.amount;});
      const vals=Object.values(days);
      const tw=vals.reduce((a,b)=>a+b,0);
      const pw=transactions.filter(t=>{const diff=(now.getTime()-new Date(t.created_at).getTime())/86400000;return diff>=7&&diff<14;}).reduce((s,t)=>s+t.amount,0);
      return{bars:vals,labels:dayLabels,maxVal:Math.max(...vals,1),total:tw,prevTotal:pw};
    }else{
      const weeks=[0,0,0,0];
      const wl=["Week 1","Week 2","Week 3","Week 4"];
      transactions.forEach(t=>{const diff=(now.getTime()-new Date(t.created_at).getTime())/86400000;const idx=diff<7?3:diff<14?2:diff<21?1:diff<28?0:-1;if(idx>=0)weeks[idx]+=t.amount;});
      return{bars:weeks,labels:wl,maxVal:Math.max(...weeks,1),total:weeks[3],prevTotal:weeks[2]};
    }
  },[transactions,view]);

  const pct=prevTotal>0?Math.round(((total-prevTotal)/prevTotal)*100):0;
  if(transactions.length===0)return null;

  return(
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-white font-bold text-sm">📈 Spending Trends</h3>
        <div className="flex bg-zinc-800 rounded-xl p-0.5 gap-0.5">
          {(["daily","weekly"] as const).map(v=>(
            <button key={v} onClick={()=>setView(v)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${view===v?"bg-orange-500 text-white":"text-zinc-400 hover:text-zinc-300"}`}>
              {v==="daily"?"📅 Daily":"📆 Weekly"}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-between items-center">
        <div>
          <p className="text-zinc-400 text-xs">Total this week</p>
          <p className="text-white font-black">{formatAmount(total)}</p>
        </div>
        {prevTotal>0&&(
          <div className={`text-xs font-bold px-2 py-1 rounded-lg ${pct>0?"bg-red-500/20 text-red-400":"bg-green-500/20 text-green-400"}`}>
            {pct>0?"↑":"↓"} {Math.abs(pct)}% vs prev
          </div>
        )}
      </div>
      <svg width="100%" height={180} viewBox="0 0 320 180" className="overflow-visible">
        {bars.map((val,i)=>{
          const bw=32,gap=(320-bars.length*bw)/(bars.length+1);
          const x=gap+i*(bw+gap),bh=Math.max(4,(val/maxVal)*120),y=140-bh;
          const isToday=view==="daily"&&i===bars.length-1;
          return(
            <g key={i}>
              <rect x={x} y={y} width={bw} height={bh} rx={6} fill={isToday?"#f97316":"rgba(249,115,22,0.4)"}/>
              {val>0&&<text x={x+bw/2} y={y-5} textAnchor="middle" fontSize="9" fill="#a1a1aa">{val>=1000?`${(val/1000).toFixed(1)}k`:Math.round(val)}</text>}
              <text x={x+bw/2} y={160} textAnchor="middle" fontSize="9" fill={isToday?"#f97316":"#71717a"}>{labels[i]}</text>
            </g>
          );
        })}
        <line x1={0} y1={140} x2={320} y2={140} stroke="#27272a" strokeWidth={1}/>
      </svg>
    </div>
  );
}
