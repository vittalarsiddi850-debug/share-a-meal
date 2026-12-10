export type UserRole = "donor" | "receiver" | "volunteer" | "admin";

export type DonorType = "restaurant" | "caterer" | "grocery_store" | "household";

export type VerificationStatus = "pending" | "approved" | "rejected";

export type FoodCategory =
  | "cooked_meals"
  | "raw_groceries"
  | "produce"
  | "bakery"
  | "packaged_food"
  | "other";

export type StorageRequirement =
  | "hot"
  | "chilled"
  | "frozen"
  | "room_temperature";

export type QuantityUnit = "servings" | "meals" | "kg" | "boxes" | "items";

export type ListingStatus =
  | "available"
  | "claimed"
  | "picked_up"
  | "delivered"
  | "expired"
  | "cancelled"
  | "removed";

export type ClaimStatus = "claimed" | "picked_up" | "delivered" | "cancelled";

export type VolunteerTaskStatus =
  | "open"
  | "accepted"
  | "picked_up"
  | "delivered"
  | "cancelled";

export interface Organization {
  id: string;
  ownerId: string;
  name: string;
  orgType: "ngo" | "shelter" | "food_bank" | "community_kitchen";
  contactPerson: string;
  phone: string;
  address: string;
  city: string;
  lat: number | null;
  lng: number | null;
  registrationNumber: string;
  verificationDocName?: string;
  verificationStatus: VerificationStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  donorType?: DonorType;
  pickupAddress?: string;
  city: string;
  lat: number | null;
  lng: number | null;
  volunteerVehicle?: string;
  volunteerArea?: string;
  timezone: string;
  organization?: Organization | null;
  isDemo?: boolean;
  createdAt: string;
}

export interface ListingStatusEvent {
  id: string;
  listingId: string;
  claimId?: string;
  status: string;
  changedBy: string;
  changedByName: string;
  note: string;
  createdAt: string;
}

export interface FoodListing {
  id: string;
  donorId: string;
  donorName: string;
  donorType?: DonorType;
  title: string;
  itemName: string;
  category: FoodCategory;
  description: string;
  photoUrl?: string;
  dietaryTags: string[];
  allergens: string[];
  allergenInfoUnknown: boolean;
  quantity: number;
  remainingQuantity: number;
  unit: QuantityUnit;
  estimatedKg: number;
  preparedAt: string;
  storageRequirement: StorageRequirement;
  bestBeforeAt?: string | null;
  pickupDeadline: string;
  pickupWindowStart?: string | null;
  pickupWindowEnd?: string | null;
  pickupAddress: string;
  pickupInstructions?: string;
  pickupContactName?: string; // Redacted server-side unless authorized
  pickupContactPhone?: string; // Redacted server-side unless authorized
  contactRedacted?: boolean;
  lat: number | null;
  lng: number | null;
  safetyConfirmed: boolean;
  status: ListingStatus;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  distanceKm?: number | null;
  statusHistory?: ListingStatusEvent[];
}

export interface Claim {
  id: string;
  listingId: string;
  listingTitle: string;
  listingUnit: QuantityUnit;
  listingCategory: FoodCategory;
  listingStorage: StorageRequirement;
  pickupAddress: string;
  pickupInstructions?: string;
  pickupContactName?: string;
  pickupContactPhone?: string;
  pickupDeadline: string;
  receiverId: string;
  receiverName: string;
  organizationId: string;
  organizationName: string;
  dropoffAddress: string;
  quantityClaimed: number;
  estimatedKg: number;
  status: ClaimStatus;
  volunteerId?: string | null;
  volunteerName?: string | null;
  needsVolunteerDelivery: boolean;
  notes?: string;
  claimedAt: string;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  cancelledAt?: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type:
    | "claim_created"
    | "claim_cancelled"
    | "status_updated"
    | "nearby_listing"
    | "expiring_soon"
    | "verification_decision"
    | "volunteer_assigned";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface VolunteerTask {
  id: string;
  claimId: string;
  listingId: string;
  listingTitle: string;
  quantityLabel: string;
  storageRequirement: StorageRequirement;
  pickupAddress: string;
  dropoffAddress: string;
  pickupDeadline: string;
  organizationName: string;
  donorName: string;
  volunteerId?: string | null;
  volunteerName?: string | null;
  status: VolunteerTaskStatus;
  acceptedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  listingTitle: string;
  reportedBy: string;
  reporterName: string;
  reason: string;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface ImpactMetrics {
  mealsRescued: number;
  kgRescued: number;
  completedDonations: number;
  activeListings: number;
  estimatedCo2AvoidedKg: number;
  includesDemoData: boolean;
}

export const FOOD_CATEGORIES: { value: FoodCategory; label: string }[] = [
  { value: "cooked_meals", label: "Cooked Meals" },
  { value: "raw_groceries", label: "Raw Groceries" },
  { value: "produce", label: "Fresh Produce" },
  { value: "bakery", label: "Bakery & Bread" },
  { value: "packaged_food", label: "Packaged Food" },
  { value: "other", label: "Other" },
];

export const STORAGE_REQUIREMENTS: {
  value: StorageRequirement;
  label: string;
  hint: string;
}[] = [
  { value: "hot", label: "Hot (≥ 60°C)", hint: "Keep hot until handoff" },
  { value: "chilled", label: "Chilled (≤ 4°C)", hint: "Requires refrigeration" },
  { value: "frozen", label: "Frozen (≤ -18°C)", hint: "Keep frozen in transit" },
  { value: "room_temperature", label: "Room Temperature", hint: "Store dry & sealed" },
];

export const DIETARY_TAGS = [
  "Vegetarian",
  "Non-Vegetarian",
  "Vegan",
  "Jain",
  "Halal",
  "Gluten-Free",
  "Dairy-Free",
];

export const COMMON_ALLERGENS = [
  "Peanuts",
  "Tree Nuts",
  "Dairy",
  "Eggs",
  "Gluten / Wheat",
  "Soy",
  "Sesame",
  "Shellfish",
  "Fish",
];

export const QUANTITY_UNITS: { value: QuantityUnit; label: string }[] = [
  { value: "servings", label: "Servings" },
  { value: "meals", label: "Meals" },
  { value: "kg", label: "Kilograms (kg)" },
  { value: "boxes", label: "Boxes" },
  { value: "items", label: "Items" },
];
