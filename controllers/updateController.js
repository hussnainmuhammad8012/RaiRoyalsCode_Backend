const Update = require('../models/Update');

const createUpdate = async (req, res) => {
  try {
    const { version, platform, releaseNotes, isCritical, targetClients } = req.body;
    
    // If a file was uploaded, generate a full absolute URL
    const protocol = req.headers['x-forwarded-proto'] || 'http';
    const host = req.get('host');
    const fileUrl = req.file ? `${protocol}://${host}/uploads/software/${req.file.filename}` : req.body.fileUrl;

    if (!fileUrl) {
      return res.status(400).json({ message: 'Software file or URL is required' });
    }

    const update = new Update({
      version,
      platform,
      fileUrl,
      releaseNotes,
      isCritical: isCritical === 'true' || isCritical === true,
      targetClients: targetClients ? JSON.parse(targetClients) : []
    });

    await update.save();
    res.status(201).json(update);
  } catch (err) {
    res.status(400).json({ message: 'Error creating update', error: err.message });
  }
};

const getUpdates = async (req, res) => {
  try {
    const updates = await Update.find().populate('targetClients', 'username storeName').sort({ createdAt: -1 });
    res.json(updates);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const deleteUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    const update = await Update.findByIdAndDelete(id);
    if (!update) return res.status(404).json({ message: 'Update not found' });
    res.json({ message: 'Update deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting update', error: err.message });
  }
};

module.exports = { createUpdate, getUpdates, deleteUpdate };
