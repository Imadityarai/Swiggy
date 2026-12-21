# MessMate

Private NIT Patna dinner prototype for Swiggy Food for Thought 2.0.

## Run locally

Use Node 22.18+ and npm. In PowerShell run `npm.cmd ci` and `npm.cmd run dev -- -p 3497`. Open http://127.0.0.1:3497. For production, use `npm.cmd run build` then `npm.cmd start -- -p 3497`.

Select dinner and set a cap. A ₹90 cap demonstrates the empty result. At ₹100, select a side and simulate two joins. Try a payment dropout, wait for the replacement and confirm. The pass advances every 3.2 seconds. Reset and simulate expiry to see the zero-charge path.

## Scope

The Next.js route owns per-session state in memory. Refresh starts over. The process retains at most 500 sessions. Students, kitchens, cart calls, UPI, pickup codes and delivery are simulated. The trace shows illustrative MCP messages. There is no external integration or multi-user matching.

The photo and campus observation come from the supplied MessMate PDF. The business case uses illustrative prices, costs and targets. The original campus observation is the only primary evidence provided. Confirm it with the team before submission. No survey counts or completed pilot are claimed.

## Checks and outputs

Run `node checks.mjs` for state transitions. With Chrome installed and the server on 3497, run `node test.mjs` for desktop and mobile flows. It captures the app screens under .tools.

The five-page case and narrated walkthrough are in submission. To regenerate after the browser tests, run `node print.mjs`, then `./narrate.ps1` in Windows PowerShell with System.Speech and `python video.py` with the Windows imageio-ffmpeg executable under .tools/imageio_ffmpeg/binaries. Keep the materials private.
