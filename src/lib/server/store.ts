import crypto from "crypto";
import fs from "fs";
import path from "path";
import {
  CO2_KG_PER_KG_FOOD,
  calculateDistanceKm,
  estimateKgFromQuantity,
  estimateMealsFromQuantity,
  isAlmostExpired,
} from "@/lib/utils";
import type {
  AuditEvent,
  Claim,
  FoodListing,
  ImpactMetrics,
  ListingReport,
  ListingStatusEvent,
  NotificationItem,
  Organization,
  UserProfile,
  UserRole,
  VolunteerTask,
} from "@/types/foodloop";

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface StoreState {
  users: StoredUser[];
  organizations: Organization[];
  listings: FoodListing[];
  claims: Claim[];
  statusHistory: ListingStatusEvent[];
  notifications: NotificationItem[];
  volunteerTasks: VolunteerTask[];
  reports: ListingReport[];
  auditEvents: AuditEvent[];
  expiringNotifiedIds: string[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "foodloop-store.json");

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function createSeedState(): StoreState {
  const demoPass = hashPassword("DemoFoodLoop!2026");

  const users: StoredUser[] = [
    {
      id: "demo-donor-1",
      email: "donor.bistro@foodloop.demo",
      passwordHash: demoPass,
      fullName: "Green Leaf Bistro",
      phone: "+1 (415) 555-0142",
      role: "donor",
      donorType: "restaurant",
      pickupAddress: "420 Valencia St, San Francisco, CA",
      city: "San Francisco",
      lat: 37.7659,
      lng: -122.4219,
      timezone: "America/Los_Angeles",
      isDemo: true,
      createdAt: hoursAgo(120),
    },
    {
      id: "demo-donor-2",
      email: "donor.market@foodloop.demo",
      passwordHash: demoPass,
      fullName: "Harvest Neighborhood Market",
      phone: "+1 (415) 555-0188",
      role: "donor",
      donorType: "grocery_store",
      pickupAddress: "1180 Polk St, San Francisco, CA",
      city: "San Francisco",
      lat: 37.7875,
      lng: -122.4201,
      timezone: "America/Los_Angeles",
      isDemo: true,
      createdAt: hoursAgo(96),
    },
    {
      id: "demo-receiver-approved",
      email: "ngo.hope@foodloop.demo",
      passwordHash: demoPass,
      fullName: "Maya Lin (Hope Kitchen)",
      phone: "+1 (415) 555-0191",
      role: "receiver",
      city: "San Francisco",
      lat: 37.7749,
      lng: -122.4194,
      timezone: "America/Los_Angeles",
      isDemo: true,
      createdAt: hoursAgo(140),
    },
    {
      id: "demo-receiver-pending",
      email: "ngo.sunrise@foodloop.demo",
      passwordHash: demoPass,
      fullName: "David Okafor (Sunrise Shelter)",
      phone: "+1 (415) 555-0165",
      role: "receiver",
      city: "Oakland",
      lat: 37.8044,
      lng: -122.2712,
      timezone: "America/Los_Angeles",
      isDemo: true,
      createdAt: hoursAgo(12),
    },
    {
      id: "demo-volunteer-1",
      email: "volunteer.alex@foodloop.demo",
      passwordHash: demoPass,
      fullName: "Alex Rivera",
      phone: "+1 (415) 555-0177",
      role: "volunteer",
      city: "San Francisco",
      lat: 37.771,
      lng: -122.413,
      volunteerVehicle: "Insulated Cargo Van",
      volunteerArea: "SF Mission, SoMa, Tenderloin",
      timezone: "America/Los_Angeles",
      isDemo: true,
      createdAt: hoursAgo(80),
    },
    {
      id: "demo-admin-1",
      email: "admin@foodloop.demo",
      passwordHash: demoPass,
      fullName: "Priya Nair (Platform Admin)",
      phone: "+1 (415) 555-0100",
      role: "admin",
      city: "San Francisco",
      lat: 37.779,
      lng: -122.418,
      timezone: "America/Los_Angeles",
      isDemo: true,
      createdAt: hoursAgo(200),
    },
  ];

  const organizations: Organization[] = [
    {
      id: "org-hope-kitchen",
      ownerId: "demo-receiver-approved",
      name: "Hope Community Kitchen",
      orgType: "community_kitchen",
      contactPerson: "Maya Lin",
      phone: "+1 (415) 555-0191",
      address: "245 Eddy St, San Francisco, CA",
      city: "San Francisco",
      lat: 37.7836,
      lng: -122.4119,
      registrationNumber: "501c3-CA-94821",
      verificationDocName: "501c3-determination-letter.pdf",
      verificationStatus: "approved",
      reviewedBy: "demo-admin-1",
      reviewedAt: hoursAgo(100),
      reviewNotes: "Verified 501(c)(3) non-profit and food handling permit.",
      createdAt: hoursAgo(140),
    },
    {
      id: "org-sunrise-shelter",
      ownerId: "demo-receiver-pending",
      name: "Sunrise Family Shelter",
      orgType: "shelter",
      contactPerson: "David Okafor",
      phone: "+1 (415) 555-0165",
      address: "1420 Broadway, Oakland, CA",
      city: "Oakland",
      lat: 37.8051,
      lng: -122.2718,
      registrationNumber: "501c3-CA-77319",
      verificationDocName: "sunrise-shelter-registration.pdf",
      verificationStatus: "pending",
      createdAt: hoursAgo(12),
    },
  ];

  const listings: FoodListing[] = [
    {
      id: "listing-demo-1",
      donorId: "demo-donor-1",
      donorName: "Green Leaf Bistro",
      donorType: "restaurant",
      title: "Vegetable Biryani & Lentil Curry Trays",
      itemName: "Vegetable Biryani & Dal Tadka",
      category: "cooked_meals",
      description:
        "Freshly prepared surplus catering trays from today's lunch service. Packed in food-grade foil hotel pans, sealed and held above 63°C.",
      dietaryTags: ["Vegetarian", "Vegan", "Halal"],
      allergens: ["Tree Nuts"],
      allergenInfoUnknown: false,
      quantity: 40,
      remainingQuantity: 25,
      unit: "servings",
      estimatedKg: estimateKgFromQuantity(40, "servings"),
      preparedAt: hoursAgo(1.5),
      storageRequirement: "hot",
      bestBeforeAt: hoursFromNow(4),
      pickupDeadline: hoursFromNow(1.5), // Almost expired!
      pickupWindowStart: hoursFromNow(0.2),
      pickupWindowEnd: hoursFromNow(1.5),
      pickupAddress: "420 Valencia St, San Francisco, CA",
      pickupInstructions: "Use the side alley service door and ring kitchen bell.",
      pickupContactName: "Chef Marco",
      pickupContactPhone: "+1 (415) 555-0142",
      lat: 37.7659,
      lng: -122.4219,
      safetyConfirmed: true,
      status: "available",
      isDemo: true,
      createdAt: hoursAgo(1),
      updatedAt: hoursAgo(0.5),
    },
    {
      id: "listing-demo-2",
      donorId: "demo-donor-2",
      donorName: "Harvest Neighborhood Market",
      donorType: "grocery_store",
      title: "Organic Apples, Carrots & Leafy Greens",
      itemName: "Assorted Fresh Produce Crates",
      category: "produce",
      description:
        "6 crates of crisp Gala apples, baby carrots, and romaine lettuce. Slightly blemished outer leaves, stored in walk-in cooler.",
      dietaryTags: ["Vegetarian", "Vegan", "Gluten-Free", "Jain"],
      allergens: [],
      allergenInfoUnknown: false,
      quantity: 30,
      remainingQuantity: 30,
      unit: "kg",
      estimatedKg: 30,
      preparedAt: hoursAgo(4),
      storageRequirement: "chilled",
      bestBeforeAt: hoursFromNow(48),
      pickupDeadline: hoursFromNow(6),
      pickupAddress: "1180 Polk St, San Francisco, CA",
      pickupInstructions: "Ask for Produce Manager at loading dock B.",
      pickupContactName: "Elena Torres",
      pickupContactPhone: "+1 (415) 555-0188",
      lat: 37.7875,
      lng: -122.4201,
      safetyConfirmed: true,
      status: "available",
      isDemo: true,
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3),
    },
    {
      id: "listing-demo-3",
      donorId: "demo-donor-2",
      donorName: "Harvest Neighborhood Market",
      donorType: "grocery_store",
      title: "Day-Old Sourdough Loaves & Whole Wheat Rolls",
      itemName: "Artisan Bread Assortment",
      category: "bakery",
      description:
        "Individually bagged sourdough loaves and dinner rolls baked yesterday morning. Stored in clean dry crates.",
      dietaryTags: ["Vegetarian", "Dairy-Free"],
      allergens: ["Gluten / Wheat", "Sesame"],
      allergenInfoUnknown: false,
      quantity: 5,
      remainingQuantity: 5,
      unit: "boxes",
      estimatedKg: estimateKgFromQuantity(5, "boxes"),
      preparedAt: hoursAgo(18),
      storageRequirement: "room_temperature",
      bestBeforeAt: hoursFromNow(30),
      pickupDeadline: hoursFromNow(5),
      pickupAddress: "550 Divisadero St, San Francisco, CA",
      pickupInstructions: "Front bakery counter.",
      pickupContactName: "Elena Torres",
      pickupContactPhone: "+1 (415) 555-0188",
      lat: 37.7746,
      lng: -122.4375,
      safetyConfirmed: true,
      status: "available",
      isDemo: true,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
    {
      id: "listing-demo-4",
      donorId: "demo-donor-1",
      donorName: "Green Leaf Bistro",
      donorType: "restaurant",
      title: "Herb Roasted Chicken & Quinoa Bowls",
      itemName: "Chicken Quinoa Meal Packs",
      category: "cooked_meals",
      description:
        "Pre-portioned compostable meal bowls, blast-chilled immediately after cooking.",
      dietaryTags: ["Non-Vegetarian", "Halal", "Gluten-Free"],
      allergens: [],
      allergenInfoUnknown: true,
      quantity: 20,
      remainingQuantity: 0,
      unit: "meals",
      estimatedKg: estimateKgFromQuantity(20, "meals"),
      preparedAt: hoursAgo(26),
      storageRequirement: "chilled",
      bestBeforeAt: hoursAgo(2),
      pickupDeadline: hoursAgo(4),
      pickupAddress: "420 Valencia St, San Francisco, CA",
      pickupInstructions: "Side alley service door.",
      pickupContactName: "Chef Marco",
      pickupContactPhone: "+1 (415) 555-0142",
      lat: 37.7659,
      lng: -122.4219,
      safetyConfirmed: true,
      status: "delivered",
      isDemo: true,
      createdAt: hoursAgo(25),
      updatedAt: hoursAgo(5),
    },
  ];

  const claims: Claim[] = [
    {
      id: "claim-demo-1",
      listingId: "listing-demo-1",
      listingTitle: "Vegetable Biryani & Lentil Curry Trays",
      listingUnit: "servings",
      listingCategory: "cooked_meals",
      listingStorage: "hot",
      pickupAddress: "420 Valencia St, San Francisco, CA",
      pickupInstructions: "Use the side alley service door and ring kitchen bell.",
      pickupContactName: "Chef Marco",
      pickupContactPhone: "+1 (415) 555-0142",
      pickupDeadline: hoursFromNow(1.5),
      receiverId: "demo-receiver-approved",
      receiverName: "Maya Lin (Hope Kitchen)",
      organizationId: "org-hope-kitchen",
      organizationName: "Hope Community Kitchen",
      dropoffAddress: "245 Eddy St, San Francisco, CA",
      quantityClaimed: 15,
      estimatedKg: estimateKgFromQuantity(15, "servings"),
      status: "claimed",
      volunteerId: null,
      volunteerName: null,
      needsVolunteerDelivery: true,
      notes: "Need insulated transport for evening dinner service.",
      claimedAt: hoursAgo(0.5),
    },
    {
      id: "claim-demo-2",
      listingId: "listing-demo-4",
      listingTitle: "Herb Roasted Chicken & Quinoa Bowls",
      listingUnit: "meals",
      listingCategory: "cooked_meals",
      listingStorage: "chilled",
      pickupAddress: "420 Valencia St, San Francisco, CA",
      pickupInstructions: "Side alley service door.",
      pickupContactName: "Chef Marco",
      pickupContactPhone: "+1 (415) 555-0142",
      pickupDeadline: hoursAgo(4),
      receiverId: "demo-receiver-approved",
      receiverName: "Maya Lin (Hope Kitchen)",
      organizationId: "org-hope-kitchen",
      organizationName: "Hope Community Kitchen",
      dropoffAddress: "245 Eddy St, San Francisco, CA",
      quantityClaimed: 20,
      estimatedKg: estimateKgFromQuantity(20, "meals"),
      status: "delivered",
      volunteerId: "demo-volunteer-1",
      volunteerName: "Alex Rivera",
      needsVolunteerDelivery: true,
      notes: "Delivered to main kitchen cold storage.",
      claimedAt: hoursAgo(10),
      pickedUpAt: hoursAgo(7),
      deliveredAt: hoursAgo(5),
    },
  ];

  const volunteerTasks: VolunteerTask[] = [
    {
      id: "vtask-demo-1",
      claimId: "claim-demo-1",
      listingId: "listing-demo-1",
      listingTitle: "Vegetable Biryani & Lentil Curry Trays",
      quantityLabel: "15 servings",
      storageRequirement: "hot",
      pickupAddress: "420 Valencia St, San Francisco, CA",
      dropoffAddress: "245 Eddy St, San Francisco, CA",
      pickupDeadline: hoursFromNow(1.5),
      organizationName: "Hope Community Kitchen",
      donorName: "Green Leaf Bistro",
      volunteerId: null,
      volunteerName: null,
      status: "open",
      createdAt: hoursAgo(0.5),
    },
    {
      id: "vtask-demo-2",
      claimId: "claim-demo-2",
      listingId: "listing-demo-4",
      listingTitle: "Herb Roasted Chicken & Quinoa Bowls",
      quantityLabel: "20 meals",
      storageRequirement: "chilled",
      pickupAddress: "420 Valencia St, San Francisco, CA",
      dropoffAddress: "245 Eddy St, San Francisco, CA",
      pickupDeadline: hoursAgo(4),
      organizationName: "Hope Community Kitchen",
      donorName: "Green Leaf Bistro",
      volunteerId: "demo-volunteer-1",
      volunteerName: "Alex Rivera",
      status: "delivered",
      acceptedAt: hoursAgo(8),
      completedAt: hoursAgo(5),
      createdAt: hoursAgo(10),
    },
  ];

  const statusHistory: ListingStatusEvent[] = [
    {
      id: "hist-1",
      listingId: "listing-demo-1",
      status: "available",
      changedBy: "demo-donor-1",
      changedByName: "Green Leaf Bistro",
      note: "Listing published (40 servings)",
      createdAt: hoursAgo(1),
    },
    {
      id: "hist-2",
      listingId: "listing-demo-1",
      claimId: "claim-demo-1",
      status: "claimed",
      changedBy: "demo-receiver-approved",
      changedByName: "Hope Community Kitchen",
      note: "Claimed 15 servings (25 servings remaining)",
      createdAt: hoursAgo(0.5),
    },
    {
      id: "hist-3",
      listingId: "listing-demo-4",
      status: "available",
      changedBy: "demo-donor-1",
      changedByName: "Green Leaf Bistro",
      note: "Listing published (20 meals)",
      createdAt: hoursAgo(25),
    },
    {
      id: "hist-4",
      listingId: "listing-demo-4",
      claimId: "claim-demo-2",
      status: "claimed",
      changedBy: "demo-receiver-approved",
      changedByName: "Hope Community Kitchen",
      note: "Claimed 20 meals",
      createdAt: hoursAgo(10),
    },
    {
      id: "hist-5",
      listingId: "listing-demo-4",
      claimId: "claim-demo-2",
      status: "picked_up",
      changedBy: "demo-volunteer-1",
      changedByName: "Alex Rivera",
      note: "Picked up from Green Leaf Bistro",
      createdAt: hoursAgo(7),
    },
    {
      id: "hist-6",
      listingId: "listing-demo-4",
      claimId: "claim-demo-2",
      status: "delivered",
      changedBy: "demo-volunteer-1",
      changedByName: "Alex Rivera",
      note: "Delivered to Hope Community Kitchen",
      createdAt: hoursAgo(5),
    },
  ];

  const notifications: NotificationItem[] = [
    {
      id: "notif-1",
      userId: "demo-donor-1",
      type: "claim_created",
      title: "15 servings claimed",
      message:
        "Hope Community Kitchen claimed 15 servings of Vegetable Biryani & Lentil Curry Trays.",
      link: "/listings/listing-demo-1",
      isRead: false,
      createdAt: hoursAgo(0.5),
    },
    {
      id: "notif-2",
      userId: "demo-receiver-approved",
      type: "nearby_listing",
      title: "New nearby surplus produce",
      message:
        "Harvest Neighborhood Market posted 30 kg of Organic Apples, Carrots & Leafy Greens.",
      link: "/listings/listing-demo-2",
      isRead: false,
      createdAt: hoursAgo(3),
    },
    {
      id: "notif-3",
      userId: "demo-admin-1",
      type: "verification_decision",
      title: "NGO verification pending",
      message:
        "Sunrise Family Shelter submitted registration documents for review.",
      link: "/admin",
      isRead: false,
      createdAt: hoursAgo(12),
    },
  ];

  const auditEvents: AuditEvent[] = [
    {
      id: "audit-1",
      actorId: "demo-admin-1",
      actorName: "Priya Nair (Platform Admin)",
      action: "ngo_approved",
      targetType: "organization",
      targetId: "org-hope-kitchen",
      details: "Approved Hope Community Kitchen (501c3-CA-94821)",
      createdAt: hoursAgo(100),
    },
  ];

  return {
    users,
    organizations,
    listings,
    claims,
    statusHistory,
    notifications,
    volunteerTasks,
    reports: [],
    auditEvents,
    expiringNotifiedIds: [],
  };
}

const globalStore = globalThis as unknown as {
  __foodloopState?: StoreState;
  __foodloopLocks?: Map<string, Promise<void>>;
  __foodloopExpiryTimer?: ReturnType<typeof setInterval>;
};

function loadState(): StoreState {
  if (globalStore.__foodloopState) {
    return globalStore.__foodloopState;
  }

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      const parsed = JSON.parse(raw) as StoreState;
      globalStore.__foodloopState = parsed;
      return parsed;
    }
  } catch {
    // Fall back to fresh seed state if file is unreadable
  }

  const seeded = createSeedState();
  globalStore.__foodloopState = seeded;
  persistState(seeded);
  return seeded;
}

