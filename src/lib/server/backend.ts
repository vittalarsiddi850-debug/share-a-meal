import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";
import {
  CO2_KG_PER_KG_FOOD,
  calculateDistanceKm,
  estimateKgFromQuantity,
  estimateMealsFromQuantity,
} from "@/lib/utils";
import {
  clearSessionCookie,
  getSessionUser as getLocalSessionUser,
  setSessionCookie,
} from "./auth";
import * as localStore from "./store";
import type {
  AuditEvent,
  Claim,
  DonorType,
  FoodCategory,
  FoodListing,
  ImpactMetrics,
  ListingReport,
  ListingStatus,
  ListingStatusEvent,
  NotificationItem,
  Organization,
  QuantityUnit,
  StorageRequirement,
  UserProfile,
  UserRole,
  VolunteerTask,
} from "@/types/foodloop";

export function isDemoBackendOnly(): boolean {
  return !isSupabaseConfigured();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapOrgRow(row: any): Organization | null {
  if (!row) return null;
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    orgType: row.org_type,
    contactPerson: row.contact_person,
    phone: row.phone,
    address: row.address,
    city: row.city ?? "",
    lat: row.lat ?? null,
    lng: row.lng ?? null,
    registrationNumber: row.registration_number ?? "",
    verificationDocName: row.verification_doc_url ?? undefined,
    verificationStatus: row.verification_status,
    reviewedBy: row.reviewed_by ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,
    reviewNotes: row.review_notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapProfileRow(row: any, orgRow?: any): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone ?? "",
    role: row.role as UserRole,
    donorType: row.donor_type ?? undefined,
    pickupAddress: row.pickup_address ?? undefined,
    city: row.city ?? "",
    lat: row.lat ?? null,
    lng: row.lng ?? null,
    volunteerVehicle: row.volunteer_vehicle ?? undefined,
    volunteerArea: row.volunteer_area ?? undefined,
    timezone: row.timezone ?? "UTC",
    organization: mapOrgRow(orgRow),
    isDemo: false,
    createdAt: row.created_at,
  };
}

