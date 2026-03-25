const mongoose = require('mongoose');

const ClientSchema = new mongoose.Schema({
  username: { type: String, required: true },
  email: { type: String }, // Optional for now
  licenseKey: { type: String, required: true, unique: true },
  status: { 
    type: String, 
    enum: ['trial', 'active', 'blocked'], 
    default: 'trial' 
  },
  trialStartDate: { type: Date, default: Date.now },
  trialExpiryDate: { type: Date },
  isRemoteBlocked: { type: Boolean, default: false },
  storeName: { type: String, required: true },
  deviceId: { type: String }, // Hardware ID binding
  currentVersion: { type: String, default: '1.0.0' },
  nextLicenseKey: { type: String },
  previousLicenseKey: { type: String },
  lastSeen: { type: Date, default: Date.now },
  updateHistory: [{
    version: { type: String },
    licenseKeyUsed: { type: String },
    activatedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Client', ClientSchema);
