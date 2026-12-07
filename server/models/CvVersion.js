import mongoose from 'mongoose';

const { Schema } = mongoose;

// A CV tailored to one job. `content` has the same shape as a career profile (plus a summary)
// and is validated with zod before it's saved, so a flexible Mixed type is fine here.
const cvVersionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    targetRole: { type: String, default: '' },
    jobDescription: { type: String, required: true },
    content: { type: Schema.Types.Mixed, required: true },
    atsScore: Number, // score of this tailored CV
    baseScore: Number, // score of the untailored profile for the same job, for comparison
    analysis: Schema.Types.Mixed, // breakdown, summary and tips from the last scoring
    addedSkills: { type: [String], default: [] }, // skills the AI added that the original profile didn't show
  },
  { timestamps: true }
);

export default mongoose.models.CvVersion || mongoose.model('CvVersion', cvVersionSchema);
