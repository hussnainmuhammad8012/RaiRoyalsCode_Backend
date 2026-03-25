const Client = require('../models/Client');
const Update = require('../models/Update');
const Feedback = require('../models/Feedback');

const getClients = async (req, res) => {
  try {
    const clients = await Client.find().sort({ createdAt: -1 });
    res.json(clients);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const createClient = async (req, res) => {
  try {
    const client = new Client(req.body);
    await client.save();
    res.status(201).json(client);
  } catch (err) {
    res.status(400).json({ message: 'Error creating client', error: err.message });
  }
};

const updateClientStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, isRemoteBlocked, trialExpiryDate } = req.body;
    
    const client = await Client.findByIdAndUpdate(
      id, 
      { status, isRemoteBlocked, trialExpiryDate },
      { new: true }
    );
    
    if (!client) return res.status(404).json({ message: 'Client not found' });
    res.json(client);
  } catch (err) {
    res.status(500).json({ message: 'Error updating client', error: err.message });
  }
};

const verifyLicense = async (req, res) => {
  try {
    const { licenseKey, deviceId, currentVersion, platform, checkUpdate } = req.body;
    console.log(`[VERIFY REQUEST] Platform: ${platform} | Version: ${currentVersion} | Key: ${licenseKey}`);
    
    if (!licenseKey || !deviceId) {
      return res.status(400).json({ valid: false, message: 'License key and Device ID are required' });
    }

    // 1. Find Client (either by current key or the staged 'next' key from an update)
    let client = await Client.findOne({ licenseKey });
    let isKeyRotated = false;

    if (!client) {
      // Check if it's the nextLicenseKey (Update Activation)
      client = await Client.findOne({ nextLicenseKey: licenseKey });
      if (client) {
        console.log(`[KEY ROTATION] Client ${client.username} successfully activated new key: ${licenseKey}`);
        client.previousLicenseKey = client.licenseKey;
        client.licenseKey = client.nextLicenseKey;
        client.nextLicenseKey = undefined;
        isKeyRotated = true;

        // Log to update history
        client.updateHistory.push({
          version: currentVersion || 'Unknown',
          licenseKeyUsed: client.licenseKey,
          activatedAt: new Date()
        });
      }
    }

    if (!client && licenseKey !== 'COMPANION-GUEST') {
      return res.status(404).json({ valid: false, message: 'Invalid license key' });
    }

    // 2. Device Binding & Status (Only for real clients)
    if (client) {
      if (!client.deviceId) {
        client.deviceId = deviceId;
      } else if (client.deviceId !== deviceId) {
        return res.status(403).json({ 
          valid: false, 
          message: 'This license is already active on another device.' 
        });
      }

      // 3. Status & Block Check
      if (client.isRemoteBlocked) {
        return res.json({ valid: true, isBlocked: true, message: 'Your access has been blocked by the developer.' });
      }

      // Update version and last seen
      if (currentVersion) client.currentVersion = currentVersion;
      client.lastSeen = Date.now();
      await client.save();
    }

    // 4. Check for Available Updates (ONLY IF REQUESTED)
    let updateInfo = { available: false };
    
    if (checkUpdate) {
      // Logic: Look for latest update for this platform that targets this client (or everyone)
      const updateQuery = {
        platform: platform || 'windows',
        $or: [
          { targetClients: [] },
          { targetClients: { $size: 0 } }
        ]
      };
  
      if (client) {
        updateQuery.$or.push({ targetClients: client._id });
      }
  
      const availableUpdate = await Update.findOne(updateQuery).sort({ createdAt: -1 });
  
      if (availableUpdate) {
        const normalize = (v) => v ? v.toString().trim().toLowerCase().replace(/^v/, '') : '';
        const normalizedUpdateVersion = normalize(availableUpdate.version);
        const normalizedClientVersion = normalize(client?.currentVersion || currentVersion || '');
  
        console.log(`[DEBUG UPDATE] Client ID: ${client?._id || 'GUEST'} | Client Version: '${normalizedClientVersion}' | Latest Update Version: '${normalizedUpdateVersion}'`);
  
        if (normalizedUpdateVersion !== normalizedClientVersion) {
          if (client) {
            console.log(`[DEBUG UPDATE] Update REQUIRED for client ${client.username}`);
            // Provide update details + a new staged key for the next version
            if (!client.nextLicenseKey) {
              const crypto = require('crypto');
              client.nextLicenseKey = `RRC-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
              await client.save();
            }
          } else {
            console.log(`[DEBUG UPDATE] Update REQUIRED for GUEST DEVICE`);
          }
  
          updateInfo = {
            available: true,
            version: availableUpdate.version,
            url: availableUpdate.fileUrl,
            isCritical: availableUpdate.isCritical,
            releaseNotes: availableUpdate.releaseNotes,
            nextLicenseKey: client?.nextLicenseKey
          };
        }
      }
    }

    // 5. Trial Management Logic
    let isTrialExpired = false;
    let daysRemaining = null;

    if (client.status === 'trial') {
      const now = new Date();
      if (!client.trialExpiryDate || now > client.trialExpiryDate) {
        isTrialExpired = true;
      } else {
        daysRemaining = Math.ceil((client.trialExpiryDate - now) / (1000 * 60 * 60 * 24));
      }
    }

    res.json({
      valid: true,
      status: client.status,
      isBlocked: false,
      isTrialExpired,
      trialExpiryDate: client.trialExpiryDate,
      daysRemaining: daysRemaining,
      storeName: client.storeName,
      updateInfo: updateInfo,
      isKeyRotated: isKeyRotated
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const totalClients = await Client.countDocuments();
    const activeTrials = await Client.countDocuments({ status: 'trial', isRemoteBlocked: false });
    const blockedClients = await Client.countDocuments({ isRemoteBlocked: true });
    
    // Count feedback from another model if exists or just placeholder for now
    // Actually, I should check feedbackController
    const totalFeedback = await Feedback.countDocuments();
    const newFeedback = await Feedback.countDocuments({ isProcessed: false });

    res.json({
      totalClients,
      activeTrials,
      blockedClients,
      totalFeedback,
      newFeedback
    });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching stats', error: err.message });
  }
};

module.exports = { getClients, createClient, updateClientStatus, verifyLicense, getDashboardStats };
