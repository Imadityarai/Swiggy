import { useEffect, useRef, useState } from "react";
import { simulator } from "./demo";
import { MAX, type Snapshot } from "./model";
export type Status = Snapshot & {
  signed?: boolean;
  history?: string[];
  vote?: string;
  results?: { choice: string; n: number }[];
};
export type Action =
  | Parameters<ReturnType<typeof simulator>>[0]
  | { action: "login"; code: string }
  | { action: "logout" }
  | { action: "vote"; choice: string };
export function useBatch(demo: boolean) {
  const [data, set] = useState<Status>(),
    [busy, pending] = useState(false),
    [error, fail] = useState(""),
    [now, time] = useState(0);
  const ref = useRef<Status | undefined>(undefined),
    sim = useRef<ReturnType<typeof simulator> | null>(null);
  const problem = useRef(false);
  const active = useRef<AbortController | null>(null),
    clock = useRef(0);
  async function send(action: Action) {
    const poll = action === "refresh";
    if (active.current) {
      if (poll) return;
      active.current.abort();
    }
    const controller = new AbortController();
    active.current = controller;
    if (!poll) {
      pending(true);
      fail("");
    }
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      let next: Status;
      if (demo) {
        sim.current ??= simulator();
        if (
          typeof action === "object" &&
          (action.action === "login" ||
            action.action === "logout" ||
            action.action === "vote")
        )
          return;
        next = sim.current(
          action as Parameters<ReturnType<typeof simulator>>[0],
        );
      } else {
        const body = JSON.stringify({
          cmd: poll ? { action: "refresh" } : action,
          nonce: crypto.randomUUID(),
          day: ref.current?.day,
          version: ref.current?.version,
          stage: ref.current?.stage,
          waitlist: ref.current ? ref.current.joined >= MAX : false,
          sku: ref.current?.mine?.sku,
        });
        const request = () =>
          fetch("/api/batch", {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json" },
            body,
          }).then(async (res) => ({ res, result: await res.json() }));
        const { res, result } = await request().catch((err) => {
          if (
            controller.signal.aborted ||
            typeof action === "string" ||
            action.action === "login" ||
            action.action === "logout"
          )
            throw err;
          return request();
        });
        if (!res.ok) {
          if (!controller.signal.aborted) {
            problem.current = poll || res.status >= 500;
            fail(result.error || "Could not refresh the pilot.");
          }
          return;
        }
        next = result;
      }
      if (controller.signal.aborted) return;
      ref.current = next;
      clock.current = next.now - performance.now();
      time(next.now);
      set(next);
      if (!poll || problem.current) fail("");
      problem.current = false;
    } catch (e) {
      if (active.current === controller) {
        problem.current = !demo;
        fail(
          demo && e instanceof Error
            ? e.message
            : "Connection interrupted. Check status before retrying or switch to Demo mode.",
        );
      }
    } finally {
      clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        pending(false);
      }
    }
  }
  useEffect(() => {
    send("refresh");
    const timer = setInterval(() => {
      const state = ref.current;
      if (!state) return;
      const t = performance.now() + clock.current;
      time(t);
      const end =
        state.stage === "open"
          ? state.cutoff
          : state.stage === "confirm"
            ? state.end
            : 0;
      if (end && t >= end && !active.current && t - end < 1200) send("refresh");
    }, 500);
    const refreshVisible = () => {
      if (!document.hidden) send("refresh");
    };
    document.addEventListener("visibilitychange", refreshVisible);
    const poll = setInterval(refreshVisible, demo ? 1000 : 3000);
    return () => {
      active.current?.abort();
      active.current = null;
      document.removeEventListener("visibilitychange", refreshVisible);
      clearInterval(timer);
      clearInterval(poll);
    };
  }, []);
  return { data, busy, error, send, now };
}
