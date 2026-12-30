import { describe, expect, it } from "vitest";
import { load, type ProductionVars } from "@/lib/env";

const production = (source: ProductionVars) => load("server", { mode: "production", source });

const base = {
  BASE_URL: "https://ditto.example/",
  CLAIM_SECRET: "secret",
};
const r2 = {
  STORAGE_MODE: "r2",
  R2_ACCOUNT_ID: "account",
  R2_ACCESS_KEY_ID: "id",
  R2_SECRET_ACCESS_KEY: "secret",
  R2_BUCKET_NAME: "images",
  R2_PUBLIC_URL: "https://images.example",
} as const;
const turso = { DATABASE_MODE: "turso", TURSO_URL: "libsql://db", TURSO_AUTH_TOKEN: "token" } as const;

describe("production env", () => {
  it("defaults to local storage and database", () => {
    const env = production(base);
    expect(env.STORAGE_MODE).toBe("local");
    expect(env.DATABASE_MODE).toBe("local");
  });

  it("strips the trailing slash from BASE_URL", () => {
    expect(production(base).BASE_URL).toBe("https://ditto.example");
  });

  it("rejects a BASE_URL without a protocol", () => {
    expect(() => production({ ...base, BASE_URL: "ditto.example" })).toThrow();
  });

  it("keeps TURSO_URL in local mode, where it can point at another file", () => {
    expect(production({ ...base, TURSO_URL: "file:/data/local.db" }).TURSO_URL).toBe("file:/data/local.db");
  });

  it("accepts r2 and turso", () => {
    expect(production({ ...base, ...r2, ...turso })).toMatchObject({ ...r2, ...turso });
  });

  it.each(["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET_NAME", "R2_PUBLIC_URL"])(
    "requires %s when STORAGE_MODE=r2",
    (name) => {
      expect(() => production({ ...base, ...r2, [name]: "" })).toThrow();
    }
  );

  it.each(["TURSO_URL", "TURSO_AUTH_TOKEN"])("requires %s when DATABASE_MODE=turso", (name) => {
    expect(() => production({ ...base, ...turso, [name]: "" })).toThrow();
  });

  it.each(Object.keys(base))("requires %s", (name) => {
    expect(() => production({ ...base, [name]: "" })).toThrow();
  });
});

describe("development env", () => {
  it("needs nothing set", () => {
    const env = load("server", { mode: "development", source: {} });
    expect(env).toEqual({ BASE_URL: undefined, CLAIM_SECRET: "", STORAGE_MODE: "local", DATABASE_MODE: "local" });
  });
});
