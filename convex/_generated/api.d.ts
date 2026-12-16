/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as aiAction from "../aiAction.js";
import type * as aiSettingsDefaults from "../aiSettingsDefaults.js";
import type * as facebook from "../facebook.js";
import type * as googleCalendar from "../googleCalendar.js";
import type * as googleCalendarAuth from "../googleCalendarAuth.js";
import type * as http from "../http.js";
import type * as integrations from "../integrations.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_connectAttempts from "../lib/connectAttempts.js";
import type * as lib_crypto from "../lib/crypto.js";
import type * as messages from "../messages.js";
import type * as metaWebhook from "../metaWebhook.js";
import type * as oauthCompletions from "../oauthCompletions.js";
import type * as scheduler from "../scheduler.js";
import type * as settings from "../settings.js";
import type * as templates from "../templates.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  aiAction: typeof aiAction;
  aiSettingsDefaults: typeof aiSettingsDefaults;
  facebook: typeof facebook;
  googleCalendar: typeof googleCalendar;
  googleCalendarAuth: typeof googleCalendarAuth;
  http: typeof http;
  integrations: typeof integrations;
  "lib/auth": typeof lib_auth;
  "lib/connectAttempts": typeof lib_connectAttempts;
  "lib/crypto": typeof lib_crypto;
  messages: typeof messages;
  metaWebhook: typeof metaWebhook;
  oauthCompletions: typeof oauthCompletions;
  scheduler: typeof scheduler;
  settings: typeof settings;
  templates: typeof templates;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
