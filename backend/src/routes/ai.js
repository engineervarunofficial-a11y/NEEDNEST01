import express from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import { serializeListing, safeJsonParse } from '../utils/serialize.js';
import { getAIProviderInfo } from '../services/ai/llmClient.js';
import {
  AGENT_ROSTER,
  runClassificationAgent,
  runSmartMatchingAgent,
  runFoodSafetyAgent,
  runNgoRecommendationAgent,
  runListingQualityAgent,
  runAssistantAgent,
  runAdminMonitoringAgent,
} from '../services/ai/agents.js';
import { createNotification } from '../utils/notify.js';

const router = express.Router();

router.get('/status', optionalAuth, async (_req, res) => {
  try {
    const provider = getAIProviderInfo();
    const [totalLogs, pendingApprovals, approvedCount, rejectedCount, logsByAgent] =
      await Promise.all([
        prisma.aIExecutionLog.count(),
        prisma.aIApproval.count({ where: { status: 'PENDING' } }),
        prisma.aIApproval.count({ where: { status: 'APPROVED' } }),
        prisma.aIApproval.count({ where: { status: 'REJECTED' } }),
        prisma.aIExecutionLog.groupBy({
          by: ['agentName'],
          _count: { id: true },
          _max: { createdAt: true },
        }),
      ]);

    const logMap = Object.fromEntries(
      logsByAgent.map((item) => [
        item.agentName,
        { count: item._count.id, lastExecution: item._max.createdAt },
      ])
    );

    const agents = AGENT_ROSTER.map((agent) => ({
      ...agent,
      status: 'ACTIVE',
      recommendationsGenerated: logMap[agent.name]?.count || 0,
      lastExecution: logMap[agent.name]?.lastExecution || null,
    }));

    return res.json({
      provider,
      metrics: {
        totalLogs,
        pendingApprovals,
        approvedCount,
        rejectedCount,
      },
      agents,
    });
  } catch (err) {
    console.error('AI status error:', err);
    return res.status(500).json({ error: 'Unable to load AI system status.' });
  }
});

router.post('/classify', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().max(200).optional().default(''),
      description: z.string().max(3000).optional().default(''),
      imageName: z.string().max(200).optional().default(''),
      imageBase64: z.string().optional().nullable(),
      imageMimeType: z.string().max(60).optional().default('image/jpeg'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid classification input.' });
    }
    const result = await runClassificationAgent({
      ...parsed.data,
      userId: req.user?.id || null,
    });
    return res.json(result);
  } catch (err) {
    console.error('AI classify error:', err);
    return res.status(500).json({ error: 'Classification agent failed.' });
  }
});

router.post('/match', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      category: z.string().max(60).optional().default(''),
      city: z.string().max(100).optional().default(''),
      neededQuantity: z.coerce.number().int().min(1).optional().nullable(),
      urgency: z.enum(['normal', 'high']).optional().default('normal'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid matching parameters.' });
    }
    const result = await runSmartMatchingAgent({
      ...parsed.data,
      userId: req.user?.id || null,
    });
    return res.json({
      ...result,
      matches: result.matches.map((m) => ({
        ...m,
        listing: serializeListing(m.listing, req.user),
      })),
    });
  } catch (err) {
    console.error('AI match error:', err);
    return res.status(500).json({ error: 'Smart matching agent failed.' });
  }
});

router.post('/food-check', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().max(200).optional().default(''),
      description: z.string().max(2000).optional().default(''),
      expiryDate: z.string().optional().nullable(),
      storageConditions: z.string().max(300).optional().default(''),
      packagingStatus: z.string().max(200).optional().default(''),
      listingId: z.string().optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid food-check payload.' });
    }
    const result = await runFoodSafetyAgent({
      ...parsed.data,
      userId: req.user?.id || null,
    });
    return res.json(result);
  } catch (err) {
    console.error('AI food-check error:', err);
    return res.status(500).json({ error: 'Food safety assistance agent failed.' });
  }
});

router.post('/recommend-ngos', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      categorySlug: z.string().max(60).optional().default(''),
      city: z.string().max(100).optional().default(''),
      area: z.string().max(120).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid NGO recommendation parameters.' });
    }
    const result = await runNgoRecommendationAgent({
      ...parsed.data,
      userId: req.user?.id || null,
    });
    return res.json(result);
  } catch (err) {
    console.error('AI recommend-ngos error:', err);
    return res.status(500).json({ error: 'NGO recommendation agent failed.' });
  }
});

router.post('/improve-listing', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().max(200).optional().default(''),
      description: z.string().max(3000).optional().default(''),
      categorySlug: z.string().max(60).optional().default('essentials'),
      condition: z.string().max(60).optional().default(''),
      locationCity: z.string().max(100).optional().default(''),
      locationArea: z.string().max(120).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid listing improvement payload.' });
    }
    const result = await runListingQualityAgent({
      ...parsed.data,
      userId: req.user?.id || null,
    });
    return res.json(result);
  } catch (err) {
    console.error('AI improve-listing error:', err);
    return res.status(500).json({ error: 'Listing quality agent failed.' });
  }
});

router.post('/assistant', optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      message: z.string().trim().min(1, 'Please enter a question').max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message.' });
    }
    const result = await runAssistantAgent({
      message: parsed.data.message,
      user: req.user || null,
    });
    return res.json(result);
  } catch (err) {
    console.error('AI assistant error:', err);
    return res.status(500).json({ error: 'NEEDNEST assistant is temporarily unavailable.' });
  }
});

