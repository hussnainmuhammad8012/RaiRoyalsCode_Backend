const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const authController = require('../controllers/authController');
const clientController = require('../controllers/clientController');
const feedbackController = require('../controllers/feedbackController');
const updateController = require('../controllers/updateController');
const fs = require('fs');

// Multer Storage for Feedback Attachments
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Multer Storage for Software updates (MSIX, APK)
const softwareStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/software/';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // Keep original name but prefix with version to avoid collisions
    cb(null, `${Date.now()}_${file.originalname}`);
  }
});
const uploadSoftware = multer({ storage: softwareStorage });

const auth = require('../middleware/authMiddleware');

// Public Routes (Desktop App API)
router.post('/verify-license', clientController.verifyLicense);
router.post('/submit-feedback', upload.array('attachments'), feedbackController.submitFeedback);

// Admin Routes (Management Dashboard) - Protected by JWT
router.get('/admin/setup-first-account', authController.setupFirstAdmin);
router.post('/admin/login', authController.login);
router.get('/admin/stats', auth, clientController.getDashboardStats);
router.get('/clients', auth, clientController.getClients);
router.post('/clients', auth, clientController.createClient);
router.put('/clients/:id', auth, clientController.updateClientStatus);
router.get('/feedback', auth, feedbackController.getAllFeedback);
router.put('/feedback/:id', auth, feedbackController.updateFeedbackStatus);

// Update Management
router.get('/admin/updates', auth, updateController.getUpdates);
router.post('/admin/updates', auth, uploadSoftware.single('softwareFile'), updateController.createUpdate);
router.delete('/admin/updates/:id', auth, updateController.deleteUpdate);

module.exports = router;
