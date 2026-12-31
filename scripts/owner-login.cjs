// Run inside the app container with Railway SSH. Request a normal Auth.js link.
const fs=require('node:fs');
(async()=>{
 const url=process.env.NEXTAUTH_URL;
 if(!url.startsWith('https://')||process.env.PRIVATE_LOGIN!=='1')throw Error('Expected private login')
 const api='http://127.0.0.1:'+process.env.PORT+'/api/auth/'
 const r=await fetch(api+'csrf',{headers:{'x-forwarded-proto':'https','x-forwarded-host':new URL(url).host}})
 const cookie=r.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ')
 const body=new URLSearchParams({csrfToken:(await r.json()).csrfToken,email:process.env.ALLOWED_EMAILS,callbackUrl:url+'/archive'})
 fs.rmSync('/tmp/owner-login',{force:true})
 const response=await fetch(api+'signin/resend',{method:'POST',body,headers:{cookie,'X-Auth-Return-Redirect':'1','x-forwarded-proto':'https','x-forwarded-host':new URL(url).host}})
 const info=await response.json()
 if(!fs.existsSync('/tmp/owner-login')) throw Error('Sign-in failed: '+new URL(info.url).pathname)
 const link=fs.readFileSync('/tmp/owner-login','utf8')
 fs.unlinkSync('/tmp/owner-login')
 if(!link.startsWith(url+'/api/auth/callback/resend?'))throw Error('Unexpected origin')
 console.log(link)
})().catch(e=>{console.error(e.message);process.exitCode=1})
