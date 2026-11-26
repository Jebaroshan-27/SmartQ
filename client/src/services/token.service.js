import storage, { STORAGE_KEYS } from './storage';
import { generateId, generateTokenNumber } from '../utils/crypto';
import notificationService from './notification.service';
import activityService from './activity.service';
import api from './api';

const getRefId = (val) => {
  if (!val) return '';
  if (typeof val === 'object') return String(val._id || val.id || '');
  return String(val);
};

class TokenService {
  getAll() {
    return storage.getAll(STORAGE_KEYS.TOKENS);
  }

  getById(id) {
    return storage.getById(STORAGE_KEYS.TOKENS, id);
  }

  getByCustomer(customerId) {
    const targetId = getRefId(customerId);
    return storage.query(
      STORAGE_KEYS.TOKENS,
      (t) => getRefId(t.customerId) === targetId
    );
  }

  getByBranch(branchId) {
    const targetId = getRefId(branchId);
    return storage.query(
      STORAGE_KEYS.TOKENS,
      (t) => getRefId(t.branchId) === targetId
    );
  }

  getByOrganization(organizationId) {
    const targetId = getRefId(organizationId);
    return storage.query(
      STORAGE_KEYS.TOKENS,
      (t) => getRefId(t.organizationId) === targetId
    );
  }

  // Live queue list for staff and customer tracking
  getLiveQueue(branchId, serviceId = null) {
    const tokens = this.getByBranch(branchId);
    const targetServiceId = serviceId ? getRefId(serviceId) : '';
    return tokens.filter((t) => {
      const matchService = targetServiceId ? getRefId(t.serviceId) === targetServiceId : true;
      return matchService && (t.status === 'waiting' || t.status === 'serving' || t.status === 'called');
    });
  }

