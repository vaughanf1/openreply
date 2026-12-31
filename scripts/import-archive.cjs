const {Client}=require("pg"),fs=require("fs");
const db=new Client({connectionString:process.env.DATABASE_URL});
async function run(){
 const [email,path]=process.argv.slice(2)
 if(!email || !path) throw Error("Pass workspace owner email and archive directory")
 const read=f=>JSON.parse(fs.readFileSync(path+"/"+f,"utf8"))
 const flows=read("staging.json"),meta=read("archive-1.json")
 if(!flows.length||flows.some(x=>!x.source.startsWith("https://app.manychat.com/fb3661030/cms/")||x.isActive!==false))throw Error("Unexpected flow data")
 await db.connect()
 const {rows}=await db.query('SELECT w.id FROM "Workspace" w JOIN "User" u ON u.id=w."ownerId" WHERE u.email=$1',[email])
 if(rows.length!==1)throw Error("Expected exactly one matching owned workspace")
 const id=rows[0].id
 await db.query("BEGIN")
 const store=async(kind,key,x)=>db.query('INSERT INTO "ManychatArchive" ("workspaceId",kind,source,payload) VALUES ($1,$2,$3,$4) ON CONFLICT ("workspaceId",kind,source) DO UPDATE SET payload="ManychatArchive".payload || EXCLUDED.payload',[id,kind,key,JSON.stringify(x)])
 for(const x of flows)await store("flow",x.source,x)
 let group="Tag"
 for(let s of meta){
  s=s.replace(/^\d+ text /,"")
  if(["Widgets","Sequences"].includes(s)){group=s;continue}
  const m=s.match(/^(.+) ([\d,]+)$/)
  if(m)await store("count",group+" "+m[1],{group,name:m[1],count:m[2]})
 }
 if(fs.existsSync(path+"/views.json"))for(const [url,view] of Object.entries(read("views.json"))){
  if(!flows.some(f=>f.source===url)||typeof view!=="string")throw Error("Invalid source")
  await store("flow",url,{view})
 }
 if(fs.existsSync(path+"/contacts.json"))for(const [key,fields] of Object.entries(read("contacts.json"))){
  if(!key.trim())throw Error("Missing contact ID")
  await store("contact",key,{fields})
 }
 console.table((await db.query('SELECT kind,count(*) FROM "ManychatArchive" WHERE "workspaceId"=$1 GROUP BY kind',[id])).rows)
 await db.query("COMMIT")
}
run().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.end())
