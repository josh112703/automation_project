# AutoMessage - AI-Powered Messaging & Appointment Scheduling

A full-stack automated messaging and appointment scheduling application built with Next.js and Convex, using Gemini, OpenRouter, Z.AI, and Groq for automated replies.

## Features

- **AI-Powered Responses**: Uses Gemini first, then OpenRouter's free model router, Z.AI, and Groq Free tier fallbacks
- **Automated Appointment Booking**: AI parses scheduling requests and books appointments automatically
- **Template System**: Create and manage message templates with trigger keywords
- **Real-Time Dashboard**: Live statistics for messages, appointments, and templates
- **Message Simulator**: Test the AI response system with an interactive chat interface
- **Webhook Integration**: HTTP endpoint for external messaging platforms (WhatsApp, Messenger, Instagram)
- **Multi-Platform Support**: Web, WhatsApp, Messenger, and Instagram
- **Firebase Authentication**: Email/password, Google, and Facebook sign-in, with email verification and password recovery
- **Profile Management**: Update profile details and change an email/password account's password
- **Facebook Page Connection**: Connect Messenger Pages from Settings using Meta OAuth
- **Google Calendar OAuth**: Connect a user's primary calendar without service-account credentials

## Tech Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS
- **Backend & Database**: Convex
- **Authentication**: Firebase Authentication, verified by Convex using Firebase ID tokens
- **AI Integration**: Gemini 3.6 Flash, OpenRouter free models, Z.AI GLM-4.7-Flash, and Groq GPT-OSS 20B
- **UI Components**: Shadcn UI, Lucide React Icons

## Prerequisites

- Node.js 18+ installed
- Gemini, OpenRouter, Z.AI, and Groq API keys (stored in Convex; see free-tier setup)
- Convex account
- Firebase project with a registered Web app and enabled sign-in providers

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_CONVEX_URL=your_convex_deployment_url
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-firebase-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-firebase-web-app-id
```

See [SETUP.md](./SETUP.md) for provider setup and the optional Firebase web
config values. Set `FIREBASE_PROJECT_ID` on the matching Convex deployment; it
must match `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. AI provider keys are set in the
Convex deployment because AI processing runs there. The same guide includes
Meta app configuration and Facebook Page connection steps.

### 3. Configure and deploy Convex

```bash
npx convex env set FIREBASE_PROJECT_ID "your-firebase-project-id"
npx convex dev
```

Select or create the Convex dev deployment before setting its environment
variable. `FIREBASE_PROJECT_ID` must match
`NEXT_PUBLIC_FIREBASE_PROJECT_ID`; `npx convex dev` then deploys the schema and
functions.

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.
For LAN testing, the current Next.js dev allowlist in `next.config.ts` includes
`10.6.0.39`; update it if your LAN address changes. Add the same hostname or IP
to Firebase Authentication's **Authorized domains**. These are separate
settings: the Next.js allowlist enables development HMR, while Firebase's
allowlist permits authentication.

## Authentication Notes

- Google and Facebook sign-in use Firebase popup authentication. The browser's
  Cross-Origin-Opener-Policy popup warning can be non-fatal; check the Firebase
  error code if sign-in does not complete.
- `auth/popup-closed-by-user` means the popup was closed before authentication
  finished.
- `auth/unauthorized-domain` means the current app hostname is missing from the
  Firebase project's **Authorized domains** list. Adding `localhost` does not
  authorize a LAN IP address.
- In production, setup diagnostics are generic for users other than the
  authenticated, verified admin configured in `lib/admin-diagnostics.ts`. This
  only controls what diagnostic text is displayed; it is not an authorization
  check.

See [SETUP.md](./SETUP.md) for Firebase, Convex, Google Calendar, and Meta
configuration details.

## Project Structure

