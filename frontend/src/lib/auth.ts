
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import { isAdminEmail } from "@/lib/admin-setup";

const MONGODB_URI = process.env.MONGODB_URI;
const BETTER_AUTH_SECRET = process.env.BETTER_AUTH_SECRET;
const BETTER_AUTH_URL = process.env.BETTER_AUTH_URL;
const NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL;

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing");
}

if (!BETTER_AUTH_SECRET) {
  throw new Error("BETTER_AUTH_SECRET is missing");
}

if (!BETTER_AUTH_URL) {
  throw new Error("BETTER_AUTH_URL is missing");
}

const trustedOrigins = Array.from(
  new Set([BETTER_AUTH_URL, NEXT_PUBLIC_APP_URL].filter((v): v is string => Boolean(v)))
);

const globalForMongo = globalThis as typeof globalThis & {
  betterAuthMongoClient?: MongoClient;
};

const mongoClient =
  globalForMongo.betterAuthMongoClient ??
  new MongoClient(MONGODB_URI);

globalForMongo.betterAuthMongoClient = mongoClient;

const db = mongoClient.db();

export const auth = betterAuth({
  appName: "BUS JATRA",

  baseURL: BETTER_AUTH_URL,
  secret: BETTER_AUTH_SECRET,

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
