import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    environment: {
      type: String,
      enum: ['development', 'staging', 'production'],
      default: 'production',
      required: true,
    },
    status: {
      type: String,
      enum: ['operational', 'degraded', 'down'],
      default: 'operational',
      required: true,
    },
    owner: { type: String, trim: true, maxlength: 100, default: '' },
  },
  { timestamps: true }
);

serviceSchema.index({ environment: 1, status: 1 });

export default mongoose.model('Service', serviceSchema);
