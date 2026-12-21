import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Ticket from '../models/Ticket.js';
import Comment from '../models/Comment.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { hashPassword } from '../services/authService.js';
import { calculateSlaDeadline } from '../services/slaService.js';
import {
  ACTIVITY_TYPES,
  NOTIFICATION_TYPES,
  TICKET_STATUSES,
  USER_ROLES,
} from '../constants/enums.js';

const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000);

async function ensureUser({ name, email, password, role, department, phone }) {
  const normalizedEmail = email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return { user: existing, created: false };
  }
  const passwordHash = await hashPassword(password);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role,
    department,
    phone,
    isActive: true,
  });
  return { user, created: true };
}

async function seedDatabase() {
  if (env.isProduction || process.env.NODE_ENV === 'production') {
    console.error('Refusing to run development seed script in production environment.');
    process.exit(1);
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@supportdesk.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMeAdmin123!';
  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD || 'ChangeMeUser123!';

  await connectDatabase();

  const userDefinitions = [
    {
      name: 'Aarav Kulkarni',
      email: adminEmail,
      password: adminPassword,
      role: USER_ROLES.ADMIN,
      department: 'Support Operations',
      phone: '+91 98200 10001',
    },
    {
      name: 'Priya Deshmukh',
      email: 'priya.agent@supportdesk.local',
      password: defaultPassword,
      role: USER_ROLES.AGENT,
      department: 'Cloud Infrastructure',
      phone: '+91 98200 20001',
    },
    {
      name: 'Rohan Joshi',
      email: 'rohan.agent@supportdesk.local',
      password: defaultPassword,
      role: USER_ROLES.AGENT,
      department: 'Billing & Accounts',
      phone: '+91 98200 20002',
    },
    {
      name: 'Meera Nair',
      email: 'meera.agent@supportdesk.local',
      password: defaultPassword,
      role: USER_ROLES.AGENT,
      department: 'Application Support',
      phone: '+91 98200 20003',
    },
    {
      name: 'Ananya Sharma',
      email: 'ananya.customer@example.local',
      password: defaultPassword,
      role: USER_ROLES.CUSTOMER,
      department: 'Engineering',
      phone: '+91 98200 30001',
    },
    {
      name: 'Vikram Patel',
      email: 'vikram.customer@example.local',
      password: defaultPassword,
      role: USER_ROLES.CUSTOMER,
      department: 'Finance',
      phone: '+91 98200 30002',
    },
    {
      name: 'Sneha Verma',
      email: 'sneha.customer@example.local',
      password: defaultPassword,
      role: USER_ROLES.CUSTOMER,
      department: 'Product',
      phone: '+91 98200 30003',
    },
    {
      name: 'Kabir Mehta',
      email: 'kabir.customer@example.local',
      password: defaultPassword,
      role: USER_ROLES.CUSTOMER,
      department: 'DevOps',
      phone: '+91 98200 30004',
    },
    {
      name: 'Neha Iyer',
      email: 'neha.customer@example.local',
      password: defaultPassword,
      role: USER_ROLES.CUSTOMER,
      department: 'Operations',
      phone: '+91 98200 30005',
    },
  ];

  const usersByEmail = new Map();
  let usersCreated = 0;
  for (const def of userDefinitions) {
    const { user, created } = await ensureUser(def);
    usersByEmail.set(def.email.toLowerCase(), user);
    if (created) usersCreated += 1;
  }

  const admin = usersByEmail.get(adminEmail.toLowerCase());
  const agents = [
    usersByEmail.get('priya.agent@supportdesk.local'),
    usersByEmail.get('rohan.agent@supportdesk.local'),
    usersByEmail.get('meera.agent@supportdesk.local'),
  ];
  const customers = [
    usersByEmail.get('ananya.customer@example.local'),
    usersByEmail.get('vikram.customer@example.local'),
    usersByEmail.get('sneha.customer@example.local'),
    usersByEmail.get('kabir.customer@example.local'),
    usersByEmail.get('neha.customer@example.local'),
  ];

  const sampleTickets = [
    {
      subject: 'Production API gateway returning intermittent 502 errors',
      description: 'Webhook callbacks from the primary region intermittently fail with 502 Bad Gateway during peak load.',
      category: 'Technical Issue',
      priority: 'Critical',
      status: TICKET_STATUSES.IN_PROGRESS,
      customerIdx: 0,
      agentIdx: 0,
      createdHoursAgo: 4, // Overdue Critical (2h SLA)
    },
    {
      subject: 'Duplicate invoice generated for monthly workspace renewal',
      description: 'Two invoices appeared for the same billing period. Please confirm only one charge is scheduled.',
      category: 'Billing',
      priority: 'High',
      status: TICKET_STATUSES.OPEN,
      customerIdx: 1,
      agentIdx: 1,
      createdHoursAgo: 10, // Overdue High (8h SLA)
    },
    {
      subject: 'SAML SSO login failing for new engineering accounts',
      description: 'Users redirected from our Okta identity provider receive an invalid audience assertion message.',
      category: 'Account Access',
      priority: 'High',
      status: TICKET_STATUSES.WAITING_FOR_CUSTOMER,
      customerIdx: 0,
      agentIdx: 0,
      createdHoursAgo: 3,
    },
    {
      subject: 'Exported CSV drops accented UTF-8 customer names in Excel',
      description: 'Opening ticket CSV exports directly in Excel shows garbled UTF-8 characters without BOM header.',
      category: 'Feature Request',
      priority: 'Medium',
      status: TICKET_STATUSES.RESOLVED,
      customerIdx: 2,
      agentIdx: 2,
      createdHoursAgo: 20,
      resolvedHoursAgo: 6,
      resolutionSummary: 'Added UTF-8 BOM prefix to exported CSV files and verified Excel compatibility.',
      rating: { score: 5, feedback: 'Resolved promptly and works smoothly in Excel.' },
    },
    {
      subject: 'API rate limit confirmation for weekend data migration',
      description: 'Planning to sync 3,000 legacy records over the weekend; please confirm per-minute burst quotas.',
      category: 'Product Inquiry',
      priority: 'Low',
      status: TICKET_STATUSES.CLOSED,
      customerIdx: 0,
      agentIdx: 2,
      createdHoursAgo: 72,
      resolvedHoursAgo: 40,
      closedHoursAgo: 30,
      resolutionSummary: 'Shared current API burst limits and recommended chunked batches of 100 requests.',
      rating: { score: 4, feedback: 'Very clear guidance.' },
    },
    {
      subject: 'Notification badge fails to reset after mark-all-read',
      description: 'Unread counter stays visible in the header until a full browser reload.',
      category: 'Technical Issue',
      priority: 'Medium',
      status: TICKET_STATUSES.REOPENED,
      customerIdx: 3,
      agentIdx: 2,
      createdHoursAgo: 30,
    },
    {
      subject: 'Read-only finance role access to monthly PDF receipts',
      description: 'Can finance team members download invoices without receiving full workspace admin permissions?',
      category: 'General Support',
      priority: 'Low',
      status: TICKET_STATUSES.OPEN,
      customerIdx: 1,
      agentIdx: 1,
      createdHoursAgo: 8,
    },
    {
      subject: 'Automated database snapshot window shift request',
      description: 'Requesting snapshot window adjustment from 04:00 UTC to 01:00 UTC to avoid ETL overlap.',
      category: 'Technical Issue',
      priority: 'High',
      status: TICKET_STATUSES.IN_PROGRESS,
      customerIdx: 3,
      agentIdx: 0,
      createdHoursAgo: 5,
    },
    {
      subject: 'Password reset link expired before reaching corporate inbox',
      description: 'Corporate email quarantine delayed delivery by 35 minutes causing reset link expiration.',
      category: 'Account Access',
      priority: 'Medium',
      status: TICKET_STATUSES.RESOLVED,
      customerIdx: 4,
      agentIdx: 1,
      createdHoursAgo: 26,
      resolvedHoursAgo: 18,
      resolutionSummary: 'Issued a fresh reset invite and shared SPF/DKIM sender details for allowlisting.',
      rating: { score: 5, feedback: 'Allowlisting fixed the delay immediately.' },
    },
    {
      subject: 'Webhook signature mismatch after key rotation',
      description: 'HMAC verification started failing immediately after rotating our staging webhook secret.',
      category: 'Technical Issue',
      priority: 'Critical',
      status: TICKET_STATUSES.RESOLVED,
      customerIdx: 3,
      agentIdx: 0,
      createdHoursAgo: 14,
      resolvedHoursAgo: 13,
      resolutionSummary: 'Identified trailing newline in copied secret environment variable and verified signature.',
      rating: { score: 5, feedback: 'Caught the root cause in under an hour.' },
    },
    {
      subject: 'Clarification on GST breakdown for annual enterprise plan',
      description: 'Need itemized tax details on pro-forma invoice before issuing purchase order.',
      category: 'Billing',
      priority: 'Medium',
      status: TICKET_STATUSES.OPEN,
      customerIdx: 1,
      agentIdx: 1,
      createdHoursAgo: 12,
    },
    {
      subject: 'Add dark mode persistence across multiple browser tabs',
      description: 'Switching theme in one tab should synchronize preference cleanly across open tabs.',
      category: 'Feature Request',
      priority: 'Low',
      status: TICKET_STATUSES.OPEN,
      customerIdx: 2,
      agentIdx: 2,
      createdHoursAgo: 16,
    },
    {
      subject: 'MFA authenticator app reset for relocated team lead',
      description: 'Team lead replaced phone hardware and needs MFA enrollment reset after identity verification.',
      category: 'Account Access',
      priority: 'High',
      status: TICKET_STATUSES.IN_PROGRESS,
      customerIdx: 4,
      agentIdx: 0,
      createdHoursAgo: 2,
    },
    {
      subject: 'Dashboard analytics latency when selecting 90-day range',
      description: 'Trends chart takes ~4 seconds to render when switching date filter to 90 days.',
      category: 'Technical Issue',
      priority: 'Medium',
      status: TICKET_STATUSES.WAITING_FOR_CUSTOMER,
      customerIdx: 3,
      agentIdx: 2,
      createdHoursAgo: 19,
    },
    {
      subject: 'Bulk import format documentation for onboarding customers',
      description: 'Looking for the recommended JSON schema to migrate customer records into SupportDesk.',
      category: 'Product Inquiry',
      priority: 'Low',
      status: TICKET_STATUSES.RESOLVED,
      customerIdx: 2,
      agentIdx: 1,
      createdHoursAgo: 42,
      resolvedHoursAgo: 10,
      resolutionSummary: 'Provided schema specification and sample payload validated against API contracts.',
    },
    {
      subject: 'Unable to update billing contact email on organization profile',
      description: 'Saving a new billing email returns validation error even though format looks correct.',
      category: 'Billing',
      priority: 'Medium',
      status: TICKET_STATUSES.IN_PROGRESS,
      customerIdx: 1,
      agentIdx: 1,
      createdHoursAgo: 6,
    },
    {
      subject: 'Audit log export required for quarterly ISO compliance review',
      description: 'Please advise on how administrators can pull full activity history for Q4.',
      category: 'General Support',
      priority: 'Medium',
      status: TICKET_STATUSES.CLOSED,
      customerIdx: 4,
      agentIdx: 2,
      createdHoursAgo: 96,
      resolvedHoursAgo: 80,
      closedHoursAgo: 72,
      resolutionSummary: 'Walked administrator through Activity Logs view and ticket CSV report export.',
      rating: { score: 4, feedback: 'Met our audit needs.' },
    },
    {
      subject: 'Session cookie expires prematurely behind reverse proxy',
      description: 'Users behind corporate HTTPS proxy report being signed out after 10 minutes.',
      category: 'Technical Issue',
      priority: 'High',
      status: TICKET_STATUSES.RESOLVED,
      customerIdx: 0,
      agentIdx: 0,
      createdHoursAgo: 36,
      resolvedHoursAgo: 31,
      resolutionSummary: 'Confirmed trust proxy configuration and X-Forwarded-Proto header forwarding.',
      rating: { score: 5, feedback: 'Fixed cleanly.' },
    },
    {
      subject: 'Inquiry regarding SLA guarantees for Critical priority issues',
      description: 'Could you confirm whether Critical 2-hour SLA applies 24x7 in UTC elapsed hours?',
      category: 'Product Inquiry',
      priority: 'Low',
      status: TICKET_STATUSES.CLOSED,
      customerIdx: 4,
      agentIdx: 1,
      createdHoursAgo: 120,
      resolvedHoursAgo: 105,
      closedHoursAgo: 100,
      resolutionSummary: 'Confirmed current v1 SLA rules use elapsed UTC clock hours (2h/8h/24h/48h).',
    },
    {
      subject: 'Intermittent 403 CSRF error after multi-tab logout and login',
      description: 'Logging in on a second tab while an old tab stays open triggers a CSRF mismatch once.',
      category: 'Technical Issue',
      priority: 'Medium',
      status: TICKET_STATUSES.OPEN,
      customerIdx: 0,
      agentIdx: 0,
      createdHoursAgo: 28, // Overdue Medium (24h SLA)
    },
    {
      subject: 'Custom ticket category request for Hardware Provisioning',
      description: 'Our internal IT team would like to track laptop requests alongside software tickets.',
      category: 'Other',
      priority: 'Low',
      status: TICKET_STATUSES.OPEN,
      customerIdx: 2,
      agentIdx: 2,
      createdHoursAgo: 15,
    },
    {
      subject: 'Credit note issuance for downgraded workspace seat count',
      description: 'Reduced workspace seats from 25 to 15 mid-month and need updated credit note.',
      category: 'Billing',
      priority: 'High',
      status: TICKET_STATUSES.RESOLVED,
      customerIdx: 1,
      agentIdx: 1,
      createdHoursAgo: 48,
      resolvedHoursAgo: 43,
      resolutionSummary: 'Issued prorated credit note #CN-2026-108 and applied balance to next invoice.',
      rating: { score: 5, feedback: 'Smooth billing adjustment.' },
    },
    {
      subject: 'Mobile navigation drawer overlaps long ticket subjects',
      description: 'On 360px mobile screens, very long ticket titles push the status badge slightly off screen.',
      category: 'Technical Issue',
      priority: 'Low',
      status: TICKET_STATUSES.RESOLVED,
      customerIdx: 2,
      agentIdx: 2,
      createdHoursAgo: 60,
      resolvedHoursAgo: 35,
      resolutionSummary: 'Added flex-wrap and min-w-0 truncation rules to mobile ticket cards.',
    },
    {
      subject: 'Requesting account reactivation for returning contractor',
      description: 'A previously deactivated user needs customer portal access restored for Q1 project.',
      category: 'Account Access',
      priority: 'Medium',
      status: TICKET_STATUSES.CLOSED,
      customerIdx: 4,
      agentIdx: 1,
      createdHoursAgo: 84,
      resolvedHoursAgo: 70,
      closedHoursAgo: 65,
      resolutionSummary: 'Administrator reactivated account via User Management panel and verified login.',
    },
    {
      subject: 'High CPU alert observed on webhook consumer after v1.2 rollout',
      description: 'Seeing elevated retries when webhook payload volume spikes above 500 events/min.',
      category: 'Technical Issue',
      priority: 'Critical',
      status: TICKET_STATUSES.OPEN,
      customerIdx: 3,
      agentIdx: 0,
      createdHoursAgo: 1,
    },
  ];

  let ticketsCreated = 0;
  for (const item of sampleTickets) {
    const existing = await Ticket.findOne({ subject: item.subject });
    if (existing) continue;

    const customer = customers[item.customerIdx];
    const agent = agents[item.agentIdx];
    const createdAt = hoursAgo(item.createdHoursAgo);
    const slaDeadline = calculateSlaDeadline(item.priority, createdAt);
    const resolvedAt = item.resolvedHoursAgo ? hoursAgo(item.resolvedHoursAgo) : null;
    const closedAt = item.closedHoursAgo ? hoursAgo(item.closedHoursAgo) : null;

    const ticket = await Ticket.create({
      subject: item.subject,
      description: item.description,
      category: item.category,
      priority: item.priority,
      status: item.status,
      customer: customer._id,
      assignedAgent: agent._id,
      slaDeadline,
      resolutionSummary: item.resolutionSummary || '',
      resolvedAt,
      closedAt,
      satisfactionRating: item.rating
        ? { score: item.rating.score, feedback: item.rating.feedback, ratedAt: resolvedAt || new Date() }
        : null,
      createdAt,
      updatedAt: closedAt || resolvedAt || createdAt,
    });

    ticketsCreated += 1;

    await ActivityLog.create([
      {
        ticket: ticket._id,
        actor: customer._id,
        action: ACTIVITY_TYPES.TICKET_CREATED,
        description: `${customer.name} created ${ticket.ticketNumber}`,
        isInternal: false,
        createdAt,
      },
      {
        ticket: ticket._id,
        actor: admin._id,
        action: ACTIVITY_TYPES.AGENT_ASSIGNED,
        description: `Assigned ${ticket.ticketNumber} to ${agent.name}`,
        metadata: { agentId: agent._id },
        isInternal: false,
        createdAt: new Date(createdAt.getTime() + 60 * 1000),
      },
    ]);

    await Comment.create([
      {
        ticket: ticket._id,
        author: agent._id,
        body: `Hi ${customer.name}, thanks for reaching out. I have started reviewing ${ticket.ticketNumber} and will keep you posted.`,
        isInternal: false,
        createdAt: new Date(createdAt.getTime() + 15 * 60 * 1000),
      },
      {
        ticket: ticket._id,
        author: agent._id,
        body: `Internal triage note: verified priority (${item.priority}) and checked recent service logs.`,
        isInternal: true,
        createdAt: new Date(createdAt.getTime() + 20 * 60 * 1000),
      },
    ]);

    if (ticketsCreated <= 6) {
      await Notification.create({
        recipient: agent._id,
        ticket: ticket._id,
        type: NOTIFICATION_TYPES.TICKET_ASSIGNED,
        title: `Ticket assigned: ${ticket.ticketNumber}`,
        message: `"${ticket.subject}" has been assigned to you.`,
        isRead: item.status === TICKET_STATUSES.CLOSED,
        createdAt,
      });
    }
  }

  console.log(
    `Development seed complete: ${usersCreated} users created, ${ticketsCreated} tickets created (existing records preserved).`
  );
  await disconnectDatabase();
}

seedDatabase().catch(async (error) => {
  console.error('Seed script failed:', error.message);
  await disconnectDatabase();
  process.exit(1);
});
