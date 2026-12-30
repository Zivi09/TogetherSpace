import test from 'node:test';
import assert from 'node:assert/strict';

// Pure logic tests matching storage.ts & todosStore.ts behavior
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function computeNextDate(currentDateStr, recurrence) {
  const base = currentDateStr ? new Date(currentDateStr + 'T12:00:00') : new Date();
  if (recurrence === 'daily') base.setDate(base.getDate() + 1);
  else if (recurrence === 'weekly') base.setDate(base.getDate() + 7);
  else if (recurrence === 'monthly') base.setMonth(base.getMonth() + 1);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

test('generateUUID produces valid v4 UUID format', () => {
  const id = generateUUID();
  assert.match(
    id,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  );
});

test('computeNextDate advances daily, weekly, and monthly correctly', () => {
  assert.equal(computeNextDate('2026-12-29', 'daily'), '2026-12-30');
  assert.equal(computeNextDate('2026-12-29', 'weekly'), '2027-01-05');
  assert.equal(computeNextDate('2026-12-15', 'monthly'), '2027-01-15');
});