  // Recalculate queue positions for all waiting tokens in a branch
  recalculateQueuePositions(branchId, serviceId = null) {
    const allTokens = storage.getAll(STORAGE_KEYS.TOKENS);
    const targetBranchId = getRefId(branchId);
    const targetServiceId = serviceId ? getRefId(serviceId) : '';
    const waitingTokens = allTokens
      .filter((t) => {
        const matchBranch = getRefId(t.branchId) === targetBranchId;
        const matchService = targetServiceId ? getRefId(t.serviceId) === targetServiceId : true;
        return matchBranch && matchService && t.status === 'waiting';
      })
      .sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt));

    const updatedTokens = allTokens.map((t) => {
      const index = waitingTokens.findIndex((wt) => (wt.id || wt._id) === (t.id || t._id));
      if (index !== -1) {
        const position = index + 1;
        const estDuration = t.estimatedDurationMinutes || 15;
        const estWait = (position - 1) * estDuration;
        return {
          ...t,
          queuePosition: position,
          estimatedWaitMinutes: estWait,
        };
      }
      return t;
    });

    storage.set(STORAGE_KEYS.TOKENS, updatedTokens);
  }

  // Book a new token
  async bookToken({
    organizationId,
    branchId,
    serviceId,
    customerId,
    customerName,
    customerPhone,
    customerEmail,
    notes = '',
  }) {
    // 1. Try backend MongoDB API
    try {
      const response = await api.post('/tokens/book', {
        organizationId,
        branchId,
        serviceId,
        customerId,
        customerName,
        customerPhone,
        customerEmail,
        notes,
      });

      if (response?.data) {
        const doc = response.data;
        const normalized = {
          ...doc,
          id: doc._id || doc.id,
          organizationName: doc.organizationId?.name || 'Organization',
          branchName: doc.branchId?.name || 'Main Branch',
          serviceName: doc.serviceId?.name || 'General Service',
          branchId: doc.branchId?._id || doc.branchId || branchId,
          serviceId: doc.serviceId?._id || doc.serviceId || serviceId,
          organizationId: doc.organizationId?._id || doc.organizationId || organizationId,
        };
        storage.insert(STORAGE_KEYS.TOKENS, normalized);
        return normalized;
      }
    } catch (err) {
      if (
        err.code === 'TOKEN_LIMIT_REACHED' ||
        err.errors?.code === 'TOKEN_LIMIT_REACHED' ||
        err.data?.code === 'TOKEN_LIMIT_REACHED' ||
        err.response?.data?.code === 'TOKEN_LIMIT_REACHED' ||
        err.status === 403 ||
        err.response?.status === 403
      ) {
        throw new Error(
          err.message ||
            err.response?.data?.message ||
            'This organization has reached its queue registration limit. Online token booking is currently paused. Please contact the facility or check back later.'
        );
      }
      console.warn('API token booking notice:', err.message);
    }

    // 2. Local fallback if server unreachable
    const services = storage.getAll(STORAGE_KEYS.SERVICES);
    const service = services.find((s) => String(s.id) === String(serviceId));
    const prefix = service?.tokenPrefix || service?.prefixLetter || service?.name?.charAt(0) || 'A';
    const estDuration = Number(service?.estimatedDurationMinutes) || 15;

    const today = new Date().toDateString();
    const branchTokens = this.getByBranch(branchId);
    const todayBranchTokens = branchTokens.filter(
      (t) => new Date(t.bookedAt).toDateString() === today
    );
    const nextSeq = todayBranchTokens.length + 1;
    const tokenNumber = generateTokenNumber(prefix, nextSeq);

    const currentWaiting = branchTokens.filter(
      (t) => t.status === 'waiting' && String(t.serviceId) === String(serviceId)
    );
    const initialPosition = currentWaiting.length + 1;
    const estWaitMinutes = currentWaiting.length * estDuration;

    const orgs = storage.getAll(STORAGE_KEYS.ORGANIZATIONS);
    const org = orgs.find((o) => String(o.id) === String(organizationId));
    const branches = storage.getAll(STORAGE_KEYS.BRANCHES);
    const branch = branches.find((b) => String(b.id) === String(branchId));

    const newToken = {
      id: generateId('tkn'),
      tokenNumber,
      organizationId,
      organizationName: org?.name || 'Organization',
      branchId,
      branchName: branch?.name || 'Main Branch',
      serviceId,
      serviceName: service?.name || 'General Service',
      estimatedDurationMinutes: estDuration,
      customerId,
      customerName: customerName || 'Customer',
      customerPhone: customerPhone || '',
      customerEmail: customerEmail || '',
      counterId: null,
      counterName: '',
      staffId: null,
      staffName: '',
      status: 'waiting',
      queuePosition: initialPosition,
      estimatedWaitMinutes: estWaitMinutes,
      notes: notes || '',
      bookedAt: new Date().toISOString(),
      calledAt: null,
      completedAt: null,
    };

    storage.insert(STORAGE_KEYS.TOKENS, newToken);

    notificationService.createNotification({
      userId: customerId,
      title: `Token ${tokenNumber} Booked`,
      message: `Your token ${tokenNumber} for ${service?.name || 'service'} at ${org?.name || 'the branch'} is booked. Current position: #${initialPosition}.`,
      type: 'queue_update',
      link: `/customer/tracking?tokenId=${newToken.id}`,
    });

    activityService.log(
      { id: customerId, name: customerName, role: 'customer' },
      'BOOK_TOKEN',
      `Booked token ${tokenNumber} for ${service?.name} at ${branch?.name}.`
    );

    return newToken;
  }

  // Staff calls next waiting token
  async callNext(branchId, counterId, staffUser, serviceId = null) {
    try {
      const response = await api.post('/queue/call-next', {
        counterId,
      });

      if (response?.data?.token) {
        const token = response.data.token;
        const norm = {
          ...token,
          id: token._id || token.id,
          organizationId: getRefId(token.organizationId) || undefined,
          branchId: getRefId(token.branchId) || branchId,
          serviceId: getRefId(token.serviceId) || undefined,
          serviceName: token.serviceId?.name || token.serviceName,
          counterId,
          counterName: response.data.counter?.name || `Counter ${response.data.counter?.counterNumber || 1}`,
          staffId: staffUser.id || staffUser._id,
          staffName: staffUser.name,
        };
        storage.update(STORAGE_KEYS.TOKENS, norm.id, norm);
        return norm;
      }
    } catch {
      // Fallback
    }

    const branchTokens = this.getByBranch(branchId);
    const waitingTokens = branchTokens
      .filter((t) => {
        const matchService = serviceId ? String(t.serviceId) === String(serviceId) : true;
        return matchService && t.status === 'waiting';
      })
      .sort((a, b) => new Date(a.bookedAt) - new Date(b.bookedAt));

    if (waitingTokens.length === 0) {
      throw new Error('No waiting tokens in the queue.');
    }

    const nextToken = waitingTokens[0];
    const counters = storage.getAll(STORAGE_KEYS.COUNTERS);
    const counter = counters.find((c) => String(c.id || c._id) === String(counterId));

    const updatedToken = storage.update(STORAGE_KEYS.TOKENS, nextToken.id, {
      status: 'serving',
      counterId: counter?.id || counterId,
      counterName: counter?.name || `Counter ${counter?.counterNumber || 1}`,
      staffId: staffUser.id,
      staffName: staffUser.name,
      calledAt: new Date().toISOString(),
      queuePosition: 0,
      estimatedWaitMinutes: 0,
    });

    if (counter) {
      storage.update(STORAGE_KEYS.COUNTERS, counter.id, {
        currentTokenId: nextToken.id,
        staffId: staffUser.id,
        status: 'serving',
      });
    }

    this.recalculateQueuePositions(branchId, serviceId);

    notificationService.createNotification({
      userId: nextToken.customerId,
      title: `Token ${nextToken.tokenNumber} Called!`,
      message: `Please proceed to ${counter?.name || 'the counter'}. You are now being served!`,
      type: 'queue_update',
      link: `/customer/tracking?tokenId=${nextToken.id}`,
    });

    activityService.log(
      staffUser,
      'CALL_TOKEN',
      `Called token ${nextToken.tokenNumber} to ${counter?.name || 'Counter'}.`
    );

    return updatedToken;
  }

  // Staff completes serving current token
  async completeToken(tokenId, staffUser) {
    try {
      await api.post(`/queue/complete/${tokenId}`);
    } catch {
      // Fallback
    }

    const token = this.getById(tokenId);
    if (!token) throw new Error('Token not found.');

    const updated = storage.update(STORAGE_KEYS.TOKENS, tokenId, {
      status: 'completed',
      completedAt: new Date().toISOString(),
    });

    if (token.counterId) {
      storage.update(STORAGE_KEYS.COUNTERS, token.counterId, {
        currentTokenId: null,
        status: 'open',
      });
    }

    this.recalculateQueuePositions(token.branchId, token.serviceId);

    notificationService.createNotification({
      userId: token.customerId,
      title: `Token ${token.tokenNumber} Completed`,
      message: `Your service for token ${token.tokenNumber} has been completed. Thank you!`,
      type: 'queue_update',
      link: `/customer/history`,
    });

    activityService.log(
      staffUser,
      'COMPLETE_TOKEN',
      `Completed token ${token.tokenNumber}.`
    );

    return updated;
  }

  // Staff skips token
  async skipToken(tokenId, staffUser, reason = 'Customer did not show up') {
    try {
      await api.post(`/queue/no-show/${tokenId}`);
    } catch {
      // Fallback
    }

    const token = this.getById(tokenId);
    if (!token) throw new Error('Token not found.');

    const updated = storage.update(STORAGE_KEYS.TOKENS, tokenId, {
      status: 'skipped',
      notes: reason,
    });

    if (token.counterId) {
      storage.update(STORAGE_KEYS.COUNTERS, token.counterId, {
        currentTokenId: null,
      });
    }

    this.recalculateQueuePositions(token.branchId, token.serviceId);

    notificationService.createNotification({
      userId: token.customerId,
      title: `Token ${token.tokenNumber} Skipped`,
      message: `Your token ${token.tokenNumber} was marked as skipped. Reason: ${reason}.`,
      type: 'queue_update',
      link: `/customer/my-tokens`,
    });

    activityService.log(
      staffUser,
      'SKIP_TOKEN',
      `Skipped token ${token.tokenNumber}. Reason: ${reason}.`
    );

    return updated;
  }

  // Customer cancels token
  async cancelToken(tokenId, customerUser) {
    try {
      await api.patch(`/tokens/${tokenId}/cancel`);
    } catch {
      // Fallback
    }

    const token = this.getById(tokenId);
    if (!token) throw new Error('Token not found.');

    if (token.status !== 'waiting') {
      throw new Error('Only waiting tokens can be cancelled.');
    }

    const updated = storage.update(STORAGE_KEYS.TOKENS, tokenId, {
      status: 'cancelled',
      notes: 'Cancelled by customer.',
    });

    this.recalculateQueuePositions(token.branchId, token.serviceId);

    activityService.log(
      customerUser,
      'CANCEL_TOKEN',
      `Customer cancelled token ${token.tokenNumber}.`
    );

    return updated;
  }
}

export const tokenService = new TokenService();
export default tokenService;