router.post('/admin-monitor', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const result = await runAdminMonitoringAgent({ adminUserId: req.user.id });
    return res.json(result);
  } catch (err) {
    console.error('Admin monitor agent error:', err);
    return res.status(500).json({ error: 'Admin monitoring agent failed.' });
  }
});

router.get('/logs', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const { agent = '', tier = '' } = req.query;
    const where = {};
    if (agent) where.agentName = String(agent);
    if (tier) where.tier = String(tier);

    const logs = await prisma.aIExecutionLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    return res.json({
      logs: logs.map((l) => ({
        ...l,
        output: safeJsonParse(l.outputJson, {}),
      })),
    });
  } catch (err) {
    console.error('AI logs error:', err);
    return res.status(500).json({ error: 'Unable to load AI execution logs.' });
  }
});

router.get('/approvals', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const status = String(req.query.status || '').trim();
    const approvals = await prisma.aIApproval.findMany({
      where: status ? { status } : {},
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        log: true,
        reviewer: { select: { id: true, name: true, email: true } },
      },
    });

    return res.json({
      approvals: approvals.map((a) => ({
        ...a,
        log: a.log ? { ...a.log, output: safeJsonParse(a.log.outputJson, {}) } : null,
      })),
    });
  } catch (err) {
    console.error('AI approvals error:', err);
    return res.status(500).json({ error: 'Unable to load AI approvals.' });
  }
});

router.post('/approvals/:id/decision', authenticate, requireRole('ADMIN'), async (req, res) => {
  try {
    const parsed = z
      .object({
        decision: z.enum(['APPROVED', 'REJECTED']),
        notes: z.string().trim().max(500).optional(),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: 'Decision must be APPROVED or REJECTED.' });
    }

    const existing = await prisma.aIApproval.findUnique({
      where: { id: req.params.id },
      include: { log: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'AI approval item not found.' });
    }
    if (existing.status !== 'PENDING') {
      return res.status(400).json({ error: 'This approval has already been decided.' });
    }

    const { decision, notes } = parsed.data;
    let notifyUserId = null;
    let notifyTitle = 'AI Governance Review Completed';
    let notifyMsg = '';

    await prisma.$transaction(async (tx) => {
      await tx.aIApproval.update({
        where: { id: existing.id },
        data: {
          status: decision,
          reviewerId: req.user.id,
          reviewerNotes: notes || null,
          decidedAt: new Date(),
        },
      });

      await tx.aIExecutionLog.update({
        where: { id: existing.logId },
        data: { status: decision },
      });

      if (existing.targetType === 'HIGH_RISK_FOOD' || existing.targetType === 'FLAGGED_LISTING' || existing.targetType === 'DUPLICATE_SPAM') {
        const listing = await tx.donationListing.findUnique({ where: { id: existing.targetId } });
        if (listing) {
          notifyUserId = listing.donorId;
          const nextStatus = decision === 'APPROVED' ? 'AVAILABLE' : 'REMOVED';
          await tx.donationListing.update({
            where: { id: listing.id },
            data: {
              status: nextStatus,
              ...(decision === 'APPROVED' ? { highRiskFood: false } : { quantityAvailable: 0 }),
            },
          });
          notifyTitle = decision === 'APPROVED' ? 'Flagged listing approved' : 'Flagged listing removed';
          notifyMsg = `An administrator reviewed "${listing.title}" and set it to ${nextStatus}. ${notes || ''}`;
        }
      } else if (existing.targetType === 'NGO_VERIFICATION') {
        const ngo = await tx.nGO.findUnique({ where: { id: existing.targetId } });
        if (ngo) {
          notifyUserId = ngo.userId;
          const ngoStatus = decision === 'APPROVED' ? 'VERIFIED' : 'REJECTED';
          await tx.nGO.update({
            where: { id: ngo.id },
            data: { verificationStatus: ngoStatus },
          });
          await tx.nGOVerification.updateMany({
            where: { ngoId: ngo.id, status: 'PENDING' },
            data: {
              status: ngoStatus,
              reviewedById: req.user.id,
              reviewedAt: new Date(),
              ...(notes ? { notes } : {}),
            },
          });
          notifyTitle = decision === 'APPROVED' ? 'NGO Verified!' : 'NGO Verification Declined';
          notifyMsg = `${ngo.name} status updated to ${ngoStatus} by human administrator review.`;
        }
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: req.user.id,
          action: `AI_APPROVAL_${decision}`,
          targetType: existing.targetType,
          targetId: existing.targetId,
          detailsJson: JSON.stringify({ approvalId: existing.id, notes }),
        },
      });
    });

    if (notifyUserId) {
      await createNotification({
        userId: notifyUserId,
        type: 'AI_ALERT',
        title: notifyTitle,
        message: notifyMsg,
        link: existing.targetType === 'NGO_VERIFICATION' ? '/ngo/dashboard' : `/donations/${existing.targetId}`,
      });
    }

    const updated = await prisma.aIApproval.findUnique({
      where: { id: existing.id },
      include: { reviewer: { select: { id: true, name: true } }, log: true },
    });

    return res.json({ approval: updated });
  } catch (err) {
    console.error('AI approval decision error:', err);
    return res.status(500).json({ error: 'Unable to record approval decision.' });
  }
});

export default router;
