import prisma from '../../utils/prisma.js';
import { safeJsonParse } from '../../utils/serialize.js';
import { evaluateFoodSafety } from '../../routes/listings.js';
import { callStructuredLLM, getAIProviderInfo } from './llmClient.js';

export const AGENT_ROSTER = [
  {
    name: 'DonationClassificationAgent',
    title: 'Donation Classification Agent',
    purpose: 'Identifies donation category, extracts item attributes, and suggests missing form fields for human confirmation.',
    defaultTier: 'YELLOW',
  },
  {
    name: 'SmartMatchingAgent',
    title: 'Smart Matching Agent',
    purpose: 'Matches available donations to recipient or NGO needs using category, location, quantity, condition, and expiry.',
    defaultTier: 'GREEN',
  },
  {
    name: 'FoodSafetyAssistanceAgent',
    title: 'Food Safety Assistance Agent',
    purpose: 'Screens expiry dates, storage conditions, and risk keywords; escalates high-risk food for manual review without certifying safety.',
    defaultTier: 'RED',
  },
  {
    name: 'NGORecommendationAgent',
    title: 'NGO Recommendation Agent',
    purpose: 'Recommends verified NGOs matching donation category, location, and service areas.',
    defaultTier: 'GREEN',
  },
  {
    name: 'ListingQualityAgent',
    title: 'Listing Quality Agent',
    purpose: 'Improves unclear descriptions, detects missing details, and checks for duplicate or spam listings without inventing facts.',
    defaultTier: 'YELLOW',
  },
  {
    name: 'NEEDNESTAssistantAgent',
    title: 'NEEDNEST Assistant Agent',
    purpose: 'Answers platform questions using live database records and escalates to human support when required.',
    defaultTier: 'GREEN',
  },
  {
    name: 'AdminMonitoringAgent',
    title: 'Admin Monitoring Agent',
    purpose: 'Scans for spam patterns, duplicates, high-risk food, and pending NGO verifications for human admin approval.',
    defaultTier: 'RED',
  },
];

async function logAIExecution({
  agentName,
  tier,
  actionType,
  userId = null,
  listingId = null,
  ngoId = null,
  inputSummary,
  output,
  reasoningSummary,
  confidence = 0.85,
  status = 'EXECUTED',
}) {
  return prisma.aIExecutionLog.create({
    data: {
      agentName,
      tier,
      actionType,
      userId,
      listingId,
      ngoId,
      inputSummary: String(inputSummary).slice(0, 400),
      outputJson: JSON.stringify(output),
      reasoningSummary: String(reasoningSummary).slice(0, 600),
      confidence,
      status,
    },
  });
}

const CATEGORY_KEYWORDS = {
  food: [
    'rice',
    'wheat',
    'atta',
    'flour',
    'dal',
    'pulses',
    'grain',
    'grocery',
    'groceries',
    'fruit',
    'vegetable',
    'mango',
    'apple',
    'biscuit',
    'cereal',
    'milk',
    'oil',
    'sugar',
    'food',
    'snack',
    'spice',
  ],
  clothing: [
    'shirt',
    'pant',
    'trouser',
    'jeans',
    'jacket',
    'coat',
    'sweater',
    'hoodie',
    'blanket',
    'shoe',
    'sandal',
    'saree',
    'kurta',
    'dress',
    'winter',
    'clothes',
    'clothing',
    'bag',
    'scarf',
  ],
  books: [
    'book',
    'textbook',
    'ncert',
    'notebook',
    'stationery',
    'pen',
    'pencil',
    'geometry',
    'novel',
    'storybook',
    'school',
    'college',
    'exam',
    'dictionary',
    'calculator',
    'backpack',
  ],
  furniture: [
    'table',
    'desk',
    'chair',
    'bed',
    'mattress',
    'sofa',
    'cupboard',
    'shelf',
    'utensil',
    'cookware',
    'pan',
    'appliance',
    'fridge',
    'fan',
    'lamp',
    'stool',
    'furniture',
  ],
  essentials: [
    'hygiene',
    'soap',
    'sanitizer',
    'pad',
    'diaper',
    'toothbrush',
    'toothpaste',
    'towel',
    'first-aid',
    'bandage',
    'detergent',
    'mosquito',
    'bucket',
    'essential',
  ],
};