function persistState(state: StoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Ignore filesystem errors in read-only environments
  }
}

export function expireOverdueListings(): number {
  const state = loadState();
  const now = Date.now();
  let changed = 0;

  for (const listing of state.listings) {
    if (
      listing.status === "available" &&
      new Date(listing.pickupDeadline).getTime() <= now
    ) {
      listing.status = "expired";
      listing.updatedAt = new Date().toISOString();
      state.statusHistory.push({
        id: `hist-${crypto.randomUUID()}`,
        listingId: listing.id,
        status: "expired",
        changedBy: "system",
        changedByName: "Share a Meal Expiry Monitor",
        note: "Listing automatically expired at pickup deadline",
        createdAt: new Date().toISOString(),
      });
      changed++;
    } else if (
      listing.status === "available" &&
      isAlmostExpired(listing.pickupDeadline, listing.status) &&
      !state.expiringNotifiedIds.includes(listing.id)
    ) {
      state.expiringNotifiedIds.push(listing.id);
      state.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        userId: listing.donorId,
        type: "expiring_soon",
        title: "Listing approaching pickup deadline",
        message: `"${listing.title}" has less than 2 hours before its pickup deadline.`,
        link: `/listings/${listing.id}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      changed++;
    }
  }

  // Keep demo mode usable across days: if no available demo listings remain
  // because sample listings expired due to wall-clock time passing, refresh them.
  const hasAvailableDemo = state.listings.some(
    (l) => l.isDemo && l.status === "available" && l.remainingQuantity > 0
  );
  if (!hasAvailableDemo) {
    const demoRefreshOffsets: Record<
      string,
      { preparedAgo: number; deadlineIn: number; bestBeforeIn: number; defaultQty: number }
    > = {
      "listing-demo-1": { preparedAgo: 1.5, deadlineIn: 1.5, bestBeforeIn: 4, defaultQty: 25 },
      "listing-demo-2": { preparedAgo: 3, deadlineIn: 6, bestBeforeIn: 48, defaultQty: 30 },
      "listing-demo-3": { preparedAgo: 12, deadlineIn: 5, bestBeforeIn: 30, defaultQty: 5 },
    };
    for (const listing of state.listings) {
      const cfg = demoRefreshOffsets[listing.id];
      if (cfg && listing.status === "expired") {
        listing.status = "available";
        listing.preparedAt = hoursAgo(cfg.preparedAgo);
        listing.pickupDeadline = hoursFromNow(cfg.deadlineIn);
        listing.bestBeforeAt = hoursFromNow(cfg.bestBeforeIn);
        if (listing.remainingQuantity <= 0) {
          listing.remainingQuantity = cfg.defaultQty;
        }
        listing.updatedAt = new Date().toISOString();
        changed++;
      }
    }
  }

  if (changed > 0) {
    persistState(state);
  }
  return changed;
}

// Start background expiration check every 30s in server process
if (!globalStore.__foodloopExpiryTimer) {
  globalStore.__foodloopExpiryTimer = setInterval(() => {
    expireOverdueListings();
  }, 30000);
  if (typeof globalStore.__foodloopExpiryTimer.unref === "function") {
    globalStore.__foodloopExpiryTimer.unref();
  }
}

async function withListingLock<T>(
  listingId: string,
  fn: () => Promise<T> | T
): Promise<T> {
  if (!globalStore.__foodloopLocks) {
    globalStore.__foodloopLocks = new Map();
  }
  const locks = globalStore.__foodloopLocks;
  const previous = locks.get(listingId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((res) => {
    release = res;
  });
  locks.set(listingId, previous.then(() => current));

  await previous;
  try {
    return await fn();
  } finally {
    release();
  }
}

function toPublicUser(u: StoredUser, state: StoreState): UserProfile {
  const { passwordHash: _pw, ...rest } = u;
  const org = state.organizations.find((o) => o.ownerId === u.id) ?? null;
  return { ...rest, organization: org };
}

export function getUserById(userId: string): UserProfile | null {
  const state = loadState();
  const user = state.users.find((u) => u.id === userId);
  return user ? toPublicUser(user, state) : null;
}

export function authenticateUser(
  email: string,
  password: string
): UserProfile | null {
  const state = loadState();
  const user = state.users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return toPublicUser(user, state);
}

export function authenticateDemoRole(roleOrEmail: string): UserProfile | null {
  const state = loadState();
  const user = state.users.find(
    (u) =>
      u.isDemo &&
      (u.email.toLowerCase() === roleOrEmail.toLowerCase() ||
        u.id === roleOrEmail)
  );
  return user ? toPublicUser(user, state) : null;
}

export function listDemoAccounts(): {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  badge: string;
}[] {
  const state = loadState();
  return state.users
    .filter((u) => u.isDemo)
    .map((u) => {
      const org = state.organizations.find((o) => o.ownerId === u.id);
      let badge: string = u.role;
      if (u.role === "receiver" && org) {
        badge =
          org.verificationStatus === "approved"
            ? "Approved NGO"
            : "Pending NGO";
      }
      return {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        badge,
      };
    });
}

export function registerUser(input: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  role: "donor" | "receiver" | "volunteer";
  city: string;
  donorType?: "restaurant" | "caterer" | "grocery_store" | "household";
  pickupAddress?: string;
  orgName?: string;
  orgType?: "ngo" | "shelter" | "food_bank" | "community_kitchen";
  orgAddress?: string;
  orgRegistrationNumber?: string;
  verificationDocName?: string;
  volunteerVehicle?: string;
  volunteerArea?: string;
}): { user?: UserProfile; error?: string } {
  const state = loadState();
  const exists = state.users.some(
    (u) => u.email.toLowerCase() === input.email.trim().toLowerCase()
  );
  if (exists) {
    return { error: "An account with this email already exists" };
  }

  const userId = `user-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  // Default city coordinates fallback (San Francisco center)
  const newUser: StoredUser = {
    id: userId,
    email: input.email.trim().toLowerCase(),
    passwordHash: hashPassword(input.password),
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    role: input.role,
    donorType: input.role === "donor" ? input.donorType : undefined,
    pickupAddress: input.role === "donor" ? input.pickupAddress : undefined,
    city: input.city.trim(),
    lat: 37.7749,
    lng: -122.4194,
    volunteerVehicle:
      input.role === "volunteer" ? input.volunteerVehicle : undefined,
    volunteerArea: input.role === "volunteer" ? input.volunteerArea : undefined,
    timezone: "America/Los_Angeles",
    isDemo: false,
    createdAt: now,
  };

  state.users.push(newUser);

  if (input.role === "receiver") {
    const org: Organization = {
      id: `org-${crypto.randomUUID()}`,
      ownerId: userId,
      name: input.orgName!.trim(),
      orgType: input.orgType ?? "ngo",
      contactPerson: input.fullName.trim(),
      phone: input.phone.trim(),
      address: input.orgAddress!.trim(),
      city: input.city.trim(),
      lat: 37.7749,
      lng: -122.4194,
      registrationNumber: input.orgRegistrationNumber!.trim(),
      verificationDocName:
        input.verificationDocName?.trim() || "submitted-registration-doc.pdf",
      verificationStatus: "pending",
      createdAt: now,
    };
    state.organizations.push(org);

    // Notify admins
    for (const admin of state.users.filter((u) => u.role === "admin")) {
      state.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        userId: admin.id,
        type: "verification_decision",
        title: "New NGO verification request",
        message: `${org.name} registered and is awaiting verification review.`,
        link: "/admin",
        isRead: false,
        createdAt: now,
      });
    }
  }

  persistState(state);
  return { user: toPublicUser(newUser, state) };
}

