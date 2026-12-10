# Setup Instructions

## Who Performs Setup?

The environment-variable and provider-console steps below are a one-time
setup for the app administrator, not for each user. Once configured, users
connect their own accounts from **Settings** by clicking **Connect Facebook
Page** or **Connect Google Calendar**, then signing in with the provider and
approving access. Facebook Page connection also includes any eligible linked
Instagram Business account. App users never enter the app's client secrets or
encryption keys.

## Business Onboarding

After the app administrator has completed the one-time setup, each business:

1. Creates an account in the app.
2. Connects its Google Calendar.
3. Adds message templates and adjusts its operating hours or appointment
   duration if needed.
4. Connects a Facebook Page if it wants the app to reply to Messenger or its
   linked Instagram Business account.

The external integration token is optional and is only for a separate chatbot
or messaging platform that calls the app API. It is not needed for the direct
Facebook/Instagram connection.

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Convex
NEXT_PUBLIC_CONVEX_URL=your_convex_deployment_url

# Google Calendar OAuth
GOOGLE_OAUTH_CLIENT_ID=your_google_oauth_client_id
GOOGLE_OAUTH_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/google-calendar/callback
GOOGLE_TOKEN_ENCRYPTION_KEY=your_base64_encoded_32_byte_key

# Meta / Facebook Messenger and Instagram messaging
META_APP_ID=your_meta_app_id
META_APP_SECRET=your_meta_app_secret
META_REDIRECT_URI=http://localhost:3000/api/facebook/callback
META_GRAPH_API_VERSION=replace_with_supported_version
META_TOKEN_ENCRYPTION_KEY=your_base64_encoded_32_byte_key
```

Do not copy the `META_GRAPH_API_VERSION` placeholder literally. Replace it
with a Graph API version currently supported by Meta; the app uses this version
for OAuth and messaging requests. `META_TOKEN_ENCRYPTION_KEY` is a server-only
AES-256 key; generate a different key for each environment:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Never commit `.env.local`, expose these values with a `NEXT_PUBLIC_` prefix, or
share OAuth secrets or encryption keys.

## Password Reset and Email Verification

Password reset and signup email verification use Resend from the Convex
deployment. Verify a sender domain in Resend, then configure:

```bash
npx convex env set RESEND_API_KEY "your_resend_api_key"
npx convex env set AUTH_EMAIL_FROM "AutoMessage <accounts@your-verified-domain.com>"
```

The sender address must belong to a domain verified by Resend. These values
are server-only and should not be added to `.env.local`. Signup requires
email verification; password reset emails contain a one-time code that expires
after one hour. If these variables are missing, email authentication actions
return an explicit configuration error.

Users can update their display name in **Settings > Profile**. The account
email is read-only; changing it is not supported yet.

## Google Sign-in

Google sign-in is separate from the Google Calendar integration. It uses
Google OAuth only to authenticate the user and read basic profile information;
it does not connect or grant access to the user's calendar.

In the Google Cloud project, configure Google Auth Platform and create a
**Web application** OAuth client. Add the app's frontend origins (for example,
`http://localhost:3000` and `https://your-app-domain.com`) as authorized
JavaScript origins. Add each Convex deployment's HTTP Actions URL as an
authorized redirect URI, followed by `/api/auth/callback/google`. For example:

```text
https://your-dev-deployment.convex.site/api/auth/callback/google
https://your-prod-deployment.convex.site/api/auth/callback/google
```

The callback uses the Convex deployment's `.site` URL, not the Next.js app URL
or the Google Calendar callback. Find each HTTP Actions URL in the Convex
dashboard. For an external Google OAuth app in testing mode, add sign-in
accounts as test users; publish the consent screen before allowing general
public access. Use separate OAuth clients for development and production where
practical. You may reuse a Google Cloud OAuth client already used for Calendar
after adding these Convex callback URLs; sign-in itself still requests only
basic Google identity information.