const CATEGORY_FIELDS = {
  food: ['expiryDate', 'packagingStatus', 'storageConditions', 'quantityTotal', 'foodSafetyConfirmed'],
  clothing: ['clothingType', 'size', 'suitability', 'condition', 'quantityTotal'],
  books: ['bookName', 'classOrLevel', 'subject', 'language', 'condition', 'quantityTotal'],
  furniture: ['dimensions', 'workingStatus', 'pickupRequirements', 'condition'],
  essentials: ['essentialType', 'sealStatus', 'quantityTotal', 'condition'],
};

export async function runClassificationAgent({
  title = '',
  description = '',
  imageName = '',
  imageBase64 = null,
  imageMimeType = 'image/jpeg',
  userId = null,
}) {
  const provider = getAIProviderInfo();
  const text = `${title} ${description} ${imageName}`.toLowerCase();

  let result = null;
  if (provider.configured) {
    result = await callStructuredLLM({
      systemPrompt:
        'You are the NEEDNEST Donation Classification Agent. Classify surplus donations into one of: food, clothing, books, furniture, essentials. Never invent factual details the user did not supply. Output JSON with keys: categorySlug, itemType, extractedAttributes (object), missingFields (array of strings), recommendedFormFields (array of strings), conditionNote (string), confidence (0-1), reasoningSummary (short string).',
      userPrompt: `Title: ${title}\nDescription: ${description}\nImage filename: ${imageName}`,
      imageBase64,
      imageMimeType,
    });
  }

  if (!result || !CATEGORY_FIELDS[result.categorySlug]) {
    const scores = {};
    for (const [slug, words] of Object.entries(CATEGORY_KEYWORDS)) {
      scores[slug] = words.reduce((acc, w) => (text.includes(w) ? acc + 1 : acc), 0);
    }
    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const topSlug = sorted[0][1] > 0 ? sorted[0][0] : 'essentials';
    const matchedKeywords = CATEGORY_KEYWORDS[topSlug].filter((w) => text.includes(w));

    const extractedAttributes = {};
    if (topSlug === 'books') {
      const classMatch = text.match(/class\s*(\d{1,2})/i);
      if (classMatch) extractedAttributes.classOrLevel = `Class ${classMatch[1]}`;
      if (text.includes('science')) extractedAttributes.subject = 'Science';
      else if (text.includes('math')) extractedAttributes.subject = 'Mathematics';
      if (text.includes('english')) extractedAttributes.language = 'English';
      else if (text.includes('hindi')) extractedAttributes.language = 'Hindi';
    } else if (topSlug === 'clothing') {
      const sizeMatch = /\b(xs|small|medium|large|xl|xxl)\b/i.exec(text);
      if (sizeMatch) extractedAttributes.size = sizeMatch[1].toUpperCase();
      if (text.includes('kid') || text.includes('child')) extractedAttributes.suitability = 'Children';
      else if (text.includes('winter') || text.includes('blanket'))
        extractedAttributes.clothingType = 'Winter wear / blankets';
    } else if (topSlug === 'food') {
      extractedAttributes.packagingStatus = text.includes('sealed') || text.includes('unopened')
        ? 'Sealed / unopened'
        : 'Confirm packaging status';
    }

    const recommendedFormFields = CATEGORY_FIELDS[topSlug];
    const missingFields = recommendedFormFields.filter((f) => {
      if (f === 'expiryDate' && !/expir|best before|use by|\d{4}-\d{2}/.test(text)) return true;
      if (f === 'size' && !extractedAttributes.size) return true;
      if (f === 'classOrLevel' && !extractedAttributes.classOrLevel) return true;
      if (f === 'dimensions' && !/\d+\s*(cm|ft|inch|m)/.test(text)) return true;
      return false;
    });

    const confidence = sorted[0][1] >= 2 ? 0.91 : sorted[0][1] === 1 ? 0.78 : 0.62;

    result = {
      categorySlug: topSlug,
      itemType: matchedKeywords.length ? matchedKeywords.slice(0, 3).join(', ') : 'General surplus item',
      extractedAttributes,
      missingFields,
      recommendedFormFields,
      conditionNote: 'Condition requires human confirmation by the donor before publishing.',
      confidence,
      reasoningSummary: matchedKeywords.length
        ? `Matched keywords (${matchedKeywords.join(', ')}) pointing to ${topSlug}. User must confirm before publishing.`
        : `No strong category keywords detected; suggested "${topSlug}" with lower confidence for donor review.`,
    };
  }

  const log = await logAIExecution({
    agentName: 'DonationClassificationAgent',
    tier: 'YELLOW',
    actionType: 'CLASSIFY_DONATION',
    userId,
    inputSummary: title || description.slice(0, 120) || imageName || 'Donation classification request',
    output: result,
    reasoningSummary: result.reasoningSummary,
    confidence: result.confidence || 0.8,
    status: 'EXECUTED',
  });

  return {
    ...result,
    tier: 'YELLOW',
    requiresUserConfirmation: true,
    aiMode: provider.provider,
    logId: log.id,
  };
}

