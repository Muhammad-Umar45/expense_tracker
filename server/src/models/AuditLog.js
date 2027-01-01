const mongoose = require('mongoose');

// A record of admin actions. The app only adds to it, never edits or deletes.
const auditSchema = new mongoose.Schema(
  {
    actorEmail: { type: String, required: true },
    action: {
      type: String,
      required: true,
      enum: ['suspended', 'activated', 'gave Pro to', 'removed Pro from', 'changed the settings of'],
    },
    // An account's email, or a plan name such as "the Pro plan"
    targetEmail: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('AuditLog', auditSchema);
