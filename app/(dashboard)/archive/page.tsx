import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { getPrimaryWorkspace } from "@/lib/workspace";
import { notFound } from "next/navigation";

type Flow = {name:string,source:string,sourceStatus:string,sourceSummary:string[],view?:string,dmMessage?:string,postUrl?:string};
export default async function Archive({searchParams}:{searchParams:Promise<{q?:string}>}){
 const user=(await auth())?.user;
 if(!user?.id) notFound();
 const workspace=await getPrimaryWorkspace(user.id);
 if(!workspace || workspace.ownerId!==user.id) notFound();
 const where={workspaceId:workspace.id};
 const data=await prisma.manychatArchive.findMany({where:{...where,kind:{in:["flow","count"]}},orderBy:{source:"desc"}});
 const contacts=await prisma.manychatArchive.count({where:{...where,kind:"contact"}});
 const flows=data.filter(x=>x.kind==="flow").map(x=>x.payload as unknown as Flow);
 const counts=data.filter(x=>x.kind==="count").map(x=>x.payload as unknown as {group:string,name:string,count:string});
 const query=String((await searchParams).q??"").trim();
 const shown=flows.filter(f=>JSON.stringify(f).toLowerCase().includes(query.toLowerCase()));
 return <main className="mx-auto max-w-4xl space-y-6 p-5">
 <header><p className="text-xs uppercase tracking-widest text-muted">Migration · Owner only</p>
 <h1 className="text-3xl font-semibold my-2">ManyChat archive</h1>
 <p className="text-sm text-muted">Source statuses describe ManyChat at export. Archived records cannot trigger messages.</p></header>
 <div className="grid grid-cols-3 gap-3">{[[flows.length,"Flow summaries"],[counts.length,"Audience counts"],[contacts,"Contacts imported"]].map(([n,label])=><div key={label} className="rounded-lg border border-border p-4"><p className="text-2xl font-semibold">{n}</p><p className="text-sm text-muted">{label}</p></div>)}</div>
 <details className="rounded-lg border border-border p-4"><summary className="cursor-pointer font-medium">Tags, widgets and sequences</summary>
 {counts.map(c=><div key={c.group+c.name} className="flex justify-between gap-4 text-sm mt-3"><span>{c.group} · {c.name}</span><strong>{c.count}</strong></div>)}</details>
 <form className="flex gap-2"><input className="min-w-0 flex-1 rounded border border-border p-2" name="q" defaultValue={query} placeholder="Search by campaign, keyword or message" aria-label="Search flows"/><button className="rounded bg-foreground text-background px-4">Search</button></form>
 <p className="text-sm text-muted">{shown.length} results</p>
 <div>{shown.map(f=><details key={f.source} className="border-b border-border py-4"><summary className="cursor-pointer font-medium"><span className="float-right ml-3 text-xs text-muted">{f.sourceStatus}</span>{f.name}</summary>
 <div className="pl-4 text-sm space-y-2 mt-3"><p>{f.sourceSummary.join(" · ")}</p>
 {f.view?<pre className="whitespace-pre-wrap break-words font-sans">{f.view}</pre>:f.dmMessage?<p>{f.dmMessage}</p>:<p className="text-muted">Message steps unavailable</p>}
 <a className="underline" target="_blank" rel="noreferrer" href={f.source}>Review in ManyChat ↗</a></div></details>)}</div></main>
}
