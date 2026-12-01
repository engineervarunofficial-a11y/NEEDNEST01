import express from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { serializeNGO } from '../utils/serialize.js';
import { createNotification, notifyAdmins } from '../utils/notify.js';

const router = express.Router();

async function getNgoImpactStats(ngoId) {
  const [totalRequests, activeCollections, completedCollections, completedAggregate] =
    await Promise.all([
      prisma.donationRequest.count({ where: { ngoId } }),
      prisma.donationRequest.count({
        where: { ngoId, status: { in: ['ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'] } },
      }),
      prisma.donationRequest.count({ where: { ngoId, status: 'COMPLETED' } }),
      prisma.donationRequest.aggregate({
        where: { ngoId, status: 'COMPLETED' },
        _sum: { quantityRequested: true },
      }),
    ]);

  return {
    totalRequests,
    activeCollections,
    completedCollections,
    itemsCollected: completedAggregate._sum.quantityRequested || 0,
  };
}

router.get('/', optionalAuth, async (req, res) => {
  try {
    const { q = '', city = '', category = '', verifiedOnly = '' } = req.query;

    const where = {};
    if (verifiedOnly === 'true') {
      where.verificationStatus = 'VERIFIED';
    } else if (req.user?.role !== 'ADMIN') {
      // Directory shows verified NGOs publicly, plus pending NGOs only if user asks or is owner
      if (req.query.includePending !== 'true') {
        where.verificationStatus = 'VERIFIED';
      }
    }

    if (city && String(city).trim()) {
      const c = String(city).trim();
      where.OR = [{ city: { contains: c } }, { areasServed: { contains: c } }];
    }

    if (category && String(category).trim()) {
      where.acceptedCategories = { contains: String(category).trim() };
    }

    if (q && String(q).trim()) {
      const term = String(q).trim();
      where.AND = [
        ...(where.AND || []),
        {
          OR: [
            { name: { contains: term } },
            { description: { contains: term } },
            { city: { contains: term } },
            { areasServed: { contains: term } },
          ],
        },
      ];
    }

    const ngos = await prisma.nGO.findMany({
      where,
      orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }],
    });

    const enriched = await Promise.all(
      ngos.map(async (ngo) => serializeNGO(ngo, await getNgoImpactStats(ngo.id)))
    );

    return res.json({ ngos: enriched });
  } catch (err) {
    console.error('List NGOs error:', err);
    return res.status(500).json({ error: 'Unable to load NGO directory.' });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const ngo = await prisma.nGO.findUnique({
      where: { id: req.params.id },
      include: {
        verifications: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!ngo) {
      return res.status(404).json({ error: 'NGO profile not found.' });
    }

    const isOwnerOrAdmin =
      req.user && (req.user.id === ngo.userId || req.user.role === 'ADMIN');

    const stats = await getNgoImpactStats(ngo.id);
    const serialized = serializeNGO(
      {
        ...ngo,
        verifications: isOwnerOrAdmin ? ngo.verifications : undefined,
      },
      stats
    );

    return res.json({ ngo: serialized });
  } catch (err) {
    console.error('Get NGO error:', err);
    return res.status(500).json({ error: 'Unable to fetch NGO profile.' });
  }
});

const ngoRegisterSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(2000),
  registrationNumber: z.string().trim().min(3).max(100),
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(100),
  areasServed: z.array(z.string().trim().min(1)).min(1),
  email: z.string().trim().email(),
  phone: z.string().trim().min(5).max(40),
  website: z.string().trim().max(250).optional().or(z.literal('')),
  acceptedCategories: z.array(z.string().trim().min(1)).min(1),
  operatingHours: z.string().trim().max(160).optional(),
  collectionInfo: z.string().trim().max(500).optional(),
  documentType: z.string().trim().min(2).max(120),
  documentRef: z.string().trim().min(2).max(160),
});

