import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/trmnl/api/log/route";

afterEach(() => vi.restoreAllMocks());

it.each([
  ["JSON", '{"battery":3.9}', { battery: 3.9 }],
  ["anything else", "wifi lost", "wifi lost"],
])("logs what a device reports: %s", async (_, sent, body) => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  const response = await POST(
    new NextRequest("http://localhost/trmnl/api/log", {
      method: "POST",
      headers: { id: "AA:BB" },
      body: sent,
    })
  );
  expect(response.status).toBe(200);
  expect(JSON.parse(log.mock.lastCall?.[1])).toEqual({ mac: "AA:BB", body });
});