export function computeSmartMatches({
  listings,
  preferredCategories = [],
  city = '',
  areasServed = [],
  neededQuantity = null,
  urgency = 'normal',
}) {
  const normalizedCity = city.trim().toLowerCase();
  const normalizedAreas = areasServed.map((a) => a.toLowerCase());
  const now = new Date();

  const scored = listings.map((listing) => {
    let score = 35;
    const reasons = [];

    if (preferredCategories.length === 0 || preferredCategories.includes(listing.categorySlug)) {
      score += 25;
      reasons.push(`Matches requested category (${listing.categorySlug})`);
    }

    const listingCity = (listing.locationCity || '').toLowerCase();
    const listingArea = (listing.locationArea || '').toLowerCase();

    if (normalizedCity && listingCity.includes(normalizedCity)) {
      score += 20;
      reasons.push(`Located in ${listing.locationCity}`);
    }
    if (
      normalizedAreas.some((area) => listingArea.includes(area) || area.includes(listingArea))
    ) {
      score += 10;
      reasons.push(`Within active service area (${listing.locationArea})`);
    }

    if (neededQuantity && listing.quantityAvailable >= neededQuantity) {
      score += 10;
      reasons.push(`Available quantity (${listing.quantityAvailable} ${listing.unit}) meets need`);
    } else if (listing.quantityAvailable > 0) {
      score += 4;
    }

    if (listing.condition === 'Like new' || listing.condition === 'Sealed & Unopened') {
      score += 5;
      reasons.push(`Strong item condition (${listing.condition})`);
    }

    if (listing.categorySlug === 'food' && listing.expiryDate) {
      const daysLeft = Math.ceil((new Date(listing.expiryDate) - now) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 5 && urgency === 'high') {
        score += 5;
        reasons.push(`Urgent food redistribution (${daysLeft} days shelf life)`);
      } else if (daysLeft > 7) {
        score += 4;
        reasons.push(`${daysLeft} days remaining before expiry`);
      }
    }

    return {
      listing,
      matchScore: Math.min(99, score),
      reasons,
    };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore);
}

export async function runSmartMatchingAgent({
  category = '',
  city = '',
  neededQuantity = null,
  urgency = 'normal',
  userId = null,
}) {
  const provider = getAIProviderInfo();
  const where = {
    status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] },
  };
  if (userId) {
    where.donorId = { not: userId };
  }

  const listings = await prisma.donationListing.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 40,
    include: {
      category: true,
      images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
      donor: { include: { profile: true } },
    },
  });

  let userNgo = null;
  if (userId) {
    userNgo = await prisma.nGO.findUnique({ where: { userId } });
  }

  const preferredCategories = category
    ? [category]
    : userNgo
    ? safeJsonParse(userNgo.acceptedCategories, [])
    : [];
  const areasServed = userNgo ? safeJsonParse(userNgo.areasServed, []) : [];
  const targetCity = city || userNgo?.city || '';

  const matches = computeSmartMatches({
    listings,
    preferredCategories,
    city: targetCity,
    areasServed,
    neededQuantity,
    urgency,
  }).slice(0, 6);

  const summary = matches.length
    ? `Ranked ${matches.length} candidate donations using category, locality, quantity, and expiry fit. Manual request submission required.`
    : 'No active listings currently match those criteria.';

  const log = await logAIExecution({
    agentName: 'SmartMatchingAgent',
    tier: 'GREEN',
    actionType: 'MATCH_DONATIONS',
    userId,
    ngoId: userNgo?.id || null,
    inputSummary: `Category: ${preferredCategories.join(',') || 'any'}, City: ${targetCity || 'any'}`,
    output: {
      matchCount: matches.length,
      topMatches: matches.map((m) => ({
        listingId: m.listing.id,
        title: m.listing.title,
        score: m.matchScore,
        reasons: m.reasons,
      })),
    },
    reasoningSummary: summary,
    confidence: matches[0] ? matches[0].matchScore / 100 : 0.7,
  });

  return {
    matches,
    summary,
    autoTransferAllowed: false,
    tier: 'GREEN',
    aiMode: provider.provider,
    logId: log.id,
  };
}

