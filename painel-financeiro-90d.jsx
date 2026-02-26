import { useState, useEffect, useRef } from "react";

const USER = {
  id: "usr_9x2k7", nome: "Lucas Mendes", telefone: "+55 11 99999-0000",
  receita_mensal: 6800, despesas_mensais: 4200,
  divida_inicial: 28000, divida_atual: 18340, criado_em: "2025-11-28",
  pagamentos: [
    { valor: 1200, data: "2025-12-05" }, { valor: 800, data: "2025-12-19" },
    { valor: 1500, data: "2026-01-07" }, { valor: 960, data: "2026-01-22" },
    { valor: 1200, data: "2026-02-03" }, { valor: 2000, data: "2026-02-18" },
    { valor: 2000, data: "2026-02-26" },
  ],
};

const brl = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const DARK = {
  bg:"#0F1724", surface:"#161F30", surfaceUp:"#1C2840", border:"#243150", borderLight:"#1C2A45",
  text:"#E8EFF8", textSub:"#6B84A8", textMuted:"#3A5070",
  accent:"#3B7BFF", accentSoft:"#172245", accentText:"#7AAAFF",
  green:"#22C55E", greenSoft:"#0C2318", greenText:"#4ADE80",
  red:"#EF4444", redSoft:"#2A0E0E", redText:"#FCA5A5",
  amber:"#F59E0B", amberSoft:"#261A05", amberText:"#FCD34D",
  shadow:"0 2px 12px rgba(0,0,0,.45)",
};
const LIGHT = {
  bg:"#F2F5FB", surface:"#FFFFFF", surfaceUp:"#EBF0FA", border:"#DDE5F2", borderLight:"#E8EDF8",
  text:"#0F1724", textSub:"#4B6080", textMuted:"#9AB0CC",
  accent:"#2563EB", accentSoft:"#DBEAFE", accentText:"#1D4ED8",
  green:"#16A34A", greenSoft:"#DCFCE7", greenText:"#15803D",
  red:"#DC2626", redSoft:"#FEE2E2", redText:"#B91C1C",
  amber:"#D97706", amberSoft:"#FEF3C7", amberText:"#92400E",
  shadow:"0 2px 12px rgba(15,23,36,.08)",
};

function AnimNum({ to, format = v => Math.round(v).toString(), dur = 900 }) {
  const [v, setV] = useState(0); const prev = useRef(0);
  useEffect(() => {
    const from = prev.current, t0 = performance.now(); let raf;
    const go = now => { const p = Math.min((now-t0)/dur,1), e=1-(1-p)**3; setV(from+(to-from)*e); if(p<1) raf=requestAnimationFrame(go); else prev.current=to; };
    raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf);
  }, [to]);
  return <span>{format(v)}</span>;
}

function Ring({ pct, t }) {
  const [a,setA]=useState(0);
  useEffect(()=>{const id=setTimeout(()=>setA(pct),250);return()=>clearTimeout(id);},[pct]);
  const R=48,sw=8,c=2*Math.PI*R;
  return (
    <svg width={120} height={120} viewBox="0 0 120 120">
      <circle cx={60} cy={60} r={R} fill="none" stroke={t.border} strokeWidth={sw} transform="rotate(-90 60 60)"/>
      <circle cx={60} cy={60} r={R} fill="none" stroke={t.accent} strokeWidth={sw}
        strokeDasharray={`${(a/100)*c} ${c}`} strokeLinecap="round" transform="rotate(-90 60 60)"
        style={{transition:"stroke-dasharray 1.2s cubic-bezier(.4,0,.2,1)"}}/>
      <text x={60} y={55} textAnchor="middle" fill={t.accent} fontSize={20} fontWeight={700} fontFamily="'DM Sans',sans-serif">{a.toFixed(1).replace(".",",")}%</text>
      <text x={60} y={70} textAnchor="middle" fill={t.textMuted} fontSize={9} fontFamily="'DM Mono',monospace" letterSpacing={1}>QUITADO</text>
    </svg>
  );
}

function Bar({ pct, t }) {
  const [a,setA]=useState(0);
  useEffect(()=>{const id=setTimeout(()=>setA(pct),450);return()=>clearTimeout(id);},[pct]);
  return (
    <div>
      <div style={{height:8,borderRadius:4,background:t.border,overflow:"hidden"}}>
        <div style={{height:"100%",borderRadius:4,width:`${a}%`,background:`linear-gradient(90deg,${t.accent},${t.green})`,transition:"width 1.4s cubic-bezier(.4,0,.2,1)"}}/>
      </div>
      <div style={{display:"flex",justifyContent:"space-between",marginTop:6}}>
        {["0%","25%","50%","75%","100%"].map(m=>(
          <span key={m} style={{fontSize:10,color:t.textMuted,fontFamily:"'DM Mono',monospace"}}>{m}</span>
        ))}
      </div>
    </div>
  );
}