router.post('/register', authenticate, async (req, res) => {
  try {
    const parsed = ngoRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid NGO details.' });
    }

    const existing = await prisma.nGO.findUnique({ where: { userId: req.user.id } });
    if (existing) {
      return res.status(409).json({ error: 'Your account is already linked to an NGO profile.' });
    }

    const data = parsed.data;
    const ngo = await prisma.$transaction(async (tx) => {
      if (req.user.role === 'DONOR') {
        await tx.user.update({ where: { id: req.user.id }, data: { role: 'NGO' } });
      }

      const created = await tx.nGO.create({
        data: {
          userId: req.user.id,
          name: data.name,
          description: data.description,
          registrationNumber: data.registrationNumber,
          address: data.address,
          city: data.city,
          areasServed: JSON.stringify(data.areasServed),
          email: data.email,
          phone: data.phone,
          website: data.website || null,
          acceptedCategories: JSON.stringify(data.acceptedCategories),
          operatingHours: data.operatingHours || null,
          collectionInfo: data.collectionInfo || null,
          verificationStatus: 'PENDING',
          isDemo: false,
          verifications: {
            create: {
              documentType: data.documentType,
              documentRef: data.documentRef,
              status: 'PENDING',
            },
          },
        },
      });

      const log = await tx.aIExecutionLog.create({
        data: {
          agentName: 'AdminMonitoringAgent',
          tier: 'RED',
          actionType: 'NGO_APPLICATION_PRECHECK',
          userId: req.user.id,
          ngoId: created.id,
          inputSummary: `NGO registration: ${created.name}`,
          outputJson: JSON.stringify({
            note: 'Awaiting human administrator verification of submitted registration document.',
          }),
          reasoningSummary: 'Verification requires administrator approval before Verified badge is issued.',
          confidence: 0.9,
          status: 'AWAITING_APPROVAL',
        },
      });

      await tx.aIApproval.create({
        data: {
          logId: log.id,
          targetType: 'NGO_VERIFICATION',
          targetId: created.id,
          riskTier: 'RED',
          summary: `Verify NGO application: ${created.name} (${created.registrationNumber})`,
          status: 'PENDING',
        },
      });

      return created;
    });

    await notifyAdmins({
      type: 'VERIFICATION',
      title: 'NGO verification application received',
      message: `${ngo.name} submitted verification documents for admin review.`,
      link: '/admin',
    });

    return res.status(201).json({
      ngo: serializeNGO(ngo),
      message: 'Organisation submitted. It will remain Pending until an administrator verifies it.',
    });
  } catch (err) {
    console.error('NGO register error:', err);
    return res.status(500).json({ error: 'Unable to register NGO profile.' });
  }
});

const ngoUpdateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  address: z.string().trim().min(5).max(300).optional(),
  city: z.string().trim().min(2).max(100).optional(),
  areasServed: z.array(z.string().trim().min(1)).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(5).max(40).optional(),
  website: z.string().trim().max(250).optional().nullable(),
  acceptedCategories: z.array(z.string().trim().min(1)).optional(),
  operatingHours: z.string().trim().max(160).optional().nullable(),
  collectionInfo: z.string().trim().max(500).optional().nullable(),
});

router.patch('/:id', authenticate, async (req, res) => {
  try {
    const ngo = await prisma.nGO.findUnique({ where: { id: req.params.id } });
    if (!ngo) {
      return res.status(404).json({ error: 'NGO profile not found.' });
    }
    if (ngo.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'You can only manage your own organisation profile.' });
    }

    const parsed = ngoUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid NGO update.' });
    }
    const data = parsed.data;

    // Note: verificationStatus is intentionally NOT updatable here; only via /api/admin/ngos/:id/verify
    const updated = await prisma.nGO.update({
      where: { id: ngo.id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.city !== undefined ? { city: data.city } : {}),
        ...(data.areasServed !== undefined
          ? { areasServed: JSON.stringify(data.areasServed) }
          : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.website !== undefined ? { website: data.website } : {}),
        ...(data.acceptedCategories !== undefined
          ? { acceptedCategories: JSON.stringify(data.acceptedCategories) }
          : {}),
        ...(data.operatingHours !== undefined ? { operatingHours: data.operatingHours } : {}),
        ...(data.collectionInfo !== undefined ? { collectionInfo: data.collectionInfo } : {}),
      },
    });

    return res.json({ ngo: serializeNGO(updated, await getNgoImpactStats(updated.id)) });
  } catch (err) {
    console.error('Update NGO error:', err);
    return res.status(500).json({ error: 'Unable to update NGO profile.' });
  }
});

const contactSchema = z.object({
  senderName: z.string().trim().min(2).max(120),
  senderEmail: z.string().trim().email(),
  message: z.string().trim().min(5).max(1200),
});

router.post('/:id/contact', optionalAuth, async (req, res) => {
  try {
    const ngo = await prisma.nGO.findUnique({ where: { id: req.params.id } });
    if (!ngo) {
      return res.status(404).json({ error: 'NGO not found.' });
    }
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message.' });
    }

    await createNotification({
      userId: ngo.userId,
      type: 'SYSTEM',
      title: `Inquiry from ${parsed.data.senderName}`,
      message: `${parsed.data.message} (Reply to: ${parsed.data.senderEmail})`,
      link: '/ngo/dashboard',
    });

    return res.status(201).json({ message: `Inquiry delivered to ${ngo.name}.` });
  } catch (err) {
    console.error('Contact NGO error:', err);
    return res.status(500).json({ error: 'Unable to deliver inquiry.' });
  }
});

export default router;
