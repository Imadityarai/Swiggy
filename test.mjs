import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('.tools',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage({viewport:{width:1280,height:840}})
 p.setDefaultTimeout(5000)
 const snap=async name=>{await p.waitForTimeout(280);await p.screenshot({path:'.tools/'+name+'.png'})}
 const click=async name=>{await p.getByRole('button',{name}).click();await p.waitForTimeout(200)}
 const see=async t=>p.locator('article').getByText(t,{exact:false}).first().waitFor()
 await p.goto('http://127.0.0.1:3497')
 await p.getByText('get_dinner_slot').waitFor()
 await snap('home')
 await click('Find sides');await see('Pick a side');await snap('browse')
 await click('Paneer bhurji');await see('2 more to go');await snap('join')
 await click('Simulate 2');await see('Confirm your share');await snap('pay')
 await click('Simulate 1');await see('Finding');await snap('drop')
 await see('Waitlist #1');await snap('rescue')
 await click('Confirm ₹92');await see('OTP 4829');await snap('pass')
 await p.waitForTimeout(6500);await see('✓ 7:30');await snap('ready')
 await click('Reset');await click('Rajma');await click('Find sides');await click('Dal makhani');await click('Simulate window');await see('₹0 charged');await snap('closed')
 await p.setViewportSize({width:375,height:812})
 await click('Start again');await snap('mobile')
 await click('Lower budget');await click('Find sides');await see('No sides fit');await click('Raise budget')
 await click('Egg curry');await click('Simulate 2');await click('Confirm ₹92');await see('OTP 4829')
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 console.log('Desktop and mobile journeys passed')
}finally{await browser.close()}
