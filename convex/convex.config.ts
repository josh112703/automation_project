import { defineApp } from "convex/server";
import { v } from "convex/values";

export default defineApp({
  env: {
    GEMINI_API_KEY: v.optional(v.string()),
    OPENROUTER_API_KEY: v.optional(v.string()),
    ZAI_API_KEY: v.optional(v.string()),
    GROQ_API_KEY: v.optional(v.string()),
    GOOGLE_OAUTH_CLIENT_ID: v.optional(v.string()),
    GOOGLE_OAUTH_CLIENT_SECRET: v.optional(v.string()),
    GOOGLE_TOKEN_ENCRYPTION_KEY: v.optional(v.string()),
    META_APP_SECRET: v.optional(v.string()),
    META_GRAPH_API_VERSION: v.optional(v.string()),
    META_TOKEN_ENCRYPTION_KEY: v.optional(v.string()),
    META_WEBHOOK_VERIFY_TOKEN: v.optional(v.string()),
  },
});
