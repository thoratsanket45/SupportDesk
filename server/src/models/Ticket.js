import mongoose from 'mongoose';
import { TICKET_CATEGORIES, TICKET_PRIORITY_LIST, TICKET_STATUS_LIST, TICKET_STATUSES } from '../constants/enums.js';

const { Schema } = mongoose;

const counterSchema = new Schema(
  { _id: String, sequence: { type: Number, required: true, default: 0 } },
  { versionKey: false, collection: 'ticket_number_counters' },
);
const TicketNumberCounter = mongoose.models.TicketNumberCounter
  || mongoose.model('TicketNumberCounter', counterSchema);

const satisfactionRatingSchema = new Schema(
  {
    score: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    feedback: { type: String, trim: true, maxlength: 1000, default: '' },
    ratedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const ticketSchema = new Schema(
  {
    ticketNumber: { type: String, required: true, unique: true, trim: true },
    subject: { type: String, required: true, trim: true, minlength: 5, maxlength: 200 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    category: { type: String, required: true, enum: TICKET_CATEGORIES },
    priority: { type: String, required: true, enum: TICKET_PRIORITY_LIST, default: 'Medium' },
    status: { type: String, required: true, enum: TICKET_STATUS_LIST, default: TICKET_STATUSES.OPEN },
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedAgent: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    slaDeadline: { type: Date, required: true },
    resolutionSummary: { type: String, trim: true, maxlength: 2000, default: '' },
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    satisfactionRating: { type: satisfactionRatingSchema, default: null },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

ticketSchema.pre('validate', async function assignTicketNumber() {
  if (this.ticketNumber) return;

  let counter;
  try {
    counter = await TicketNumberCounter.findOneAndUpdate(
      { _id: 'ticketNumber' },
      { $inc: { sequence: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    // Concurrent first use can race on the counter's _id; retry the atomic increment.
    if (error?.code !== 11000) throw error;
    counter = await TicketNumberCounter.findOneAndUpdate(
      { _id: 'ticketNumber' },
      { $inc: { sequence: 1 } },
      { new: true },
    );
  }

  this.ticketNumber = `TKT-${String(counter.sequence).padStart(6, '0')}`;
});

ticketSchema.index({ customer: 1, isDeleted: 1, createdAt: -1 });
ticketSchema.index({ assignedAgent: 1, status: 1, isDeleted: 1 });
ticketSchema.index({ status: 1, priority: 1, isDeleted: 1 });
ticketSchema.index({ slaDeadline: 1, status: 1, isDeleted: 1 });
ticketSchema.index({ subject: 'text', ticketNumber: 'text' });

const Ticket = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
export default Ticket;