function mapListingRow(
  row: any,
  donorMap: Map<string, any>,
  viewer: UserProfile | null,
  viewerClaimListingIds: Set<string>,
  historyRows?: any[]
): FoodListing {
  const donor = donorMap.get(row.donor_id);
  const isOwner = viewer?.id === row.donor_id;
  const isAdmin = viewer?.role === "admin";
  const hasClaim = viewerClaimListingIds.has(row.id);
  const canSeeContact = isOwner || isAdmin || hasClaim;

  const distanceKm = viewer
    ? calculateDistanceKm(viewer.lat, viewer.lng, row.lat, row.lng)
    : null;

  const statusHistory: ListingStatusEvent[] | undefined = historyRows
    ? historyRows.map((h) => ({
        id: h.id,
        listingId: h.listing_id,
        claimId: h.claim_id ?? undefined,
        status: h.status,
        changedBy: h.changed_by,
        changedByName: donorMap.get(h.changed_by)?.full_name ?? "User",
        note: h.note ?? "",
        createdAt: h.created_at,
      }))
    : undefined;

  return {
    id: row.id,
    donorId: row.donor_id,
    donorName: donor?.full_name ?? "Donor",
    donorType: donor?.donor_type ?? undefined,
    title: row.title,
    itemName: row.item_name,
    category: row.category as FoodCategory,
    description: row.description,
    photoUrl: row.photo_url ?? undefined,
    dietaryTags: row.dietary_tags ?? [],
    allergens: row.allergens ?? [],
    allergenInfoUnknown: Boolean(row.allergen_info_unknown),
    quantity: Number(row.quantity),
    remainingQuantity: Number(row.remaining_quantity),
    unit: row.unit as QuantityUnit,
    estimatedKg: Number(row.estimated_kg ?? 0),
    preparedAt: row.prepared_at,
    storageRequirement: row.storage_requirement as StorageRequirement,
    bestBeforeAt: row.best_before_at ?? null,
    pickupDeadline: row.pickup_deadline,
    pickupWindowStart: row.pickup_window_start ?? null,
    pickupWindowEnd: row.pickup_window_end ?? null,
    pickupAddress: row.pickup_address,
    pickupInstructions: row.pickup_instructions ?? undefined,
    pickupContactName: canSeeContact ? row.pickup_contact_name : undefined,
    pickupContactPhone: canSeeContact ? row.pickup_contact_phone : undefined,
    contactRedacted: !canSeeContact,
    lat: row.lat ?? null,
    lng: row.lng ?? null,
    safetyConfirmed: Boolean(row.safety_confirmed),
    status: row.status as ListingStatus,
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    distanceKm,
    statusHistory,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function getSessionUser(): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) {
    return getLocalSessionUser();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (!profile) return null;

  const { data: org } = await supabase
    .from("organizations")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();

  return mapProfileRow(profile, org);
}

export async function loginWithEmailPassword(
  email: string,
  password: string
): Promise<{ user?: UserProfile; error?: string }> {
  if (!isSupabaseConfigured()) {
    const user = localStore.authenticateUser(email, password);
    if (!user) return { error: "Invalid email or password" };
    await setSessionCookie(user.id);
    return { user };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase client unavailable" };

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { error: error.message };
  }

  const profile = await getSessionUser();
  if (!profile) {
    return { error: "User profile not found" };
  }
  return { user: profile };
}

export async function loginWithDemoAccount(
  demoAccountId: string
): Promise<{ user?: UserProfile; error?: string }> {
  if (isSupabaseConfigured()) {
    return {
      error:
        "Demo quick-login is disabled when connected to a live Supabase database. Please sign in with email and password.",
    };
  }
  const demoUser = localStore.authenticateDemoRole(demoAccountId);
  if (!demoUser) return { error: "Demo account not found" };
  await setSessionCookie(demoUser.id);
  return { user: demoUser };
}

export function getDemoAccountsList() {
  if (isSupabaseConfigured()) return [];
  return localStore.listDemoAccounts();
}

export async function signupUser(input: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  role: "donor" | "receiver" | "volunteer";
  city: string;
  donorType?: DonorType;
  pickupAddress?: string;
  orgName?: string;
  orgType?: "ngo" | "shelter" | "food_bank" | "community_kitchen";
  orgAddress?: string;
  orgRegistrationNumber?: string;
  verificationDocName?: string;
  volunteerVehicle?: string;
  volunteerArea?: string;
}): Promise<{ user?: UserProfile; error?: string; needsEmailConfirmation?: boolean }> {
  if (!isSupabaseConfigured()) {
    const res = localStore.registerUser(input);
    if (res.user) {
      await setSessionCookie(res.user.id);
    }
    return res;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable" };

  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });

  if (signUpError || !authData.user) {
    return { error: signUpError?.message ?? "Unable to register account" };
  }

  const userId = authData.user.id;
  // Use service client if available (handles email-confirmation-enabled projects), otherwise session client
  const writer = createSupabaseServiceClient() ?? supabase;

  const { error: profileErr } = await writer.from("profiles").insert({
    id: userId,
    email: input.email.trim().toLowerCase(),
    full_name: input.fullName.trim(),
    phone: input.phone.trim(),
    role: input.role,
    donor_type: input.role === "donor" ? input.donorType : null,
    pickup_address: input.role === "donor" ? input.pickupAddress : null,
    city: input.city.trim(),
    lat: 37.7749,
    lng: -122.4194,
    volunteer_vehicle:
      input.role === "volunteer" ? input.volunteerVehicle : null,
    volunteer_area: input.role === "volunteer" ? input.volunteerArea : null,
    timezone: "America/Los_Angeles",
  });

  if (profileErr) {
    return { error: profileErr.message };
  }

  if (input.role === "receiver") {
    const { error: orgErr } = await writer.from("organizations").insert({
      owner_id: userId,
      name: input.orgName!.trim(),
      org_type: input.orgType ?? "ngo",
      contact_person: input.fullName.trim(),
      phone: input.phone.trim(),
      address: input.orgAddress!.trim(),
      city: input.city.trim(),
      lat: 37.7749,
      lng: -122.4194,
      registration_number: input.orgRegistrationNumber!.trim(),
      verification_doc_url:
        input.verificationDocName?.trim() || "submitted-registration-doc.pdf",
      verification_status: "pending",
    });
    if (orgErr) {
      return { error: orgErr.message };
    }
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      needsEmailConfirmation: true,
      error:
        "Account created! Please confirm your email address, then sign in.",
    };
  }
  return { user };
}

