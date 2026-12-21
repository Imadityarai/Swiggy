Add-Type -AssemblyName System.Speech
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice.Rate = 1
$lines = @(
"At N I T Patna, our team saw students reach for snacks when dinner felt repetitive. Could five people share delivery for just the extra dish? Mess Mate tests that idea.",
"The campus pilot lets separate students reserve places in one group. It collects no money. If the service is unavailable or dinner has ended, demo mode runs in the browser.",
"Tonight I have a hundred rupees. I'll try a lower limit first. At ninety rupees, even the cheapest option is over budget.",
"Back at a hundred, I can see two choices. I want vegetarian food, so I choose paneer. Eighty for the dish, four for tax, and eight for delivery.",
"Three students have joined. We need five. One kitchen serves the whole group so we avoid splitting demand between restaurants. Let's fill six seats and the waiting list.",
"One student leaves. The next person in line takes the seat and still needs to confirm. I'll confirm my own share. The kitchen hasn't received a confirmed batch yet.",
"The other students confirm. The kitchen can now review a single list. The economics panel models the actual mix of dishes. With five eighty rupee sides, increasing rider pay from sixty five to eighty five rupees would erase the margin. Here we have six students. I accept the batch and mark it ready.",
"My pass shows a bag number and a one time code. Staff enter that code at handoff. After collection, it disappears.",
"What if nobody else joins? I'll reset the demo, reserve the same side, and let the window close. Three students are too few. No money changes hands.",
"Back in the shared pilot, a private poll asks students to compare the side with a cheaper snack and their prepaid meal. Repeat reservations and actual collection would provide stronger evidence."
)
for($i=0;$i -lt $lines.Count;$i++){
 $voice.SetOutputToWaveFile((Join-Path $PWD ".tools/voice$i.wav"))
 $voice.Speak($lines[$i])
 $voice.SetOutputToNull()
}
$voice.Dispose()
