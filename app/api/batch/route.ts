import { NextRequest, NextResponse } from "next/server";
import { limit, login, logout, perform } from "../store";
import { Rule } from "../../model";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const fail = (error: string, status = 400) =>
    NextResponse.json({ error }, { status });
  try {
    if (
      req.headers.get("origin") !== req.nextUrl.origin &&
      req.headers.get("origin") !==
        new URL(req.nextUrl.protocol + "//" + req.headers.get("host")).origin
    )
      return fail("Origin mismatch", 403);
    if (
      req.headers.get("content-type") !== "application/json" ||
      Number(req.headers.get("content-length")) > 2048
    )
      return fail("Invalid body");
    const raw = await req.text();
    if (raw.length > 2048) return fail("Request too large");
    const data = JSON.parse(raw);
    const action = data?.cmd?.action;
    if (typeof action !== "string") return fail("Invalid action");
    let token = req.cookies.get("mm")?.value || "";
    if (
      !limit("global", 1200) ||
      (action === "login" && !limit("login", 30)) ||
      (action === "collect" && !limit("pickup", 10))
    )
      return fail("Too many requests. Retry in one minute.", 429);
    if (action === "login") {
      if (typeof data.cmd.code !== "string") return fail("Enter a code");
      token = login(data.cmd.code.trim());
    } else if (action === "logout") {
      logout(token);
      token = "";
    }
    const change = action === "login" || action === "logout";
    const res = NextResponse.json(
      perform(token, change ? { cmd: { action: "refresh" } } : data),
      { headers: { "Cache-Control": "no-store" } },
    );
    if (change)
      res.cookies.set("mm", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: req.nextUrl.protocol === "https:",
        maxAge: token ? 86400 : 0,
        path: "/",
      });
    return res;
  } catch (e) {
    if (e instanceof Rule) return fail(e.message, 409);
    if (e instanceof SyntaxError) return fail("Malformed JSON");
    console.error(
      "Pilot service error",
      e instanceof Error ? e.name : "unknown",
    );
    return fail("Pilot unavailable. Retry or switch to Demo mode.", 503);
  }
}
