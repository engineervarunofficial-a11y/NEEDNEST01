import express from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { serializeNGO, serializeListing, safeJsonParse } from '../utils/serialize.js';
import { createNotification } from '../utils/notify.js';

const router = express.Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/dashboard', async (_req, res) => {
  try {
    const [
      totalUsers,
      totalDonations,
      availableDonations,
      completedDonations,
      flaggedDonations,
      pendingRequests,
      verifiedNgos,
      pendingNgos,
      openReports,
      pendingAiApprovals,
      categoryCounts,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.donationListing.count({ where: { status: { not: 'REMOVED' } } }),
      prisma.donationListing.count({
        where: { status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] } },
      }),
      prisma.donationListing.count({ where: { status: 'COMPLETED' } }),
      prisma.donationListing.count({ where: { status: 'FLAGGED' } }),
      prisma.donationRequest.count({
        where: { status: { in: ['PENDING', 'ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'] } },
      }),
      prisma.nGO.count({ where: { verificationStatus: 'VERIFIED' } }),
      prisma.nGO.count({ where: { verificationStatus: 'PENDING' } }),
      prisma.report.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      prisma.aIApproval.count({ where: { status: 'PENDING' } }),
      prisma.donationListing.groupBy({
        by: ['categorySlug'],
        where: { status: { not: 'REMOVED' } },
        _count: { id: true },
      }),
      prisma.adminAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { admin: { select: { id: true, name: true, email: true } } },
      }),
    ]);

    const requestStatusCounts = await prisma.donationRequest.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    return res.json({
      stats: {
        totalUsers,
        totalDonations,
        availableDonations,
        completedDonations,
        flaggedDonations,
        pendingRequests,
        verifiedNgos,
        pendingNgos,
        openReports,
        pendingAiApprovals,
      },
      charts: {
        byCategory: categoryCounts.map((c) => ({ category: c.categorySlug, count: c._count.id })),
        byRequestStatus: requestStatusCounts.map((r) => ({ status: r.status, count: r._count.id })),
      },
      recentAuditLogs: recentAuditLogs.map((log) => ({
        ...log,
        details: safeJsonParse(log.detailsJson, {}),
      })),
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    return res.status(500).json({ error: 'Unable to load admin dashboard.' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const where = q
      ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] }
      : {};

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        profile: { select: { city: true } },
        ngo: { select: { id: true, name: true, verificationStatus: true } },
        _count: { select: { listings: true, requests: true } },
      },
    });

    return res.json({ users });
  } catch (err) {
    console.error('Admin users error:', err);
    return res.status(500).json({ error: 'Unable to load users.' });
  }
});

router.patch('/users/:id/status', async (req, res) => {
  try {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'Administrators cannot deactivate their own account.' });
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });

    await prisma.adminAuditLog.create({
      data: {
        adminId: req.user.id,
        action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
        targetType: 'USER',
        targetId: updated.id,
        detailsJson: JSON.stringify({ email: updated.email, isActive }),
      },
    });

    return res.json({ user: updated });
  } catch (err) {
    console.error('Toggle user status error:', err);
    return res.status(400).json({ error: 'Unable to update user status.' });
  }
});

router.get('/ngos/pending', async (_req, res) => {
  try {
    const ngos = await prisma.nGO.findMany({
      orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }],
      include: {
        verifications: { orderBy: { createdAt: 'desc' } },
        user: { select: { id: true, name: true, email: true } },
      },
    });
    return res.json({
      ngos: ngos.map((n) => serializeNGO(n)),
      pending: ngos.filter((n) => n.verificationStatus === 'PENDING').map((n) => serializeNGO(n)),
    });
  } catch (err) {
    console.error('Pending NGOs error:', err);
    return res.status(500).json({ error: 'Unable to load NGO applications.' });
  }
});

const verifyNgoSchema = z.object({
  decision: z.enum(['VERIFIED', 'REJECTED']),
  notes: z.string().trim().max(500).optional(),
});