export async function runFoodSafetyAgent({
  title = '',
  description = '',
  expiryDate = null,
  storageConditions = '',
  packagingStatus = '',
  userId = null,
  listingId = null,
}) {
  const provider = getAIProviderInfo();
  const check = evaluateFoodSafety({
    title,
    description,
    expiryDate,
    storageConditions,
    packagingStatus,
  });

  const tier = check.blocked || check.highRisk ? 'RED' : 'YELLOW';
  const reasoningSummary = check.blocked
    ? check.reason
    : check.highRisk
    ? `Flagged for manual review: ${check.flags.join(' ')}`
    : 'No automated red flags found. Donor confirmation and recipient visual inspection still required; AI never certifies food safety.';

  const log = await logAIExecution({
    agentName: 'FoodSafetyAssistanceAgent',
    tier,
    actionType: 'FOOD_SAFETY_SCREENING',
    userId,
    listingId,
    inputSummary: `${title || 'Food item'} | Expiry: ${expiryDate || 'missing'}`,
    output: {
      ...check,
      certifiedSafe: false,
    },
    reasoningSummary,
    confidence: 0.9,
    status: tier === 'RED' && listingId ? 'AWAITING_APPROVAL' : 'EXECUTED',
  });

  return {
    ...check,
    certifiedSafe: false,
    tier,
    aiMode: provider.provider,
    logId: log.id,
  };
}

