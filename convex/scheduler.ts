import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type QueryCtx,
} from "./_generated/server";
import { requireUserId } from "./lib/auth";

async function availableSlotsForOwner(
  ctx: QueryCtx,
  ownerId: Id<"users">,
  date: string
) {
  const settings = await ctx.db
    .query("settings")
    .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
    .order("desc")
    .first();
  if (!settings) {
    return [];
  }

  const timeParts = settings.operatingHours.split("-");
  if (timeParts.length !== 2) {
    return [];
  }

  const parseTime = (value: string) => {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };

  const startMinutes = parseTime(timeParts[0]);
  const endMinutes = parseTime(timeParts[1]);
  const slotDuration = settings.slotDurationMinutes;
  if (
    startMinutes === null ||
    endMinutes === null ||
    endMinutes <= startMinutes ||
    slotDuration <= 0
  ) {
    return [];
  }

  const existingAppointments = await ctx.db
    .query("appointments")
    .withIndex("by_owner_date", (q) =>
      q.eq("ownerId", ownerId).eq("date", date)
    )
    .collect();
  const bookedSlots = new Set(
    existingAppointments
      .filter((appointment) => appointment.status === "scheduled")
      .map((appointment) => appointment.timeSlot)
  );

  const slots: string[] = [];
  for (
    let minutes = startMinutes;
    minutes + slotDuration <= endMinutes;
    minutes += slotDuration
  ) {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const slot = `${hour.toString().padStart(2, "0")}:${minute
      .toString()
      .padStart(2, "0")}`;
    if (!bookedSlots.has(slot)) {
      slots.push(slot);
    }
  }
  return slots;
}

export const getAvailableSlots = query({
  args: { date: v.string() },
  handler: async (ctx, args): Promise<string[]> => {
    const ownerId = await requireUserId(ctx);
    return await availableSlotsForOwner(ctx, ownerId, args.date);
  },
});

export const getAvailableSlotsForOwner = internalQuery({
  args: { ownerId: v.id("users"), date: v.string() },
  handler: async (ctx, args) =>
    await availableSlotsForOwner(ctx, args.ownerId, args.date),
});

export const bookAppointment = mutation({
  args: {
    clientName: v.string(),
    clientContact: v.string(),
    date: v.string(),
    timeSlot: v.string(),
  },
  handler: async (ctx, args): Promise<Id<"appointments">> => {
    const ownerId = await requireUserId(ctx);
    return await ctx.runMutation(
      internal.scheduler.bookAppointmentForOwner,
      { ...args, ownerId }
    );
  },
});

export const bookAppointmentForOwner = internalMutation({
  args: {
    ownerId: v.id("users"),
    clientName: v.string(),
    clientContact: v.string(),
    date: v.string(),
    timeSlot: v.string(),
  },
  handler: async (ctx, args) => {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(args.date) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(args.timeSlot)
    ) {
      throw new Error("Invalid appointment date or time");
    }

    const settings = await ctx.db
      .query("settings")
      .withIndex("by_owner", (q) => q.eq("ownerId", args.ownerId))
      .order("desc")
      .first();
    if (!settings) {
      throw new Error("Business settings are not configured");
    }

    const [startTime, endTime] = settings.operatingHours.split("-");
    const parseTime = (value: string) => {
      const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
      return match ? Number(match[1]) * 60 + Number(match[2]) : null;
    };
    const startMinutes = parseTime(startTime ?? "");
    const endMinutes = parseTime(endTime ?? "");
    const requestedMinutes = parseTime(args.timeSlot);
    const slotDuration = settings.slotDurationMinutes;
    if (
      startMinutes === null ||
      endMinutes === null ||
      requestedMinutes === null
    ) {
      throw new Error("Operating hours are invalid");
    }
    if (
      slotDuration <= 0 ||
      requestedMinutes < startMinutes ||
      requestedMinutes + slotDuration > endMinutes ||
      (requestedMinutes - startMinutes) % slotDuration !== 0
    ) {
      throw new Error("Requested time is outside the available slots");
    }

    const existingAppointments = await ctx.db
      .query("appointments")
      .withIndex("by_owner_date", (q) =>
        q.eq("ownerId", args.ownerId).eq("date", args.date)
      )
      .collect();
    if (
      existingAppointments.some(
        (appointment) =>
          appointment.status === "scheduled" &&
          appointment.timeSlot === args.timeSlot
      )
    ) {
      throw new Error("Requested time slot is already booked");
    }

    return await ctx.db.insert("appointments", {
      ownerId: args.ownerId,
      clientName: args.clientName,
      clientContact: args.clientContact,
      date: args.date,
      timeSlot: args.timeSlot,
      status: "scheduled",
      syncedWithGoogle: false,
    });
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const ownerId = await requireUserId(ctx);
    return await ctx.db
      .query("appointments")
      .withIndex("by_owner_date", (q) => q.eq("ownerId", ownerId))
      .order("desc")
      .take(50);
  },
});

export const listForOwner = internalQuery({
  args: { ownerId: v.id("users") },
  handler: async (ctx, args) =>
    await ctx.db
      .query("appointments")
      .withIndex("by_owner_date", (q) => q.eq("ownerId", args.ownerId))
      .order("desc")
      .take(50),
});

export const updateStatus = mutation({
  args: {
    appointmentId: v.id("appointments"),
    status: v.union(
      v.literal("scheduled"),
      v.literal("cancelled"),
      v.literal("completed")
    ),
  },
  handler: async (ctx, args) => {
    const ownerId = await requireUserId(ctx);
    const appointment = await ctx.db.get(args.appointmentId);
    if (!appointment || appointment.ownerId !== ownerId) {
      throw new Error("Appointment not found");
    }
    await ctx.db.patch(args.appointmentId, { status: args.status });
  },
});

export const updateGoogleCalendarEventId = internalMutation({
  args: {
    appointmentId: v.id("appointments"),
    ownerId: v.id("users"),
    googleCalendarEventId: v.string(),
    syncedWithGoogle: v.boolean(),
  },
  handler: async (ctx, args) => {
    const appointment = await ctx.db.get(args.appointmentId);
    if (!appointment || appointment.ownerId !== args.ownerId) {
      throw new Error("Appointment not found");
    }
    await ctx.db.patch(args.appointmentId, {
      googleCalendarEventId: args.googleCalendarEventId,
      syncedWithGoogle: args.syncedWithGoogle,
    });
  },
});

export const cancelForOwner = internalMutation({
  args: {
    ownerId: v.id("users"),
    appointmentId: v.id("appointments"),
  },
  handler: async (ctx, args) => {
    const appointment = await ctx.db.get(args.appointmentId);
    if (!appointment || appointment.ownerId !== args.ownerId) {
      throw new Error("Appointment not found");
    }
    await ctx.db.patch(args.appointmentId, { status: "cancelled" });
  },
});
