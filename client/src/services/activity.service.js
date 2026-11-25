import storage, { STORAGE_KEYS } from './storage';
import { generateId } from '../utils/crypto';
import api from './api';

class ActivityService {
  getAll() {
    const logs = storage.getAll(STORAGE_KEYS.ACTIVITY_LOGS);
    return logs
      .map((log) => ({
        ...log,
        userName: log.userName || log.actorName || log.userId?.name || 'System',
        userRole: log.userRole || log.actorRole || log.userId?.role || 'system',
      }))
      .sort((a, b) => new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt));
  }

  getRecent(limit = 10) {
    const logs = this.getAll();
    return logs.slice(0, limit);
  }

  log(actor, action, details) {
    const entry = {
      id: generateId('act'),
      timestamp: new Date().toISOString(),
      actorId: actor?.id || actor?._id || 'system',
      actorName: actor?.name || 'System',
      actorRole: actor?.role || 'system',
      userId: actor?.id || actor?._id || 'system',
      userName: actor?.name || 'System',
      userRole: actor?.role || 'system',
      action,
      details,
    };
    return storage.insert(STORAGE_KEYS.ACTIVITY_LOGS, entry);
  }
}

export const activityService = new ActivityService();
export default activityService;