Set the client credentials and frontend origin on the matching Convex
deployments:

```powershell
# Development
npx convex env set AUTH_GOOGLE_ID "your-dev-client-id"
npx convex env set AUTH_GOOGLE_SECRET "your-dev-client-secret"
npx convex env set SITE_URL "http://localhost:3000"

# Production
npx convex env set --prod AUTH_GOOGLE_ID "your-prod-client-id"
npx convex env set --prod AUTH_GOOGLE_SECRET "your-prod-client-secret"
npx convex env set --prod SITE_URL "https://your-app-domain.com"
```

Keep the client secrets in Convex; do not put them in `.env.local` or expose
them with a `NEXT_PUBLIC_` prefix. The app supports Google, Facebook, and
email/password sign-in. Verified Google accounts can be linked by Convex Auth
to an existing account with the same verified email address.

## Facebook Sign-in

Facebook sign-in can use the same Meta app and App ID/Secret as the Facebook
Page integration. Add the Convex callback URL to the Meta app's **Facebook
Login > Settings > Valid OAuth Redirect URIs** without removing the existing
Page connection callback:

```text
https://your-dev-deployment.convex.site/api/auth/callback/facebook
https://your-prod-deployment.convex.site/api/auth/callback/facebook
```

These are different callbacks: `/api/auth/callback/facebook` is for signing in
to AutoMessage, while `/api/facebook/callback` is for connecting a Facebook
Page. Sign-in requests basic Facebook profile information and email only; it
does not request the Page or Instagram read/write permissions used by the
integration. Meta may require app review before people outside the app's roles
or test users can use Facebook Login.

Set the same Meta App ID and App Secret already used by the Page integration
as Convex Auth credentials in each deployment:

```powershell
# Development
npx convex env set AUTH_FACEBOOK_ID "your-meta-app-id"
npx convex env set AUTH_FACEBOOK_SECRET "your-meta-app-secret"

# Production
npx convex env set --prod AUTH_FACEBOOK_ID "your-meta-app-id"
npx convex env set --prod AUTH_FACEBOOK_SECRET "your-meta-app-secret"
```

The `SITE_URL` frontend origin must also be set for each deployment; see the
Google sign-in setup above. Keep the App Secret in Convex, not in browser code.

The Meta webhook uses additional server-side configuration in the Convex
deployment:

```env
META_WEBHOOK_VERIFY_TOKEN=a_random_webhook_verification_token
META_APP_SECRET=your_meta_app_secret
META_TOKEN_ENCRYPTION_KEY=the_same_meta_encryption_key_as_the_next_app
META_GRAPH_API_VERSION=the_same_graph_api_version_as_the_next_app
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_OAUTH_CLIENT_ID=the_same_google_oauth_client_id_as_the_next_app
GOOGLE_OAUTH_CLIENT_SECRET=the_same_google_oauth_client_secret_as_the_next_app
GOOGLE_TOKEN_ENCRYPTION_KEY=the_same_google_encryption_key_as_the_next_app
```

Set each value with `npx convex env set NAME "value"` for the deployment. These
Secrets are used by Convex actions to call Gemini and provider APIs, decrypt
tokens, and verify Meta webhook signatures.

## Getting Convex URL

1. Run `npx convex dev` in the project directory.
2. Follow the prompts to create a Convex project.
3. Copy the deployment URL from the output and add it as
   `NEXT_PUBLIC_CONVEX_URL`.

## Getting Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/apikey).
2. Create a new API key.
3. Set it in the Convex deployment with
   `npx convex env set GEMINI_API_KEY "your_key"`. Gemini runs in Convex, so
   putting this key only in `.env.local` is not sufficient.

Gemini offers a limited free tier for eligible models; quotas and model access
can change. Google may use free-tier prompts and responses to improve its
products, so avoid sending sensitive customer information unless that use
complies with your privacy requirements. See
[Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing).

