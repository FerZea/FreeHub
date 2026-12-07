import { Schema, model, type Types } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
});

export const UserModel = model('User', userSchema, 'users');

export function userProfile(user: { _id: Types.ObjectId; name: string; email: string; role: string }) {
  return { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
}
