import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;
let app;
let models;

export async function startTestApp() {
  if (app) return { app, models };

  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'supportdesk-integration-tests-secret-32-bytes-minimum';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';

  mongoServer = await MongoMemoryServer.create({ instance: { dbName: 'supportdesk_integration_test' } });
  const mongoUri = mongoServer.getUri('supportdesk_integration_test');
  if (!mongoUri.includes('supportdesk_integration_test')) {
    throw new Error('Integration tests did not receive the isolated MongoDB Memory Server URI');
  }
  process.env.MONGODB_URI = mongoUri;
  await mongoose.connect(mongoUri);

  const [userModule, ticketModule, commentModule, activityModule, notificationModule] = await Promise.all([
    import('../../src/models/User.js'),
    import('../../src/models/Ticket.js'),
    import('../../src/models/Comment.js'),
    import('../../src/models/ActivityLog.js'),
    import('../../src/models/Notification.js'),
  ]);
  models = {
    User: userModule.default,
    Ticket: ticketModule.default,
    Comment: commentModule.default,
    ActivityLog: activityModule.default,
    Notification: notificationModule.default,
  };
  await Promise.all([...Object.values(models), mongoose.models.TicketNumberCounter].map((model) => model.init()));

  const { createApp } = await import('../../src/app.js');
  app = createApp();
  return { app, models };
}

export async function stopTestApp() {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
  mongoServer = undefined;
  app = undefined;
  models = undefined;
}

export async function clearTestDatabase() {
  await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
}

export async function createUser({ name = 'Test User', email, password = 'Password123', role = 'customer', isActive = true }) {
  const { User } = await startTestApp().then((context) => context.models);
  const { hashPassword } = await import('../../src/services/authService.js');
  return User.create({ name, email, passwordHash: await hashPassword(password), role, isActive });
}

function readCsrfCookie(response) {
  const cookies = response.headers['set-cookie'] || [];
  const cookie = cookies.find((value) => value.startsWith('supportdesk_csrf='));
  if (!cookie) throw new Error('Authentication response did not set the CSRF cookie');
  return decodeURIComponent(cookie.split(';', 1)[0].slice('supportdesk_csrf='.length));
}

export async function loginSession({ email, password = 'Password123' }) {
  const { app: testApp } = await startTestApp();
  const agent = request.agent(testApp);
  const response = await agent.post('/api/auth/login').send({ email, password });
  if (response.status !== 200) throw new Error(`Could not create test session: ${response.status} ${response.text}`);
  return { agent, csrfToken: readCsrfCookie(response), user: response.body.data.user };
}

export async function registerSession({ name = 'Test Customer', email, password = 'Password123' }) {
  const { app: testApp } = await startTestApp();
  const agent = request.agent(testApp);
  const response = await agent.post('/api/auth/register').send({ name, email, password });
  if (response.status !== 201) throw new Error(`Could not register test customer: ${response.status} ${response.text}`);
  return { agent, csrfToken: readCsrfCookie(response), user: response.body.data.user };
}

export async function createSessionForRole({ role, email, name }) {
  await createUser({ role, email, name });
  return loginSession({ email });
}

export function mutate(session, method, path, body) {
  let call = session.agent[method](path).set('X-CSRF-Token', session.csrfToken);
  if (body !== undefined) call = call.send(body);
  return call;
}

export async function createTicket(session, overrides = {}) {
  return mutate(session, 'post', '/api/tickets', {
    subject: 'Cannot sign in to my account',
    description: 'The sign-in form returns an error after submitting valid credentials.',
    category: 'Account Access',
    priority: 'Medium',
    ...overrides,
  });
}