export function updateUserProfile(
  userId: string,
  updates: Partial<{
    fullName: string;
    phone: string;
    city: string;
    pickupAddress: string;
    donorType: "restaurant" | "caterer" | "grocery_store" | "household";
    volunteerVehicle: string;
    volunteerArea: string;
    timezone: string;
    orgName: string;
    orgAddress: string;
    orgPhone: string;
  }>
): UserProfile | null {
  const state = loadState();
  const user = state.users.find((u) => u.id === userId);
  if (!user) return null;

  if (updates.fullName) user.fullName = updates.fullName;
  if (updates.phone) user.phone = updates.phone;
  if (updates.city) user.city = updates.city;
  if (updates.pickupAddress !== undefined)
    user.pickupAddress = updates.pickupAddress;
  if (updates.donorType) user.donorType = updates.donorType;
  if (updates.volunteerVehicle !== undefined)
    user.volunteerVehicle = updates.volunteerVehicle;
  if (updates.volunteerArea !== undefined)
    user.volunteerArea = updates.volunteerArea;
  if (updates.timezone) user.timezone = updates.timezone;

  const org = state.organizations.find((o) => o.ownerId === userId);
  if (org) {
    if (updates.orgName) org.name = updates.orgName;
    if (updates.orgAddress) org.address = updates.orgAddress;
    if (updates.orgPhone) org.phone = updates.orgPhone;
  }

  persistState(state);
  return toPublicUser(user, state);
}

