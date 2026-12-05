import mongoose from 'mongoose';

const { Schema } = mongoose;
const text = { type: String, default: '' };

// The career profile is the "single source of truth" every CV version is built from.
const profileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: text,
    headline: text,
    contact: {
      email: text,
      phone: text,
      location: text,
      links: [String],
    },
    skills: [String],
    education: [
      new Schema(
        { institution: text, degree: text, startDate: text, endDate: text, details: text },
        { _id: false }
      ),
    ],
    experience: [
      new Schema(
        { company: text, role: text, startDate: text, endDate: text, bullets: [String] },
        { _id: false }
      ),
    ],
    projects: [
      new Schema({ name: text, description: text, tech: [String], link: text }, { _id: false }),
    ],
  },
  { timestamps: true }
);

export default mongoose.models.Profile || mongoose.model('Profile', profileSchema);
