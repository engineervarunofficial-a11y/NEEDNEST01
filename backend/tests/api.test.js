import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { seedDatabase } from '../prisma/seed.js';

describe('NEEDNEST Full-Stack API Integration Tests', () => {
  let donorToken = '';
  let donor2Token = '';
  let ngoToken = '';
  let adminToken = '';
  let createdListingId = '';
  let createdRequestId = '';
  let newNgoId = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    await seedDatabase({ reset: true });

    const [donorLogin, donor2Login, ngoLogin, adminLogin] = await Promise.all([
      request(app)
        .post('/api/auth/login')
        .send({ email: 'ananya.donor@neednest.example', password: 'DonorPass123!' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'rohan.donor@neednest.example', password: 'DonorPass123!' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'care@neednest.example', password: 'NgoPass123!' }),
      request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@neednest.example', password: 'AdminPass123!' }),
    ]);

    donorToken = donorLogin.body.token;
    donor2Token = donor2Login.body.token;
    ngoToken = ngoLogin.body.token;
    adminToken = adminLogin.body.token;
  });

  it('registers a new donor and enforces role safety (cannot register as ADMIN)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Citizen',
      email: 'citizen.test@neednest.example',
      password: 'Password123!',
      role: 'ADMIN', // Should be rejected by Zod
    });
    expect(res.status).toBe(400);

    const okRes = await request(app).post('/api/auth/register').send({
      name: 'Test Citizen',
      email: 'citizen.test@neednest.example',
      password: 'Password123!',
      role: 'DONOR',
      city: 'Chennai',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.user.role).toBe('DONOR');
    expect(okRes.body.token).toBeTruthy();
  });

  it('enforces RBAC on admin endpoints', async () => {
    const unauth = await request(app).get('/api/admin/dashboard');
    expect(unauth.status).toBe(401);

    const donorForbidden = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(donorForbidden.status).toBe(403);

    const adminOk = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminOk.status).toBe(200);
    expect(adminOk.body.stats.totalUsers).toBeGreaterThan(0);
  });

  it('validates food expiry and safety confirmation on food listings', async () => {
    const expiredRes = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        categorySlug: 'food',
        title: 'Expired Cereal Box',
        description: 'Testing expired food rejection rule.',
        condition: 'Sealed & Unopened',
        quantityTotal: 2,
        unit: 'boxes',
        locationCity: 'Bengaluru',
        locationArea: 'Indiranagar',
        foodSafetyConfirmed: true,
        expiryDate: '2020-01-01',
        storageConditions: 'Dry shelf',
        packagingStatus: 'Factory sealed',
      });
    expect(expiredRes.status).toBe(400);
    expect(expiredRes.body.error).toMatch(/expired/i);

    const unconfirmedRes = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        categorySlug: 'food',
        title: 'Sealed Oats Pack',
        description: 'Testing safety checkbox requirement.',
        condition: 'Sealed & Unopened',
        quantityTotal: 2,
        unit: 'packs',
        locationCity: 'Bengaluru',
        locationArea: 'Indiranagar',
        foodSafetyConfirmed: false,
        expiryDate: '2027-12-31',
        storageConditions: 'Dry shelf',
      });
    expect(unconfirmedRes.status).toBe(400);
  });

  it('creates, edits, searches, filters, and deletes a listing with ownership checks', async () => {
    const createRes = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        categorySlug: 'books',
        title: 'Engineering Physics Reference Books',
        description: 'Clean undergraduate physics reference textbooks with zero torn pages.',
        condition: 'Like new',
        quantityTotal: 3,
        unit: 'books',
        locationCity: 'Bengaluru',
        locationArea: 'Indiranagar',
        metadata: { classOrLevel: 'Undergraduate', subject: 'Physics', language: 'English' },
      });
    expect(createRes.status).toBe(201);
    createdListingId = createRes.body.listing.id;

    // Other donor cannot edit
    const forbiddenEdit = await request(app)
      .patch(`/api/listings/${createdListingId}`)
      .set('Authorization', `Bearer ${donor2Token}`)
      .send({ title: 'Hijacked Title' });
    expect(forbiddenEdit.status).toBe(403);

    // Owner can edit
    const editRes = await request(app)
      .patch(`/api/listings/${createdListingId}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ title: 'Engineering Physics & Calculus Books' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.listing.title).toContain('Calculus');

    // Search and category filter
    const searchRes = await request(app).get('/api/listings?q=Calculus&category=books');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.listings.some((l) => l.id === createdListingId)).toBe(true);
  });

  it('runs complete request and pickup workflow with mutual confirmation and quantity locking', async () => {
    const reqRes = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${ngoToken}`)
      .send({
        listingId: createdListingId,
        quantityRequested: 2,
        message: 'Needed for our community study library.',
      });
    expect(reqRes.status).toBe(201);
    createdRequestId = reqRes.body.request.id;

    // Donor accepts -> quantityAvailable decreases from 3 to 1
    const acceptRes = await request(app)
      .patch(`/api/requests/${createdRequestId}/status`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ status: 'ACCEPTED' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.request.status).toBe('ACCEPTED');

    // Second requester requesting 2 when only 1 left should fail with 409
    const overClaim = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${donor2Token}`)
      .send({ listingId: createdListingId, quantityRequested: 2 });
    expect(overClaim.status).toBe(409);

    // Donor proposes pickup window
    const coordRes = await request(app)
      .patch(`/api/requests/${createdRequestId}/status`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({
        status: 'PICKUP_COORDINATION',
        proposedDate: '2026-12-05',
        proposedWindow: '10:00 AM – 12:00 PM',
        pickupAddress: 'Indiranagar Metro Gate',
      });
    expect(coordRes.status).toBe(200);

    // Donor alone cannot mark SCHEDULED before requester confirms
    const prematureSchedule = await request(app)
      .patch(`/api/requests/${createdRequestId}/status`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ status: 'SCHEDULED' });
    expect(prematureSchedule.status).toBe(409);

    // Requester confirms -> now SCHEDULED succeeds!
    const scheduleRes = await request(app)
      .patch(`/api/requests/${createdRequestId}/status`)
      .set('Authorization', `Bearer ${ngoToken}`)
      .send({ status: 'SCHEDULED', confirmSchedule: true });
    expect(scheduleRes.status).toBe(200);
    expect(scheduleRes.body.request.status).toBe('SCHEDULED');

    // Complete handover
    const completeRes = await request(app)
      .patch(`/api/requests/${createdRequestId}/status`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ status: 'COMPLETED' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.request.status).toBe('COMPLETED');

    // Donor deletes listing (no active scheduled pickups remain)
    const delRes = await request(app)
      .delete(`/api/listings/${createdListingId}`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(delRes.status).toBe(200);
  });

  it('registers a new NGO as PENDING and allows Admin verification', async () => {
    const regNgo = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Kiran NGO Lead',
        email: 'kiran.ngo@neednest.example',
        password: 'NgoPassword123!',
        role: 'NGO',
        city: 'Hyderabad',
        phone: '+91-90000-11111',
        ngo: {
          name: 'Deccan Hope Foundation (Test)',
          description: 'Supporting school libraries and clothing drives across Hyderabad.',
          registrationNumber: 'TEST-TS-2026-99',
          address: '12 Jubilee Hills Road',
          city: 'Hyderabad',
          areasServed: ['Jubilee Hills', 'Madhapur'],
          phone: '+91-90000-11111',
          acceptedCategories: ['books', 'clothing'],
          documentType: 'Trust Deed',
          documentRef: 'DOC-TS-99',
        },
      });
    expect(regNgo.status).toBe(201);
    expect(regNgo.body.user.ngo.verificationStatus).toBe('PENDING');
    newNgoId = regNgo.body.user.ngo.id;

    // Admin verifies
    const verifyRes = await request(app)
      .patch(`/api/admin/ngos/${newNgoId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'VERIFIED', notes: 'Verified in automated test' });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.ngo.isVerified).toBe(true);
  });

  it('executes AI agents and human-in-the-loop approval workflow', async () => {
    const classify = await request(app).post('/api/ai/classify').send({
      title: 'Class 10 Science NCERT Books',
      description: 'Clean textbooks in English',
    });
    expect(classify.status).toBe(200);
    expect(classify.body.categorySlug).toBe('books');
    expect(classify.body.requiresUserConfirmation).toBe(true);

    const match = await request(app).post('/api/ai/match').send({
      category: 'food',
      city: 'Bengaluru',
    });
    expect(match.status).toBe(200);
    expect(match.body.autoTransferAllowed).toBe(false);

    const foodCheck = await request(app).post('/api/ai/food-check').send({
      title: 'Expired Milk',
      expiryDate: '2020-01-01',
    });
    expect(foodCheck.status).toBe(200);
    expect(foodCheck.body.blocked).toBe(true);
    expect(foodCheck.body.certifiedSafe).toBe(false);

    const quality = await request(app).post('/api/ai/improve-listing').send({
      title: 'winter jacket',
      description: 'Warm jacket in good condition',
      categorySlug: 'clothing',
    });
    expect(quality.status).toBe(200);
    expect(quality.body.neverInventedFacts).toBe(true);

    const assistant = await request(app)
      .post('/api/ai/assistant')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ message: 'What is the status of my request?' });
    expect(assistant.status).toBe(200);
    expect(assistant.body.reply).toBeTruthy();

    // Admin reviews pending AI approvals
    const approvalsRes = await request(app)
      .get('/api/ai/approvals?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(approvalsRes.status).toBe(200);
    expect(approvalsRes.body.approvals.length).toBeGreaterThan(0);

    const targetApproval = approvalsRes.body.approvals[0];
    const decideRes = await request(app)
      .post(`/api/ai/approvals/${targetApproval.id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED', notes: 'Approved in API test' });
    expect(decideRes.status).toBe(200);
    expect(decideRes.body.approval.status).toBe('APPROVED');

    // Notifications check
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.notifications.length).toBeGreaterThan(0);
  });
});
