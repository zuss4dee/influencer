import { isTimestampWithinLocalDate } from './scheduler';

/**
 * Integration Test Suite for Ireland Timezone Shifts (Europe/Dublin).
 * Verifies that standard Daylight Saving shifts (GMT to BST in March and BST to GMT in October)
 * resolve to the correct logical calendar day for the creator.
 */
export function runTimezoneTests() {
  console.log('--- STARTING TIMEZONE SHIFT VALIDATION TESTS ---');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  // --- CASE 1: BST (Summer Time, UTC+1) March Shift ---
  // March 29, 2026: DST starts at 01:00 UTC. 00:30 UTC is still GMT (00:30 local).
  // 01:30 UTC is BST (02:30 local).
  
  // Post made at 23:30 UTC on March 29 is 00:30 local on March 30.
  // It should NOT fall in March 29 local.
  const summerPostTimeUTC = '2026-03-29T23:30:00Z'; 
  assert(
    isTimestampWithinLocalDate(summerPostTimeUTC, '2026-03-30', 'Europe/Dublin') === true,
    'Post at 23:30 UTC on March 29 parses to March 30 local (due to +1 BST offset)'
  );
  assert(
    isTimestampWithinLocalDate(summerPostTimeUTC, '2026-03-29', 'Europe/Dublin') === false,
    'Post at 23:30 UTC on March 29 does NOT count towards March 29 local'
  );

  // --- CASE 2: GMT (Winter Time, UTC+0) October Shift ---
  // October 25, 2026: DST ends at 02:00 BST.
  // Post made at 23:30 UTC on October 25 is 23:30 local on October 25.
  const winterPostTimeUTC = '2026-10-25T23:30:00Z';
  assert(
    isTimestampWithinLocalDate(winterPostTimeUTC, '2026-10-25', 'Europe/Dublin') === true,
    'Post at 23:30 UTC on October 25 parses to October 25 local (due to +0 GMT offset)'
  );
  assert(
    isTimestampWithinLocalDate(winterPostTimeUTC, '2026-10-26', 'Europe/Dublin') === false,
    'Post at 23:30 UTC on October 25 does NOT bleed into October 26'
  );

  // --- CASE 3: Mid-Day Validation ---
  const standardPostTime = '2026-05-20T12:00:00Z'; // Mid-day BST
  assert(
    isTimestampWithinLocalDate(standardPostTime, '2026-05-20', 'Europe/Dublin') === true,
    'Mid-day UTC post parses to correct local calendar date'
  );

  console.log(`\nTimezone Validation Summary: Passed: ${passed}, Failed: ${failed}`);
  return { passed, failed };
}

// Automatically execute if run directly
if (typeof process !== 'undefined' && process.env.NODE_ENV === 'test') {
  runTimezoneTests();
}