export function resetPasswordByEmail(
  email: string,
  newPassword: string
): boolean {
  const state = loadState();
  const user = state.users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase()
  );
  if (!user) return false;
  user.passwordHash = hashPassword(newPassword);
  persistState(state);
  return true;
}

export function sanitizeListingForUser(
  listing: FoodListing,
  viewer: UserProfile | null,
  state: StoreState
): FoodListing {
  const isOwner = viewer?.id === listing.donorId;
  const isAdmin = viewer?.role === "admin";
  const hasClaim = viewer
    ? state.claims.some(
        (c) =>
          c.listingId === listing.id &&
          (c.receiverId === viewer.id || c.volunteerId === viewer.id) &&
          c.status !== "cancelled"
      )
    : false;

  const canSeeContact = isOwner || isAdmin || hasClaim;
  const distanceKm = viewer
    ? calculateDistanceKm(viewer.lat, viewer.lng, listing.lat, listing.lng)
    : null;

  const history = state.statusHistory
    .filter((h) => h.listingId === listing.id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  if (canSeeContact) {
    return {
      ...listing,
      contactRedacted: false,
      distanceKm,
      statusHistory: history,
    };
  }

  return {
    ...listing,
    pickupContactName: undefined,
    pickupContactPhone: undefined,
    contactRedacted: true,
    distanceKm,
    statusHistory: history,
  };
}

export function listFoodListings(
  viewer: UserProfile | null,
  filters?: {
    search?: string;
    category?: string;
    dietary?: string;
    excludeAllergen?: string;
    storage?: string;
    status?: string;
    maxDistanceKm?: number;
    minQuantity?: number;
    sort?: "nearest" | "newest" | "expiring_soonest";
    donorId?: string;
  }
): FoodListing[] {
  expireOverdueListings();
  const state = loadState();

  let items = state.listings.map((l) => sanitizeListingForUser(l, viewer, state));

  if (filters?.donorId) {
    items = items.filter((l) => l.donorId === filters.donorId);
  }

  if (filters?.status && filters.status !== "all") {
    if (filters.status === "available") {
      const nowMs = Date.now();
      items = items.filter(
        (l) =>
          l.status === "available" &&
          l.remainingQuantity > 0 &&
          new Date(l.pickupDeadline).getTime() > nowMs
      );
    } else {
      items = items.filter((l) => l.status === filters.status);
    }
  } else if (!filters?.donorId && viewer?.role !== "admin") {
    // Public / discovery default: hide removed
    items = items.filter((l) => l.status !== "removed");
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase();
    items = items.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.itemName.toLowerCase().includes(q) ||
        l.donorName.toLowerCase().includes(q) ||
        l.pickupAddress.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q)
    );
  }

  if (filters?.category && filters.category !== "all") {
    items = items.filter((l) => l.category === filters.category);
  }

  if (filters?.storage && filters.storage !== "all") {
    items = items.filter((l) => l.storageRequirement === filters.storage);
  }

  if (filters?.dietary && filters.dietary !== "all") {
    items = items.filter((l) =>
      l.dietaryTags.some(
        (t) => t.toLowerCase() === filters.dietary!.toLowerCase()
      )
    );
  }

  if (filters?.excludeAllergen && filters.excludeAllergen !== "none") {
    items = items.filter(
      (l) =>
        !l.allergenInfoUnknown &&
        !l.allergens.some(
          (a) => a.toLowerCase() === filters.excludeAllergen!.toLowerCase()
        )
    );
  }

  if (filters?.minQuantity && filters.minQuantity > 0) {
    items = items.filter((l) => l.remainingQuantity >= filters.minQuantity!);
  }

  if (filters?.maxDistanceKm && filters.maxDistanceKm > 0) {
    items = items.filter(
      (l) => l.distanceKm == null || l.distanceKm <= filters.maxDistanceKm!
    );
  }

  const sort = filters?.sort ?? "expiring_soonest";
  items.sort((a, b) => {
    if (sort === "nearest") {
      return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
    }
    if (sort === "newest") {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    return (
      new Date(a.pickupDeadline).getTime() -
      new Date(b.pickupDeadline).getTime()
    );
  });

  return items;
}

