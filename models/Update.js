const mongoose = require('mongoose');

const UpdateSchema = new mongoose.Schema({
  version: { type: String, required: true },
  platform: { type: String, enum: ['windows', 'android'], required: true },
  fileUrl: { type: String, required: true }, // URL to MSIX or APK
  releaseNotes: { type: String },
  targetClients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Client' }], // Empty means 'All Clients'
  isCritical: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Update', UpdateSchema);
