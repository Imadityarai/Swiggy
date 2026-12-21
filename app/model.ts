export const menus=['Aloo jeera, rice & roti','Dal, rice & paneer','Rajma & jeera rice']
export const bowls=[
 {name:'Paneer bhurji',portion:'180 g',kitchen:'Gate Kitchen',veg:true},
 {name:'Dal makhani & raita',portion:'200 g',kitchen:'Gate Kitchen',veg:true},
 {name:'Egg curry',portion:'2 eggs',kitchen:'Ashok Rajpath Tadka',veg:false}
]
export type Trace={method:string,food:boolean,params:object,result:object}
export function initial(){
 return {stage:'menu',menu:0,cap:100,sku:0,deadline:0,rescueAt:0,paidAt:0,rescued:false,trace:[] as Trace[]}
}
export type State=ReturnType<typeof initial>
export function transition(old:State,action:string,value:number,now=Date.now()){
 const s=structuredClone(old)
 function log(method:string,params:object,result:object,food=false){s.trace.unshift({method,params,result,food})}
 const slot={campus:'NIT Patna',gate:'Main Gate',slot:'19:30'}
 const batch={batch_id:'NITP-1930-'+(s.sku===2?'02':'01')}
 if(action==='init'){
   log('get_dinner_slot',{campus:slot.campus},{...slot,minimum:5,waitlist:2})
   return s
 }
 if((s.stage==='lobby'||s.stage==='pay')&&now>=s.deadline){
   log('close_batch',batch,{reason:s.stage==='lobby'?'Underfilled':'Payment expired',charged:0})
   s.stage='closed';return s
 }
 if(s.stage==='pay'&&s.rescueAt&&now>=s.rescueAt){
   log('backfill_from_waitlist',{...batch,slot:4},{user:'nitp_2419',confirmed:5})
   s.rescueAt=0;s.rescued=true
 }
 if(action==='tick')return s
 if(s.stage==='menu'&&action==='browse'&&Number.isInteger(value)&&menus[value]){
   s.menu=value;s.stage='browse'
   log('search_restaurants',slot,{kitchens:[bowls[0].kitchen,bowls[2].kitchen]},true)
   log('get_restaurant_menu',{slot:slot.slot},{bowls,price:80,gst:4,delivery:8},true)
 }else if(['menu','browse'].includes(s.stage)&&action==='budget'&&[80,90,100,110,120,130,140].includes(value)){
   s.cap=value
 }else if(s.stage==='browse'&&action==='back'){s.stage='menu'}
 else if(s.stage==='browse'&&action==='join'&&s.cap>=92&&Number.isInteger(value)&&bowls[value]){
   s.sku=value;s.stage='lobby';s.deadline=now+1200000
   log('join_slot',{...slot,sku:bowls[value].name,kitchen:bowls[value].kitchen},{batch_id:'NITP-1930-'+(value===2?'02':'01'),joined:3,minimum:5})
 }else if(s.stage==='lobby'&&action==='expire'){
   s.deadline=now;return transition(s,'tick',0,now)
 }else if(s.stage==='lobby'&&action==='fill'){
   s.stage='pay';s.deadline=now+300000
   log('open_5min_upi_window',batch,{joined:5,waitlisted:2})
   log('update_food_cart',{sku:bowls[s.sku].name},{total:92,currency:'INR'},true)
 }else if(s.stage==='pay'&&!s.rescueAt&&action==='drop'&&!s.rescued){
   s.rescueAt=now+1500;log('payment_dropout',batch,{vacant:4})
 }else if(s.stage==='pay'&&!s.rescueAt&&action==='pay'){
   s.stage='pass';s.paidAt=now
   log('place_food_order',{...batch,amount:92},{order:'DEMO-03'},true)
   log('check_payment_status',{order:'DEMO-03'},{status:'simulated_success'},true)
   log('issue_bag_otp',batch,{bag:3,otp:'4829'})
 }else throw Error('Invalid action')
 return s
}
