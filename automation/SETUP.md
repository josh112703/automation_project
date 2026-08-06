# Setup Instructions

## Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Convex
NEXT_PUBLIC_CONVEX_URL=your_convex_deployment_url

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key
```

## Getting Convex URL

1. Run `npx convex dev` in the project directory
2. Follow the prompts to create a Convex project
3. Copy the deployment URL from the output
4. Add it to your `.env.local` file

## Getting Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Add it to your `.env.local` file
