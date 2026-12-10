import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signupSchema = z
  .object({
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    fullName: z.string().min(2, "Full name is required"),
    phone: z.string().min(7, "Please enter a valid phone number"),
    role: z.enum(["donor", "receiver", "volunteer"]),
    city: z.string().min(2, "City is required"),
    donorType: z
      .enum(["restaurant", "caterer", "grocery_store", "household"])
      .optional(),
    pickupAddress: z.string().optional(),
    orgName: z.string().optional(),
    orgType: z
      .enum(["ngo", "shelter", "food_bank", "community_kitchen"])
      .optional(),
    orgAddress: z.string().optional(),
    orgRegistrationNumber: z.string().optional(),
    verificationDocName: z.string().optional(),
    volunteerVehicle: z.string().optional(),
    volunteerArea: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "donor") {
      if (!data.donorType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Please select your donor type",
          path: ["donorType"],
        });
      }
      if (!data.pickupAddress || data.pickupAddress.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Pickup address is required for donors",
          path: ["pickupAddress"],
        });
      }
    }
    if (data.role === "receiver") {
      if (!data.orgName || data.orgName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Organization name is required",
          path: ["orgName"],
        });
      }
      if (!data.orgAddress || data.orgAddress.trim().length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Organization address is required",
          path: ["orgAddress"],
        });
      }
      if (!data.orgRegistrationNumber || data.orgRegistrationNumber.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Registration or tax ID is required for verification",
          path: ["orgRegistrationNumber"],
        });
      }
    }
  });

export const listingSchema = z
  .object({
    title: z.string().min(3, "Listing title must be at least 3 characters").max(120),
    itemName: z.string().min(2, "Item name is required").max(100),
    category: z.enum([
      "cooked_meals",
      "raw_groceries",
      "produce",
      "bakery",
      "packaged_food",
      "other",
    ]),
    description: z.string().min(10, "Please describe the food condition and packaging").max(1000),
    photoUrl: z.string().optional(),
    dietaryTags: z.array(z.string()).default([]),
    allergens: z.array(z.string()).default([]),
    allergenInfoUnknown: z.boolean().default(false),
    quantity: z.coerce.number().positive("Quantity must be greater than 0"),
    unit: z.enum(["servings", "meals", "kg", "boxes", "items"]),
    preparedAt: z.string().min(1, "Preparation or collection time is required"),
    storageRequirement: z.enum(["hot", "chilled", "frozen", "room_temperature"]),
    bestBeforeAt: z.string().optional().nullable(),
    pickupDeadline: z.string().min(1, "Pickup deadline is required"),
    pickupWindowStart: z.string().optional().nullable(),
    pickupWindowEnd: z.string().optional().nullable(),
    pickupAddress: z.string().min(5, "Pickup address is required"),
    pickupInstructions: z.string().optional(),
    pickupContactName: z.string().min(2, "Pickup contact name is required"),
    pickupContactPhone: z.string().min(7, "Pickup contact phone is required"),
    lat: z.number().nullable().optional(),
    lng: z.number().nullable().optional(),
    safetyConfirmed: z.literal(true, {
      errorMap: () => ({
        message: "You must confirm that the food-safety information is accurate",
      }),
    }),
  })
  .superRefine((data, ctx) => {
    const deadlineMs = new Date(data.pickupDeadline).getTime();
    if (Number.isNaN(deadlineMs)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid pickup deadline date/time",
        path: ["pickupDeadline"],
      });
      return;
    }

    if (deadlineMs <= Date.now()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pickup deadline must be in the future",
        path: ["pickupDeadline"],
      });
    }

    if (data.bestBeforeAt && data.bestBeforeAt.trim() !== "") {
      const bestBeforeMs = new Date(data.bestBeforeAt).getTime();
      if (!Number.isNaN(bestBeforeMs) && deadlineMs > bestBeforeMs) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Pickup deadline cannot be later than the food's stated best-before / safe-use time",
          path: ["pickupDeadline"],
        });
      }
    }

    if (!data.allergenInfoUnknown && data.allergens.length === 0) {
      // Allowed if user explicitly says none or checks unknown, no hard block,
      // but we ensure they can submit cleanly.
    }
  });

export const claimSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  needsVolunteerDelivery: z.boolean().default(false),
  notes: z.string().max(400).optional(),
});
