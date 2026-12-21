# MessMate

A private, single-campus concept test. No real payments, restaurant orders or dispatch. The pilot menu and prices are examples. The PDF and recorded walkthrough are in submission.

## Run

Use Node 22.18+ with built-in SQLite support. The tested machine runs Node 26 and Chrome.

```powershell
npm.cmd ci
npm.cmd run invites
npm.cmd run build
npm.cmd start -- -p 3622
```

Open http://127.0.0.1:3622. On this machine invites already exist. Skip invite creation when restarting. The generator refuses to overwrite them.

## Two modes

- **Campus pilot** stores one shared batch per IST day in .pilot/pilot.sqlite. Use separate browser profiles or private contexts for different students. Each student signs in with one code from .pilot/private.txt. The first line is the staff code. Enter only the code after the space. These are reusable private bearer credentials, not verified university identities. Session cookies expire after 24 hours. Refresh or sign back in with the same code to recover a reservation.
- **Demo mode** is the top-left button. It works after the page has loaded even if the batch API fails. It uses a separate in-browser group, clears on exit or refresh and does not modify pilot data. A first page load still needs Next.js. Exiting the demo resumes the shared view. A pilot request already sent may finish while in demo. Check the shared status before retrying.

## Demo walkthrough

1. Click Demo mode. Keep the ₹100 cap and choose paneer bhurji.
2. In Demo controls, select Fill seats & waitlist. Simulate one or two departures. Each replacement has to confirm.
3. Confirm your own share, then choose Confirm other students. Adjust the projected rider payout in Batch economics. Accept as kitchen and mark ready at the gate.
4. Enter the displayed six-digit code in the staff simulation and verify collection.
5. Reset, reserve a side and end the join window early to see a failed group. Try cancellation during kitchen review or a missed collection after preparation.

## Shared pilot

One proposed partner kitchen and Main Gate keep demand together. The pilot accepts six participants plus two waiting. Joining opens at 6:35 pm IST. Five people must be present at 6:55. Only waitlisted students can fill vacancies during confirmation. Before the cutoff you can change a side without losing your place. Once all seated participants confirm and there are at least five, the roster locks. At 7 pm only confirmed seats count. Fewer than five closes the group without charging anyone.

Staff have until 7:05 pm to accept. The target handoff is 7:30 pm. The preparation timeout is 7:40 pm and collection expires at 7:45 pm. Staff enter a bag number and its one-use code. Staff do not see student codes. Deadlines are evaluated on requests. An open page polls every three seconds. There are no external notifications or background workers.

The optional poll records the latest choice per invite. Staff see aggregate results. It is a small concept test. No survey results have been supplied. Validate participation, willingness to pay, operator permissions and kitchen economics before any paid trial.

## Data and integration limits

Keep .pilot and .env.local private. Use local persistent storage on one machine. This design does not support stateless serverless hosts or multiple independent disks. SQLite serializes writes. Old batches, poll entries and replay records are pruned on daily rollover or changing batch activity. Backups and the invite list require separate handling.

Optional restaurant discovery uses the [Swiggy Food MCP protocol](https://mcp.swiggy.com/builders/docs/reference/protocol/) and [restaurant search](https://mcp.swiggy.com/builders/docs/reference/food/search_restaurants/). Configure SWIGGY_MCP_TOKEN in .env.local with an authorized server-side token and restart. Signed-in users can check open restaurants near the approximate campus coordinates. The query is read-only. No live results are claimed without credentials. The app does not manage OAuth renewal, charge users, split or refund payments, or place orders.

## Verification and recording

See [release review](REVIEW.md) for limitations and evidence collection. Use npm run evidence to read aggregate pilot counts. Run npm run test:pilot after building for isolated multi-session tests. Development files use .next and production uses .next-prod.

- npm.cmd test runs state and SQLite checks in a separate temporary data directory.
- npm.cmd run test:browser uses Chrome and the local pilot on port 3622. It reads local test invites and simulates an API outage. Use a fresh pilot for repeatable tests.
- node print.mjs regenerates the five-page PDF using Chrome and the supplied food photo.
- For a private recording with an empty pilot, create .tools, run scripts/voice.ps1 with Windows System.Speech, then node scripts/record.mjs and python scripts/movie.py. The encoder uses FFmpeg on PATH or the local imageio-ffmpeg binary. The capture uses synthetic narration and automated Chrome interactions.

Do not publicly publish participant data or challenge materials.
