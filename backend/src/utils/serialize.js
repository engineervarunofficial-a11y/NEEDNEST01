export function safeJsonParse(value, fallback = null) {
  if (!value) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    profile: user.profile || null,
    ngo: user.ngo ? serializeNGO(user.ngo) : null,
  };
}

export function serializeNGO(ngo, stats = null) {
  if (!ngo) return null;
  return {
    id: ngo.id,
    userId: ngo.userId,
    name: ngo.name,
    logoUrl: ngo.logoUrl,
    description: ngo.description,
    registrationNumber: ngo.registrationNumber,
    address: ngo.address,
    city: ngo.city,
    areasServed: safeJsonParse(ngo.areasServed, []),
    email: ngo.email,
    phone: ngo.phone,
    website: ngo.website,
    acceptedCategories: safeJsonParse(ngo.acceptedCategories, []),
    operatingHours: ngo.operatingHours,
    collectionInfo: ngo.collectionInfo,
    verificationStatus: ngo.verificationStatus,
    isVerified: ngo.verificationStatus === 'VERIFIED',
    isDemo: ngo.isDemo,
    createdAt: ngo.createdAt,
    updatedAt: ngo.updatedAt,
    verifications: ngo.verifications || undefined,
    impactStats: stats || undefined,
  };
}

export function serializeListing(listing, currentUser = null, savedSet = null, hasApprovedConnection = false) {
  if (!listing) return null;
  const isOwnerOrAdmin =
    currentUser && (currentUser.id === listing.donorId || currentUser.role === 'ADMIN');

  // Protect donor privacy publicly: never leak donor email or full street address publicly
  const donorSummary = listing.donor
    ? {
        id: listing.donor.id,
        name: listing.donor.name,
        role: listing.donor.role,
        city: listing.donor.profile?.city || listing.locationCity,
        // Contact/address details only visible to owner, admin, or approved request connection
        ...(isOwnerOrAdmin || hasApprovedConnection
          ? {
              phone: listing.donor.profile?.phone || null,
              address: listing.donor.profile?.address || null,
            }
          : {}),
      }
    : null;

  return {
    id: listing.id,
    donorId: listing.donorId,
    categoryId: listing.categoryId,
    categorySlug: listing.categorySlug,
    category: listing.category || null,
    title: listing.title,
    description: listing.description,
    condition: listing.condition,
    quantityTotal: listing.quantityTotal,
    quantityAvailable: listing.quantityAvailable,
    unit: listing.unit,
    locationCity: listing.locationCity,
    locationArea: listing.locationArea,
    pickupNotes: listing.pickupNotes,
    status: listing.status,
    isDemo: listing.isDemo,
    foodSafetyConfirmed: listing.foodSafetyConfirmed,
    expiryDate: listing.expiryDate,
    storageConditions: listing.storageConditions,
    packagingStatus: listing.packagingStatus,
    highRiskFood: listing.highRiskFood,
    metadata: safeJsonParse(listing.metadataJson, {}),
    images: listing.images || [],
    donor: donorSummary,
    isSaved: savedSet ? savedSet.has(listing.id) : false,
    requestCount: listing._count?.requests ?? undefined,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  };
}