router.patch('/ngos/:id/verify', async (req, res) => {
  try {
    const parsed = verifyNgoSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid decision.' });
    }

    const ngo = await prisma.nGO.findUnique({ where: { id: req.params.id } });
    if (!ngo) {
      return res.status(404).json({ error: 'NGO not found.' });
    }

    const { decision, notes } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const nextNgo = await tx.nGO.update({
        where: { id: ngo.id },
        data: { verificationStatus: decision },
      });

      await tx.nGOVerification.updateMany({
        where: { ngoId: ngo.id, status: 'PENDING' },
        data: {
          status: decision,
          reviewedById: req.user.id,
          reviewedAt: new Date(),
          ...(notes ? { notes } : {}),
        },
      });

      // Also resolve any pending AIApproval linked to this NGO
      const pendingApprovals = await tx.aIApproval.findMany({
        where: { targetType: 'NGO_VERIFICATION', targetId: ngo.id, status: 'PENDING' },
      });
      for (const ap of pendingApprovals) {
        await tx.aIApproval.update({
          where: { id: ap.id },
          data: {
            status: decision === 'VERIFIED' ? 'APPROVED' : 'REJECTED',
            reviewerId: req.user.id,
            reviewerNotes: notes || `Admin ${decision.toLowerCase()} NGO.`,
            decidedAt: new Date(),
          },
        });
        await tx.aIExecutionLog.update({
          where: { id: ap.logId },
          data: { status: decision === 'VERIFIED' ? 'APPROVED' : 'REJECTED' },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: req.user.id,
          action: decision === 'VERIFIED' ? 'VERIFY_NGO' : 'REJECT_NGO',
          targetType: 'NGO',
          targetId: ngo.id,
          detailsJson: JSON.stringify({ ngoName: ngo.name, decision, notes }),
        },
      });

      return nextNgo;
    });

    await createNotification({
      userId: ngo.userId,
      type: 'VERIFICATION',
      title: decision === 'VERIFIED' ? 'NGO Verification Approved' : 'NGO Verification Update',
      message:
        decision === 'VERIFIED'
          ? `${ngo.name} is now verified and displays the Verified badge in the NGO Directory.`
          : `${ngo.name} verification was declined. ${notes || 'Please review your documents and contact support.'}`,
      link: '/ngo/dashboard',
    });

    return res.json({ ngo: serializeNGO(updated) });
  } catch (err) {
    console.error('Verify NGO error:', err);
    return res.status(500).json({ error: 'Unable to update NGO verification.' });
  }
});

router.get('/listings', async (_req, res) => {
  try {
    const listings = await prisma.donationListing.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        images: true,
        donor: { include: { profile: true } },
        _count: { select: { requests: true } },
      },
    });
    return res.json({
      listings: listings.map((l) => serializeListing(l, { role: 'ADMIN' })),
    });
  } catch (err) {
    console.error('Admin listings error:', err);
    return res.status(500).json({ error: 'Unable to load listings.' });
  }
});

const moderateListingSchema = z.object({
  status: z.enum(['AVAILABLE', 'FLAGGED', 'REMOVED']),
  reason: z.string().trim().max(400).optional(),
});