export function getFoodListingById(
  id: string,
  viewer: UserProfile | null
): FoodListing | null {
  expireOverdueListings();
  const state = loadState();
  const found = state.listings.find((l) => l.id === id);
  if (!found) return null;
  return sanitizeListingForUser(found, viewer, state);
}

export function createFoodListing(
  donor: UserProfile,
  data: Omit<
    FoodListing,
    | "id"
    | "donorId"
    | "donorName"
    | "donorType"
    | "remainingQuantity"
    | "estimatedKg"
    | "status"
    | "isDemo"
    | "createdAt"
    | "updatedAt"
  >
): FoodListing {
  const state = loadState();
  const now = new Date().toISOString();
  const id = `listing-${crypto.randomUUID()}`;

  const listing: FoodListing = {
    ...data,
    id,
    donorId: donor.id,
    donorName: donor.fullName,
    donorType: donor.donorType,
    remainingQuantity: data.quantity,
    estimatedKg: estimateKgFromQuantity(data.quantity, data.unit),
    lat: data.lat ?? donor.lat ?? 37.7749,
    lng: data.lng ?? donor.lng ?? -122.4194,
    status: "available",
    isDemo: Boolean(donor.isDemo),
    createdAt: now,
    updatedAt: now,
  };

  state.listings.unshift(listing);
  state.statusHistory.push({
    id: `hist-${crypto.randomUUID()}`,
    listingId: id,
    status: "available",
    changedBy: donor.id,
    changedByName: donor.fullName,
    note: `Listing published (${listing.quantity} ${listing.unit})`,
    createdAt: now,
  });

  // Notify approved receivers nearby
  for (const org of state.organizations.filter(
    (o) => o.verificationStatus === "approved"
  )) {
    state.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId: org.ownerId,
      type: "nearby_listing",
      title: "New surplus food available",
      message: `${donor.fullName} posted ${listing.quantity} ${listing.unit} of ${listing.title}.`,
      link: `/listings/${id}`,
      isRead: false,
      createdAt: now,
    });
  }

  persistState(state);
  return sanitizeListingForUser(listing, donor, state);
}

