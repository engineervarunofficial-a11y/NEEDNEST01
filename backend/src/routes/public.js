import express from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { optionalAuth } from '../middleware/auth.js';
import { serializeListing, serializeNGO } from '../utils/serialize.js';
import { notifyAdmins } from '../utils/notify.js';

const router = express.Router();

router.get('/public/overview', optionalAuth, async (req, res) => {
  try {
    const [
      totalListings,
      availableListings,
      completedHandovers,
      verifiedNgosCount,
      totalUsers,
      featuredListings,
      verifiedNgos,
      categories,
      listingCities,
      ngoCities,
      recentCompleted,
    ] = await Promise.all([
      prisma.donationListing.count({ where: { status: { not: 'REMOVED' } } }),
      prisma.donationListing.count({
        where: { status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] } },
      }),
      prisma.donationRequest.count({ where: { status: 'COMPLETED' } }),
      prisma.nGO.count({ where: { verificationStatus: 'VERIFIED' } }),
      prisma.user.count(),
      prisma.donationListing.findMany({
        where: { status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] } },
        orderBy: { createdAt: 'desc' },
        take: 4,
        include: {
          category: true,
          images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
          donor: { include: { profile: true } },
        },
      }),
      prisma.nGO.findMany({
        where: { verificationStatus: 'VERIFIED' },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
      prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.donationListing.findMany({
        where: { status: { not: 'REMOVED' } },
        select: { locationCity: true },
        distinct: ['locationCity'],
      }),
      prisma.nGO.findMany({
        where: { verificationStatus: 'VERIFIED' },
        select: { city: true },
        distinct: ['city'],
      }),
      prisma.donationRequest.findMany({
        where: { status: 'COMPLETED' },
        orderBy: { updatedAt: 'desc' },
        take: 4,
        include: {
          listing: { select: { id: true, title: true, categorySlug: true, locationCity: true, isDemo: true } },
          ngo: { select: { name: true, verificationStatus: true } },
        },
      }),
    ]);

    const uniqueCities = new Set([
      ...listingCities.map((l) => l.locationCity?.trim()).filter(Boolean),
      ...ngoCities.map((n) => n.city?.trim()).filter(Boolean),
    ]);

    return res.json({
      stats: {
        totalListings,
        availableListings,
        completedHandovers,
        verifiedNgosCount,
        totalUsers,
        communitiesHelped: uniqueCities.size,
      },
      featuredListings: featuredListings.map((l) => serializeListing(l, req.user)),
      verifiedNgos: verifiedNgos.map((n) => serializeNGO(n)),
      categories,
      recentCompleted: recentCompleted.map((r) => ({
        id: r.id,
        title: r.listing?.title,
        categorySlug: r.listing?.categorySlug,
        city: r.listing?.locationCity,
        isDemo: Boolean(r.listing?.isDemo),
        ngoName: r.ngo?.name || 'Community Recipient',
        quantity: r.quantityRequested,
        updatedAt: r.updatedAt,
      })),
    });
  } catch (err) {
    console.error('Public overview error:', err);
    return res.status(500).json({ error: 'Unable to load platform overview.' });
  }
});

const supportSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required'),
  subject: z.string().trim().min(3, 'Subject is required').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
});

router.post('/support/contact', optionalAuth, async (req, res) => {
  try {
    const parsed = supportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid support form.' });
    }

    const ticket = await prisma.supportMessage.create({
      data: {
        userId: req.user?.id || null,
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
    });

    await notifyAdmins({
      type: 'SYSTEM',
      title: `Support request: ${parsed.data.subject}`,
      message: `${parsed.data.name} (${parsed.data.email}) submitted a support message.`,
      link: '/admin',
    });

    return res.status(201).json({
      ticket,
      message: 'Your message has been logged for human support review. No automated reply is pretending to be a human.',
    });
  } catch (err) {
    console.error('Support contact error:', err);
    return res.status(500).json({ error: 'Unable to submit support message.' });
  }
});

export default router;
