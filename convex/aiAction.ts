import { v } from "convex/values";
import { action, env, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { requireUserId } from "./lib/auth";

type AiResponse = {
  action: "reply" | "book" | "template" | "flag";
  response: string;
  bookingDetails?: {
    date: string;
    time: string;
  };
};

function isAiResponse(value: unknown): value is AiResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const response = value as Record<string, unknown>;
  if (
    !["reply", "book", "template", "flag"].includes(String(response.action)) ||
    typeof response.response !== "string"
  ) {
    return false;
  }
  if (response.action !== "book") {
    return true;
  }
  const details = response.bookingDetails;
  return (
    typeof details === "object" &&
    details !== null &&
    typeof (details as Record<string, unknown>).date === "string" &&
    typeof (details as Record<string, unknown>).time === "string"
  );
}

export const processMessage = action({
  args: {
    sender: v.string(),
    content: v.string(),
    platform: v.union(
      v.literal("web"),
      v.literal("whatsapp"),
      v.literal("messenger"),
      v.literal("instagram")
    ),
    messageId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args): Promise<AiResponse> => {
    const ownerId = await requireUserId(ctx);
    return await ctx.runAction(internal.aiAction.processMessageForOwner, {
      ...args,
      ownerId,
    });
  },
});

export const processMessageForOwner = internalAction({
  args: {
    ownerId: v.id("users"),
    sender: v.string(),
    content: v.string(),
    platform: v.union(
      v.literal("web"),
      v.literal("whatsapp"),
      v.literal("messenger"),
      v.literal("instagram")
    ),
    messageId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args): Promise<AiResponse> => {
    let settings = await ctx.runQuery(internal.settings.getForOwner, {
      ownerId: args.ownerId,
    });
    if (!settings) {
      await ctx.runMutation(internal.settings.initializeForOwner, {
        ownerId: args.ownerId,
      });
      settings = await ctx.runQuery(internal.settings.getForOwner, {
        ownerId: args.ownerId,
      });
    }

    if (!settings) {
      throw new Error("Failed to initialize settings");
    }

    // Get available slots for today (using Google Calendar if configured)
    const today = new Date().toISOString().split("T")[0];
    let availableSlots: string[] = [];
    
    try {
      availableSlots = await ctx.runAction(
        internal.googleCalendar.getAvailableSlots,
        { ownerId: args.ownerId, date: today }
      );
    } catch (error) {
      console.error("Failed to get Google Calendar availability, falling back to local:", error);
      // Fallback to local availability
      availableSlots = await ctx.runQuery(
        internal.scheduler.getAvailableSlotsForOwner,
        { ownerId: args.ownerId, date: today }
      );
    }

    // Get active templates
    const templates = await ctx.runQuery(
      internal.templates.listActiveForOwner,
      { ownerId: args.ownerId }
    );

    // Get recent message history
    const recentMessages = await ctx.runQuery(
      internal.messages.listForOwner,
      { ownerId: args.ownerId, limit: 10 }
    );

    // Prepare context for Gemini
    // Call Gemini API
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'Gemini API key is not configured in Convex. Set it with "npx convex env set GEMINI_API_KEY".'
      );
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-3.6-flash" });

    const prompt = `
You are a helpful, friendly human assistant for an automated messaging and appointment scheduling system. Your responses should feel natural and conversational, not robotic.

System Instruction: ${settings.systemInstruction}

Context:
- Operating Hours: ${settings.operatingHours}
- Slot Duration: ${settings.slotDurationMinutes} minutes
- Available Slots Today (${today}): ${availableSlots.join(", ") || "None"}
- Active Templates: ${JSON.stringify(templates.map((t: any) => `${t.triggerKeyword}: ${t.replyText}`))}
- Recent Messages: ${JSON.stringify(recentMessages.slice(0, 5).map((m: any) => `${m.direction}: ${m.content}`))}

Current Message:
- Sender: ${args.sender}
- Content: ${args.content}
- Platform: ${args.platform}

Analyze the message and determine the appropriate action. Respond with a JSON object in the following format:
{
  "action": "reply" | "book" | "template" | "flag",
  "response": "The automated response text",
  "bookingDetails": {
    "date": "YYYY-MM-DD",
    "time": "HH:MM"
  }
}

IMPORTANT GUIDELINES:
- Write responses that sound like a real person, not a bot
- Use natural, conversational language
- NEVER use emojis - keep text professional but friendly
- Be concise and direct
- If booking an appointment, confirm the details clearly
- If providing options, list them simply without excessive formatting

Rules:
1. If the message contains a template trigger keyword, use the "template" action with the appropriate reply.
2. If the message requests an appointment and a valid slot is available, use the "book" action with booking details.
3. If the message requires a general response, use the "reply" action with an appropriate response.
4. If the message is inappropriate or requires human intervention, use the "flag" action.
5. For booking, only book if a specific date and time are mentioned and the slot is available.
6. Replace placeholders like {Name}, {Date}, {Time} in template replies with actual values.
7. For a "book" action, include bookingDetails with the exact date and time.
8. bookingDetails is optional and should be omitted for all non-booking actions.
`;

    try {
      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();
      
      // Parse JSON response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Invalid AI response format");
      }
      
      const parsedResponse: unknown = JSON.parse(jsonMatch[0]);
      if (!isAiResponse(parsedResponse)) {
        throw new Error("AI response is invalid");
      }
      const aiResponse = parsedResponse;

      // Execute action
      if (aiResponse.action === "book" && aiResponse.bookingDetails) {
        const appointmentId = await ctx.runMutation(
          internal.scheduler.bookAppointmentForOwner,
          {
          ownerId: args.ownerId,
          clientName: args.sender,
          clientContact: args.sender,
          date: aiResponse.bookingDetails.date,
          timeSlot: aiResponse.bookingDetails.time,
          }
        );

        // Try to create Google Calendar event
        try {
          const settings = await ctx.runQuery(internal.settings.getForOwner, {
            ownerId: args.ownerId,
          });
          const calendarConnection = await ctx.runQuery(
            internal.googleCalendarAuth.getForOwner,
            { ownerId: args.ownerId }
          );
          if (calendarConnection || settings?.googleCalendarId) {
            const slotDuration = settings?.slotDurationMinutes ?? 30;
            
            // Calculate start and end times
            const [hours, minutes] = aiResponse.bookingDetails.time.split(":").map(Number);
            const startTime = new Date(`${aiResponse.bookingDetails.date}T${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:00`);
            const endTime = new Date(startTime.getTime() + slotDuration * 60000);

            const eventId = await ctx.runAction(
              internal.googleCalendar.createEvent,
              {
              ownerId: args.ownerId,
              title: `Appointment with ${args.sender}`,
              description: `Automated appointment booking via messaging system`,
              start: startTime.toISOString(),
              end: endTime.toISOString(),
              attendees: [args.sender],
              }
            );

            // Update appointment with Google Calendar event ID
            await ctx.runMutation(
              internal.scheduler.updateGoogleCalendarEventId,
              {
              ownerId: args.ownerId,
              appointmentId,
              googleCalendarEventId: eventId,
              syncedWithGoogle: true,
              }
            );
          }
        } catch (error) {
          console.error("Failed to create Google Calendar event:", error);
          // Don't fail the booking if Google Calendar sync fails
        }
      }

      // Send automated reply
      if (aiResponse.response) {
        await ctx.runMutation(internal.messages.sendForOwner, {
          ownerId: args.ownerId,
          sender: "system",
          content: aiResponse.response,
          direction: "outgoing",
          platform: args.platform,
        });
      }

      // Update the exact incoming message when its ID is available
      if (args.messageId) {
        await ctx.runMutation(internal.messages.updateStatusForOwner, {
          ownerId: args.ownerId,
          messageId: args.messageId,
          status: "replied",
        });
      }

      return aiResponse;
    } catch (error) {
      console.error("AI processing error:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to process message with AI: ${errorMessage}`);
    }
  },
});
