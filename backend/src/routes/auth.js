import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { sanitizeUser } from '../utils/serialize.js';
import { createNotification, notifyAdmins } from '../utils/notify.js';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role: z.enum(['DONOR', 'NGO']).default('DONOR'),
  city: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(40).optional(),
  address: z.string().trim().max(250).optional(),
  ngo: z
    .object({
      name: z.string().trim().min(2).max(160),
      description: z.string().trim().min(10).max(2000),
      registrationNumber: z.string().trim().min(3).max(100),
      address: z.string().trim().min(5).max(300),
      city: z.string().trim().min(2).max(100),
      areasServed: z.array(z.string().trim().min(1)).min(1),
      email: z.string().trim().email().optional(),
      phone: z.string().trim().min(5).max(40),
      website: z.string().trim().max(250).optional().or(z.literal('')),
      acceptedCategories: z.array(z.string().trim().min(1)).min(1),
      operatingHours: z.string().trim().max(160).optional(),
      collectionInfo: z.string().trim().max(500).optional(),
      documentType: z.string().trim().min(2).max(120),
      documentRef: z.string().trim().min(2).max(160),
    })
    .optional(),
});

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid registration data.',
        issues: parsed.error.issues,
      });
    }

    const data = parsed.data;
    if (data.role === 'NGO' && !data.ngo) {
      return res.status(400).json({
        error: 'Organisation details and verification documents are required for NGO registration.',
      });
    }

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          name: data.name,
          role: data.role,
          profile: {
            create: {
              city: data.city || data.ngo?.city || null,
              phone: data.phone || data.ngo?.phone || null,
              address: data.address || data.ngo?.address || null,
              notifyInApp: true,
              notifyEmail: false,
            },
          },
        },
      });

      let ngoRecord = null;
      if (data.role === 'NGO' && data.ngo) {
        ngoRecord = await tx.nGO.create({
          data: {
            userId: user.id,
            name: data.ngo.name,
            description: data.ngo.description,
            registrationNumber: data.ngo.registrationNumber,
            address: data.ngo.address,
            city: data.ngo.city,
            areasServed: JSON.stringify(data.ngo.areasServed),
            email: data.ngo.email || data.email,
            phone: data.ngo.phone,
            website: data.ngo.website || null,
            acceptedCategories: JSON.stringify(data.ngo.acceptedCategories),
            operatingHours: data.ngo.operatingHours || null,
            collectionInfo: data.ngo.collectionInfo || null,
            verificationStatus: 'PENDING',
            isDemo: false,
            verifications: {
              create: {
                documentType: data.ngo.documentType,
                documentRef: data.ngo.documentRef,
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
            userId: user.id,
            ngoId: ngoRecord.id,
            inputSummary: `New NGO registration: ${ngoRecord.name} (${ngoRecord.registrationNumber})`,
            outputJson: JSON.stringify({
              checks: [
                'Registration number supplied',
                'Verification document reference recorded',
                'Human administrator review required before Verified badge can be issued',
              ],
              recommendedHumanAction: 'Review document reference and verify organisation.',
            }),
            reasoningSummary:
              'New NGO applications always remain PENDING until reviewed and approved by a human administrator.',
            confidence: 0.9,
            status: 'AWAITING_APPROVAL',
          },
        });

        await tx.aIApproval.create({
          data: {
            logId: log.id,
            targetType: 'NGO_VERIFICATION',
            targetId: ngoRecord.id,
            riskTier: 'RED',
            summary: `Verify NGO application: ${ngoRecord.name} (Reg: ${ngoRecord.registrationNumber})`,
            status: 'PENDING',
          },
        });
      }

      return tx.user.findUnique({
        where: { id: user.id },
        include: { profile: true, ngo: true },
      });
    });

    await createNotification({
      userId: created.id,
      type: 'SYSTEM',
      title: 'Welcome to NEEDNEST',
      message:
        created.role === 'NGO'
          ? 'Your organisation registration has been submitted and is pending administrator verification.'
          : 'Your NEEDNEST account is ready. You can now list surplus items or request donations.',
      link: created.role === 'NGO' ? '/ngo/dashboard' : '/dashboard',
    });

    if (created.role === 'NGO' && created.ngo) {
      await notifyAdmins({
        type: 'VERIFICATION',
        title: 'New NGO Verification Pending',
        message: `${created.ngo.name} registered and awaits administrator review.`,
        link: '/admin',
      });
    }

    const token = signToken(created);
    return res.status(201).json({
      token,
      user: sanitizeUser(created),
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Unable to complete registration.' });
  }
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true, ngo: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'This account has been deactivated by an administrator.' });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Unable to log in right now.' });
  }
});

router.post('/logout', (_req, res) => {
  return res.json({ message: 'Logged out successfully.' });
});

router.get('/me', authenticate, async (req, res) => {
  return res.json({ user: sanitizeUser(req.user) });
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(250).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  bio: z.string().trim().max(600).optional().nullable(),
  notifyInApp: z.boolean().optional(),
  notifyEmail: z.boolean().optional(),
});

router.patch('/profile', authenticate, async (req, res) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
    }
    const data = parsed.data;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        profile: {
          upsert: {
            create: {
              phone: data.phone ?? null,
              address: data.address ?? null,
              city: data.city ?? null,
              state: data.state ?? null,
              bio: data.bio ?? null,
              notifyInApp: data.notifyInApp ?? true,
              notifyEmail: data.notifyEmail ?? false,
            },
            update: {
              ...(data.phone !== undefined ? { phone: data.phone } : {}),
              ...(data.address !== undefined ? { address: data.address } : {}),
              ...(data.city !== undefined ? { city: data.city } : {}),
              ...(data.state !== undefined ? { state: data.state } : {}),
              ...(data.bio !== undefined ? { bio: data.bio } : {}),
              ...(data.notifyInApp !== undefined ? { notifyInApp: data.notifyInApp } : {}),
              ...(data.notifyEmail !== undefined ? { notifyEmail: data.notifyEmail } : {}),
            },
          },
        },
      },
      include: { profile: true, ngo: true },
    });

    return res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Unable to update profile.' });
  }
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(100),
});

router.patch('/password', authenticate, async (req, res) => {
  try {
    const parsed = passwordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input.' });
    }
    const matches = await bcrypt.compare(parsed.data.currentPassword, req.user.passwordHash);
    if (!matches) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });
    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Password change error:', err);
    return res.status(500).json({ error: 'Unable to update password.' });
  }
});

export default router;
