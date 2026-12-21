import { NextRequest } from "next/server";
import { auth, limit } from "../store";
export async function GET(req: NextRequest) {
  const fail = (error: string, status = 503) =>
    Response.json({ error }, { status });
  if (!auth(req.cookies.get("mm")?.value || "").user)
    return fail("Sign in to check nearby kitchens.", 401);
  const token = process.env.SWIGGY_MCP_TOKEN;
  if (!token)
    return fail(
      "Swiggy connection unavailable. Authorized access is required. Use Demo mode to try sample sides.",
    );
  if (!limit("discovery", 10))
    return fail("Search limit reached. Try later.", 429);
  const signal = AbortSignal.timeout(9000);
  let version = "2025-06-18";
  async function rpc(method: string, params: object) {
    const id = method.startsWith("notifications/")
      ? undefined
      : crypto.randomUUID();
    const res = await fetch("https://mcp.swiggy.com/food", {
      method: "POST",
      redirect: "error",
      signal,
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: "Bearer " + token,
        "MCP-Protocol-Version": version,
      },
      body: JSON.stringify({ id, jsonrpc: "2.0", method, params }),
    });
    if (!res.ok) throw Error("MCP request failed");
    if (!id) return;
    const data = await res.json();
    if (data.id !== id || data.error || data.result?.isError)
      throw Error("MCP unavailable");
    return data.result;
  }
  try {
    const init = await rpc("initialize", {
      protocolVersion: version,
      capabilities: {},
      clientInfo: { name: "MessMate", version: "1.0" },
    });
    version = init.protocolVersion;
    await rpc("notifications/initialized", {});
    const tools = await rpc("tools/list", {});
    if (
      !tools.tools.some(
        (t: { name: string }) => t.name === "search_restaurants",
      )
    )
      throw Error();
    const result = await rpc("tools/call", {
      name: "search_restaurants",
      arguments: {
        query: "North Indian",
        latitude: 25.6207,
        longitude: 85.1729,
      },
    });
    const rows =
      result.structuredContent?.data?.restaurants ??
      result.structuredContent?.restaurants;
    if (!Array.isArray(rows)) throw Error();
    return Response.json(
      {
        restaurants: rows
          .filter(
            (r) =>
              r.availabilityStatus === "OPEN" && typeof r.name === "string",
          )
          .slice(0, 5)
          .map((r) => ({
            name: r.name,
            rating: String(r.avgRating || "Unrated"),
          })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return fail(
      "Swiggy discovery failed. Check access or switch to Demo mode.",
    );
  }
}
