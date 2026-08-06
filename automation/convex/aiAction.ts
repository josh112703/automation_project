import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const processMessage = action({
  args: {
    sender: v.string(),
    content: v.string(),
    platform: v.union(v.literal("web"), v.literal("whatsapp"), v.literal("messenger")),
  },
  handler: async (ctx, args) => {
    // Get settings or use defaults
    let settings = await ctx.runQuery(api.settings.get);
    if (!settings) {
      // Create default settings
      await ctx.runMutation(api.settings.upsert, {
        systemInstruction: "You are a helpful AI assistant for an automated messaging and appointment scheduling system. Be polite, professional, and helpful.",
        operatingHours: "09:00-17:00",
        slotDurationMinutes: 30,
      });
      settings = await ctx.runQuery(api.settings.get);
    }

    if (!settings) {
      throw new Error("Failed to initialize settings");
    }

    // Get available slots for today (using Google Calendar if configured)
    const today = new Date().toISOString().split("T")[0];
    let availableSlots: string[] = [];
    
    try {
      availableSlots = await ctx.runAction(api.googleCalendar.getAvailableSlots, { date: today });
    } catch (error) {
      console.error("Failed to get Google Calendar availability, falling back to local:", error);
      // Fallback to local availability
      availableSlots = await ctx.runQuery(api.scheduler.getAvailableSlots, { date: today });
    }

    // Get active templates
    const templates = await ctx.runQuery(api.templates.listActive);

    // Get recent message history
    const recentMessages = await ctx.runQuery(api.messages.list, { limit: 10 });

    // Prepare context for Gemini
    const context = {
      systemInstruction: settings.systemInstruction,
      operatingHours: settings.operatingHours,
      slotDuration: settings.slotDurationMinutes,
      availableSlots,
      templates: templates.map((t: any) => ({
        trigger: t.triggerKeyword,
        reply: t.replyText,
      })),
      recentMessages: recentMessages.map((m: any) => ({
        sender: m.sender,
        content: m.content,
        direction: m.direction,
      })),
      currentMessage: {
        sender: args.sender,
        content: args.content,
        platform: args.platform,
      },
    };

    // Call Gemini API
    const genAI = new GoogleGenerativeAI((process.env.GEMINI_API_KEY as string) || "");
    const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash" });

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
  "response": "The automated response text"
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
      
      const aiResponse = JSON.parse(jsonMatch[0]);

      // Execute action
      if (aiResponse.action === "book" && aiResponse.bookingDetails) {
        const appointmentId = await ctx.runMutation(api.scheduler.bookAppointment, {
          clientName: args.sender,
          clientContact: args.sender,
          date: aiResponse.bookingDetails.date,
          timeSlot: aiResponse.bookingDetails.time,
        });

        // Try to create Google Calendar event
        try {
          const settings = await ctx.runQuery(api.settings.get);
          if (settings?.googleCalendarId) {
            const slotDuration = settings.slotDurationMinutes;
            
            // Calculate start and end times
            const [hours, minutes] = aiResponse.bookingDetails.time.split(":").map(Number);
            const startTime = new Date(`${aiResponse.bookingDetails.date}T${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:00`);
            const endTime = new Date(startTime.getTime() + slotDuration * 60000);

            const eventId = await ctx.runAction(api.googleCalendar.createEvent, {
              title: `Appointment with ${args.sender}`,
              description: `Automated appointment booking via messaging system`,
              start: startTime.toISOString(),
              end: endTime.toISOString(),
              attendees: [args.sender],
            });

            // Update appointment with Google Calendar event ID
            await ctx.runMutation(api.scheduler.updateGoogleCalendarEventId, {
              appointmentId,
              googleCalendarEventId: eventId,
              syncedWithGoogle: true,
            });
          }
        } catch (error) {
          console.error("Failed to create Google Calendar event:", error);
          // Don't fail the booking if Google Calendar sync fails
        }
      }

      // Send automated reply
      if (aiResponse.response) {
        await ctx.runMutation(api.messages.send, {
          sender: "system",
          content: aiResponse.response,
          direction: "outgoing",
          platform: args.platform,
        });
      }

      // Update original message status
      const recentMessagesAfter = await ctx.runQuery(api.messages.list, { limit: 1 });
      if (recentMessagesAfter.length > 0) {
        await ctx.runMutation(api.messages.updateStatus, {
          messageId: recentMessagesAfter[0]._id,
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