router.patch('/listings/:id/moderate', async (req, res) => {
  try {
    const parsed = moderateListingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid moderation status.' });
    }

    const listing = await prisma.donationListing.findUnique({ where: { id: req.params.id } });
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    const { status, reason } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.donationListing.update({
        where: { id: listing.id },
        data: {
          status,
          ...(status === 'AVAILABLE' ? { highRiskFood: false } : {}),
          ...(status === 'REMOVED' ? { quantityAvailable: 0 } : {}),
        },
        include: { category: true, images: true, donor: { include: { profile: true } } },
      });

      const pendingApprovals = await tx.aIApproval.findMany({
        where: {
          targetId: listing.id,
          targetType: { in: ['HIGH_RISK_FOOD', 'FLAGGED_LISTING', 'DUPLICATE_SPAM'] },
          status: 'PENDING',
        },
      });
      for (const ap of pendingApprovals) {
        await tx.aIApproval.update({
          where: { id: ap.id },
          data: {
            status: status === 'AVAILABLE' ? 'APPROVED' : 'REJECTED',
            reviewerId: req.user.id,
            reviewerNotes: reason || `Listing moderated to ${status}.`,
            decidedAt: new Date(),
          },
        });
        await tx.aIExecutionLog.update({
          where: { id: ap.logId },
          data: { status: status === 'AVAILABLE' ? 'APPROVED' : 'REJECTED' },
        });
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: req.user.id,
          action: `MODERATE_LISTING_${status}`,
          targetType: 'LISTING',
          targetId: listing.id,
          detailsJson: JSON.stringify({ title: listing.title, status, reason }),
        },
      });

      return next;
    });

    await createNotification({
      userId: listing.donorId,
      type: 'SYSTEM',
      title: `Listing status updated: ${status}`,
      message: reason || `Your listing "${listing.title}" status was updated by an administrator to ${status}.`,
      link: `/donations/${listing.id}`,
    });

    return res.json({ listing: serializeListing(updated, req.user) });
  } catch (err) {
    console.error('Moderate listing error:', err);
    return res.status(500).json({ error: 'Unable to moderate listing.' });
  }
});

router.get('/requests', async (_req, res) => {
  try {
    const requests = await prisma.donationRequest.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 100,
      include: {
        listing: { select: { id: true, title: true, categorySlug: true, locationCity: true } },
        requester: { select: { id: true, name: true, email: true, role: true } },
        ngo: { select: { id: true, name: true, verificationStatus: true } },
        pickup: true,
      },
    });
    return res.json({ requests });
  } catch (err) {
    console.error('Admin requests error:', err);
    return res.status(500).json({ error: 'Unable to load requests.' });
  }
});

router.get('/reports', async (_req, res) => {
  try {
    const [reports, supportMessages] = await Promise.all([
      prisma.report.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: { select: { id: true, name: true, email: true } },
          listing: { select: { id: true, title: true, status: true } },
          reviewedBy: { select: { id: true, name: true } },
        },
      }),
      prisma.supportMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);
    return res.json({ reports, supportMessages });
  } catch (err) {
    console.error('Admin reports error:', err);
    return res.status(500).json({ error: 'Unable to load reports.' });
  }
});

router.patch('/reports/:id', async (req, res) => {
  try {
    const { status, resolutionNotes } = z
      .object({
        status: z.enum(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED']),
        resolutionNotes: z.string().trim().max(500).optional(),
      })
      .parse(req.body);

    const updated = await prisma.report.update({
      where: { id: req.params.id },
      data: {
        status,
        resolutionNotes: resolutionNotes || null,
        reviewedById: req.user.id,
      },
    });

    await prisma.adminAuditLog.create({
      data: {
        adminId: req.user.id,
        action: `REPORT_${status}`,
        targetType: 'REPORT',
        targetId: updated.id,
        detailsJson: JSON.stringify({ status, resolutionNotes }),
      },
    });

    return res.json({ report: updated });
  } catch (err) {
    console.error('Resolve report error:', err);
    return res.status(400).json({ error: 'Unable to update report.' });
  }
});

router.get('/audit-logs', async (_req, res) => {
  try {
    const logs = await prisma.adminAuditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { admin: { select: { id: true, name: true, email: true } } },
    });
    return res.json({
      logs: logs.map((l) => ({ ...l, details: safeJsonParse(l.detailsJson, {}) })),
    });
  } catch (err) {
    console.error('Audit logs error:', err);
    return res.status(500).json({ error: 'Unable to load audit logs.' });
  }
});

export default router;
