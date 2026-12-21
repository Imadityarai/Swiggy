const ink='#20221f',orange='#c44809',green='#08684e',grey='#585e60',cream='#fff5e9',white='#ffffff';
let page=0,budget=70,meal=0,item=0,count=3,expiry=0;
const meals=['Aloo jeera, rice & roti','Dal, rice & paneer','Rajma & jeera rice'],food=['Paneer tikka','Cucumber raita','Sprout chaat'],price=[60,35,45];
function scene(){
let a=[],t=(y,s,z=16,b=0,c=ink,x=24)=>a.push(['t',x,y,s,z,b,c]),r=(x,y,w,h,c,d=12)=>a.push(['r',x,y,w,h,c,d]),btn=(y,s,id,c=orange,x=24,w=352)=>{r(x,y,w,52,c);t(y+33,s,17,1,white,x+17);a.push(['b',x,y,w,52,id,s])},line=(y,l,v)=>{t(y,l,16,0,grey);t(y,v,17,1,ink,302)},cost=price[item]+8;
r(0,0,400,780,white,0);t(37,'MessMate',24,1,orange);t(36,'NIT Patna',15,1,ink,300);r(0,55,400,1,'#deded8',0);
if(page===0){
a.push(['image',0,56,400,194]);t(284,'TONIGHT’S DINNER',13,1,orange);t(322,'What’s on the mess menu?',26,1);
meals.forEach((m,i)=>btn(345+i*60,(i===meal?'✓   ':'     ')+m,'m'+i,i===meal?green:'#525856'));
t(562,'My limit, including delivery',18,1);btn(580,'−','minus',ink,24,58);t(617,'₹'+budget,30,1,ink,160);btn(580,'+','plus',ink,318,58);btn(667,'Find sides within my limit','next');
}else if(page===1){
t(97,'Sides for your dinner',27,1);t(129,meals[meal]+'   /   ₹'+budget+' limit',16,0,grey);
t(174,'Gate Kitchen',20,1);t(200,'Five students split a ₹40 delivery fee.',16,0,grey);
[meal,...[0,1,2].filter(i=>i!==meal)].forEach((i,j)=>{let y=226+j*123,ok=price[i]+8<=budget;r(24,y,352,111,ok?'#ebf6ef':'#f5f4f1');t(y+30,food[i],19,1,ink,39);t(y+55,(j===0?'Menu pick    ':'')+'₹'+(price[i]+40)+' solo',15,0,grey,39);t(y+84,'₹'+(price[i]+8)+' in a group',17,1,ok?green:grey,39);if(ok)btn(y+28,'Select','i'+i,green,268,94);else t(y+61,'Over limit',15,1,grey,276)});
t(625,'Each group price includes ₹8 for delivery.',15,0,grey);btn(667,'Change menu or limit','home',ink);
}else if(page===2){
t(100,'Hostel dinner cart',28,1);t(132,'Gate Kitchen   /   Main gate   /   7:30 pm',16,0,grey);
r(24,163,352,157,cream);t(207,count+' of 5 students',27,1,ink,42);for(let k=0;k<5;k++)r(42+k*64,231,54,10,k<count?green:'#ded5c8',5);
t(284,count===5?'Group full. Review your share.':'Time left   '+clock(),18,1,green,42);
t(365,food[item],22,1);line(405,'Solo total','₹'+(price[item]+40));line(441,'With five students','₹'+cost);line(477,'You save','₹32');
t(527,'If the group falls short, you pay ₹0.',16,1,green);t(557,'This demo simulates other students.',15,0,grey);
if(count<5){btn(591,'Simulate a student joining','join');btn(656,'End window early','expire',ink,24,203);btn(656,'Leave','back',grey,238,138)}else{btn(591,'Review my share','review');btn(656,'Leave cart','back',ink)}
}else if(page===3){
t(103,'Review your share',28,1);t(138,'Five separate payments, one pickup.',17,0,grey);r(24,175,352,155,cream);t(216,'Gate Kitchen',22,1,ink,42);t(253,'NIT Patna main gate',18,1,ink,42);t(291,'Today at 7:30 pm',17,0,grey,42);
line(383,food[item],'₹'+price[item]);line(426,'Delivery (₹40 ÷ 5)','₹8');line(470,'Your total','₹'+cost);line(513,'Left in your limit','₹'+(budget-cost));t(567,'No real payment or order will be made.',16,0,grey);btn(595,'Confirm ₹'+cost+' in demo','pay');btn(660,'Leave cart','back',ink)
}else{
let ok=page===4;t(112,ok?'Order confirmed':'Window closed',30,1);t(154,ok?'All five students confirmed.':'The group needed five students.',18,0,grey);
r(24,197,352,200,'#ebf6ef');t(242,ok?'YOUR PICKUP CODE':'AMOUNT CHARGED',14,1,green,44);t(313,ok?'MM 425':'₹0',48,1,green,44);t(361,ok?'Main gate at 7:30 pm':'Your budget is unchanged.',18,1,ink,44);
if(ok){line(456,food[item],'₹'+cost);line(500,'Saved vs. solo','₹32');t(555,'Show your code for your labelled box.',16,0,grey)}else{t(456,'Try another cart or stick with the mess.',16,0,grey)}
btn(646,'Start again','home')}
t(757,'Student prototype     /     Simulated orders',14,0,grey,62);return a}
function clock(){let s=Math.max(0,Math.ceil((expiry-Date.now())/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function act(id){if(!scene().some(v=>v[0]==='b'&&v[5]===id))return;
if(/^m\d/.test(id))meal=+id[1];if(id==='minus')budget=Math.max(40,budget-5);if(id==='plus')budget=Math.min(200,budget+5);
if(id==='next'||id==='back')page=1;if(id==='home')page=0;
if(/^i\d/.test(id)){item=+id[1];count=3;expiry=Date.now()+1800000;page=2}
if(id==='join')count++;if(id==='expire')page=5;if(id==='review')page=3;if(id==='pay')page=4}
if(typeof document!=='undefined'){
function render(){document.querySelector('svg').innerHTML=scene().map(([k,x,y,w,h,c,d])=>k==='r'?'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+d+'" fill="'+c+'"/>':k==='t'?'<text x="'+x+'" y="'+y+'" font-size="'+h+'" font-weight="'+(c?700:400)+'" fill="'+d+'">'+w.replaceAll('&','&amp;')+'</text>':k==='image'?'<image href="'+photo+'" x="0" y="56" width="400" height="194" preserveAspectRatio="xMidYMid slice"/>':'<rect role="button" tabindex="0" aria-label="'+d.replaceAll('&','&amp;')+'" data-id="'+c+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12" fill="transparent"/>').join('')}
function hit(e){if(e.target.dataset.id){act(e.target.dataset.id);render()}}
document.onclick=hit;document.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();hit(e)}};render();setInterval(()=>{if(page===2&&count<5){if(Date.now()>=expiry){page=5;render()}else document.querySelectorAll('text').forEach(n=>{if(n.textContent.startsWith('Time left'))n.textContent='Time left   '+clock()})}},1000)
}