export async function runNgoRecommendationAgent({
  categorySlug = '',
  city = '',
  area = '',
  userId = null,
}) {
  const provider = getAIProviderInfo();
  // Strictly query ONLY verified NGOs for real donation coordination
  const verifiedNgos = await prisma.nGO.findMany({
    where: { verificationStatus: 'VERIFIED' },
    orderBy: { createdAt: 'desc' },
  });

  const normCity = city.trim().toLowerCase();
  const normArea = area.trim().toLowerCase();

  const recommendations = verifiedNgos
    .map((ngo) => {
      const cats = safeJsonParse(ngo.acceptedCategories, []);
      const areas = safeJsonParse(ngo.areasServed, []);
      let score = 30;
      const reasons = ['Verified NGO status confirmed by administrator'];

      if (categorySlug && cats.includes(categorySlug)) {
        score += 35;
        reasons.push(`Accepts ${categorySlug} donations`);
      }
      if (normCity && ngo.city.toLowerCase().includes(normCity)) {
        score += 25;
        reasons.push(`Operates in ${ngo.city}`);
      }
      if (normArea && areas.some((a) => a.toLowerCase().includes(normArea))) {
        score += 10;
        reasons.push(`Directly serves ${area}`);
      }

      return {
        ngo: {
          id: ngo.id,
          name: ngo.name,
          city: ngo.city,
          areasServed: areas,
          acceptedCategories: cats,
          collectionInfo: ngo.collectionInfo,
          isVerified: true,
          isDemo: ngo.isDemo,
        },
        score: Math.min(99, score),
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const log = await logAIExecution({
    agentName: 'NGORecommendationAgent',
    tier: 'GREEN',
    actionType: 'RECOMMEND_VERIFIED_NGOS',
    userId,
    inputSummary: `Category: ${categorySlug || 'any'}, City: ${city || 'any'}, Area: ${area || 'any'}`,
    output: {
      count: recommendations.length,
      ngos: recommendations.map((r) => ({ id: r.ngo.id, name: r.ngo.name, score: r.score })),
    },
    reasoningSummary: `Recommended ${recommendations.length} admin-verified NGO(s) matching location and accepted categories.`,
    confidence: 0.89,
  });

  return {
    recommendations,
    onlyVerifiedIncluded: true,
    tier: 'GREEN',
    aiMode: provider.provider,
    logId: log.id,
  };
}

export async function runListingQualityAgent({
  title = '',
  description = '',
  categorySlug = 'essentials',
  condition = '',
  locationCity = '',
  locationArea = '',
  userId = null,
}) {
  const provider = getAIProviderInfo();
  const missingDetails = [];
  const suggestions = [];

  if (title.trim().length < 8) {
    missingDetails.push('Title is very short — include item type and count/size (e.g., "2 Cotton Winter Jackets").');
  }
  if (description.trim().length < 25) {
    missingDetails.push('Add clearer details about condition, dimensions/quantity, and pickup availability.');
  }
  if (!condition) {
    missingDetails.push('Specify item condition.');
  }
  if (!locationCity || !locationArea) {
    missingDetails.push('Specify both city and locality so nearby recipients or NGOs can coordinate pickup.');
  }

  // Check database for potential duplicate titles from the same user or recent spam
  const recentListings = await prisma.donationListing.findMany({
    where: {
      status: { not: 'REMOVED' },
      ...(userId ? { donorId: userId } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 15,
    select: { id: true, title: true, categorySlug: true },
  });

  const normTitle = title.trim().toLowerCase();
  const duplicateMatches = normTitle
    ? recentListings.filter((l) => l.title.toLowerCase() === normTitle)
    : [];

  let improvedTitle = title.trim();
  let improvedDescription = description.trim();

  if (provider.configured) {
    const llm = await callStructuredLLM({
      systemPrompt:
        'You are the NEEDNEST Listing Quality Agent. Polish clarity of the donor title and description WITHOUT inventing any factual details (do not invent brand, size, quantity, or expiry). Output JSON: { improvedTitle, improvedDescription, extraTips (array of strings) }.',
      userPrompt: `Category: ${categorySlug}\nTitle: ${title}\nDescription: ${description}\nCondition: ${condition}`,
    });
    if (llm?.improvedTitle) improvedTitle = llm.improvedTitle;
    if (llm?.improvedDescription) improvedDescription = llm.improvedDescription;
    if (Array.isArray(llm?.extraTips)) suggestions.push(...llm.extraTips);
  } else {
    if (improvedTitle && improvedTitle === improvedTitle.toLowerCase()) {
      improvedTitle = improvedTitle.charAt(0).toUpperCase() + improvedTitle.slice(1);
    }
    if (improvedDescription && !improvedDescription.endsWith('.')) {
      improvedDescription = `${improvedDescription}.`;
    }
    if (categorySlug === 'books' && !/class|grade|subject|language/i.test(description)) {
      suggestions.push('Mention class/grade, subject, and language if known.');
    }
    if (categorySlug === 'furniture' && !/dimension|size|cm|ft|lift|floor/i.test(description)) {
      suggestions.push('Mention approximate dimensions and whether ground-floor pickup or van transport is needed.');
    }
    if (categorySlug === 'food' && !/sealed|storage|expiry|best before/i.test(description)) {
      suggestions.push('Include packaging seal status and storage instructions.');
    }
  }

  const isDuplicateFlag = duplicateMatches.length > 0;
  const tier = isDuplicateFlag ? 'RED' : 'YELLOW';

  const log = await logAIExecution({
    agentName: 'ListingQualityAgent',
    tier,
    actionType: 'IMPROVE_AND_CHECK_LISTING',
    userId,
    inputSummary: title || 'Listing quality check',
    output: {
      improvedTitle,
      improvedDescription,
      missingDetails,
      suggestions,
      duplicateWarning: isDuplicateFlag,
    },
    reasoningSummary: isDuplicateFlag
      ? 'Detected an identical active listing title from your account.'
      : 'Reviewed clarity and completeness without adding unverified claims.',
    confidence: 0.87,
  });

  return {
    improvedTitle,
    improvedDescription,
    missingDetails,
    suggestions,
    duplicateWarning: isDuplicateFlag,
    duplicateCount: duplicateMatches.length,
    neverInventedFacts: true,
    tier,
    aiMode: provider.provider,
    logId: log.id,
  };
}

export async function runAssistantAgent({ message = '', user = null }) {
  const provider = getAIProviderInfo();
  const q = message.trim().toLowerCase();

  const [availableCount, verifiedNgos, recentListings, userRequests] = await Promise.all([
    prisma.donationListing.count({
      where: { status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] } },
    }),
    prisma.nGO.findMany({
      where: { verificationStatus: 'VERIFIED' },
      select: { id: true, name: true, city: true, acceptedCategories: true, isDemo: true },
      take: 10,
    }),
    prisma.donationListing.findMany({
      where: { status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] } },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: { id: true, title: true, categorySlug: true, locationCity: true, quantityAvailable: true, unit: true },
    }),
    user
      ? prisma.donationRequest.findMany({
          where: { OR: [{ requesterId: user.id }, { listing: { donorId: user.id } }] },
          orderBy: { updatedAt: 'desc' },
          take: 5,
          include: { listing: { select: { title: true } } },
        })
      : Promise.resolve([]),
  ]);

  let reply = '';
  let needsHumanSupport = false;
  const quickLinks = [];

  if (/human|support|complaint|dispute|bug|fraud|scam|speak to someone|agent/.test(q)) {
    needsHumanSupport = true;
    reply =
      'I am the NEEDNEST AI Assistant, not a human support agent. For disputes, urgent safety issues, or account reviews, please submit a ticket on the Help & Support page so a human administrator can review it.';
    quickLinks.push({ label: 'Open Help & Support', to: '/support' });
  } else if (/status|my request|pickup|track/.test(q)) {
    if (!user) {
      reply =
        'Please sign in first so I can check your actual request and pickup statuses from your account.';
      quickLinks.push({ label: 'Sign In', to: '/auth' });
    } else if (userRequests.length === 0) {
      reply =
        'You do not have any donation requests in the database yet. Browse Explore Donations to submit a request, or visit Add Donation to share an item.';
      quickLinks.push({ label: 'Explore Donations', to: '/explore' });
    } else {
      const lines = userRequests.map(
        (r) => `• "${r.listing.title}" — ${r.status.replace('_', ' ')} (${r.quantityRequested} requested)`
      );
      reply = `Here are your latest requests from platform records:\n${lines.join('\n')}\nNote: A pickup is only marked Scheduled after both donor and requester confirm the time window.`;
      quickLinks.push({ label: 'Manage Requests & Pickups', to: '/requests' });
    }
  } else if (/ngo|organi[sz]ation|near|verify|register/.test(q)) {
    const cityMatches = verifiedNgos.filter((n) => q.includes(n.city.toLowerCase()));
    const listToShow = cityMatches.length ? cityMatches : verifiedNgos;
    const ngoSummary = listToShow.length
      ? listToShow
          .map(
            (n) =>
              `• ${n.name} (${n.city}) — Accepts: ${safeJsonParse(n.acceptedCategories, []).join(', ')}`
          )
          .join('\n')
      : 'There are currently no verified NGOs matching that filter.';

    reply = `Currently verified NGOs on NEEDNEST (${listToShow.length} shown):\n${ngoSummary}\n\nTo register a new NGO, sign up under the NGO / Organisation role and submit your registration number and verification document reference. Organisations stay Pending until an administrator verifies them.`;
    quickLinks.push({ label: 'NGO Directory', to: '/ngos' });
    quickLinks.push({ label: 'Register an NGO', to: '/auth?mode=register&role=NGO' });
  } else if (/food|expir|grocery|safe|eat/.test(q)) {
    reply =
      'On NEEDNEST, you can donate packaged dry staples, sealed groceries, and fresh produce that have not expired. You must provide an expiry/best-before date, storage instructions, and confirm the food-safety declaration. Expired food is automatically blocked, and short-expiry or unsealed items are flagged for human review. Automated checks never certify food as safe.';
    quickLinks.push({ label: 'Food Marketplace', to: '/marketplace/food' });
    quickLinks.push({ label: 'Donate Food', to: '/donate?category=food' });
  } else if (/how.*donate|give|add|list/.test(q)) {
    reply =
      'To donate an item: 1) Sign in as a Donor or NGO, 2) Open Add Donation, 3) Choose a category (Food, Clothing, Books, Furniture, or Essentials), 4) Optionally use our AI Classification & Quality helpers (you confirm every detail), and 5) Publish your listing so nearby people or verified NGOs can request a pickup.';
    quickLinks.push({ label: 'Donate an Item', to: '/donate' });
  } else if (/how.*request|pickup|work|available|browse/.test(q)) {
    const preview = recentListings
      .slice(0, 3)
      .map((l) => `• ${l.title} (${l.quantityAvailable} ${l.unit} in ${l.locationCity})`)
      .join('\n');
    reply = `There are currently ${availableCount} active donation listing(s) on NEEDNEST. Recent listings:\n${preview || 'None yet'}\n\nTo request an item: open a listing, submit your request quantity, wait for donor acceptance, coordinate a pickup date/window, and confirm handover completion.`;
    quickLinks.push({ label: 'Explore Donations', to: '/explore' });
  } else if (provider.configured) {
    const llm = await callStructuredLLM({
      systemPrompt:
        'You are the NEEDNEST Assistant Agent. Answer strictly using the provided platform snapshot. Never invent NGOs, listings, or pickup bookings. If human review is needed, clearly say so. Output JSON: { reply: string, needsHumanSupport: boolean }.',
      userPrompt: `User question: ${message}\nActive listings count: ${availableCount}\nVerified NGOs: ${JSON.stringify(
        verifiedNgos
      )}\nSample active listings: ${JSON.stringify(recentListings)}\nUser requests: ${JSON.stringify(
        userRequests
      )}`,
    });
    reply =
      llm?.reply ||
      `NEEDNEST currently has ${availableCount} active donation listing(s) and ${verifiedNgos.length} verified NGO(s). Ask me how to donate, request items, check food rules, browse verified NGOs, or check your request statuses.`;
    needsHumanSupport = Boolean(llm?.needsHumanSupport);
  } else {
    reply = `NEEDNEST currently has ${availableCount} active donation listing(s) and ${verifiedNgos.length} verified NGO(s). You can ask me:\n• "How do I donate?"\n• "What food can I donate?"\n• "Which verified NGOs are available?"\n• "How does pickup work?"\n• "What is the status of my request?"`;
    quickLinks.push({ label: 'Explore Donations', to: '/explore' });
    quickLinks.push({ label: 'Verified NGOs', to: '/ngos' });
  }

  const log = await logAIExecution({
    agentName: 'NEEDNESTAssistantAgent',
    tier: 'GREEN',
    actionType: 'ASSISTANT_QUERY',
    userId: user?.id || null,
    inputSummary: message.slice(0, 200),
    output: { reply, needsHumanSupport, quickLinks },
    reasoningSummary: 'Answered using live database records without fabricating listings or NGOs.',
    confidence: 0.92,
  });

  return {
    reply,
    needsHumanSupport,
    quickLinks,
    disclaimer: 'AI Assistant response generated from live platform records. Contact Help & Support for a human agent.',
    aiMode: provider.provider,
    logId: log.id,
  };
}

export async function runAdminMonitoringAgent({ adminUserId }) {
  const provider = getAIProviderInfo();
  const [listings, pendingNgos, openReports, existingPendingApprovals] = await Promise.all([
    prisma.donationListing.findMany({
      where: { status: { not: 'REMOVED' } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.nGO.findMany({ where: { verificationStatus: 'PENDING' } }),
    prisma.report.findMany({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
    prisma.aIApproval.findMany({ where: { status: 'PENDING' } }),
  ]);

  // Detect duplicate titles across active listings
  const titleCounts = new Map();
  for (const l of listings) {
    const key = `${l.donorId}::${l.title.trim().toLowerCase()}`;
    titleCounts.set(key, [...(titleCounts.get(key) || []), l]);
  }

  const duplicateGroups = [...titleCounts.values()].filter((arr) => arr.length > 1);
  const existingTargetIds = new Set(existingPendingApprovals.map((a) => a.targetId));

  let createdApprovals = 0;

  for (const group of duplicateGroups) {
    const target = group[0];
    if (!existingTargetIds.has(target.id)) {
      const log = await logAIExecution({
        agentName: 'AdminMonitoringAgent',
        tier: 'RED',
        actionType: 'DUPLICATE_PATTERN_DETECTED',
        userId: adminUserId,
        listingId: target.id,
        inputSummary: `Duplicate title "${target.title}" appears ${group.length} times`,
        output: { duplicateListingIds: group.map((g) => g.id) },
        reasoningSummary: 'Multiple active listings with identical title from the same account; escalated for human review.',
        confidence: 0.86,
        status: 'AWAITING_APPROVAL',
      });
      await prisma.aIApproval.create({
        data: {
          logId: log.id,
          targetType: 'DUPLICATE_SPAM',
          targetId: target.id,
          riskTier: 'RED',
          summary: `Potential duplicate listing pattern: "${target.title}" (${group.length} copies).`,
          status: 'PENDING',
        },
      });
      createdApprovals += 1;
      existingTargetIds.add(target.id);
    }
  }

  const summary = {
    scannedListings: listings.length,
    pendingNgosCount: pendingNgos.length,
    openReportsCount: openReports.length,
    duplicateGroupsDetected: duplicateGroups.length,
    highRiskFoodCount: listings.filter((l) => l.highRiskFood).length,
    newApprovalsQueued: createdApprovals,
    recommendation:
      'All flagged food items, duplicate patterns, and NGO verifications remain queued for human administrator decision.',
  };

  const log = await logAIExecution({
    agentName: 'AdminMonitoringAgent',
    tier: 'RED',
    actionType: 'PLATFORM_SAFETY_SCAN',
    userId: adminUserId,
    inputSummary: `Scanned ${listings.length} listings, ${pendingNgos.length} pending NGOs, ${openReports.length} open reports`,
    output: summary,
    reasoningSummary: summary.recommendation,
    confidence: 0.91,
  });

  return {
    summary,
    tier: 'RED',
    neverAutoActioned: true,
    aiMode: provider.provider,
    logId: log.id,
  };
}
