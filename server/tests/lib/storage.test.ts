import { NoSuchKey, S3Client } from "@aws-sdk/client-s3";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalImageStorage } from "@/lib/storage/local";
import { R2ImageStorage } from "@/lib/storage/r2";

const r2 = new R2ImageStorage({
  CLAIM_SECRET: "secret",
  DATABASE_MODE: "local",
  STORAGE_MODE: "r2",
  R2_ACCOUNT_ID: "account",
  R2_ACCESS_KEY_ID: "id",
  R2_SECRET_ACCESS_KEY: "secret",
  R2_BUCKET_NAME: "images",
  R2_PUBLIC_URL: "https://images.example",
});

const failWith = (error: Error) =>
  vi.spyOn(S3Client.prototype, "send").mockImplementation(() => Promise.reject(error));

afterEach(() => vi.restoreAllMocks());

// Compositing starts from a blank canvas when an image is missing, so a failed read must not look like one.
describe("reading an image", () => {
  it("returns null when it doesn't exist", async () => {
    failWith(new NoSuchKey({ message: "missing", $metadata: {} }));
    expect(await r2.get("a")).toBeNull();
    expect(await new LocalImageStorage().get("does-not-exist")).toBeNull();
  });

  it("throws when R2 fails", async () => {
    failWith(new Error("503"));
    await expect(r2.get("a")).rejects.toThrow("503");
  });
});