## Connecting Google Calendar

1. In [Google Cloud Console](https://console.cloud.google.com/), create a
   project, enable the Google Calendar API, and configure the OAuth consent
   screen.
2. Create an OAuth client ID with application type **Web application**.
3. Add the exact redirect URI:
   - Local: `http://localhost:3000/api/google-calendar/callback`
   - Production: `https://YOUR_APP_HOST/api/google-calendar/callback`
4. Put the client ID and secret in the Next.js environment, and set the same
   values and `GOOGLE_TOKEN_ENCRYPTION_KEY` in Convex.
5. Generate a separate encryption key per environment with the command above.
6. Sign in to the app, open **Settings**, and choose **Connect Google Calendar**.
   The app uses the account's primary calendar for availability and appointment
   events.

The app requests event management for owned calendars, free/busy access, and
read-only calendar-list access to detect the calendar's time zone automatically.
Google may require OAuth app verification before accounts outside the test-user
list can authorize it.

## Connecting Facebook and Instagram Messaging

The Meta connection authorizes eligible Facebook Pages and linked Instagram
professional accounts. The app encrypts Page access tokens before storing
them, subscribes connected channels to message webhooks, and sends incoming
text messages to the existing AI reply pipeline.

### Configure a Meta App

1. Create an app in the [Meta for Developers](https://developers.facebook.com/)
   dashboard. Add Messenger and configure Facebook Login / OAuth.
2. Add your app's domain and privacy-policy URL in the app settings.
3. Add this exact redirect URI to the Facebook Login valid OAuth redirect URI
   list:
   - Local: `http://localhost:3000/api/facebook/callback`
   - Production: `https://YOUR_APP_HOST/api/facebook/callback`
4. Add the Webhooks product and configure:
   - Callback URL: `https://YOUR_CONVEX_DEPLOYMENT.convex.site/meta/webhook`
   - Verify token: the same random value as `META_WEBHOOK_VERIFY_TOKEN`
   - Subscribe the Page object to `messages` and `messaging_postbacks`.
   - Subscribe the Instagram object to `messages`.
5. Request the permissions used by the app:
   `pages_show_list`, `pages_messaging`, `pages_manage_metadata`,
   `instagram_basic`, and `instagram_manage_messages`.
   Meta may require app review, advanced access, and business verification
   before people outside your app roles can authorize.
6. Copy the app ID and app secret into both the Next.js environment and the
   Convex deployment. Choose a currently supported Graph API version for
   `META_GRAPH_API_VERSION`, and set the same version and encryption key in
   both environments.

### Run Locally

1. Set the Meta variables in `.env.local`; use
   `http://localhost:3000/api/facebook/callback` as the local redirect URI.
2. Set the webhook and token-decryption variables in the Convex development
   deployment.
3. Run `npx convex dev` and `npm run dev`.
4. Sign in, open **Settings**, and choose **Connect Facebook Page**. Approve
   access; eligible Pages and linked Instagram accounts will appear there.
5. Send a test message to the connected Page or Instagram account. Disconnect
   the Page from Settings to remove its saved connection.

### Production

1. Set the production HTTPS callback URLs in both Google and Meta app settings.
2. Set OAuth client credentials in the production Next.js environment and
   corresponding values in Convex.
3. Generate separate production encryption keys. Set each key in both Next.js
   and Convex; do not reuse development keys.
4. Set the production `META_WEBHOOK_VERIFY_TOKEN`, configure the production
   Convex webhook callback URL in Meta, and deploy with `npx convex deploy`.
5. Complete Google's OAuth app verification and Meta's app review, privacy,
   data-deletion, and business-verification steps before opening authorization
   to general users.

## TikTok Messaging

TikTok direct-message automation is not enabled. TikTok account login alone
does not grant the messaging API access needed by the bot. Obtain TikTok
Business Messaging API or approved partner access first; the Settings page
shows this integration as pending.
