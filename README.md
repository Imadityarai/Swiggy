# MessMate

**Keep the mess dinner. Order just the side you want.**

MessMate tests whether students who have already paid for dinner would buy a side dish if they could share delivery to campus. Five or six students choose individual sides from one kitchen, confirm their own totals and collect labelled bags at the NIT Patna Main Gate.

[Quick start](#quick-start) · [Demo walkthrough](#demo-walkthrough) · [Architecture](#architecture) · [Campus pilot](#campus-pilot) · [Economics](#economics) · [Testing](#testing) · [Walkthrough and slides](#walkthrough-and-slides)

![MessMate dinner screen with the demo switch at top left, a ₹100 budget and two of six seats taken](docs/images/dinner.png)

> **Private concept test for the Swiggy Food for Thought Challenge.** All screenshots use simulated participants. The menu, prices and cost assumptions are illustrative. MessMate does not charge students, place restaurant orders, issue refunds or dispatch riders.

## Quick start

Use **Node.js 22.18 or newer** with built-in `node:sqlite` support and npm. Run these commands from the repository root. On Windows PowerShell, use `npm.cmd` if script execution is restricted.

```sh
npm ci
npm run dev -- -p 3622
```

Open [MessMate locally](http://127.0.0.1:3622) and click **Demo mode** in the **top-left corner**. No invite, database setup or Swiggy token is required for the demo.

| | Demo mode | Campus pilot |
|---|---|---|
| Participants | You, simulated peers and staff controls | Students and staff in separate browser sessions |
| Time | Advance the dinner with demo controls | Server clock in Indian Standard Time |
| Storage | In memory in the current tab | Shared SQLite file on the server |
| Recovery | Reset starts over. Reload or Exit demo clears progress. | Sign back in with the same invite to recover your place. |

If the batch API fails after the page loads, the demo can still run locally. The initial page load needs the Next.js server. A pilot request already in flight can finish while you are in the demo. Check your reservation after exiting before you retry.

## Deploying to Vercel

Import the repository with its root directory set to the repository root. The [Vercel config](vercel.json) declares the Next.js framework so Vercel uses its Next.js build instead of looking for a generic Node.js server entrypoint. Keep the build command as `next build` (or leave it to Vercel's Next.js default).

## Demo walkthrough

| Choose a side | Check the total | Collect at the gate |
|---|---|---|
| ![Mobile menu filtered to sides within ₹100](docs/images/menu.png) | ![Student confirmation with the food, tax and delivery breakdown](docs/images/confirmation.png) | ![Verified collection for one student in a six-person batch](docs/images/collection.png) |

1. **Set a budget.** Keep ₹100 and select **Find sides within my budget**. Pick **Paneer bhurji**. The ₹80 dish costs ₹92 including ₹4 tax and ₹8 delivery. You can change sides before the cutoff without losing your seat.
2. **Test a dropout.** Find **Demo controls** in the dinner batch panel, below the main content on mobile. Choose **Fill seats & waitlist**, then **Simulate dropout**. The next waiting student takes the vacancy and must confirm their own order.
3. **Lock the batch.** Select **Confirm ₹92 · No charge**, then **Confirm other students**. Check the final roster and move the rider payout slider under **Batch economics**.
4. **Switch roles.** Select **Accept as kitchen**, then **Mark ready at gate**. Enter the displayed six-digit pickup code in the staff simulation and select **Verify collection**. Your handoff is complete. Other students still need to collect their bags.

**Try a failed batch.** Reset, reserve one side and select **End join window**. With only three students, the group closes. In another run, try ending confirmations early or expiring pickup to see how the app handles missed deadlines.

## Architecture

MessMate uses Next.js 15 App Router, React 19 and TypeScript. The browser simulator and the Node.js server share [the same batch rules](app/model.ts). The pilot server owns the clock, checks permissions and persists each change.

![Student and staff views use a local simulator in demo mode or the Next.js batch API and SQLite in the pilot. A separate food endpoint handles optional Swiggy MCP discovery.](docs/images/architecture.svg)

| Component | Responsibility |
|---|---|
| [Page](app/page.tsx), [budget](app/Budget.tsx), [batch panel](app/BatchPanel.tsx) and [service](app/Service.tsx) | Render menu choices, seat status, kitchen review and collection controls. |
| [useBatch](app/useBatch.ts) and [demo](app/demo.ts) | Route actions to the selected mode. A visible pilot page refreshes every three seconds and checks again when the tab becomes visible. |
| [Batch API](app/api/batch/route.ts) | Handle same-origin JSON commands at `POST /api/batch` for sign-in, voting, reservations, confirmation, kitchen decisions and pickup. |
| [SQLite store](app/api/store.ts) | Store sessions, daily batches, poll responses, rate limits and retry records. Serialize writes with `BEGIN IMMEDIATE`. |
| [Food API](app/api/food/route.ts) | Handle optional, signed-in restaurant discovery at `GET /api/food`. |

**What happens when two people want the last seat?** The server processes writes in sequence and checks the current roster and stage inside the transaction. Stale actions can return a conflict. For a network retry, the client reuses the original request identifier so the store can recognise the same action and return the current view without applying it twice.

### Optional Swiggy Food MCP

Set `SWIGGY_MCP_TOKEN` in `.env.local` using an authorised server-side token and restart Next.js. The server discovers the available tools and calls [search_restaurants](https://mcp.swiggy.com/builders/docs/reference/food/search_restaurants/) for North Indian food near the campus. It can return up to five open restaurants with ratings.

Search is read-only and independent of the sample menu. A result does not establish a kitchen partnership or confirm availability of a specific dish. The app does not renew expired tokens. The screenshots exercise the simulator only.

## Campus pilot

Run `npm run invites` **once** before the first shared session. The [generator](scripts/invites.mjs) refuses to overwrite existing credentials.

1. Open `.pilot/private.txt` locally. The first line is for staff and the next 16 are for students. Give each participant only their own code, excluding the role prefix.
2. Choose **Student or staff sign in**. Use distinct browser profiles for different people. Tabs in one profile share a session cookie.
3. Have students reserve and confirm sides. Staff handle kitchen review and gate collection. At pickup, staff enter both the bag number and the student's single-use code. The staff roster hides the codes.

### Dinner schedule

One batch runs per campus day. All times below are IST. Deadlines are checked on requests, including page refreshes. There is no background worker or external notification service.

| Time | What happens |
|---|---|
| 6:35–6:55 pm | Six seats open, followed by two waiting places in arrival order. Students can change sides or leave. |
| 6:55 pm | Fewer than five seated students closes the batch. Otherwise, confirmation starts. Only students already waiting can fill vacancies. |
| By 7:00 pm | The roster locks early if everyone seated confirms and at least five are seated. At the deadline, unconfirmed seats drop out. Five or more confirmations advance to kitchen review. |
| By 7:05 pm | Staff accept or decline the batch. A decline or timeout closes it. |
| 7:30 pm target | Staff mark the delivery ready at the gate. Preparation times out at 7:40 pm. |
| Until 7:45 pm | Each verified bag counts as one collection. All bags collected completes the batch. Unused codes expire at the cutoff. |

### Storage and access

- Keep `.pilot/` and `.env.local` private. The server reads hashed invites from `invites.json` and stores state in `pilot.sqlite`. The plaintext invite file grants access. Invites are reusable and do not verify university identity. Sessions last 24 hours.
- Use one host with persistent writable storage. Set `MESSMATE_DIR` consistently for invite generation, the server and reporting if moving the data directory. Keep it outside version control. Independent serverless filesystems would split the roster.
- The included launch scripts bind to loopback. For a local production build, stop the development server, run `npm run build` and then `npm start -- -p 3622`. Next.js uses `.next` for both development and production builds.

## Economics

![Kitchen review showing the confirmed mix of sides and the projected contribution for six students](docs/images/kitchen.png)

The [estimator](app/estimate.ts) adds assumed commission and delivery fees, then subtracts support, reserve and rider costs. In the mixed basket above, six students order ₹500 of food.

| Assumption | Amount |
|---|---:|
| 18% commission on food | +₹90 |
| ₹8 delivery fee per student | +₹48 |
| ₹3 support cost per student | −₹18 |
| 3% reserve on food | −₹15 |
| Rider payout | −₹65 |
| **Estimated contribution per batch** | **₹40** |

At the same payout, five ₹80 sides contribute ₹20 and six contribute ₹37. These are projections before fixed costs. A higher payout reduces the estimate rupee for rupee.

### Collecting evidence

After the first pilot request, run `npm run evidence` to read [aggregate results](scripts/evidence.mjs) for the last 30 days. Review the latest poll choice per invite, locked batches, collections and seven-day repeat participation. Record offered evenings separately so nights with no interest count in the denominator.

A reservation without a charge does not prove willingness to pay. Validate pricing, kitchen costs, campus access and pickup operations before a paid trial. Keep actual observations separate from simulated runs.

## Testing

| Command | Scope and prerequisites |
|---|---|
| `npm test` | [Model and SQLite checks](checks.mjs) in temporary storage, including concurrent changes, retries, deadlines, role checks and code reuse. |
| `npm run test:pilot` | [Multi-session pilot](scripts/pilot-test.mjs) with an isolated data directory and simulated clock. Build first and leave port 3679 free. |
| `npm run test:browser` | [Chrome walkthrough and API outage test](test.mjs). Start a fresh rehearsal instance on port 3622 with test invites. Set `BASE_URL` to override the loopback URL. |

The browser test and recorder read `.pilot/private.txt` directly. Use a separate rehearsal checkout with synthetic invites so test activity stays out of pilot evidence.

## Walkthrough and slides

The [five-slide business case](case.html) and recording scripts are included as source. To regenerate private exports on Windows, install Chrome and run the following from the project root. For the video, keep a fresh rehearsal server running on port 3622 with invites, and install Python, Windows speech synthesis and FFmpeg.

```powershell
New-Item -ItemType Directory -Force .tools, submission | Out-Null
node print.mjs
.\scripts\voice.ps1
node scripts/record.mjs
python scripts/movie.py
```

[Print](print.mjs) creates `submission/MessMate.pdf`. The [recorder](scripts/record.mjs) and [encoder](scripts/movie.py) produce `submission/MessMate.mp4` with synthetic narration. Review the exports for private data before sharing. Keep challenge materials private unless Swiggy approves publication.
