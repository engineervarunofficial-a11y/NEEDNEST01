import express from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { createNotification } from '../utils/notify.js';
import { safeJsonParse } from '../utils/serialize.js';

const router = express.Router();

const createRequestSchema = z.object({
  listingId: z.string().uuid('Valid listingId is required'),
  quantityRequested: z.coerce.number().int().min(1).max(1000).default(1),
  message: z.string().trim().max(1000).optional(),
});

const RESERVED_STATUSES = ['ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'];

router.post('/', authenticate, async (req, res) => {
  try {
    const parsed = createRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request.' });
    }

    const { listingId, quantityRequested, message } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const listing = await tx.donationListing.findUnique({
        where: { id: listingId },
        include: { donor: true },
      });

      if (!listing) {
        return { error: 'Donation listing not found.', status: 404 };
      }

      if (listing.donorId === req.user.id) {
        return { error: 'You cannot request your own donation listing.', status: 400 };
      }

      if (!['AVAILABLE', 'PARTIALLY_CLAIMED'].includes(listing.status)) {
        return {
          error: `This listing is currently ${listing.status.toLowerCase().replace('_', ' ')} and cannot accept new requests.`,
          status: 400,
        };
      }

      if (listing.quantityAvailable < quantityRequested) {
        return {
          error: `Only ${listing.quantityAvailable} ${listing.unit} available right now.`,
          status: 409,
        };
      }

      const duplicate = await tx.donationRequest.findFirst({
        where: {
          listingId,
          requesterId: req.user.id,
          status: { in: ['PENDING', 'ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'] },
        },
      });
      if (duplicate) {
        return {
          error: 'You already have an active request for this donation.',
          status: 409,
        };
      }

      const ngoId = req.user.ngo ? req.user.ngo.id : null;

      const created = await tx.donationRequest.create({
        data: {
          listingId,
          requesterId: req.user.id,
          ngoId,
          quantityRequested,
          message: message || null,
          status: 'PENDING',
        },
        include: {
          listing: { include: { images: true, category: true } },
          requester: { select: { id: true, name: true, role: true } },
          ngo: { select: { id: true, name: true, verificationStatus: true } },
          pickup: true,
        },
      });

      return { request: created, listing };
    });

    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }

    await createNotification({
      userId: result.listing.donorId,
      type: 'REQUEST',
      title: 'New donation request received',
      message: `${req.user.ngo ? req.user.ngo.name : req.user.name} requested ${quantityRequested} ${result.listing.unit} of "${result.listing.title}".`,
      link: `/requests/${result.request.id}`,
    });

    return res.status(201).json({ request: result.request });
  } catch (err) {
    console.error('Create request error:', err);
    return res.status(500).json({ error: 'Unable to submit donation request.' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const include = {
      listing: {
        include: {
          category: true,
          images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
          donor: { select: { id: true, name: true, role: true } },
        },
      },
      requester: {
        select: { id: true, name: true, role: true, profile: { select: { city: true } } },
      },
      ngo: {
        select: { id: true, name: true, verificationStatus: true, city: true },
      },
      pickup: true,
    };

    const [incoming, outgoing] = await Promise.all([
      prisma.donationRequest.findMany({
        where: { listing: { donorId: req.user.id } },
        orderBy: { updatedAt: 'desc' },
        include,
      }),
      prisma.donationRequest.findMany({
        where: { requesterId: req.user.id },
        orderBy: { updatedAt: 'desc' },
        include,
      }),
    ]);

    return res.json({ incoming, outgoing });
  } catch (err) {
    console.error('List requests error:', err);
    return res.status(500).json({ error: 'Unable to load requests.' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const request = await prisma.donationRequest.findUnique({
      where: { id: req.params.id },
      include: {
        listing: {
          include: {
            category: true,
            images: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
            donor: { include: { profile: true } },
          },
        },
        requester: { include: { profile: true } },
        ngo: true,
        pickup: true,
      },
    });

    if (!request) {
      return res.status(404).json({ error: 'Donation request not found.' });
    }

    const isDonor = request.listing.donorId === req.user.id;
    const isRequester = request.requesterId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isDonor && !isRequester && !isAdmin) {
      return res.status(403).json({ error: 'You are not authorized to view this request.' });
    }

    const showContacts = RESERVED_STATUSES.includes(request.status) || request.status === 'COMPLETED' || isAdmin;

    const sanitized = {
      ...request,
      listing: {
        ...request.listing,
        metadata: safeJsonParse(request.listing.metadataJson, {}),
        donor: {
          id: request.listing.donor.id,
          name: request.listing.donor.name,
          role: request.listing.donor.role,
          city: request.listing.donor.profile?.city || request.listing.locationCity,
          ...(showContacts
            ? {
                phone: request.listing.donor.profile?.phone || null,
                address: request.listing.donor.profile?.address || null,
              }
            : {}),
        },
      },
      requester: {
        id: request.requester.id,
        name: request.requester.name,
        role: request.requester.role,
        city: request.requester.profile?.city || null,
        ...(showContacts
          ? {
              phone: request.requester.profile?.phone || null,
            }
          : {}),
      },
    };

    return res.json({ request: sanitized });
  } catch (err) {
    console.error('Get request error:', err);
    return res.status(500).json({ error: 'Unable to load request details.' });
  }
});

const statusUpdateSchema = z.object({
  status: z.enum([
    'ACCEPTED',
    'REJECTED',
    'PICKUP_COORDINATION',
    'SCHEDULED',
    'COMPLETED',
    'CANCELLED',
  ]),
  rejectionReason: z.string().trim().max(500).optional(),
  proposedDate: z.string().trim().max(40).optional(),
  proposedWindow: z.string().trim().max(100).optional(),
  pickupAddress: z.string().trim().max(300).optional(),
  contactNote: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(600).optional(),
  confirmSchedule: z.boolean().optional(),
});

router.patch('/:id/status', authenticate, async (req, res) => {
  try {
    const parsed = statusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid status update.' });
    }

    const input = parsed.data;

    const txResult = await prisma.$transaction(async (tx) => {
      const request = await tx.donationRequest.findUnique({
        where: { id: req.params.id },
        include: {
          listing: true,
          pickup: true,
          requester: { select: { id: true, name: true } },
        },
      });

      if (!request) {
        return { error: 'Donation request not found.', status: 404 };
      }

      const isDonor = request.listing.donorId === req.user.id;
      const isRequester = request.requesterId === req.user.id;
      const isAdmin = req.user.role === 'ADMIN';

      if (!isDonor && !isRequester && !isAdmin) {
        return { error: 'Not authorized to modify this request.', status: 403 };
      }

      const currentStatus = request.status;
      if (['COMPLETED', 'REJECTED', 'CANCELLED'].includes(currentStatus)) {
        return { error: `Cannot change status once request is ${currentStatus}.`, status: 400 };
      }

      const nextStatus = input.status;

      // Role & transition guards
      if (nextStatus === 'ACCEPTED' || nextStatus === 'REJECTED') {
        if (!isDonor && !isAdmin) {
          return { error: 'Only the donor can accept or reject this request.', status: 403 };
        }
        if (currentStatus !== 'PENDING') {
          return { error: 'Only pending requests can be accepted or rejected.', status: 400 };
        }
      }

      if (nextStatus === 'ACCEPTED') {
        // Atomic conditional update to prevent two users from claiming the same remaining quantity
        const updatedCount = await tx.donationListing.updateMany({
          where: {
            id: request.listingId,
            quantityAvailable: { gte: request.quantityRequested },
            status: { in: ['AVAILABLE', 'PARTIALLY_CLAIMED'] },
          },
          data: {
            quantityAvailable: { decrement: request.quantityRequested },
          },
        });

        if (updatedCount.count === 0) {
          return {
            error: 'Insufficient remaining quantity on this listing. Another request may have already claimed it.',
            status: 409,
          };
        }

        const refreshedListing = await tx.donationListing.findUnique({
          where: { id: request.listingId },
        });

        await tx.donationListing.update({
          where: { id: request.listingId },
          data: {
            status:
              refreshedListing.quantityAvailable === 0
                ? 'PARTIALLY_CLAIMED'
                : refreshedListing.quantityAvailable < refreshedListing.quantityTotal
                ? 'PARTIALLY_CLAIMED'
                : 'AVAILABLE',
          },
        });
      }

      if (nextStatus === 'CANCELLED') {
        if (!isRequester && !isDonor && !isAdmin) {
          return { error: 'Not authorized to cancel this request.', status: 403 };
        }
        // Restore reserved quantity if it had already been accepted
        if (RESERVED_STATUSES.includes(currentStatus)) {
          const restored = await tx.donationListing.update({
            where: { id: request.listingId },
            data: {
              quantityAvailable: { increment: request.quantityRequested },
            },
          });
          await tx.donationListing.update({
            where: { id: request.listingId },
            data: {
              status:
                restored.quantityAvailable >= restored.quantityTotal
                  ? 'AVAILABLE'
                  : 'PARTIALLY_CLAIMED',
            },
          });
        }
      }

      if (nextStatus === 'PICKUP_COORDINATION' || nextStatus === 'SCHEDULED') {
        if (!['ACCEPTED', 'PICKUP_COORDINATION'].includes(currentStatus)) {
          return {
            error: 'Request must be accepted before pickup coordination or scheduling.',
            status: 400,
          };
        }

        const existingPickup = request.pickup;
        const proposedDate = input.proposedDate || existingPickup?.proposedDate;
        const proposedWindow = input.proposedWindow || existingPickup?.proposedWindow;
        const pickupAddress = input.pickupAddress || existingPickup?.pickupAddress || request.listing.locationArea;

        let confirmedByDonor = existingPickup?.confirmedByDonor ?? false;
        let confirmedByRequester = existingPickup?.confirmedByRequester ?? false;

        if (input.confirmSchedule !== false) {
          if (isDonor) confirmedByDonor = true;
          if (isRequester) confirmedByRequester = true;
          // If donor updated proposed date/time, reset requester confirmation unless requester also confirmed
          if (isDonor && (input.proposedDate || input.proposedWindow) && !isRequester) {
            confirmedByRequester = false;
          }
          if (isRequester && (input.proposedDate || input.proposedWindow) && !isDonor) {
            confirmedByDonor = false;
          }
        }

        if (nextStatus === 'SCHEDULED') {
          if (!proposedDate || !proposedWindow) {
            return {
              error: 'Pickup date and time window are required before marking a pickup as scheduled.',
              status: 400,
            };
          }
          if (!(confirmedByDonor && confirmedByRequester)) {
            return {
              error:
                'Pickup cannot be marked as Scheduled until both the donor and requester confirm the proposed time.',
              status: 409,
            };
          }
        }

        await tx.pickupCoordination.upsert({
          where: { requestId: request.id },
          create: {
            requestId: request.id,
            proposedDate: proposedDate || null,
            proposedWindow: proposedWindow || null,
            pickupAddress: pickupAddress || null,
            contactNote: input.contactNote || null,
            notes: input.notes || null,
            confirmedByDonor,
            confirmedByRequester,
            scheduledAt: nextStatus === 'SCHEDULED' ? new Date() : null,
          },
          update: {
            ...(proposedDate !== undefined ? { proposedDate } : {}),
            ...(proposedWindow !== undefined ? { proposedWindow } : {}),
            ...(pickupAddress !== undefined ? { pickupAddress } : {}),
            ...(input.contactNote !== undefined ? { contactNote: input.contactNote } : {}),
            ...(input.notes !== undefined ? { notes: input.notes } : {}),
            confirmedByDonor,
            confirmedByRequester,
            ...(nextStatus === 'SCHEDULED' ? { scheduledAt: new Date() } : {}),
          },
        });
      }

      if (nextStatus === 'COMPLETED') {
        if (!['ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'].includes(currentStatus)) {
          return {
            error: 'Request must be accepted or scheduled before confirming handover completion.',
            status: 400,
          };
        }
        await tx.pickupCoordination.upsert({
          where: { requestId: request.id },
          create: {
            requestId: request.id,
            confirmedByDonor: true,
            confirmedByRequester: true,
            completedAt: new Date(),
            notes: input.notes || 'Handover confirmed.',
          },
          update: {
            completedAt: new Date(),
            ...(input.notes ? { notes: input.notes } : {}),
          },
        });
      }

      const updatedRequest = await tx.donationRequest.update({
        where: { id: request.id },
        data: {
          status: nextStatus,
          ...(nextStatus === 'REJECTED' && input.rejectionReason
            ? { rejectionReason: input.rejectionReason }
            : {}),
        },
        include: {
          listing: { include: { images: true, category: true } },
          requester: { select: { id: true, name: true, role: true } },
          ngo: { select: { id: true, name: true, verificationStatus: true } },
          pickup: true,
        },
      });

      if (nextStatus === 'COMPLETED') {
        const openSiblingCount = await tx.donationRequest.count({
          where: {
            listingId: request.listingId,
            status: { in: ['PENDING', 'ACCEPTED', 'PICKUP_COORDINATION', 'SCHEDULED'] },
          },
        });
        if (updatedRequest.listing.quantityAvailable === 0 && openSiblingCount === 0) {
          await tx.donationListing.update({
            where: { id: request.listingId },
            data: { status: 'COMPLETED' },
          });
        }
      }

      return { request: updatedRequest, previousOwner: request.listing.donorId, requesterId: request.requesterId };
    });

    if (txResult.error) {
      return res.status(txResult.status).json({ error: txResult.error });
    }

    const updated = txResult.request;
    const recipientNotifyId =
      req.user.id === txResult.previousOwner ? txResult.requesterId : txResult.previousOwner;

    await createNotification({
      userId: recipientNotifyId,
      type: 'STATUS',
      title: `Request ${updated.status.replace('_', ' ').toLowerCase()}`,
      message: `Status for "${updated.listing.title}" updated to ${updated.status.replace('_', ' ')}.`,
      link: `/requests/${updated.id}`,
    });

    return res.json({ request: updated });
  } catch (err) {
    console.error('Update request status error:', err);
    return res.status(500).json({ error: 'Unable to update request status.' });
  }
});

export default router;
