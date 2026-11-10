import { AuditLog } from './auditModel.js';

export async function logAuditEvent({ action, entityType, entityId, performedBy, details, ipAddress }) {
  try {
    return await AuditLog.create({
      action,
      entityType,
      entityId: String(entityId),
      performedBy: performedBy || null,
      details: details || {},
      ipAddress: ipAddress || null,
      timestamp: new Date()
    });
  } catch (error) {
    // Non-fatal logging error
    console.error('[AuditLog] Failed to record audit log:', error.message);
    return null;
  }
}