```
automation/
├── app/
│   ├── api/webhook/          # Webhook endpoint for external platforms
│   ├── dashboard/            # Real-time statistics dashboard
│   ├── templates/            # Template CRUD interface
│   ├── settings/             # AI configuration settings
│   ├── simulator/            # Interactive chat simulator
│   └── layout.tsx            # Root layout with navigation
├── convex/
│   ├── schema.ts             # Database schema
│   ├── messages.ts           # Message queries & mutations
│   ├── scheduler.ts          # Appointment scheduling logic
│   ├── templates.ts          # Template management
│   ├── settings.ts           # Settings management
│   └── aiAction.ts           # AI-powered action handler
├── components/
│   ├── navigation.tsx        # Navigation component
│   └── ui/                   # Shadcn UI components
└── lib/
    └── utils.ts              # Utility functions
```

## Database Schema

### Messages
- `sender`: Customer identifier
- `content`: Message content
- `direction`: incoming/outgoing
- `timestamp`: Unix timestamp
- `platform`: web/whatsapp/messenger
- `status`: received/replied/flagged

### Templates
- `name`: Template name
- `triggerKeyword`: Keyword to trigger template
- `replyText`: Response text with placeholders
- `active`: Enable/disable status

### Appointments
- `clientName`: Customer name
- `clientContact`: Contact information
- `date`: Appointment date (YYYY-MM-DD)
- `timeSlot`: Time slot (HH:MM)
- `status`: scheduled/cancelled/completed

### Settings
- `systemInstruction`: AI system prompt
- `businessInfo`: Account-specific business details and FAQ facts used to answer customer questions (up to 5,000 characters)
- `operatingHours`: Business hours (HH:MM-HH:MM)
- `slotDurationMinutes`: Appointment slot duration

## API Endpoints

### POST /api

Accepts incoming messages from external platforms. Generate an integration
token in `/settings` and send it as a bearer token. Tokens are account-specific
and only the hash is stored.

```http
Authorization: Bearer <account-integration-token>
Content-Type: application/json
```

```json
{
  "sender": "customer@example.com",
  "content": "I'd like to book an appointment",
  "platform": "web"
}
```

### POST /api/check-slot

Checks a date's available slots for the account identified by the bearer token.
Send the same `Authorization` header and a JSON body containing `clientName`
and an ISO `requestedTime`.

All dashboard data and Convex operations are scoped to the signed-in account.
Previously shared records have no owner and stay hidden until the account that
should own them claims them in Settings.

## Usage

### 1. Configure AI Settings

Navigate to `/settings` and set up:
- System instruction for the AI
- Business information and FAQs, such as services, prices, location, and policies
- Operating hours
- Appointment slot duration

The System Instruction and Business Information & FAQs fields include editable
starter text. Replace the bracketed FAQ placeholders with your real business
details or remove them. The AI treats unfilled placeholders as unknown; business
questions it cannot reliably answer are marked for review instead of being
answered with invented details. Booking requests continue through the existing
calendar and availability checks.

### 2. Create Templates

Navigate to `/templates` to create message templates:
- Define trigger keywords
- Write response text with placeholders (`{Name}`, `{Date}`, `{Time}`)
- Enable/disable templates

### 3. Test with Simulator

Navigate to `/simulator` to:
- Send test messages
- Preview AI responses
- View appointment bookings
- Test different scenarios

### 4. Monitor Dashboard

Navigate to `/dashboard` to view:
- Total messages
- Booked appointments
- Active templates
- Recent message history

### 5. Integrate Webhook

Use the `/api` endpoint to integrate with:
- Meta Graph API (WhatsApp/Messenger)
- Custom web applications
- Third-party messaging platforms

To authorize a Facebook Page for Messenger, open `/settings` and choose
**Connect Facebook Page**. This also connects any eligible linked Instagram
professional account. Incoming text DMs can be handled by the existing AI
pipeline after the Meta webhook is configured. TikTok messaging is pending
approved TikTok Business Messaging API or partner access. See
[SETUP.md](./SETUP.md) for all provider setup and review requirements.

## Development

### Convex Development

```bash
npx convex dev
```

This runs the Convex backend in development mode with hot-reloading.

### Next.js Development

```bash
npm run dev
```

This runs the Next.js frontend on port 3000.

## Deployment

### Convex Deployment

```bash
npx convex deploy
```

### Next.js Deployment

Deploy to Vercel or any Node.js hosting platform. Ensure environment variables are set in production.

## License

IT Specialist
