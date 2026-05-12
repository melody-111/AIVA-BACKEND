const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  action: {
    type: String,
    required: true
  },
  entityType: {
    type: String,
    enum: ['task', 'meeting', 'user', 'employee', 'ai_command'],
    required: true
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId
  },
  details: {
    type: mongoose.Schema.Types.Mixed
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient queries
logSchema.index({ userId: 1, timestamp: -1 });
logSchema.index({ entityType: 1, timestamp: -1 });

module.exports = mongoose.model('Log', logSchema);
