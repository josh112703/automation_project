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

# Firebase Authentication (web app config from Firebase project settings)
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-firebase-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-firebase-web-app-id
# Optional values copied from the Firebase web app config
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id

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

Never commit `.env.local` or expose OAuth secrets and encryption keys with a
`NEXT_PUBLIC_` prefix. Firebase web app settings use `NEXT_PUBLIC_` variables
because the Firebase client SDK runs in the browser; they are not server
credentials.

## Firebase Authentication

Firebase Authentication now handles email/password, Google, and Facebook
sign-in, password resets, and email verification. The Google Calendar and
Facebook Page integrations remain separate OAuth connections and keep their
existing credentials.

1. Create a Firebase project and register a **Web app** in Firebase project
   settings. Copy its web app configuration into `.env.local` using the
   `NEXT_PUBLIC_FIREBASE_*` names above. Set the same values in the hosting
   provider's environment settings for production.
2. In Firebase Console, open **Authentication > Sign-in method** and enable
   **Email/Password**, **Google**, and **Facebook**. Set the password policy's
   minimum length to 8 characters.
3. In Firebase Console, open **Authentication > Settings > Authorized domains**
   and add `localhost`, any LAN hostname or IP address used for local testing,
   and your production app domain. Firebase sign-in rejects hosts that are not
   on this list.
4. Configure the Firebase project ID in each Convex deployment. It must match
   `NEXT_PUBLIC_FIREBASE_PROJECT_ID` for that environment:

   ```powershell
   # Development
   npx convex env set FIREBASE_PROJECT_ID "your-dev-firebase-project-id"

   # Production
   npx convex env set --prod FIREBASE_PROJECT_ID "your-prod-firebase-project-id"
   ```

   You can use one Firebase project for both environments or separate projects;
   the Firebase web config and Convex `FIREBASE_PROJECT_ID` must match in each.
5. In Firebase Authentication's provider settings, configure Google and
   Facebook credentials if the console asks for them. For Facebook, add the
   Firebase OAuth redirect URI shown by Firebase (usually
   `https://your-project.firebaseapp.com/__/auth/handler`) to the Meta app's
   **Facebook Login > Settings > Valid OAuth Redirect URIs**. Keep the existing
   `/api/facebook/callback` URI for Facebook Page connections; it is a separate
   flow.
6. Run `npx convex dev` for development after setting `FIREBASE_PROJECT_ID`.
   Deploy Convex changes to production only after setting the production
   project ID and Firebase web config in the production host.

Email/password sign-up sends a Firebase verification link. Password reset uses
Firebase's reset email, so Resend credentials are no longer required. Email
and password changes are available on the **Profile** page for accounts that
have an email/password provider.

## Existing Accounts and Data

The app links a Firebase sign-in to an existing Convex user record when Firebase
asserts the same verified email address, preserving that user's owned app data.
Existing Convex Auth password hashes and sessions cannot be transferred to
Firebase. Email/password users should use Firebase's password reset flow to set
a Firebase password. Accounts without a matching verified email need support
before their old data can be linked.

Google sign-in through Firebase only authenticates the user; it does not connect
or grant access to their Google Calendar. Calendar access is granted separately
from **Settings**.

The Meta webhook uses additional server-side configuration in the Convex
deployment:

```env
META_WEBHOOK_VERIFY_TOKEN=a_random_webhook_verification_token
META_APP_SECRET=your_meta_app_secret
META_TOKEN_ENCRYPTION_KEY=the_same_meta_encryption_key_as_the_next_app
META_GRAPH_API_VERSION=the_same_graph_api_version_as_the_next_app
GEMINI_API_KEY=your_gemini_api_key
OPENROUTER_API_KEY=your_openrouter_api_key
ZAI_API_KEY=your_zai_api_key
GROQ_API_KEY=your_groq_api_key
GOOGLE_OAUTH_CLIENT_ID=the_same_google_oauth_client_id_as_the_next_app
GOOGLE_OAUTH_CLIENT_SECRET=the_same_google_oauth_client_secret_as_the_next_app
GOOGLE_TOKEN_ENCRYPTION_KEY=the_same_google_encryption_key_as_the_next_app
```

Set the AI keys as Convex environment variables, not in `.env.local`:

```powershell
npx convex env set GEMINI_API_KEY
npx convex env set OPENROUTER_API_KEY
npx convex env set ZAI_API_KEY
npx convex env set GROQ_API_KEY
```

Enter each key when prompted. Set them separately for production with
`npx convex env set --prod NAME`. The chatbot uses Gemini `gemini-3.6-flash`,
then OpenRouter's `openrouter/free` router, then Z.AI's `glm-4.7-flash` model,
then Groq's `openai/gpt-oss-20b` model. Keep the Groq account on the Free tier:
upgrading to Developer tier enables pay-as-you-go billing. The fixed model uses
Groq Free tier quotas while the account remains on Free; it can stop responding
when those quotas are reached. See [Groq rate limits](https://console.groq.com/docs/rate-limits)
and [Groq billing FAQs](https://console.groq.com/docs/billing-faqs). To keep
Gemini free, the Google AI Studio project for `GEMINI_API_KEY` must remain on
Google's Free tier; the same Gemini model is billed if that project uses a paid
tier. Check the [Gemini pricing page](https://ai.google.dev/gemini-api/docs/pricing)
and project billing tier. Provider quotas and availability can vary.

## Getting Convex URL

1. Run `npx convex dev` in the project directory.
2. Follow the prompts to create a Convex project.
3. Copy the deployment URL from the output and add it as
   `NEXT_PUBLIC_CONVEX_URL`.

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
