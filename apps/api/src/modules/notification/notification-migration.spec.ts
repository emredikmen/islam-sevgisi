import { readFileSync } from 'node:fs'; import { resolve } from 'node:path';
const migration = (name: string) => readFileSync(resolve(__dirname, `../../../../../database/liquibase/changelog/${name}`), 'utf8');
describe('notification migrations', () => {
  const devices = migration('043-extend-devices-for-push.yaml'); const preferences = migration('044-create-notification-preferences.yaml'); const reminders = migration('045-create-dhikr-reminders.yaml');
  it('reuses devices with provider, status, and last seen', () => { expect(devices).toContain('ALTER TABLE devices'); expect(devices).toContain('provider'); expect(devices).toContain('last_seen_at'); });
  it('prevents duplicate active push tokens with a partial unique index', () => expect(devices).toContain("CREATE UNIQUE INDEX uq_devices_active_push_token ON devices(push_token) WHERE push_token IS NOT NULL AND status = 'ACTIVE'"));
  it('limits provider and registration status', () => { expect(devices).toContain("provider IN ('FCM')"); expect(devices).toContain("status IN ('ACTIVE','INACTIVE')"); });
  it('uniquely stores opt-in state per user and supported type', () => { expect(preferences).toContain('UNIQUE (user_id, notification_type)'); expect(preferences).toContain("'DHIKR_REMINDER','PRAYER_REMINDER'"); expect(preferences).toContain('DEFAULT false'); });
  it('stores wall-clock time, timezone and bounded weekday mask', () => { expect(reminders).toContain('local_time time NOT NULL'); expect(reminders).toContain('timezone varchar(100) NOT NULL'); expect(reminders).toContain('days_of_week_mask BETWEEN 1 AND 127'); });
  it('contains no delivery, scheduler, or prayer schedule tables', () => { const all = devices + preferences + reminders; expect(all).not.toContain('notification_outbox'); expect(all).not.toContain('notification_history'); expect(all).not.toContain('prayer_reminder'); });
});
