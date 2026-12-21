import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  clearTestDatabase,
  createSessionForRole,
  createUser,
  startTestApp,
  stopTestApp,
} from './helpers/testApp.js';

describe('authentication and role authorization', () => {
  let app;
  let User;

  beforeAll(async () => {
    ({ app, models: { User } } = await startTestApp());
  });
  afterEach(clearTestDatabase);
  afterAll(stopTestApp);

  it('registers a customer, sets auth and CSRF cookies, and omits the password hash', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'A Customer', email: 'register@example.com', password: 'Password123',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('customer');
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
    expect(response.headers['set-cookie'].some((cookie) => /supportdesk_token=.*HttpOnly/i.test(cookie))).toBe(true);
    expect(response.headers['set-cookie'].some((cookie) => cookie.startsWith('supportdesk_csrf='))).toBe(true);
    expect(await User.countDocuments({ email: 'register@example.com', role: 'customer' })).toBe(1);
  });

  it('rejects duplicate registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First Customer', email: 'duplicate@example.com', password: 'Password123',
    }).expect(201);
    const response = await request(app).post('/api/auth/register').send({
      name: 'Second Customer', email: 'duplicate@example.com', password: 'Password123',
    });
    expect(response.status).toBe(409);
  });

  it('rejects a public registration body that attempts to set a privileged role', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Admin Please', email: 'role@example.com', password: 'Password123', role: 'admin',
    });
    expect(response.status).toBe(400);
    expect(await User.countDocuments({ email: 'role@example.com' })).toBe(0);
  });

  it('rejects incorrect login credentials with 401', async () => {
    await createUser({ email: 'login@example.com' });
    const response = await request(app).post('/api/auth/login').send({
      email: 'login@example.com', password: 'incorrect-password',
    });
    expect(response.status).toBe(401);
  });

  it('rejects unauthenticated current-user access with 401', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  it('rejects inactive accounts at login with 403', async () => {
    await createUser({ email: 'inactive@example.com', isActive: false });
    await request(app).post('/api/auth/login').send({
      email: 'inactive@example.com', password: 'Password123',
    }).expect(403);
  });

  it('rejects a customer from admin-only user listing', async () => {
    const customer = await createSessionForRole({ role: 'customer', email: 'customer-role@example.com' });
    await customer.agent.get('/api/users').expect(403);
  });

  it('requires a matching CSRF header for authenticated state-changing requests', async () => {
    const customer = await createSessionForRole({ role: 'customer', email: 'csrf@example.com' });
    await customer.agent.patch('/api/notifications/read-all').expect(403);
  });
});
