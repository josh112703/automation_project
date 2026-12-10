# AutoMessage - AI-Powered Messaging & Appointment Scheduling

A full-stack automated messaging and appointment scheduling application built with Next.js, Convex, and Google Gemini API.

## Features

- **AI-Powered Responses**: Uses Google Gemini API to intelligently respond to customer messages
- **Automated Appointment Booking**: AI parses scheduling requests and books appointments automatically
- **Template System**: Create and manage message templates with trigger keywords
- **Real-Time Dashboard**: Live statistics for messages, appointments, and templates
- **Message Simulator**: Test the AI response system with an interactive chat interface
- **Webhook Integration**: HTTP endpoint for external messaging platforms (WhatsApp, Messenger, Instagram)
- **Multi-Platform Support**: Web, WhatsApp, Messenger, and Instagram
- **Facebook Page Connection**: Connect Messenger Pages from Settings using Meta OAuth
- **Google Calendar OAuth**: Connect a user's primary calendar without service-account credentials

## Tech Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS
- **Backend & Database**: Convex
- **AI Integration**: Google Gemini API
- **UI Components**: Shadcn UI, Lucide React Icons

## Prerequisites

- Node.js 18+ installed
- Google Gemini API key
- Convex account

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_CONVEX_URL=your_convex_deployment_url
```

See [SETUP.md](./SETUP.md) for detailed instructions on obtaining these credentials.
The Gemini API key is set in the Convex deployment because AI processing runs
there. The same guide includes Meta app configuration and Facebook Page
connection steps.

### 3. Initialize Convex

```bash
npx convex dev
```

This will:
- Create a Convex project
- Deploy your schema
- Provide your Convex deployment URL

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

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
- Operating hours
- Appointment slot duration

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
