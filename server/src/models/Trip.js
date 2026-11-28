import mongoose from 'mongoose';
const { Schema } = mongoose;

const destinationSchema = new Schema({
  placeId: String,
  name: { type: String, required: true, trim: true },
  address: String,
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  rating: Number,
  ratingCount: Number,
  notes: { type: String, default: '' },
});

const activitySchema = new Schema({
  title: { type: String, required: true, trim: true },
  date: { type: String, required: true },          // YYYY-MM-DD
  time: { type: String, default: '09:00' },        // HH:mm
  destinationId: { type: Schema.Types.ObjectId, default: null },
  estimatedCost: { type: Number, default: 0, min: 0 },
  actualCost: { type: Number, default: null, min: 0 }, // null = not spent yet
  notes: { type: String, default: '' },
});

const documentSchema = new Schema({
  originalName: String,
  filename: String,
  mimetype: String,
  size: Number,
  uploadedAt: { type: Date, default: Date.now },
});

const tripSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    budget: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    destinations: [destinationSchema],
    activities: [activitySchema],
    documents: [documentSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Trip', tripSchema);
