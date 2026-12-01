import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { serializeListing, serializeNGO, safeJsonParse } from '../utils/serialize.js';
import { computeSmartMatches } from '../services/ai/agents.js';

const router = express.Router();

router.get('/user', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    const [
      myListings,
      incomingRequests,
      outgoingRequests,
      savedRows,
      notifications,
    ] = await Promise.all([
      prisma.donationListing.findMany({
        where: { donorId: userId, status: { not: 'REMOVED' } },
        orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
          donor: { include: { profile: true } },
          _count: { select: { requests: true } },
        },
      }),
      prisma.donationRequest.findMany({
        where: { listing: { donorId: userId } },
        orderBy: { updatedAt: 'desc' },
        include: {
          listing: { include: { images: true, category: true } },
          requester: { select: { id: true, name: true, role: true } },
          ngo: { select: { id: true, name: true, verificationStatus: true } },
          pickup: true,
        },
      }),
      prisma.donationRequest.findMany({
        where: { requesterId: userId },
        orderBy: { updatedAt: 'desc' },
        include: {
          listing: { include: { images: true, category: true, donor: { select: { id: true, name: true } } } },
          pickup: true,
        },
      }),
      prisma.savedListing.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          listing: {
            include: {
              category: true,
              images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
              donor: { include: { profile: true } },
            },
          },
        },
      }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
    ]);

    const savedSet = new Set(savedRows.map((s) => s.listingId));
    const completedDonations = myListings.filter((l) => l.status === 'COMPLETED');
    const completedHandovers = incomingRequests.filter((r) => r.status === 'COMPLETED');
    const totalItemsShared = completedHandovers.reduce((sum, r) => sum + r.quantityRequested, 0);

    return res.json({
      stats: {
        totalListings: myListings.length,
        activeListings: myListings.filter((l) => ['AVAILABLE', 'PARTIALLY_CLAIMED'].includes(l.status)).length,
        incomingPending: incomingRequests.filter((r) => r.status === 'PENDING').length,
        outgoingActive: outgoingRequests.filter((r) =>
          ['PENDING', 'ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'].includes(r.status)
        ).length,
        completedCount: completedDonations.length + completedHandovers.length,
        savedCount: savedRows.length,
        totalItemsShared,
      },
      myListings: myListings.map((l) => serializeListing(l, req.user, savedSet)),
      incomingRequests,
      outgoingRequests,
      savedListings: savedRows
        .filter((s) => s.listing && s.listing.status !== 'REMOVED')
        .map((s) => serializeListing(s.listing, req.user, savedSet)),
      notifications,
    });
  } catch (err) {
    console.error('User dashboard error:', err);
    return res.status(500).json({ error: 'Unable to load user dashboard.' });
  }
});

router.get('/ngo', authenticate, requireRole('NGO', 'ADMIN'), async (req, res) => {
  try {
    const ngo = await prisma.nGO.findUnique({
      where: { userId: req.user.id },
      include: { verifications: { orderBy: { createdAt: 'desc' } } },
    });

    if (!ngo) {
      return res.status(404).json({ error: 'No NGO profile is linked to this account.' });
    }

    const [ngoRequests, availableListings] = await Promise.all([
      prisma.donationRequest.findMany({
        where: { OR: [{ ngoId: ngo.id }, { requesterId: req.user.id }] },
        orderBy: { updatedAt: 'desc' },
        include: {
          listing: {
            include: {
              category: true,
              images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
              donor: { select: { id: true, name: true, role: true } },
            },
          },
          pickup: true,
        },
      }),
      prisma.donationListing.findMany({
        where: {
          status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] },
          donorId: { not: req.user.id },
        },
        orderBy: { createdAt: 'desc' },
        take: 30,
        include: {
          category: true,
          images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
          donor: { include: { profile: true } },
        },
      }),
    ]);

    const acceptedCategories = safeJsonParse(ngo.acceptedCategories, []);
    const areasServed = safeJsonParse(ngo.areasServed, []);
    const matches = computeSmartMatches({
      listings: availableListings,
      preferredCategories: acceptedCategories,
      city: ngo.city,
      areasServed,
    });

    const completedCollections = ngoRequests.filter((r) => r.status === 'COMPLETED');
    const itemsCollected = completedCollections.reduce((sum, r) => sum + r.quantityRequested, 0);

    return res.json({
      ngo: serializeNGO(ngo, {
        totalRequests: ngoRequests.length,
        activeCollections: ngoRequests.filter((r) =>
          ['ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'].includes(r.status)
        ).length,
        completedCollections: completedCollections.length,
        itemsCollected,
      }),
      matchingDonations: matches.slice(0, 8).map((m) => ({
        ...m,
        listing: serializeListing(m.listing, req.user),
      })),
      requests: ngoRequests,
    });
  } catch (err) {
    console.error('NGO dashboard error:', err);
    return res.status(500).json({ error: 'Unable to load NGO dashboard.' });
  }
});

export default router;