export function updateFoodListing(
  listingId: string,
  actor: UserProfile,
  updates: Partial<FoodListing>
): { listing?: FoodListing; error?: string; status?: number } {
  expireOverdueListings();
  const state = loadState();
  const listing = state.listings.find((l) => l.id === listingId);
  if (!listing) return { error: "Listing not found", status: 404 };

  if (listing.donorId !== actor.id && actor.role !== "admin") {
    return {
      error: "Only the listing donor or an admin can edit this listing",
      status: 403,
    };
  }

  Object.assign(listing, updates, { updatedAt: new Date().toISOString() });
  if (updates.quantity !== undefined) {
    listing.estimatedKg = estimateKgFromQuantity(listing.quantity, listing.unit);
  }

  state.statusHistory.push({
    id: `hist-${crypto.randomUUID()}`,
    listingId,
    status: listing.status,
    changedBy: actor.id,
    changedByName: actor.fullName,
    note: "Listing details updated",
    createdAt: new Date().toISOString(),
  });

  persistState(state);
  return { listing: sanitizeListingForUser(listing, actor, state) };
}

export function cancelOrRemoveListing(
  listingId: string,
  actor: UserProfile,
  mode: "cancelled" | "removed",
  reason?: string
): { listing?: FoodListing; error?: string; status?: number } {
  const state = loadState();
  const listing = state.listings.find((l) => l.id === listingId);
  if (!listing) return { error: "Listing not found", status: 404 };

  if (mode === "removed" && actor.role !== "admin") {
    return { error: "Only admins can remove listings", status: 403 };
  }
  if (listing.donorId !== actor.id && actor.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  const now = new Date().toISOString();
  listing.status = mode;
  listing.remainingQuantity = 0;
  listing.updatedAt = now;

  // Cancel any non-picked-up claims on this listing and notify receivers
  for (const claim of state.claims) {
    if (claim.listingId === listingId && claim.status === "claimed") {
      claim.status = "cancelled";
      claim.cancelledAt = now;
      state.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        userId: claim.receiverId,
        type: "claim_cancelled",
        title: `Listing ${mode}`,
        message: `"${listing.title}" was ${mode}${reason ? `: ${reason}` : "."}`,
        link: `/listings/${listingId}`,
        isRead: false,
        createdAt: now,
      });
    }
  }

  state.statusHistory.push({
    id: `hist-${crypto.randomUUID()}`,
    listingId,
    status: mode,
    changedBy: actor.id,
    changedByName: actor.fullName,
    note: reason || `Listing marked as ${mode}`,
    createdAt: now,
  });

  if (actor.role === "admin") {
    state.auditEvents.unshift({
      id: `audit-${crypto.randomUUID()}`,
      actorId: actor.id,
      actorName: actor.fullName,
      action: `listing_${mode}`,
      targetType: "listing",
      targetId: listingId,
      details: reason || `Admin marked "${listing.title}" as ${mode}`,
      createdAt: now,
    });
  }

  persistState(state);
  return { listing: sanitizeListingForUser(listing, actor, state) };
}

export async function claimFoodListingAtomic(input: {
  listingId: string;
  receiver: UserProfile;
  quantity: number;
  needsVolunteerDelivery: boolean;
  notes?: string;
}): Promise<{ claim?: Claim; error?: string; status?: number }> {
  return withListingLock(input.listingId, () => {
    expireOverdueListings();
    const state = loadState();

    if (input.receiver.role !== "receiver") {
      return {
        error: "Only registered receiver organizations can claim food",
        status: 403,
      };
    }

    const org = state.organizations.find(
      (o) => o.ownerId === input.receiver.id
    );
    if (!org || org.verificationStatus !== "approved") {
      return {
        error:
          "Your organization is pending admin verification and cannot claim food yet",
        status: 403,
      };
    }

    const listing = state.listings.find((l) => l.id === input.listingId);
    if (!listing) {
      return { error: "Listing not found", status: 404 };
    }

    if (new Date(listing.pickupDeadline).getTime() <= Date.now()) {
      listing.status = "expired";
      persistState(state);
      return { error: "This listing has expired", status: 409 };
    }

    if (listing.status !== "available") {
      return {
        error: `Listing is no longer available (status: ${listing.status})`,
        status: 409,
      };
    }

    if (input.quantity <= 0 || input.quantity > listing.remainingQuantity) {
      return {
        error: `Requested quantity (${input.quantity}) exceeds remaining quantity (${listing.remainingQuantity} ${listing.unit})`,
        status: 409,
      };
    }

    const now = new Date().toISOString();
    const newRemaining =
      Math.round((listing.remainingQuantity - input.quantity) * 100) / 100;
    listing.remainingQuantity = newRemaining;
    if (newRemaining <= 0) {
      listing.remainingQuantity = 0;
      listing.status = "claimed";
    }
    listing.updatedAt = now;

    const claim: Claim = {
      id: `claim-${crypto.randomUUID()}`,
      listingId: listing.id,
      listingTitle: listing.title,
      listingUnit: listing.unit,
      listingCategory: listing.category,
      listingStorage: listing.storageRequirement,
      pickupAddress: listing.pickupAddress,
      pickupInstructions: listing.pickupInstructions,
      pickupContactName: listing.pickupContactName,
      pickupContactPhone: listing.pickupContactPhone,
      pickupDeadline: listing.pickupDeadline,
      receiverId: input.receiver.id,
      receiverName: input.receiver.fullName,
      organizationId: org.id,
      organizationName: org.name,
      dropoffAddress: org.address,
      quantityClaimed: input.quantity,
      estimatedKg: estimateKgFromQuantity(input.quantity, listing.unit),
      status: "claimed",
      volunteerId: null,
      volunteerName: null,
      needsVolunteerDelivery: input.needsVolunteerDelivery,
      notes: input.notes,
      claimedAt: now,
    };

    state.claims.unshift(claim);

    if (input.needsVolunteerDelivery) {
      state.volunteerTasks.unshift({
        id: `vtask-${crypto.randomUUID()}`,
        claimId: claim.id,
        listingId: listing.id,
        listingTitle: listing.title,
        quantityLabel: `${input.quantity} ${listing.unit}`,
        storageRequirement: listing.storageRequirement,
        pickupAddress: listing.pickupAddress,
        dropoffAddress: org.address,
        pickupDeadline: listing.pickupDeadline,
        organizationName: org.name,
        donorName: listing.donorName,
        status: "open",
        createdAt: now,
      });
    }

    state.statusHistory.push({
      id: `hist-${crypto.randomUUID()}`,
      listingId: listing.id,
      claimId: claim.id,
      status: "claimed",
      changedBy: input.receiver.id,
      changedByName: org.name,
      note: `Claimed ${input.quantity} ${listing.unit} (${newRemaining} ${listing.unit} remaining)`,
      createdAt: now,
    });

    // Notify donor & receiver
    state.notifications.unshift(
      {
        id: `notif-${crypto.randomUUID()}`,
        userId: listing.donorId,
        type: "claim_created",
        title: "Your food listing was claimed",
        message: `${org.name} claimed ${input.quantity} ${listing.unit} of "${listing.title}".`,
        link: `/listings/${listing.id}`,
        isRead: false,
        createdAt: now,
      },
      {
        id: `notif-${crypto.randomUUID()}`,
        userId: input.receiver.id,
        type: "claim_created",
        title: "Claim confirmed",
        message: `You claimed ${input.quantity} ${listing.unit} of "${listing.title}". Pick up before ${new Date(listing.pickupDeadline).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`,
        link: `/my-claims`,
        isRead: false,
        createdAt: now,
      }
    );

    persistState(state);
    return { claim };
  });
}

