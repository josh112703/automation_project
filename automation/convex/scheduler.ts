import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getAvailableSlots = query({
  args: { date: v.string() },
  handler: async (ctx, args) => {
    const settings = await ctx.db.query("settings").first();
    if (!settings) {
      return [];
    }

    const [startHour, endHour] = settings.operatingHours.split("-").map((h: string) => parseInt(h.split(":")[0]));
    const slotDuration = settings.slotDurationMinutes;

    const existingAppointments = await ctx.db
      .query("appointments")
      .filter((q) => q.and(
        q.eq(q.field("date"), args.date),
        q.eq(q.field("status"), "scheduled")
      ))
      .collect();

    const bookedSlots = new Set(existingAppointments.map((a) => a.timeSlot));

    const availableSlots: string[] = [];
    for (let hour = startHour; hour < endHour; hour++) {
      for (let min = 0; min < 60; min += slotDuration) {
        const timeSlot = `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;
        if (!bookedSlots.has(timeSlot)) {
          availableSlots.push(timeSlot);
        }
      }
    }

    return availableSlots;
  },
});

export const bookAppointment = mutation({
  args: {
    clientName: v.string(),
    clientContact: v.string(),
    date: v.string(),
    timeSlot: v.string(),
  },
  handler: async (ctx, args) => {
    const appointmentId = await ctx.db.insert("appointments", {
      clientName: args.clientName,
      clientContact: args.clientContact,
      date: args.date,
      timeSlot: args.timeSlot,
      status: "scheduled",
      googleCalendarEventId: undefined,
      syncedWithGoogle: false,
    });
    return appointmentId;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const appointments = await ctx.db
      .query("appointments")
      .order("desc")
      .take(50);
    return appointments;
  },
});

export const updateStatus = mutation({
  args: {
    appointmentId: v.id("appointments"),
    status: v.union(v.literal("scheduled"), v.literal("cancelled"), v.literal("completed")),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.appointmentId, { status: args.status });
  },
});

export const updateGoogleCalendarEventId = mutation({
  args: {
    appointmentId: v.id("appointments"),
    googleCalendarEventId: v.string(),
    syncedWithGoogle: v.boolean(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.appointmentId, {
      googleCalendarEventId: args.googleCalendarEventId,
      syncedWithGoogle: args.syncedWithGoogle,
    });
  },
});