function WAChat({ onCmd, t }) {
  const [inp,setInp]=useState("");
  const [msgs,setMsgs]=useState([{side:"sys",text:"Programa 90 Dias iniciado! 🎯\nDigite STATUS ou use os atalhos abaixo."}]);
  const [typing,setTyping]=useState(false);
  const bot=useRef(null);
  useEffect(()=>{bot.current?.scrollIntoView({behavior:"smooth"});},[msgs,typing]);

  const send = (text) => {
    const raw=(text||inp).trim(); if(!raw) return;
    const cmd=raw.toUpperCase();
    setMsgs(m=>[...m,{side:"out",text:raw}]); setInp(""); setTyping(true);
    setTimeout(()=>{
      setTyping(false);
      let reply="";
      if(cmd==="STATUS") reply=`📊 *PROGRAMA 90 DIAS*\n\n✅ Saldo: *${brl(USER.receita_mensal-USER.despesas_mensais)}*\n📉 Dívida: *${brl(USER.divida_atual)}*\n📈 Progresso: *${(((USER.divida_inicial-USER.divida_atual)/USER.divida_inicial)*100).toFixed(1).replace(".",",")}%*\n⏳ Dias: *${Math.max(0,90-Math.floor((Date.now()-new Date(USER.criado_em))/86400000))}*\n\n🔗 /user/${USER.id}`;
      else if(cmd.startsWith("PAGUEI ")){const v=parseFloat(cmd.split(" ")[1].replace(",","."))||0;if(v>0){reply=`✅ Pagamento de *${brl(v)}* registrado!\nDívida atualizada.`;onCmd?.("paguei",v);}else reply="❌ Ex: *PAGUEI 500*";}
      else if(cmd.startsWith("SALARIO ")){const v=parseFloat(cmd.split(" ")[1].replace(",","."))||0;reply=v>0?`✅ Salário atualizado: *${brl(v)}/mês*`:"❌ Ex: *SALARIO 5000*";}
      else if(cmd.startsWith("GASTO ")){const p=cmd.split(" ");const v=parseFloat(p[1].replace(",","."))||0;const d=p.slice(2).join(" ")||"Gasto avulso";reply=v>0?`✅ Gasto *${d}*: ${brl(v)}`:"❌ Ex: *GASTO 80 Almoço*";}
      else if(cmd.startsWith("RECEITA ")){const p=cmd.split(" ");const v=parseFloat(p[1].replace(",","."))||0;const d=p.slice(2).join(" ")||"Receita extra";reply=v>0?`✅ Receita *${d}*: ${brl(v)}`:"❌ Ex: *RECEITA 500 Freelance*";}
      else if(cmd.startsWith("DIVIDA ")){const p=cmd.split(" ");const v=parseFloat(p[1].replace(",","."))||0;const parc=parseInt(p[2])||0;const d=p.slice(3).join(" ")||"Dívida";reply=(v>0&&parc>0)?`✅ Dívida *${d}* criada!\n${parc}x de *${brl(v)}* = *${brl(v*parc)}* total`:"❌ Ex: *DIVIDA 300 24 Carro*";}
      else if(cmd.startsWith("FIXA ")){const p=cmd.split(" ");const v=parseFloat(p[1].replace(",","."))||0;const d=p.slice(2).join(" ")||"Despesa fixa";reply=v>0?`✅ Obrigação *${d}*: ${brl(v)}/mês`:"❌ Ex: *FIXA 120 Internet*";}
      else if(["AJUDA","HELP","OI","OLÁ","OLA"].includes(cmd)) reply="👋 Olá! Comandos:\n\n• *STATUS*\n• *PAGUEI {valor}*\n• *SALARIO {valor}*\n• *GASTO {valor} {desc}*\n• *RECEITA {valor} {desc}*\n• *DIVIDA {val} {parc} {desc}*\n• *FIXA {valor} {desc}*";
      else reply=`❓ Comando desconhecido.\nDigite *AJUDA* para ver os comandos.`;
      setMsgs(m=>[...m,{side:"in",text:reply}]);
    },800);
  };

  const isDark=t===DARK;
  const waBg=isDark?"#0b141a":"#eae6df";
  const outBg=isDark?"#005C4B":"#d9fdd3";
  const inBg=isDark?"#1f2c34":"#ffffff";
  const txt=isDark?"#e9edef":"#111b21";
  const sub=isDark?"#8696a0":"#667781";
  const hBg=isDark?"#1f2c34":"#008069";
  const hTxt=isDark?"#e9edef":"#ffffff";
  const iBg=isDark?"#1f2c34":"#f0f2f5";

  return (
    <div style={{border:`1px solid ${t.border}`,borderRadius:14,overflow:"hidden",background:waBg}}>
      <div style={{background:hBg,padding:"10px 14px",display:"flex",alignItems:"center",gap:10}}>
        <div style={{width:36,height:36,borderRadius:"50%",background:isDark?"#2a3942":"#006a58",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>🤖</div>
        <div>
          <div style={{fontSize:13,fontWeight:600,color:hTxt}}>Programa 90 Dias</div>
          <div style={{fontSize:11,color:isDark?"#8696a0":"#d9fdd3",display:"flex",alignItems:"center",gap:4}}>
            <div style={{width:6,height:6,borderRadius:"50%",background:"#25D366"}}/>online
          </div>
        </div>
        <div style={{marginLeft:"auto",fontSize:10,color:sub,fontFamily:"'DM Mono',monospace"}}>{USER.telefone}</div>
      </div>
      <div style={{padding:"10px",height:260,overflowY:"auto",background:waBg,display:"flex",flexDirection:"column",gap:6}}>
        {msgs.map((m,i)=>{
          if(m.side==="sys") return <div key={i} style={{textAlign:"center"}}><span style={{fontSize:11,color:sub,background:isDark?"#182229":"rgba(225,245,254,.8)",padding:"3px 10px",borderRadius:8}}>{m.text}</span></div>;
          const isOut=m.side==="out";
          return (
            <div key={i} style={{display:"flex",justifyContent:isOut?"flex-end":"flex-start"}}>
              <div style={{maxWidth:"78%",padding:"7px 10px",borderRadius:isOut?"8px 2px 8px 8px":"2px 8px 8px 8px",
                background:isOut?outBg:inBg,fontSize:12,color:txt,lineHeight:1.5,whiteSpace:"pre-wrap",boxShadow:"0 1px 2px rgba(0,0,0,.15)"}}>
                {m.text.replace(/\*/g,"")}
              </div>
            </div>
          );
        })}
        {typing&&<div style={{display:"flex"}}><div style={{background:inBg,padding:"8px 14px",borderRadius:"2px 8px 8px 8px",display:"flex",gap:4,alignItems:"center"}}>
          {[0,1,2].map(i=><div key={i} style={{width:7,height:7,borderRadius:"50%",background:sub,animation:`bounce .8s ${i*.15}s infinite`}}/>)}
        </div></div>}
        <div ref={bot}/>
      </div>
      <div style={{padding:"5px 8px",background:isDark?"#111b21":"#f0f2f5",display:"flex",gap:5,overflowX:"auto",borderTop:`1px solid ${isDark?"#2a3942":"#e0e0e0"}`}}>
        {["STATUS","PAGUEI 500","PAGUEI 1000","AJUDA"].map(cmd=>(
          <button key={cmd} onClick={()=>send(cmd)} style={{padding:"4px 10px",borderRadius:12,flexShrink:0,
            background:isDark?"#2a3942":"#fff",border:`1px solid ${isDark?"#3a4a54":"#ccc"}`,
            color:"#25D366",fontSize:10,fontFamily:"'DM Mono',monospace",cursor:"pointer",fontWeight:600}}>{cmd}</button>
        ))}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",background:iBg,borderTop:`1px solid ${isDark?"#2a3942":"#e0e0e0"}`}}>
        <input value={inp} onChange={e=>setInp(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()}
          placeholder="Digite um comando..."
          style={{flex:1,background:isDark?"#2a3942":"#fff",border:`1px solid ${isDark?"#3a4a54":"#ccc"}`,
            borderRadius:20,padding:"7px 14px",outline:"none",fontSize:12,color:txt,fontFamily:"'DM Mono',monospace"}}/>
        <button onClick={()=>send()} style={{width:34,height:34,borderRadius:"50%",border:"none",background:"#25D366",color:"#fff",fontSize:16,cursor:"pointer",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"}}>↑</button>
      </div>
    </div>
  );
}

function FlowDiagram({ t }) {
  const steps=[
    {icon:"📱",label:"WhatsApp",sub:"Usuário"},
    {icon:"☁️",label:"Cloud API",sub:"Meta"},
    {icon:"🔗",label:"Webhook",sub:"/api/webhook"},
    {icon:"🔒",label:"HMAC",sub:"Valida"},
    {icon:"⚙️",label:"Domain",sub:"Processa"},
    {icon:"🗄️",label:"Prisma",sub:"Banco"},
    {icon:"✅",label:"Resposta",sub:"→ usuário"},
  ];
  return (
    <div style={{overflowX:"auto",paddingBottom:4}}>
      <div style={{display:"flex",alignItems:"center",minWidth:440}}>
        {steps.map((s,i)=>(
          <div key={i} style={{display:"flex",alignItems:"center",flex:1,minWidth:0}}>
            <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
              <div style={{width:40,height:40,borderRadius:10,
                background:i===0?"#25D36618":i===3?t.redSoft:i===4?t.accentSoft:t.surfaceUp,
                border:`1px solid ${i===0?"#25D36640":i===3?t.red:i===4?t.accent:t.border}`,
                display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>{s.icon}</div>
              <div style={{fontSize:10,fontWeight:600,color:t.text,textAlign:"center"}}>{s.label}</div>
              <div style={{fontSize:9,color:t.textMuted,textAlign:"center",fontFamily:"'DM Mono',monospace"}}>{s.sub}</div>
            </div>
            {i<steps.length-1&&<div style={{width:12,height:1,background:t.border,flexShrink:0,marginBottom:18}}/>}
          </div>
        ))}
      </div>
    </div>
  );
}

function EnvChecklist({ t }) {
  const [checked,setChecked]=useState({});
  const vars=[
    {key:"WHATSAPP_TOKEN",desc:"Token permanente Meta System Users"},
    {key:"PHONE_NUMBER_ID",desc:"ID do número em WhatsApp API Setup"},
    {key:"META_APP_SECRET",desc:"Segredo do app para validar HMAC"},
    {key:"WEBHOOK_VERIFY_TOKEN",desc:"Token de verificação inicial"},
    {key:"BASE_URL",desc:"URL pública HTTPS da aplicação"},
    {key:"DATABASE_URL",desc:"String de conexão PostgreSQL"},
  ];
  const done=Object.values(checked).filter(Boolean).length;
  return (
    <div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
        <span style={{fontSize:12,color:t.textSub}}>Progresso de configuração</span>
        <span style={{fontSize:12,fontWeight:600,color:done===vars.length?t.green:t.amber,fontFamily:"'DM Mono',monospace"}}>{done}/{vars.length}</span>
      </div>
      <div style={{height:4,borderRadius:2,background:t.border,marginBottom:12,overflow:"hidden"}}>
        <div style={{height:"100%",width:`${(done/vars.length)*100}%`,background:done===vars.length?t.green:t.accent,borderRadius:2,transition:"width .4s ease"}}/>
      </div>
      {vars.map(v=>(
        <div key={v.key} onClick={()=>setChecked(c=>({...c,[v.key]:!c[v.key]}))}
          style={{display:"flex",alignItems:"center",gap:10,padding:"9px 10px",
            background:checked[v.key]?t.greenSoft:t.surfaceUp,
            border:`1px solid ${checked[v.key]?t.green+"40":t.border}`,
            borderRadius:10,marginBottom:5,cursor:"pointer",transition:"all .2s"}}>
          <div style={{width:18,height:18,borderRadius:5,flexShrink:0,
            background:checked[v.key]?t.green:t.border,
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:11,color:"#fff",transition:"all .2s",fontWeight:700}}>
            {checked[v.key]?"✓":""}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:10,fontWeight:600,color:checked[v.key]?t.greenText:t.accent,fontFamily:"'DM Mono',monospace"}}>{v.key}</div>
            <div style={{fontSize:10,color:t.textSub,marginTop:1}}>{v.desc}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Terminal({ onCmd, t }) {
  const [inp,setInp]=useState("");
  const [log,setLog]=useState([{k:"sys",v:"Sistema 90D v2.0 · Digite AJUDA"}]);
  const bot=useRef(null);
  useEffect(()=>{bot.current?.scrollIntoView({behavior:"smooth"});},[log]);
  const send=()=>{
    const raw=inp.trim(); if(!raw) return;
    const cmd=raw.toUpperCase();
    setLog(l=>[...l,{k:"in",v:`› ${raw}`}]); setInp("");
    setTimeout(()=>{
      let r="";
      if(cmd==="STATUS") r="✓ Dívida: R$ 18.340,00 · Progresso: 34,5% · Saldo: R$ 2.600,00/mês";
      else if(cmd.startsWith("PAGUEI ")){const v=parseFloat(cmd.split(" ")[1].replace(",","."))||0;if(v>0){r=`✓ Pagamento de ${brl(v)} registrado.`;onCmd?.("paguei",v);}else r="✗ Ex: PAGUEI 500";}
      else if(cmd==="AJUDA") r="STATUS · PAGUEI {val} · RECEITA {val} · DESPESA {val} · RESET";
      else r=`✗ Comando desconhecido. Digite AJUDA.`;
      setLog(l=>[...l,{k:"out",v:r}]);
    },500);
  };
  const lc={sys:t.textMuted,in:t.accent,out:t.green};
  return (
    <div style={{border:`1px solid ${t.border}`,borderRadius:14,overflow:"hidden",background:t.surface}}>
      <div style={{padding:"10px 14px",background:t.surfaceUp,borderBottom:`1px solid ${t.border}`,display:"flex",alignItems:"center",gap:6}}>
        <div style={{display:"flex",gap:5}}>{["#FF5F57","#FEBC2E","#28C840"].map((c,i)=><div key={i} style={{width:10,height:10,borderRadius:"50%",background:c}}/>)}</div>
        <span style={{fontSize:11,color:t.textMuted,fontFamily:"'DM Mono',monospace",marginLeft:8}}>terminal · 90d</span>
      </div>
      <div style={{padding:"12px 14px",height:148,overflowY:"auto",display:"flex",flexDirection:"column",gap:3}}>
        {log.map((l,i)=><div key={i} style={{fontSize:12,color:lc[l.k],fontFamily:"'DM Mono',monospace",lineHeight:1.5}}>{l.v}</div>)}
        <div ref={bot}/>
      </div>
      <div style={{display:"flex",borderTop:`1px solid ${t.border}`,background:t.surfaceUp}}>
        <span style={{padding:"10px 12px",fontSize:13,color:t.textMuted,fontFamily:"'DM Mono',monospace"}}>$</span>
        <input value={inp} onChange={e=>setInp(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()}
          placeholder="PAGUEI 500"
          style={{flex:1,background:"transparent",border:"none",outline:"none",fontSize:12,color:t.text,fontFamily:"'DM Mono',monospace",caretColor:t.accent}}/>
        <button onClick={send} style={{padding:"8px 16px",background:"transparent",border:"none",color:t.accent,fontSize:14,cursor:"pointer"}}>↵</button>
      </div>
    </div>
  );
}

export default function App() {
  const [dark,setDark]=useState(true);
  const [tab,setTab]=useState("visao");
  const [data,setData]=useState(USER);
  const t=dark?DARK:LIGHT;

  const saldo=data.receita_mensal-data.despesas_mensais;
  const pct=((data.divida_inicial-data.divida_atual)/data.divida_inicial)*100;
  const meses=saldo>0?Math.ceil(data.divida_atual/saldo):null;
  const dtQuit=meses?new Date(Date.now()+meses*30*24*3600e3).toLocaleDateString("pt-BR",{month:"long",year:"numeric"}):null;
  const totalPago=data.pagamentos.reduce((s,p)=>s+p.valor,0);
  const pays=[...data.pagamentos].sort((a,b)=>new Date(b.data)-new Date(a.data));
  const diasR=Math.max(0,90-Math.floor((Date.now()-new Date(data.criado_em))/86400000));

  const handleCmd=(cmd,val)=>{
    if(cmd==="paguei"&&val>0) setData(d=>({...d,divida_atual:Math.max(0,d.divida_atual-val),pagamentos:[...d.pagamentos,{valor:val,data:new Date().toISOString().slice(0,10)}]}));
  };

  useEffect(()=>{
    const l=document.createElement("link");
    l.href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap";
    l.rel="stylesheet"; document.head.appendChild(l);
  },[]);

  const Card=({children,style})=>(<div style={{background:t.surface,border:`1px solid ${t.border}`,borderRadius:16,padding:"18px 16px",boxShadow:t.shadow,...style}}>{children}</div>);
  const Sec=({children})=>(<div style={{fontSize:13,fontWeight:600,color:t.text,marginBottom:14}}>{children}</div>);

  const TABS=[["visao","Geral"],["progresso","Progresso"],["projecao","Projeção"],["whatsapp","WhatsApp"],["terminal","Terminal"]];

  return (
    <div style={{minHeight:"100vh",background:t.bg,color:t.text,fontFamily:"'DM Sans',sans-serif",transition:"background .3s,color .3s"}}>
      <div style={{maxWidth:480,margin:"0 auto",padding:"0 14px 48px"}}>

        {/* HEADER */}
        <div style={{padding:"18px 0 14px",display:"flex",justifyContent:"space-between",alignItems:"flex-start",borderBottom:`1px solid ${t.border}`,marginBottom:14}}>
          <div>
            <div style={{fontSize:10,color:t.textMuted,fontFamily:"'DM Mono',monospace",letterSpacing:"0.1em",marginBottom:3}}>PAINEL FINANCEIRO · 90D</div>
            <div style={{fontSize:18,fontWeight:700,lineHeight:1.2}}>{data.nome}</div>
            <div style={{fontSize:11,color:t.textSub,marginTop:2}}>{data.telefone}</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{padding:"4px 10px",background:"#25D36618",border:"1px solid #25D36640",borderRadius:20,
              fontSize:9,color:"#25D366",fontFamily:"'DM Mono',monospace",fontWeight:600,
              display:"flex",alignItems:"center",gap:4}}>
              <div style={{width:5,height:5,borderRadius:"50%",background:"#25D366"}}/>WA ATIVO
            </div>
            <button onClick={()=>setDark(d=>!d)} style={{width:38,height:38,borderRadius:19,border:`1px solid ${t.border}`,background:t.surfaceUp,fontSize:16,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>{dark?"☀️":"🌙"}</button>
          </div>
        </div>

        {/* TABS */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:3,background:t.surfaceUp,padding:3,borderRadius:12,border:`1px solid ${t.border}`,marginBottom:16}}>
          {TABS.map(([id,label])=>(
            <button key={id} onClick={()=>setTab(id)} style={{
              padding:"7px 2px",borderRadius:9,
              background:tab===id?(id==="whatsapp"?"#25D366":t.accent):"transparent",
              border:"none",color:tab===id?"#fff":t.textSub,
              fontSize:10,fontWeight:tab===id?600:400,fontFamily:"'DM Sans',sans-serif",cursor:"pointer",transition:"all .18s"
            }}>{label}</button>
          ))}
        </div>

        {/* VISÃO GERAL */}
        {tab==="visao"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[{l:"Dívida Inicial",v:brl(data.divida_inicial),c:t.textSub},{l:"Dívida Atual",v:brl(data.divida_atual),c:t.red},
                {l:"Já Quitado",v:<AnimNum to={pct} format={v=>`${v.toFixed(1).replace(".",",")}%`}/>,c:t.green},
                {l:"Saldo Mensal",v:brl(saldo),c:saldo>=0?t.green:t.red,sub:saldo>=0?"Situação estável":"Situação instável"}
              ].map(({l,v,c,sub})=>(
                <div key={l} style={{background:t.surface,border:`1px solid ${t.border}`,borderRadius:14,padding:"14px",boxShadow:t.shadow}}>
                  <div style={{fontSize:10,color:t.textMuted,fontFamily:"'DM Mono',monospace",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:8}}>{l}</div>
                  <div style={{fontSize:19,fontWeight:700,color:c,lineHeight:1.1,wordBreak:"break-all"}}>{v}</div>
                  {sub&&<div style={{fontSize:10,color:t.textSub,marginTop:5}}>{sub}</div>}
                </div>
              ))}
            </div>
            <Card>
              <Sec>Progresso Geral</Sec>
              <div style={{display:"flex",alignItems:"center",gap:16,flexWrap:"wrap"}}>
                <Ring pct={pct} t={t}/>
                <div style={{flex:1,minWidth:160}}>
                  <Bar pct={pct} t={t}/>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginTop:14}}>
                    {[["Pago",brl(totalPago),t.green],["Restante",brl(data.divida_atual),t.amber]].map(([l,v,c])=>(
                      <div key={l} style={{padding:"10px",background:t.surfaceUp,borderRadius:10,border:`1px solid ${t.border}`}}>
                        <div style={{fontSize:9,color:t.textMuted,fontFamily:"'DM Mono',monospace",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.08em"}}>{l}</div>
                        <div style={{fontSize:13,fontWeight:600,color:c,wordBreak:"break-all"}}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
            <Card>
              <Sec>Estabilidade Financeira</Sec>
              <div style={{display:"inline-flex",alignItems:"center",gap:6,padding:"4px 12px",borderRadius:20,marginBottom:14,background:saldo>=0?t.greenSoft:t.redSoft,border:`1px solid ${saldo>=0?t.green:t.red}30`}}>
                <div style={{width:6,height:6,borderRadius:"50%",background:saldo>=0?t.green:t.red}}/>
                <span style={{fontSize:11,fontWeight:600,color:saldo>=0?t.greenText:t.redText,fontFamily:"'DM Mono',monospace"}}>{saldo>=0?"ESTÁVEL":"INSTÁVEL"}</span>
              </div>
              {[["Receita mensal",data.receita_mensal,t.text,false],["Despesas mensais",data.despesas_mensais,t.text,false],["Saldo disponível",saldo,saldo>=0?t.green:t.red,true]].map(([l,v,c,b])=>(
                <div key={l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:`1px solid ${t.borderLight}`}}>
                  <span style={{fontSize:13,color:t.textSub}}>{l}</span>
                  <span style={{fontSize:14,fontWeight:b?700:500,color:c}}>{brl(v)}</span>
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* PROGRESSO */}
        {tab==="progresso"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <Card>
              <Sec>Barra de Progresso</Sec>
              <div style={{fontSize:42,fontWeight:700,color:t.accent,lineHeight:1,marginBottom:4}}><AnimNum to={pct} format={v=>`${v.toFixed(1).replace(".",",")}%`}/></div>
              <div style={{fontSize:12,color:t.textSub,marginBottom:18}}>da dívida quitada</div>
              <Bar pct={pct} t={t}/>
              <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginTop:16}}>
                {[["Inicial",brl(data.divida_inicial),t.textSub],["Pago",brl(totalPago),t.green],["Saldo",brl(data.divida_atual),t.amber]].map(([l,v,c])=>(
                  <div key={l} style={{padding:"10px",background:t.surfaceUp,borderRadius:10,border:`1px solid ${t.border}`}}>
                    <div style={{fontSize:9,color:t.textMuted,fontFamily:"'DM Mono',monospace",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.08em"}}>{l}</div>
                    <div style={{fontSize:12,fontWeight:600,color:c,wordBreak:"break-all"}}>{v}</div>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <Sec>Histórico de Pagamentos</Sec>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {pays.map((p,i)=>{
                  const bw=Math.min(100,(p.valor/data.divida_inicial)*400);
                  return (
                    <div key={i} style={{padding:"12px",background:t.surfaceUp,border:`1px solid ${t.border}`,borderRadius:12}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{fontSize:11,color:t.textSub,fontFamily:"'DM Mono',monospace"}}>{new Date(p.data+"T12:00:00").toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"})}</span>
                        <span style={{fontSize:15,fontWeight:600,color:t.green}}>{brl(p.valor)}</span>
                      </div>
                      <div style={{marginTop:8,height:3,borderRadius:2,background:t.border,overflow:"hidden"}}>
                        <div style={{height:"100%",width:`${bw}%`,background:t.green,borderRadius:2,transition:"width 1s ease"}}/>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{marginTop:12,padding:"12px",background:t.greenSoft,borderRadius:12,border:`1px solid ${t.green}30`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:11,color:t.textSub,fontFamily:"'DM Mono',monospace"}}>TOTAL PAGO</span>
                <span style={{fontSize:17,fontWeight:700,color:t.green}}>{brl(totalPago)}</span>
              </div>
            </Card>
          </div>
        )}

        {/* PROJEÇÃO */}
        {tab==="projecao"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <Card>
              <Sec>Projeção de Quitação</Sec>
              {meses?(
                <>
                  <div style={{textAlign:"center",padding:"20px 0"}}>
                    <div style={{fontSize:10,color:t.textMuted,fontFamily:"'DM Mono',monospace",letterSpacing:"0.1em",marginBottom:8}}>ESTIMATIVA COM SALDO ATUAL</div>
                    <div style={{fontSize:68,fontWeight:700,color:t.accent,lineHeight:1}}><AnimNum to={meses}/></div>
                    <div style={{fontSize:14,color:t.textSub,marginTop:4}}>meses</div>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                    {[["Data prevista",dtQuit,t.accentText],["Saldo mensal",brl(saldo),t.green]].map(([l,v,c])=>(
                      <div key={l} style={{padding:"12px",background:t.surfaceUp,borderRadius:12,border:`1px solid ${t.border}`}}>
                        <div style={{fontSize:9,color:t.textMuted,fontFamily:"'DM Mono',monospace",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.08em"}}>{l}</div>
                        <div style={{fontSize:13,fontWeight:600,color:c,textTransform:"capitalize"}}>{v}</div>
                      </div>
                    ))}
                  </div>
                </>
              ):(
                <div style={{textAlign:"center",padding:"32px",color:t.red,fontSize:13}}>Saldo negativo — ajuste receita ou despesas.</div>
              )}
            </Card>
            <Card>
              <Sec>Simulador de Aceleração</Sec>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {[0,500,1000,2000].map(extra=>{
                  const m=saldo>0?Math.ceil(data.divida_atual/(saldo+extra)):null;
                  const dt=m?new Date(Date.now()+m*30*24*3600e3).toLocaleDateString("pt-BR",{month:"short",year:"numeric"}):"—";
                  const isBase=extra===0;
                  return (
                    <div key={extra} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px",background:isBase?t.surfaceUp:t.accentSoft,border:`1px solid ${isBase?t.border:t.accent+"35"}`,borderRadius:12}}>
                      <div>
                        <div style={{fontSize:12,fontWeight:500,color:isBase?t.textSub:t.accentText}}>{isBase?"Ritmo atual":`+ ${brl(extra)}/mês`}</div>
                        <div style={{fontSize:11,color:t.textMuted,marginTop:2,textTransform:"capitalize"}}>{dt}</div>
                      </div>
                      <div style={{fontSize:26,fontWeight:700,color:isBase?t.textSub:t.accent}}>{m?`${m}m`:"—"}</div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {/* WHATSAPP */}
        {tab==="whatsapp"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{padding:"12px 14px",background:"#25D36612",border:"1px solid #25D36635",borderRadius:12,display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:36,height:36,borderRadius:10,background:"#25D36620",border:"1px solid #25D36640",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>📱</div>
              <div>
                <div style={{fontSize:12,fontWeight:600,color:"#25D366"}}>WhatsApp Cloud API · Ativo</div>
                <div style={{fontSize:10,color:t.textSub,fontFamily:"'DM Mono',monospace"}}>Meta v19.0 · /api/webhook/whatsapp</div>
              </div>
            </div>
            <Card><Sec>Fluxo de Integração</Sec><FlowDiagram t={t}/></Card>
            <Card style={{padding:"16px 14px"}}><Sec>Simulador de Chat</Sec><WAChat onCmd={handleCmd} t={t}/></Card>
            <Card>
              <Sec>Comandos Disponíveis</Sec>
              <div style={{display:"flex",flexDirection:"column",gap:5}}>
                {[["STATUS","Resumo + link do painel"],["PAGUEI {valor}","Registra pagamento"],["SALARIO {valor}","Atualiza salário"],["GASTO {valor} {desc}","Despesa avulsa"],["RECEITA {valor} {desc}","Receita extra"],["DIVIDA {val} {parc} {desc}","Cria dívida amortizável"],["FIXA {valor} {desc}","Obrigação fixa recorrente"]].map(([cmd,desc])=>(
                  <div key={cmd} style={{display:"flex",gap:10,padding:"8px 12px",background:t.surfaceUp,borderRadius:8,border:`1px solid ${t.border}`}}>
                    <span style={{fontSize:10,color:"#25D366",minWidth:130,fontWeight:600,fontFamily:"'DM Mono',monospace",flexShrink:0}}>{cmd}</span>
                    <span style={{fontSize:10,color:t.textSub}}>{desc}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card><Sec>Checklist de Configuração</Sec><EnvChecklist t={t}/></Card>
          </div>
        )}

        {/* TERMINAL */}
        {tab==="terminal"&&(
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div style={{padding:"11px 13px",background:t.amberSoft,border:`1px solid ${t.amber}35`,borderRadius:12,fontSize:12,color:t.amberText}}>
              💬 Simule comandos WhatsApp — alterações refletem em tempo real.
            </div>
            <Terminal onCmd={handleCmd} t={t}/>
            <Card>
              <Sec>Referência de Comandos</Sec>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {[["STATUS","Resumo + link do painel"],["PAGUEI {valor}","Registra pagamento"],["RECEITA {valor}","Atualiza receita"],["DESPESA {valor}","Atualiza despesas"],["RESET","Reinicia dados"]].map(([cmd,desc])=>(
                  <div key={cmd} style={{display:"flex",gap:10,padding:"9px 12px",background:t.surfaceUp,borderRadius:8,border:`1px solid ${t.border}`}}>
                    <span style={{fontSize:11,color:t.accent,minWidth:130,fontWeight:500,fontFamily:"'DM Mono',monospace"}}>{cmd}</span>
                    <span style={{fontSize:11,color:t.textSub}}>{desc}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* FOOTER */}
        <div style={{marginTop:28,paddingTop:14,borderTop:`1px solid ${t.border}`,display:"flex",justifyContent:"space-between"}}>
          <span style={{fontSize:10,color:t.textMuted,fontFamily:"'DM Mono',monospace"}}>/user/{data.id}</span>
          <span style={{fontSize:10,color:t.textMuted,fontFamily:"'DM Mono',monospace"}}>{pays.length} pgtos · {diasR}d restantes</span>
        </div>
      </div>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0}
        button{font-family:inherit}
        input::placeholder{color:${t.textMuted}}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:${t.border};border-radius:2px}
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
      `}</style>
    </div>
  );
}
