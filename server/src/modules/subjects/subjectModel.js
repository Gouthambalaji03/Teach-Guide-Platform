import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    grade: {
      type: String,
      required: true,
      trim: true,
      default: 'Grade 10'
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
      default: '2026-2027'
    },
    templateVersion: {
      type: String,
      default: 'v1.0'
    },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active'
    }
  },
  {
    timestamps: true
  }
);

subjectSchema.index({ name: 1, grade: 1, academicYear: 1 }, { unique: true });

export const Subject = mongoose.model('Subject', subjectSchema);
