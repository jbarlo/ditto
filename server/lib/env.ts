import { defineScopes, EnvValidationError, isServer, type VarsInput } from "jimkit-env";
import { z } from "zod";

const required = z.string().min(1);
const url = z
  .string()
  .startsWith("http", "Must include protocol (https://)")
  .transform((value) => value.replace(/\/$/, ""));
const blank = z.literal("").transform(() => undefined);

const server = () => {
  // authkit reads these from process.env itself.
  const auth = z.object({
    WORKOS_CLIENT_ID: z.string().optional(),
    WORKOS_API_KEY: z.string().optional(),
    WORKOS_COOKIE_PASSWORD: z.string().optional(),
    NEXT_PUBLIC_WORKOS_REDIRECT_URI: z.string().optional(),
  });
  const storage = z.discriminatedUnion("STORAGE_MODE", [
    z.object({ STORAGE_MODE: z.literal("local").optional().default("local") }),
    z.object({
      STORAGE_MODE: z.literal("r2"),
      R2_ACCOUNT_ID: required,
      R2_ACCESS_KEY_ID: required,
      R2_SECRET_ACCESS_KEY: required,
      R2_BUCKET_NAME: required,
      R2_PUBLIC_URL: url,
    }),
  ]);
  const database = z.discriminatedUnion("DATABASE_MODE", [
    // TURSO_URL can still point at a file somewhere else, as the Docker image does.
    z.object({
      DATABASE_MODE: z.literal("local").optional().default("local"),
      TURSO_URL: z.string().optional(),
      TURSO_AUTH_TOKEN: z.string().optional(),
    }),
    z.object({ DATABASE_MODE: z.literal("turso"), TURSO_URL: required, TURSO_AUTH_TOKEN: required }),
  ]);

  const services = auth.and(storage).and(database);
  return {
    production: z.object({ BASE_URL: url, CLAIM_SECRET: required }).and(services),
    development: z
      .object({ BASE_URL: blank.or(url).optional(), CLAIM_SECRET: z.string().default("") })
      .and(services),
  };
};

const mode = process.env.NODE_ENV === "production" ? "production" : "development";

export const { load, loadSafe } = defineScopes(
  { server: typeof window === "undefined" && isServer && server },
  { mode }
);

export type ProductionVars = VarsInput<typeof load, "production">;

const result = loadSafe("server");
if (!result.success) {
  const { error } = result;
  throw error instanceof EnvValidationError
    ? new Error(`Invalid environment variables\n${z.prettifyError(error)}`)
    : error;
}

export const env = result.data;
export type Env = typeof env;
