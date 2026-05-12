const express = require('express');
const router = express.Router();
const {
  processCommand,
  processVoiceInput,
  processVoiceInputHandler,
  generateSpeech,
  generateSummary
} = require('../controllers/aiController');
const { protect } = require('../middlewares/auth');

router.post('/command', protect, processCommand);
router.post('/voice', protect, processVoiceInput, processVoiceInputHandler);
router.post('/speech', protect, generateSpeech);
router.post('/summary', protect, generateSummary);

module.exports = router;
