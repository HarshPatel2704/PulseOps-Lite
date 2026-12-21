import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    source: { type: String, trim: true, maxlength: 100, default: 'system' },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'low'],
      required: true,
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['new', 'acknowledged', 'resolved'],
      default: 'new',
      required: true,
    },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    deduplicationKey: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

alertSchema.index({ service: 1, deduplicationKey: 1 });
alertSchema.index({ severity: 1, status: 1, createdAt: -1 });

export default mongoose.model('Alert', alertSchema);
