import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 3000 },
    isInternal: { type: Boolean, default: false },
  },
  { timestamps: true },
);

commentSchema.index({ ticket: 1, createdAt: 1 });
commentSchema.index({ ticket: 1, isInternal: 1, createdAt: 1 });

const Comment = mongoose.models.Comment || mongoose.model('Comment', commentSchema);
export default Comment;