export async function updateClaimStatus(input: {
  claimId: string;
  actor: UserProfile;
  nextStatus: "picked_up" | "delivered" | "cancelled";
}): Promise<{ claim?: Claim; error?: string; status?: number }> {
  const state = loadState();
  const claim = state.claims.find((c) => c.id === input.claimId);
  if (!claim) return { error: "Claim not found", status: 404 };

  const listing = state.listings.find((l) => l.id === claim.listingId);
  if (!listing) return { error: "Listing not found", status: 404 };

  const isReceiver = claim.receiverId === input.actor.id;
  const isAssignedVolunteer = claim.volunteerId === input.actor.id;
  const isDonor = listing.donorId === input.actor.id;
  const isAdmin = input.actor.role === "admin";

  if (input.nextStatus === "cancelled") {
    if (!isReceiver && !isDonor && !isAdmin) {
      return { error: "Forbidden", status: 403 };
    }
    if (claim.status !== "claimed") {
      return {
        error: "Only claims that have not been picked up can be cancelled",
        status: 409,
      };
    }

    return withListingLock(listing.id, () => {
      const now = new Date().toISOString();
      claim.status = "cancelled";
      claim.cancelledAt = now;

      // Return quantity if listing is not expired/cancelled/removed
      if (
        new Date(listing.pickupDeadline).getTime() > Date.now() &&
        listing.status !== "cancelled" &&
        listing.status !== "removed"
      ) {
        listing.remainingQuantity =
          Math.round((listing.remainingQuantity + claim.quantityClaimed) * 100) /
          100;
        listing.status = "available";
        listing.updatedAt = now;
      }

      const task = state.volunteerTasks.find((t) => t.claimId === claim.id);
      if (task && task.status !== "delivered") {
        task.status = "cancelled";
      }

      state.statusHistory.push({
        id: `hist-${crypto.randomUUID()}`,
        listingId: listing.id,
        claimId: claim.id,
        status: "cancelled",
        changedBy: input.actor.id,
        changedByName: input.actor.fullName,
        note: `Claim cancelled; ${claim.quantityClaimed} ${listing.unit} returned to availability`,
        createdAt: now,
      });

      state.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        userId: listing.donorId,
        type: "claim_cancelled",
        title: "Claim cancelled",
        message: `${claim.organizationName} cancelled their claim of ${claim.quantityClaimed} ${listing.unit} on "${listing.title}".`,
        link: `/listings/${listing.id}`,
        isRead: false,
        createdAt: now,
      });

      persistState(state);
      return { claim };
    });
  }

  // Picked up / Delivered transitions
  if (!isReceiver && !isAssignedVolunteer && !isAdmin) {
    return {
      error: "Only the receiver, assigned volunteer, or admin can update delivery status",
      status: 403,
    };
  }

  const now = new Date().toISOString();

  if (input.nextStatus === "picked_up") {
    if (claim.status !== "claimed") {
      return { error: "Claim must be in claimed state", status: 409 };
    }
    claim.status = "picked_up";
    claim.pickedUpAt = now;
    if (listing.remainingQuantity === 0 && listing.status === "claimed") {
      listing.status = "picked_up";
      listing.updatedAt = now;
    }
    const task = state.volunteerTasks.find((t) => t.claimId === claim.id);
    if (task) task.status = "picked_up";
  } else if (input.nextStatus === "delivered") {
    if (claim.status !== "picked_up" && claim.status !== "claimed") {
      return { error: "Claim cannot be marked delivered from current state", status: 409 };
    }
    claim.status = "delivered";
    claim.pickedUpAt = claim.pickedUpAt ?? now;
    claim.deliveredAt = now;
    if (listing.remainingQuantity === 0) {
      listing.status = "delivered";
      listing.updatedAt = now;
    }
    const task = state.volunteerTasks.find((t) => t.claimId === claim.id);
    if (task) {
      task.status = "delivered";
      task.completedAt = now;
    }
  }

  state.statusHistory.push({
    id: `hist-${crypto.randomUUID()}`,
    listingId: listing.id,
    claimId: claim.id,
    status: input.nextStatus,
    changedBy: input.actor.id,
    changedByName: input.actor.fullName,
    note:
      input.nextStatus === "picked_up"
        ? `Picked up ${claim.quantityClaimed} ${listing.unit}`
        : `Delivered ${claim.quantityClaimed} ${listing.unit} to ${claim.organizationName}`,
    createdAt: now,
  });

  state.notifications.unshift({
    id: `notif-${crypto.randomUUID()}`,
    userId: listing.donorId,
    type: "status_updated",
    title:
      input.nextStatus === "picked_up"
        ? "Donation picked up"
        : "Donation delivered!",
    message: `"${listing.title}" (${claim.quantityClaimed} ${listing.unit}) was marked ${input.nextStatus.replace("_", " ")} by ${input.actor.fullName}.`,
    link: `/listings/${listing.id}`,
    isRead: false,
    createdAt: now,
  });

  persistState(state);
  return { claim };
}

