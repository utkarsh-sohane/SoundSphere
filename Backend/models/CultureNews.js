import mongoose from 'mongoose';

const cultureNewsSchema = new mongoose.Schema({
  title: { type: String, required: true },
  summary: { type: String, required: true },
  content: { type: String, default: '' },
  category: {
    type: String,
    required: true,
    enum: ['music', 'viral', 'awards', 'drops', 'drama', 'fashion'],
    default: 'music',
  },
  source: { type: String, default: 'SoundSphere' },
  url: { type: String },          // Link to the original article
  image: { type: String },        // Article image from the feed
  author: { type: String },
  tags: [{ type: String }],
  isBreaking: { type: Boolean, default: false },
  publishedAt: { type: Date, default: Date.now },
  fetchedAt: { type: Date, default: Date.now },
});

cultureNewsSchema.index({ publishedAt: -1 });
cultureNewsSchema.index({ category: 1, publishedAt: -1 });
cultureNewsSchema.index({ url: 1 }, { unique: true, sparse: true });

export default mongoose.models.CultureNews || mongoose.model('CultureNews', cultureNewsSchema);
