import { generateIdempotencyKey, generateDeliveryId } from './idempotency.util';

describe('Idempotency Utils', () => {
  describe('generateIdempotencyKey', () => {
    it('should generate key for message.received', () => {
      const key = generateIdempotencyKey('message.received', { messageId: 'ABC123' });
      expect(key).toBe('msg_ABC123');
    });

    it('should keep fallback behavior for message.sent when messageId is missing', () => {
      const key = generateIdempotencyKey('message.sent', { id: 'ALT123' });
      expect(key).toBe('msg_unknown');
    });

    it('should generate key for message.ack', () => {
      const key = generateIdempotencyKey('message.ack', { messageId: 'ABC123', ack: 3 });
      expect(key).toBe('ack_ABC123_3');
    });

    it('should use default ack value when ack is missing', () => {
      const key = generateIdempotencyKey('message.ack', { messageId: 'ABC123' });
      expect(key).toBe('ack_ABC123_0');
    });

    it('should generate key for message.revoked', () => {
      const key = generateIdempotencyKey('message.revoked', { messageId: 'ABC123' });
      expect(key).toBe('rev_ABC123');
    });

    it('should generate key for session.status', () => {
      const key = generateIdempotencyKey('session.status', {
        sessionId: 'sess_1',
        status: 'CONNECTED',
      });
      expect(key).toBe('sess_sess_1_CONNECTED');
    });

    it('should generate deterministic key for session.qr', () => {
      const key = generateIdempotencyKey('session.qr', {
        sessionId: 'sess_1',
        qr: 'qr-value',
      });
      expect(key).toMatch(/^qr_sess_1_[a-f0-9]{12}$/);
    });

    it('should generate deterministic key for session.authenticated', () => {
      const key = generateIdempotencyKey('session.authenticated', {
        sessionId: 'sess_1',
        phone: '628123',
      });
      expect(key).toMatch(/^auth_sess_1_[a-f0-9]{12}$/);
    });

    it('should generate deterministic key for session.disconnected', () => {
      const key = generateIdempotencyKey('session.disconnected', {
        sessionId: 'sess_1',
        reason: 'network',
      });
      expect(key).toMatch(/^disc_sess_1_[a-f0-9]{12}$/);
    });

    it('should generate key for group.join', () => {
      const key = generateIdempotencyKey('group.join', {
        groupId: 'grp_1',
        participantId: 'user_1',
      });
      expect(key).toBe('grp_grp_1_user_1_join');
    });

    it('should generate key for group.leave', () => {
      const key = generateIdempotencyKey('group.leave', {
        groupId: 'grp_1',
        participantId: 'user_1',
      });
      expect(key).toBe('grp_grp_1_user_1_leave');
    });

    it('should generate deterministic key for group.update', () => {
      const key = generateIdempotencyKey('group.update', {
        groupId: 'grp_1',
        subject: 'New Subject',
      });
      expect(key).toMatch(/^grp_grp_1_update_[a-f0-9]{12}$/);
    });

    it('should normalize non-string primitives through toStr in fallback path', () => {
      const key = generateIdempotencyKey('custom.event', {
        count: 10,
        active: true,
      });
      expect(key).toMatch(/^evt_custom_event_[a-f0-9]{12}$/);
    });

    it('should generate fallback key for unknown events', () => {
      const key = generateIdempotencyKey('custom.event', {});
      expect(key).toMatch(/^evt_custom_event_[a-f0-9]{12}$/);
    });
  });

  describe('generateDeliveryId', () => {
    it('should generate unique delivery IDs', () => {
      const id1 = generateDeliveryId();
      const id2 = generateDeliveryId();

      expect(id1).toMatch(/^dlv_[a-f0-9-]{36}$/);
      expect(id2).toMatch(/^dlv_[a-f0-9-]{36}$/);
      expect(id1).not.toBe(id2);
    });
  });
});
