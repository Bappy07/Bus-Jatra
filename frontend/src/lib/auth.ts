import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import { isAdminEmail } from "@/lib/admin-setup";

function requiredEnv(name: "MONGODB_URI" | "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL") {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is missing. Configure it in the runtime environment before using authentication.`);
  }
  return value;
}

function createAuth() {
  const mongoUri = requiredEnv("MONGODB_URI");
  const secret = requiredEnv("BETTER_AUTH_SECRET");
  const baseURL = requiredEnv("BETTER_AUTH_URL");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const trustedOrigins = Array.from(new Set([baseURL, appUrl].filter((v): v is string => Boolean(v))));

  const globalForAuth = globalThis as typeof globalThis & {
    betterAuthMongoClient?: MongoClient;
  };
  if (!globalForAuth.betterAuthMongoClient) {
    globalForAuth.betterAuthMongoClient = new MongoClient(mongoUri);
  }
  const mongoClient = globalForAuth.betterAuthMongoClient;
  const db = mongoClient.db();

  return betterAuth({
    appName: "BUS JATRA",
    baseURL,
    secret,
    database: mongodbAdapter(db, {
      client: mongoClient,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: false,
    },
    // Super Admin emails are privileged via ADMIN_EMAILS. Public signup (including
    // social providers) must never be allowed to claim one of those identities.
    // The only bypass is the server-side Super Admin bootstrap endpoint.
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            if (globalThis.__busJatraAdminBootstrap === true) {
              return { data: user };
            }
            if (isAdminEmail(user.email)) {
              throw APIError.fromStatus("FORBIDDEN", {
                message: "This email is reserved for Super Admin bootstrap only.",
              });
            }
            return { data: user };
          },
        },
      },
    },
    socialProviders:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
              prompt: "select_account",
            },
          }
        : undefined,
    trustedOrigins,
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as typeof globalThis & {
  betterAuthInstance?: AuthInstance;
};

/**
 * Lazily initializes Better Auth at runtime.
 * Module import is safe during Next.js build/config collection; missing env vars
 * are reported when auth is actually used.
 */
export function getAuth(): AuthInstance {
  if (!globalForAuth.betterAuthInstance) {
    globalForAuth.betterAuthInstance = createAuth();
  }
  return globalForAuth.betterAuthInstance;
}

// Backward-compatible lazy export for existing `auth.api.*` call sites.
// No initialization happens during module evaluation.
export const auth = new Proxy({} as AuthInstance, {
  get(_target, prop) {
    const instance = getAuth() as unknown as Record<PropertyKey, unknown>;
    const value = Reflect.get(instance, prop);
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(instance) : value;
  },
}) as AuthInstance;