export function listClaimsForUser(user: UserProfile): Claim[] {
  expireOverdueListings();
  const state = loadState();
  if (user.role === "admin") return state.claims;
  if (user.role === "receiver") {
    return state.claims.filter((c) => c.receiverId === user.id);
  }
  if (user.role === "volunteer") {
    return state.claims.filter((c) => c.volunteerId === user.id);
  }
  // Donor sees claims on their listings
  const donorListingIds = new Set(
    state.listings.filter((l) => l.donorId === user.id).map((l) => l.id)
  );
  return state.claims.filter((c) => donorListingIds.has(c.listingId));
}

export function listVolunteerTasks(viewer: UserProfile): VolunteerTask[] {
  expireOverdueListings();
  const state = loadState();
  return state.volunteerTasks.filter(
    (t) =>
      t.status === "open" ||
      t.volunteerId === viewer.id ||
      viewer.role === "admin"
  );
}

export function acceptVolunteerTask(
  taskId: string,
  volunteer: UserProfile
): { task?: VolunteerTask; error?: string; status?: number } {
  if (volunteer.role !== "volunteer" && volunteer.role !== "admin") {
    return { error: "Only volunteers can accept delivery tasks", status: 403 };
  }
  const state = loadState();
  const task = state.volunteerTasks.find((t) => t.id === taskId);
  if (!task) return { error: "Task not found", status: 404 };
  if (task.status !== "open") {
    return { error: "This delivery task has already been accepted", status: 409 };
  }

  const now = new Date().toISOString();
  task.status = "accepted";
  task.volunteerId = volunteer.id;
  task.volunteerName = volunteer.fullName;
  task.acceptedAt = now;

  const claim = state.claims.find((c) => c.id === task.claimId);
  if (claim) {
    claim.volunteerId = volunteer.id;
    claim.volunteerName = volunteer.fullName;

    state.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId: claim.receiverId,
      type: "volunteer_assigned",
      title: "Volunteer accepted delivery",
      message: `${volunteer.fullName} will pick up "${task.listingTitle}" and deliver it to ${task.organizationName}.`,
      link: "/my-claims",
      isRead: false,
      createdAt: now,
    });
  }

  persistState(state);
  return { task };
}

export function listNotificationsForUser(userId: string): NotificationItem[] {
  expireOverdueListings();
  const state = loadState();
  return state.notifications
    .filter((n) => n.userId === userId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
}

export function markNotificationsRead(userId: string, notificationId?: string) {
  const state = loadState();
  for (const n of state.notifications) {
    if (n.userId === userId && (!notificationId || n.id === notificationId)) {
      n.isRead = true;
    }
  }
  persistState(state);
}

export function createListingReport(
  listingId: string,
  reporter: UserProfile,
  reason: string
): ListingReport | null {
  const state = loadState();
  const listing = state.listings.find((l) => l.id === listingId);
  if (!listing) return null;

  const report: ListingReport = {
    id: `report-${crypto.randomUUID()}`,
    listingId,
    listingTitle: listing.title,
    reportedBy: reporter.id,
    reporterName: reporter.fullName,
    reason,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  state.reports.unshift(report);
  persistState(state);
  return report;
}

export function getAdminOverview() {
  expireOverdueListings();
  const state = loadState();
  return {
    organizations: state.organizations,
    users: state.users.map((u) => toPublicUser(u, state)),
    listings: state.listings,
    reports: state.reports,
    auditEvents: state.auditEvents,
    metrics: getImpactMetrics(),
  };
}

export function reviewOrganization(
  orgId: string,
  admin: UserProfile,
  decision: "approved" | "rejected",
  notes?: string
): { organization?: Organization; error?: string } {
  const state = loadState();
  const org = state.organizations.find((o) => o.id === orgId);
  if (!org) return { error: "Organization not found" };

  const now = new Date().toISOString();
  org.verificationStatus = decision;
  org.reviewedBy = admin.id;
  org.reviewedAt = now;
  org.reviewNotes = notes;

  state.notifications.unshift({
    id: `notif-${crypto.randomUUID()}`,
    userId: org.ownerId,
    type: "verification_decision",
    title:
      decision === "approved"
        ? "Organization approved!"
        : "Organization verification update",
    message:
      decision === "approved"
        ? `${org.name} is now verified and can claim surplus food listings.`
        : `${org.name} verification was not approved${notes ? `: ${notes}` : "."}`,
    link: "/dashboard",
    isRead: false,
    createdAt: now,
  });

  state.auditEvents.unshift({
    id: `audit-${crypto.randomUUID()}`,
    actorId: admin.id,
    actorName: admin.fullName,
    action: `ngo_${decision}`,
    targetType: "organization",
    targetId: org.id,
    details: `${decision.toUpperCase()} ${org.name}${notes ? ` — ${notes}` : ""}`,
    createdAt: now,
  });

  persistState(state);
  return { organization: org };
}

export function getImpactMetrics(filterUser?: UserProfile | null): ImpactMetrics {
  expireOverdueListings();
  const state = loadState();

  let relevantClaims = state.claims.filter((c) => c.status === "delivered");
  let activeListings = state.listings.filter((l) => l.status === "available");

  if (filterUser?.role === "donor") {
    const donorListingIds = new Set(
      state.listings
        .filter((l) => l.donorId === filterUser.id)
        .map((l) => l.id)
    );
    relevantClaims = relevantClaims.filter((c) =>
      donorListingIds.has(c.listingId)
    );
    activeListings = activeListings.filter((l) => l.donorId === filterUser.id);
  } else if (filterUser?.role === "receiver") {
    relevantClaims = relevantClaims.filter(
      (c) => c.receiverId === filterUser.id
    );
  }

  let mealsRescued = 0;
  let kgRescued = 0;

  for (const c of relevantClaims) {
    mealsRescued += estimateMealsFromQuantity(c.quantityClaimed, c.listingUnit);
    kgRescued += c.estimatedKg;
  }

  kgRescued = Math.round(kgRescued * 10) / 10;

  return {
    mealsRescued,
    kgRescued,
    completedDonations: relevantClaims.length,
    activeListings: activeListings.length,
    estimatedCo2AvoidedKg: Math.round(kgRescued * CO2_KG_PER_KG_FOOD * 10) / 10,
    includesDemoData: state.listings.some((l) => l.isDemo),
  };
}