export async function logoutUser(): Promise<void> {
  if (!isSupabaseConfigured()) {
    await clearSessionCookie();
    return;
  }
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
}

export async function updateProfile(
  userId: string,
  updates: Partial<{
    fullName: string;
    phone: string;
    city: string;
    pickupAddress: string;
    donorType: DonorType;
    volunteerVehicle: string;
    volunteerArea: string;
    timezone: string;
    orgName: string;
    orgAddress: string;
    orgPhone: string;
  }>
): Promise<UserProfile | null> {
  if (!isSupabaseConfigured()) {
    return localStore.updateUserProfile(userId, updates);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  await supabase
    .from("profiles")
    .update({
      ...(updates.fullName && { full_name: updates.fullName }),
      ...(updates.phone && { phone: updates.phone }),
      ...(updates.city && { city: updates.city }),
      ...(updates.pickupAddress !== undefined && {
        pickup_address: updates.pickupAddress,
      }),
      ...(updates.donorType && { donor_type: updates.donorType }),
      ...(updates.volunteerVehicle !== undefined && {
        volunteer_vehicle: updates.volunteerVehicle,
      }),
      ...(updates.volunteerArea !== undefined && {
        volunteer_area: updates.volunteerArea,
      }),
      ...(updates.timezone && { timezone: updates.timezone }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (updates.orgName || updates.orgAddress || updates.orgPhone) {
    await supabase
      .from("organizations")
      .update({
        ...(updates.orgName && { name: updates.orgName }),
        ...(updates.orgAddress && { address: updates.orgAddress }),
        ...(updates.orgPhone && { phone: updates.orgPhone }),
        updated_at: new Date().toISOString(),
      })
      .eq("owner_id", userId);
  }

  return getSessionUser();
}

export async function resetPassword(
  email: string,
  newPassword: string
): Promise<{ message: string }> {
  if (!isSupabaseConfigured()) {
    localStore.resetPasswordByEmail(email, newPassword);
    return {
      message:
        "If an account exists for that email, its password has been updated. You can now sign in.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.resetPasswordForEmail(email.trim());
  }
  return {
    message:
      "If an account exists for that email, a password reset link has been sent by Supabase Auth.",
  };
}

export async function listListings(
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
): Promise<FoodListing[]> {
  if (!isSupabaseConfigured()) {
    return localStore.listFoodListings(viewer, filters);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  await supabase.rpc("expire_overdue_listings");

  let query = supabase.from("food_listings").select("*");
  if (filters?.donorId) {
    query = query.eq("donor_id", filters.donorId);
  }
  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  } else if (!filters?.donorId && viewer?.role !== "admin") {
    query = query.neq("status", "removed");
  }
  if (filters?.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }
  if (filters?.storage && filters.storage !== "all") {
    query = query.eq("storage_requirement", filters.storage);
  }

  const { data: rows } = await query;
  if (!rows || rows.length === 0) return [];

  const donorIds = Array.from(new Set(rows.map((r) => r.donor_id)));
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, donor_type")
    .in("id", donorIds);
  const donorMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const viewerClaimIds = new Set<string>();
  if (viewer) {
    const { data: myClaims } = await supabase
      .from("claims")
      .select("listing_id, status")
      .or(`receiver_id.eq.${viewer.id},volunteer_id.eq.${viewer.id}`)
      .neq("status", "cancelled");
    for (const c of myClaims ?? []) {
      viewerClaimIds.add(c.listing_id);
    }
  }

  let items = rows.map((r) =>
    mapListingRow(r, donorMap, viewer, viewerClaimIds)
  );

  if (filters?.status === "available") {
    const nowMs = Date.now();
    items = items.filter(
      (l) =>
        l.status === "available" &&
        l.remainingQuantity > 0 &&
        new Date(l.pickupDeadline).getTime() > nowMs
    );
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
    if (sort === "nearest") return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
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

export async function getListingById(
  id: string,
  viewer: UserProfile | null
): Promise<FoodListing | null> {
  if (!isSupabaseConfigured()) {
    return localStore.getFoodListingById(id, viewer);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  await supabase.rpc("expire_overdue_listings");

  const { data: row } = await supabase
    .from("food_listings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!row) return null;

  const { data: historyRows } = await supabase
    .from("listing_status_history")
    .select("*")
    .eq("listing_id", id)
    .order("created_at", { ascending: true });

  const profileIds = Array.from(
    new Set([row.donor_id, ...(historyRows ?? []).map((h) => h.changed_by)])
  );
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, donor_type")
    .in("id", profileIds);
  const donorMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const viewerClaimIds = new Set<string>();
  if (viewer) {
    const { data: myClaims } = await supabase
      .from("claims")
      .select("listing_id")
      .eq("listing_id", id)
      .or(`receiver_id.eq.${viewer.id},volunteer_id.eq.${viewer.id}`)
      .neq("status", "cancelled");
    if ((myClaims ?? []).length > 0) viewerClaimIds.add(id);
  }

  return mapListingRow(row, donorMap, viewer, viewerClaimIds, historyRows ?? []);
}

export async function createListing(
  donor: UserProfile,
  data: {
    title: string;
    itemName: string;
    category: FoodCategory;
    description: string;
    photoUrl?: string;
    dietaryTags: string[];
    allergens: string[];
    allergenInfoUnknown: boolean;
    quantity: number;
    unit: QuantityUnit;
    preparedAt: string;
    storageRequirement: StorageRequirement;
    bestBeforeAt?: string | null;
    pickupDeadline: string;
    pickupWindowStart?: string | null;
    pickupWindowEnd?: string | null;
    pickupAddress: string;
    pickupInstructions?: string;
    pickupContactName: string;
    pickupContactPhone: string;
    lat?: number | null;
    lng?: number | null;
    safetyConfirmed: true;
  }
): Promise<{ listing?: FoodListing; error?: string }> {
  if (!isSupabaseConfigured()) {
    return {
      listing: localStore.createFoodListing(donor, {
        ...data,
        lat: data.lat ?? donor.lat ?? null,
        lng: data.lng ?? donor.lng ?? null,
      }),
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable" };

  const estimatedKg = estimateKgFromQuantity(data.quantity, data.unit);
  const { data: inserted, error } = await supabase
    .from("food_listings")
    .insert({
      donor_id: donor.id,
      title: data.title,
      item_name: data.itemName,
      category: data.category,
      description: data.description,
      photo_url: data.photoUrl ?? null,
      dietary_tags: data.dietaryTags,
      allergens: data.allergens,
      allergen_info_unknown: data.allergenInfoUnknown,
      quantity: data.quantity,
      remaining_quantity: data.quantity,
      unit: data.unit,
      estimated_kg: estimatedKg,
      prepared_at: data.preparedAt,
      storage_requirement: data.storageRequirement,
      best_before_at: data.bestBeforeAt ?? null,
      pickup_deadline: data.pickupDeadline,
      pickup_window_start: data.pickupWindowStart ?? null,
      pickup_window_end: data.pickupWindowEnd ?? null,
      pickup_address: data.pickupAddress,
      pickup_instructions: data.pickupInstructions ?? null,
      pickup_contact_name: data.pickupContactName,
      pickup_contact_phone: data.pickupContactPhone,
      lat: data.lat ?? donor.lat ?? 37.7749,
      lng: data.lng ?? donor.lng ?? -122.4194,
      safety_confirmed: true,
      status: "available",
      is_demo: false,
    })
    .select("*")
    .single();

  if (error || !inserted) {
    return { error: error?.message ?? "Failed to create listing" };
  }

  await supabase.from("listing_status_history").insert({
    listing_id: inserted.id,
    status: "available",
    changed_by: donor.id,
    note: `Listing published (${data.quantity} ${data.unit})`,
  });

  const created = await getListingById(inserted.id, donor);
  return { listing: created ?? undefined };
}

export async function updateListing(
  listingId: string,
  actor: UserProfile,
  updates: Partial<{
    title: string;
    itemName: string;
    category: FoodCategory;
    description: string;
    photoUrl?: string;
    dietaryTags: string[];
    allergens: string[];
    allergenInfoUnknown: boolean;
    quantity: number;
    unit: QuantityUnit;
    preparedAt: string;
    storageRequirement: StorageRequirement;
    bestBeforeAt: string | null;
    pickupDeadline: string;
    pickupAddress: string;
    pickupInstructions?: string;
    pickupContactName: string;
    pickupContactPhone: string;
  }>
): Promise<{ listing?: FoodListing; error?: string; status?: number }> {
  if (!isSupabaseConfigured()) {
    return localStore.updateFoodListing(listingId, actor, updates);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable", status: 500 };

  const existing = await getListingById(listingId, actor);
  if (!existing) return { error: "Listing not found", status: 404 };
  if (existing.donorId !== actor.id && actor.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  const { error } = await supabase
    .from("food_listings")
    .update({
      ...(updates.title && { title: updates.title }),
      ...(updates.itemName && { item_name: updates.itemName }),
      ...(updates.category && { category: updates.category }),
      ...(updates.description && { description: updates.description }),
      ...(updates.photoUrl !== undefined && { photo_url: updates.photoUrl ?? null }),
      ...(updates.dietaryTags && { dietary_tags: updates.dietaryTags }),
      ...(updates.allergens && { allergens: updates.allergens }),
      ...(updates.allergenInfoUnknown !== undefined && {
        allergen_info_unknown: updates.allergenInfoUnknown,
      }),
      ...(updates.quantity !== undefined && { quantity: updates.quantity }),
      ...(updates.unit && { unit: updates.unit }),
      ...(updates.preparedAt && { prepared_at: updates.preparedAt }),
      ...(updates.storageRequirement && {
        storage_requirement: updates.storageRequirement,
      }),
      ...(updates.bestBeforeAt !== undefined && {
        best_before_at: updates.bestBeforeAt,
      }),
      ...(updates.pickupDeadline && { pickup_deadline: updates.pickupDeadline }),
      ...(updates.pickupAddress && { pickup_address: updates.pickupAddress }),
      ...(updates.pickupInstructions !== undefined && {
        pickup_instructions: updates.pickupInstructions ?? null,
      }),
      ...(updates.pickupContactName && {
        pickup_contact_name: updates.pickupContactName,
      }),
      ...(updates.pickupContactPhone && {
        pickup_contact_phone: updates.pickupContactPhone,
      }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", listingId);

  if (error) return { error: error.message, status: 400 };

  await supabase.from("listing_status_history").insert({
    listing_id: listingId,
    status: existing.status,
    changed_by: actor.id,
    note: "Listing details updated",
  });

  const updated = await getListingById(listingId, actor);
  return { listing: updated ?? undefined };
}

export async function cancelOrRemoveListing(
  listingId: string,
  actor: UserProfile,
  mode: "cancelled" | "removed",
  reason?: string
): Promise<{ listing?: FoodListing; error?: string; status?: number }> {
  if (!isSupabaseConfigured()) {
    return localStore.cancelOrRemoveListing(listingId, actor, mode, reason);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable", status: 500 };

  const existing = await getListingById(listingId, actor);
  if (!existing) return { error: "Listing not found", status: 404 };
  if (mode === "removed" && actor.role !== "admin") {
    return { error: "Only admins can remove listings", status: 403 };
  }
  if (existing.donorId !== actor.id && actor.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  const { error } = await supabase
    .from("food_listings")
    .update({
      status: mode,
      remaining_quantity: 0,
      updated_at: new Date().toISOString(),
    })
    .eq("id", listingId);

  if (error) return { error: error.message, status: 400 };

  await supabase.from("listing_status_history").insert({
    listing_id: listingId,
    status: mode,
    changed_by: actor.id,
    note: reason || `Listing marked as ${mode}`,
  });

  const updated = await getListingById(listingId, actor);
  return { listing: updated ?? undefined };
}

export async function claimListing(input: {
  listingId: string;
  receiver: UserProfile;
  quantity: number;
  needsVolunteerDelivery: boolean;
  notes?: string;
}): Promise<{ claim?: Claim; error?: string; status?: number }> {
  if (!isSupabaseConfigured()) {
    return localStore.claimFoodListingAtomic(input);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable", status: 500 };

  if (input.receiver.role !== "receiver") {
    return {
      error: "Only registered receiver organizations can claim food",
      status: 403,
    };
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "claim_food_listing",
    {
      p_listing_id: input.listingId,
      p_receiver_id: input.receiver.id,
      p_quantity: input.quantity,
      p_notes: input.notes ?? null,
      p_needs_volunteer: input.needsVolunteerDelivery,
    }
  );

  if (rpcError) {
    const msg = rpcError.message;
    const status = msg.includes("Only approved") ? 403 : 409;
    return { error: msg, status };
  }

  const claims = await listClaims(input.receiver);
  const created = claims.find((c) => c.id === rpcData?.claim_id);
  return { claim: created };
}

export async function listClaims(user: UserProfile): Promise<Claim[]> {
  if (!isSupabaseConfigured()) {
    return localStore.listClaimsForUser(user);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: rows } = await supabase
    .from("claims")
    .select(
      "*, food_listings(*), organizations(name, address), profiles!claims_receiver_id_fkey(full_name)"
    )
    .order("claimed_at", { ascending: false });

  if (!rows) return [];

  /* eslint-disable @typescript-eslint/no-explicit-any */
  return rows.map((c: any) => ({
    id: c.id,
    listingId: c.listing_id,
    listingTitle: c.food_listings?.title ?? "Donation",
    listingUnit: c.food_listings?.unit ?? "servings",
    listingCategory: c.food_listings?.category ?? "other",
    listingStorage: c.food_listings?.storage_requirement ?? "room_temperature",
    pickupAddress: c.food_listings?.pickup_address ?? "",
    pickupInstructions: c.food_listings?.pickup_instructions ?? undefined,
    pickupContactName: c.food_listings?.pickup_contact_name ?? undefined,
    pickupContactPhone: c.food_listings?.pickup_contact_phone ?? undefined,
    pickupDeadline: c.food_listings?.pickup_deadline ?? c.claimed_at,
    receiverId: c.receiver_id,
    receiverName: c.profiles?.full_name ?? "Receiver",
    organizationId: c.organization_id,
    organizationName: c.organizations?.name ?? "Organization",
    dropoffAddress: c.organizations?.address ?? "",
    quantityClaimed: Number(c.quantity_claimed),
    estimatedKg: estimateKgFromQuantity(
      Number(c.quantity_claimed),
      c.food_listings?.unit ?? "servings"
    ),
    status: c.status,
    volunteerId: c.volunteer_id ?? null,
    volunteerName: null,
    needsVolunteerDelivery: Boolean(c.needs_volunteer_delivery),
    notes: c.notes ?? undefined,
    claimedAt: c.claimed_at,
    pickedUpAt: c.picked_up_at ?? null,
    deliveredAt: c.delivered_at ?? null,
    cancelledAt: c.cancelled_at ?? null,
  }));
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

export async function updateClaim(input: {
  claimId: string;
  actor: UserProfile;
  nextStatus: "picked_up" | "delivered" | "cancelled";
}): Promise<{ claim?: Claim; error?: string; status?: number }> {
  if (!isSupabaseConfigured()) {
    return localStore.updateClaimStatus(input);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable", status: 500 };

  const { data: claim } = await supabase
    .from("claims")
    .select("*, food_listings(*)")
    .eq("id", input.claimId)
    .maybeSingle();

  if (!claim) return { error: "Claim not found", status: 404 };

  const now = new Date().toISOString();
  if (input.nextStatus === "cancelled") {
    if (claim.status !== "claimed") {
      return {
        error: "Only claims that have not been picked up can be cancelled",
        status: 409,
      };
    }
    await supabase
      .from("claims")
      .update({ status: "cancelled", cancelled_at: now, updated_at: now })
      .eq("id", claim.id);

    const listing = claim.food_listings;
    if (listing && new Date(listing.pickup_deadline).getTime() > Date.now()) {
      const restored =
        Number(listing.remaining_quantity) + Number(claim.quantity_claimed);
      await supabase
        .from("food_listings")
        .update({
          remaining_quantity: restored,
          status: "available",
          updated_at: now,
        })
        .eq("id", listing.id);
    }
  } else if (input.nextStatus === "picked_up") {
    await supabase
      .from("claims")
      .update({ status: "picked_up", picked_up_at: now, updated_at: now })
      .eq("id", claim.id);
    await supabase
      .from("volunteer_tasks")
      .update({ status: "picked_up" })
      .eq("claim_id", claim.id);
  } else if (input.nextStatus === "delivered") {
    await supabase
      .from("claims")
      .update({
        status: "delivered",
        picked_up_at: claim.picked_up_at ?? now,
        delivered_at: now,
        updated_at: now,
      })
      .eq("id", claim.id);
    await supabase
      .from("volunteer_tasks")
      .update({ status: "delivered", completed_at: now })
      .eq("claim_id", claim.id);
  }

  await supabase.from("listing_status_history").insert({
    listing_id: claim.listing_id,
    claim_id: claim.id,
    status: input.nextStatus,
    changed_by: input.actor.id,
    note: `Status updated to ${input.nextStatus.replace("_", " ")}`,
  });

  const claims = await listClaims(input.actor);
  return { claim: claims.find((c) => c.id === claim.id) };
}

export async function listTasks(viewer: UserProfile): Promise<VolunteerTask[]> {
  if (!isSupabaseConfigured()) {
    return localStore.listVolunteerTasks(viewer);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: rows } = await supabase
    .from("volunteer_tasks")
    .select("*, food_listings(title, storage_requirement, pickup_deadline), claims(quantity_claimed, organizations(name))")
    .order("created_at", { ascending: false });

  /* eslint-disable @typescript-eslint/no-explicit-any */
  return (rows ?? []).map((t: any) => ({
    id: t.id,
    claimId: t.claim_id,
    listingId: t.listing_id,
    listingTitle: t.food_listings?.title ?? "Donation",
    quantityLabel: `${t.claims?.quantity_claimed ?? ""}`.trim(),
    storageRequirement: t.food_listings?.storage_requirement ?? "room_temperature",
    pickupAddress: t.pickup_address,
    dropoffAddress: t.dropoff_address,
    pickupDeadline: t.food_listings?.pickup_deadline ?? t.created_at,
    organizationName: t.claims?.organizations?.name ?? "Receiver",
    donorName: "Donor",
    volunteerId: t.volunteer_id ?? null,
    volunteerName: null,
    status: t.status,
    acceptedAt: t.accepted_at ?? null,
    completedAt: t.completed_at ?? null,
    createdAt: t.created_at,
  }));
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

export async function acceptTask(
  taskId: string,
  volunteer: UserProfile
): Promise<{ task?: VolunteerTask; error?: string; status?: number }> {
  if (!isSupabaseConfigured()) {
    return localStore.acceptVolunteerTask(taskId, volunteer);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable", status: 500 };

  const now = new Date().toISOString();
  const { data: updated, error } = await supabase
    .from("volunteer_tasks")
    .update({
      status: "accepted",
      volunteer_id: volunteer.id,
      accepted_at: now,
    })
    .eq("id", taskId)
    .eq("status", "open")
    .select("*")
    .maybeSingle();

  if (error || !updated) {
    return { error: "Task is no longer open", status: 409 };
  }

  await supabase
    .from("claims")
    .update({ volunteer_id: volunteer.id })
    .eq("id", updated.claim_id);

  const tasks = await listTasks(volunteer);
  return { task: tasks.find((t) => t.id === taskId) };
}

export async function listNotifications(
  userId: string
): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured()) {
    return localStore.listNotificationsForUser(userId);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  /* eslint-disable @typescript-eslint/no-explicit-any */
  return (data ?? []).map((n: any) => ({
    id: n.id,
    userId: n.user_id,
    type: n.type,
    title: n.title,
    message: n.message,
    link: n.link ?? undefined,
    isRead: Boolean(n.is_read),
    createdAt: n.created_at,
  }));
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

export async function markRead(
  userId: string,
  notificationId?: string
): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured()) {
    localStore.markNotificationsRead(userId, notificationId);
    return localStore.listNotificationsForUser(userId);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  let q = supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId);
  if (notificationId) q = q.eq("id", notificationId);
  await q;

  return listNotifications(userId);
}

export async function reportListing(
  listingId: string,
  reporter: UserProfile,
  reason: string
): Promise<ListingReport | null> {
  if (!isSupabaseConfigured()) {
    return localStore.createListingReport(listingId, reporter, reason);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("reports")
    .insert({
      listing_id: listingId,
      reported_by: reporter.id,
      reason,
    })
    .select("*")
    .single();
  if (!data) return null;

  return {
    id: data.id,
    listingId: data.listing_id,
    listingTitle: "",
    reportedBy: data.reported_by,
    reporterName: reporter.fullName,
    reason: data.reason,
    status: data.status,
    createdAt: data.created_at,
  };
}

export async function getAdminData(admin: UserProfile) {
  if (!isSupabaseConfigured()) {
    return localStore.getAdminOverview();
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const [{ data: orgs }, { data: users }, listings, { data: reports }, { data: audits }, metrics] =
    await Promise.all([
      supabase.from("organizations").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      listListings(admin, { status: "all" }),
      supabase.from("reports").select("*").order("created_at", { ascending: false }),
      supabase.from("audit_events").select("*").order("created_at", { ascending: false }),
      getImpact(null),
    ]);

  const userMap = new Map((users ?? []).map((u) => [u.id, u]));

  return {
    organizations: (orgs ?? []).map(mapOrgRow).filter(Boolean) as Organization[],
    users: (users ?? []).map((u) => mapProfileRow(u)),
    listings,
    reports: (reports ?? []).map((r) => ({
      id: r.id,
      listingId: r.listing_id,
      listingTitle: listings.find((l) => l.id === r.listing_id)?.title ?? "Listing",
      reportedBy: r.reported_by,
      reporterName: userMap.get(r.reported_by)?.full_name ?? "User",
      reason: r.reason,
      status: r.status,
      createdAt: r.created_at,
    })) as ListingReport[],
    auditEvents: (audits ?? []).map((a) => ({
      id: a.id,
      actorId: a.actor_id,
      actorName: userMap.get(a.actor_id)?.full_name ?? "Admin",
      action: a.action,
      targetType: a.target_type,
      targetId: a.target_id,
      details: typeof a.details === "string" ? a.details : JSON.stringify(a.details ?? {}),
      createdAt: a.created_at,
    })) as AuditEvent[],
    metrics,
  };
}

export async function reviewOrg(
  orgId: string,
  admin: UserProfile,
  decision: "approved" | "rejected",
  notes?: string
): Promise<{ organization?: Organization; error?: string }> {
  if (!isSupabaseConfigured()) {
    return localStore.reviewOrganization(orgId, admin, decision, notes);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Supabase unavailable" };

  const now = new Date().toISOString();
  const { data: org, error } = await supabase
    .from("organizations")
    .update({
      verification_status: decision,
      reviewed_by: admin.id,
      reviewed_at: now,
      review_notes: notes ?? null,
      updated_at: now,
    })
    .eq("id", orgId)
    .select("*")
    .maybeSingle();

  if (error || !org) return { error: error?.message ?? "Organization not found" };

  await supabase.from("audit_events").insert({
    actor_id: admin.id,
    action: `ngo_${decision}`,
    target_type: "organization",
    target_id: org.id,
    details: { name: org.name, decision, notes },
  });

  return { organization: mapOrgRow(org) ?? undefined };
}

export async function getImpact(
  filterUser?: UserProfile | null
): Promise<ImpactMetrics> {
  if (!isSupabaseConfigured()) {
    return localStore.getImpactMetrics(filterUser);
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      mealsRescued: 0,
      kgRescued: 0,
      completedDonations: 0,
      activeListings: 0,
      estimatedCo2AvoidedKg: 0,
      includesDemoData: false,
    };
  }

  await supabase.rpc("expire_overdue_listings");

  const { data: deliveredClaims } = await supabase
    .from("claims")
    .select("quantity_claimed, receiver_id, listing_id, food_listings(unit, donor_id)")
    .eq("status", "delivered");

  const { count: activeCount } = await supabase
    .from("food_listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "available");

  /* eslint-disable @typescript-eslint/no-explicit-any */
  let relevant = deliveredClaims ?? [];
  if (filterUser?.role === "donor") {
    relevant = relevant.filter(
      (c: any) => c.food_listings?.donor_id === filterUser.id
    );
  } else if (filterUser?.role === "receiver") {
    relevant = relevant.filter((c: any) => c.receiver_id === filterUser.id);
  }

  let mealsRescued = 0;
  let kgRescued = 0;
  for (const c of relevant as any[]) {
    const qty = Number(c.quantity_claimed);
    const unit: QuantityUnit = c.food_listings?.unit ?? "servings";
    mealsRescued += estimateMealsFromQuantity(qty, unit);
    kgRescued += estimateKgFromQuantity(qty, unit);
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */

  kgRescued = Math.round(kgRescued * 10) / 10;

  return {
    mealsRescued,
    kgRescued,
    completedDonations: relevant.length,
    activeListings: activeCount ?? 0,
    estimatedCo2AvoidedKg: Math.round(kgRescued * CO2_KG_PER_KG_FOOD * 10) / 10,
    includesDemoData: false,
  };
}
