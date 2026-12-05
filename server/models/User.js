import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }, // never store the plain password
  },
  { timestamps: true }
);

// Reuse the model if it already exists (serverless functions can reload modules).
export default mongoose.models.User || mongoose.model('User', userSchema);
