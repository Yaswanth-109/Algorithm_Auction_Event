"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import { getApiBase } from "../lib/api";
import { teamDisplayName } from "../lib/team-labels";

const api = getApiBase();
type TeamData = { id:string; teamCode:string; name:string; startedAt:string|null; credits:number; reservedCredits:number; availableCredits:number; users:{id:string;email:string;teamSlot:number|null;active:boolean}[] };
type Snapshot = { team:TeamData; event:{id:string;name:string;status:string;codingRoundOpen:boolean}|null };

export default function DashboardPage(){
  const router=useRouter();
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [connection,setConnection]=useState(false);
  const [presence,setPresence]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  const load=useCallback(async()=>{
    const session=await fetch(`${api}/api/auth/session`,{credentials:"include"});
    if(!session.ok){router.replace("/");return;}
    const identity=(await session.json()).user as {role:string};
    if(identity.role!=="TEAM"){router.replace("/admin");return;}
    const response=await fetch(`${api}/api/team`,{credentials:"include"});
    if(response.status===401){router.replace("/");return;}
    const body=await response.json();
    if(!response.ok)throw new Error(body.error??"Could not load team dashboard");
    setSnapshot(body);
  },[router]);

  useEffect(()=>{load().catch(error=>setMessage(error instanceof Error?error.message:"Could not load team dashboard"));},[load]);
  useEffect(()=>{
    const socket:Socket=io(api,{withCredentials:true,transports:["websocket"]});
    socket.on("connect",()=>setConnection(true));
    socket.on("disconnect",()=>setConnection(false));
    socket.on("team.presence.snapshot",(members:{teamId:string;connectedMembers:string[]}[])=>{
      const current=members.find(member=>member.teamId===snapshot?.team.id);
      if(current)setPresence(current.connectedMembers);
    });
    socket.on("team.presence",(data:{teamId:string;connectedMembers:string[]})=>{
      if(data.teamId===snapshot?.team.id)setPresence(data.connectedMembers);
    });
    socket.on("team.updated",()=>void load());
    socket.on("event.updated",()=>void load());
    return()=>{socket.disconnect();};
  },[load,snapshot?.team.id]);

  async function action(path:string){
    setBusy(true);setMessage("");
    try{
      const response=await fetch(`${api}${path}`,{method:"POST",credentials:"include"});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error??"Action could not be completed");
      await load();
      return data;
    }catch(error){setMessage(error instanceof Error?error.message:"Action failed");return null;}
    finally{setBusy(false);}
  }
  async function logout(){await fetch(`${api}/api/auth/logout`,{method:"POST",credentials:"include"});router.replace("/");}
  async function startCoding(){const result=await action("/api/team/coding-round/start");if(result)router.push("/problems");}

  if(!snapshot)return <main className="workspace-loading"><div className="loading-mark">A</div><p>CONNECTING TO YOUR TEAM…</p>{message&&<p className="error-banner">{message}</p>}</main>;
  const {team,event}=snapshot;
  const connected=team.users.filter(user=>presence.includes(user.id)).length;
  const canStartTeamSession=event?.status==="READY"||event?.status==="LIVE";
  if(!team.startedAt)return <main className="start-screen"><header className="workspace-nav"><a className="brand" href="/dashboard"><span className="brand-mark">A</span> ALGORITHM <b>AUCTION</b></a><div className="start-nav-actions"><button onClick={()=>router.push("/leaderboard")} className="text-button">LEADERBOARD ↗</button><button onClick={logout} className="text-button">SIGN OUT ↗</button></div></header><section className="start-card"><div className="eyebrow"><span/> {canStartTeamSession?`EVENT ${event?.status}`:"WAITING FOR ADMIN"}</div><div className="start-orb">{teamDisplayName(team.teamCode,team.name).replace("Team ","")}</div><p className="kicker">{teamDisplayName(team.teamCode,team.name)}</p><h1>Make your<br/><em>first move.</em></h1><p className="muted">{canStartTeamSession?"The administrator has set the event ready. Start your team session to view the event content.":"Your team space is ready. The Start button will activate when the administrator sets the event to READY."}</p><div className="member-list">{team.users.map(member=><span key={member.id}><i className={presence.includes(member.id)?"online":""}/>{member.email}<small>{presence.includes(member.id)?"ONLINE":"OFFLINE"}</small></span>)}</div><button className="primary-button" disabled={busy||!canStartTeamSession} onClick={async()=>{const result=await action("/api/team/start");if(result)router.push("/published");}}>{busy?"STARTING TEAM SESSION…":canStartTeamSession?"START TEAM SESSION":"WAITING FOR ADMIN"} <b>↗</b></button>{message&&<p className="error-banner">{message}</p>}</section></main>;

  return <main className="dashboard-shell">
    <header className="workspace-nav"><a className="brand" href="/dashboard"><span className="brand-mark">A</span> ALGORITHM <b>AUCTION</b></a><div className="nav-mid"><span className="team-tag">{teamDisplayName(team.teamCode,team.name)}</span></div><div className="nav-actions"><span className="credit-chip"><i/> {team.availableCredits.toLocaleString()} <small>CREDITS</small></span><button className="nav-link" onClick={()=>router.push("/leaderboard")}>LEADERBOARD</button><span className={`connection-tag ${connection?"":"offline"}`}><i/>{connection?`${connected} / 2 MEMBERS`:"RECONNECTING"}</span><button onClick={logout} className="text-button">EXIT ↗</button></div></header>
    <section className="dashboard-heading"><div><p className="eyebrow"><span/> TEAM EVENT HOME</p><h1>Welcome to the<br/><em>event floor.</em></h1></div><div className="event-status"><span className={`status-dot ${event?.status==="LIVE"?"live":""}`}/><b>{event?.status??"WAITING"}</b><small>{event?.name??"EVENT NOT CONFIGURED"}</small></div></section>
    {message&&<div className="toast-message" role="status">{message}<button onClick={()=>setMessage("")}>×</button></div>}
    <section className="published-catalog" aria-labelledby="team-pages-heading"><div className="section-heading catalog-heading"><div><span className="section-index">TEAM PAGES</span><h2 id="team-pages-heading">Follow the event on screen.</h2></div><span className="live-label"><i/> LIVE EVENT SYNC</span></div><div className="catalog-groups team-home-links">
      <button className="published-card team-home-link" onClick={()=>router.push("/published")}><div className="published-card-body"><span className="section-index">01 · EVENT CONTENT</span><h4>Published cards and algorithms</h4><p>Browse the content released by the administrator.</p><b>OPEN PUBLISHED CONTENT ↗</b></div></button>
      <button className="published-card team-home-link" onClick={()=>router.push("/display")}><div className="published-card-body"><span className="section-index">02 · LIVE DISPLAY</span><h4>Event display</h4><p>See the power card or algorithm currently shown by the administrator.</p><b>OPEN EVENT DISPLAY ↗</b></div></button>
      <button className="published-card team-home-link" onClick={()=>router.push("/allocations")}><div className="published-card-body"><span className="section-index">03 · YOUR TEAM</span><h4>My allotments</h4><p>Review the power cards and algorithms assigned to your team.</p><b>VIEW MY ALLOTMENTS ↗</b></div></button>
      <button className="published-card team-home-link" onClick={()=>router.push("/problems")}><div className="published-card-body"><span className="section-index">04 · CODING ROUND</span><h4>Algorithm assignments</h4><p>Open your team’s coding workspace when the round is active.</p><b>OPEN ASSIGNMENTS ↗</b></div></button>
    </div></section>
    <section className="coding-cta"><div><span className="section-index">CODING ROUND</span><h2>{event?.codingRoundOpen?"Your team can start coding.":"Waiting for the coding round."}</h2><p>{event?.codingRoundOpen?"Open your assigned algorithms to begin or continue your team’s work.":"The administrator will open the coding round when it is time to begin."}</p></div><button className="primary-button" disabled={busy||!event?.codingRoundOpen||event.status!=="LIVE"} onClick={()=>void startCoding()}>{busy?"OPENING ASSIGNMENTS…":"GO TO ASSIGNMENTS"} <b>↗</b></button></section>
    <footer className="workspace-footer"><span>ALGORITHM AUCTION <i>· {teamDisplayName(team.teamCode,team.name)}</i></span><span>REAL-TIME EVENT SYNC <b className={connection?"connected":""}>●</b></span></footer>
  </main>;
}
