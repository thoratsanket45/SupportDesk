import mongoose from 'mongoose';
import { USER_ROLE_LIST, USER_ROLES } from '../constants/enums.js';

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLE_LIST, default: USER_ROLES.CUSTOMER, required: true },
    department: { type: String, trim: true, maxlength: 80, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    isActive: { type: Boolean, default: true },
    lastAssignedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: { transform: stripPrivateFields },
    toObject: { transform: stripPrivateFields },
  },
);

function stripPrivateFields(_doc, ret) {
  delete ret.passwordHash;
  delete ret.__v;
  return ret;
}

userSchema.index({ role: 1, isActive: 1 });

const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
