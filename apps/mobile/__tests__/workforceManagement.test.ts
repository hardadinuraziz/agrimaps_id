import { describe, it, expect, jest, beforeEach } from '@jest/globals';

describe('Workforce Management - Worker Types', () => {
  const VALID_STATUSES: Array<'active' | 'inactive' | 'on_leave'> = [
    'active',
    'inactive',
    'on_leave',
  ];

  it('defines all valid worker statuses', () => {
    expect(VALID_STATUSES).toHaveLength(3);
    expect(VALID_STATUSES).toContain('active');
    expect(VALID_STATUSES).toContain('inactive');
    expect(VALID_STATUSES).toContain('on_leave');
  });

  it('validates worker status values', () => {
    const isValidStatus = (status: string): status is 'active' | 'inactive' | 'on_leave' => {
      return VALID_STATUSES.includes(status as any);
    };
    expect(isValidStatus('active')).toBe(true);
    expect(isValidStatus('inactive')).toBe(true);
    expect(isValidStatus('on_leave')).toBe(true);
    expect(isValidStatus('invalid')).toBe(false);
  });

  it('maps status to Indonesian label', () => {
    const labels: Record<string, string> = {
      active: 'Aktif',
      inactive: 'Tidak Aktif',
      on_leave: 'Cuti',
    };
    expect(labels['active']).toBe('Aktif');
    expect(labels['inactive']).toBe('Tidak Aktif');
    expect(labels['on_leave']).toBe('Cuti');
  });
});

describe('Workforce Management - Task Types', () => {
  const VALID_TASK_STATUSES: Array<'pending' | 'in_progress' | 'completed' | 'cancelled'> = [
    'pending',
    'in_progress',
    'completed',
    'cancelled',
  ];

  const VALID_PRIORITIES: Array<'low' | 'medium' | 'high'> = [
    'low',
    'medium',
    'high',
  ];

  it('defines all valid task statuses', () => {
    expect(VALID_TASK_STATUSES).toHaveLength(4);
    expect(VALID_TASK_STATUSES).toContain('pending');
    expect(VALID_TASK_STATUSES).toContain('in_progress');
    expect(VALID_TASK_STATUSES).toContain('completed');
    expect(VALID_TASK_STATUSES).toContain('cancelled');
  });

  it('defines all valid priorities', () => {
    expect(VALID_PRIORITIES).toHaveLength(3);
    expect(VALID_PRIORITIES).toContain('low');
    expect(VALID_PRIORITIES).toContain('medium');
    expect(VALID_PRIORITIES).toContain('high');
  });

  it('maps task status to Indonesian label', () => {
    const labels: Record<string, string> = {
      pending: 'Tertunda',
      in_progress: 'Sedang Berlangsung',
      completed: 'Selesai',
      cancelled: 'Dibatalkan',
    };
    expect(labels['pending']).toBe('Tertunda');
    expect(labels['completed']).toBe('Selesai');
  });

  it('maps priority to Indonesian label', () => {
    const labels: Record<string, string> = {
      low: 'Rendah',
      medium: 'Sedang',
      high: 'Tinggi',
    };
    expect(labels['low']).toBe('Rendah');
    expect(labels['high']).toBe('Tinggi');
  });
});

describe('Workforce Management - Attendance Types', () => {
  it('tracks check-in and check-out states', () => {
    type AttendanceState = 'not_checked_in' | 'checked_in' | 'checked_out';

    const getState = (
      checkInTime: string | null,
      checkOutTime: string | null,
    ): AttendanceState => {
      if (checkOutTime) return 'checked_out';
      if (checkInTime) return 'checked_in';
      return 'not_checked_in';
    };

    expect(getState(null, null)).toBe('not_checked_in');
    expect(getState('2026-01-01T08:00:00Z', null)).toBe('checked_in');
    expect(getState('2026-01-01T08:00:00Z', '2026-01-01T17:00:00Z')).toBe('checked_out');
  });
});

describe('Workforce Management - Dedup Key Logic', () => {
  const dedupKey = (
    method: string,
    path: string,
    body: unknown,
  ): string => `${method}:${path}:${JSON.stringify(body)}`;

  it('same worker create produces same dedup key', () => {
    const body = {
      name: 'Budi',
      role: 'field_worker',
      organization_id: 'org_1',
    };
    const key1 = dedupKey('POST', '/workers', body);
    const key2 = dedupKey('POST', '/workers', body);
    expect(key1).toBe(key2);
  });

  it('different workers produce different dedup keys', () => {
    const body1 = { name: 'Budi', role: 'field_worker' };
    const body2 = { name: 'Siti', role: 'supervisor' };
    expect(dedupKey('POST', '/workers', body1)).not.toBe(
      dedupKey('POST', '/workers', body2),
    );
  });

  it('task dedup key includes worker assignment', () => {
    const body1 = { title: 'Panen', worker_id: 'wrk_1' };
    const body2 = { title: 'Panen', worker_id: 'wrk_2' };
    expect(dedupKey('POST', '/tasks', body1)).not.toBe(
      dedupKey('POST', '/tasks', body2),
    );
  });
});

describe('Workforce Management - Dashboard Stats', () => {
  it('counts active workers correctly', () => {
    const workers: Array<{ status: string }> = [
      { status: 'active' },
      { status: 'active' },
      { status: 'inactive' },
      { status: 'on_leave' },
    ];
    const activeCount = workers.filter((w) => w.status === 'active').length;
    expect(activeCount).toBe(2);
  });

  it('counts pending tasks correctly', () => {
    const tasks: Array<{ status: string }> = [
      { status: 'pending' },
      { status: 'pending' },
      { status: 'completed' },
      { status: 'in_progress' },
    ];
    const pendingCount = tasks.filter((t) => t.status === 'pending').length;
    const completedCount = tasks.filter((t) => t.status === 'completed').length;
    expect(pendingCount).toBe(2);
    expect(completedCount).toBe(1);
  });

  it('counts checked-in workers for today', () => {
    const today = '2026-01-01';
    const attendance: Array<{ date: string; checkInTime: string | null }> = [
      { date: today, checkInTime: '2026-01-01T08:00:00Z' },
      { date: today, checkInTime: null },
      { date: '2026-01-02', checkInTime: '2026-01-02T08:00:00Z' },
    ];
    const checkedIn = attendance.filter(
      (a) => a.date === today && a.checkInTime,
    ).length;
    expect(checkedIn).toBe(1);
  });
});
