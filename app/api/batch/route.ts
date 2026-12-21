import {initial,transition,State} from '../../model'
const sessions=new Map<string,State>()
export async function POST(request:Request){
 try{
 const {id,action,value}=await request.json()
 if(action==='init'){
   const key=crypto.randomUUID()
   const state=transition(initial(),'init',0)
   if(sessions.size>=500)sessions.delete(sessions.keys().next().value!)
   sessions.set(key,state)
   return Response.json({id:key,state})
 }
 const old=sessions.get(id)
 if(!old)return new Response(null,{status:404})
 const state=transition(old,action,value)
 sessions.set(id,state)
 return Response.json({id,state})
 }catch{return new Response(null,{status:400})}
}
