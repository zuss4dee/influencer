/**
 * Timezone Scheduler Helpers
 * Encapsulates BST/GMT timezone shifts for Ireland (Europe/Dublin).
 * Relies strictly on standard Intl APIs to ensure zero-dependency, bulletproof timezone calculations.
 */

/**
 * Returns "YYYY-MM-DD" in the user's configured timezone.
 * @param timezone The IANA timezone string (default: 'Europe/Dublin')
 * @returns string formatted as YYYY-MM-DD
 */
export function getLocalCurrentDate(timezone: string = 'Europe/Dublin'): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(new Date());
  } catch (error) {
    console.error(`Invalid timezone specified: ${timezone}, defaulting to Europe/Dublin`, error);
    // Fallback to Europe/Dublin
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Dublin',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(new Date());
  }
}

/**
 * Verifies if a given UTC timestamp falls on a target local calendar day.
 * Handles daylight saving transitions correctly because the Date object's UTC value 
 * is formatted directly in the target timezone context.
 * 
 * @param timestamp ISO string or Date object representing the Meta API media post time
 * @param targetLocalDateStr The logical date to verify against (formatted as YYYY-MM-DD)
 * @param timezone The IANA timezone string (default: 'Europe/Dublin')
 * @returns boolean
 */
export function isTimestampWithinLocalDate(
  timestamp: string | Date,
  targetLocalDateStr: string,
  timezone: string = 'Europe/Dublin'
): boolean {
  try {
    const dateObj = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
    if (isNaN(dateObj.getTime())) {
      return false;
    }

    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    const formattedDate = formatter.format(dateObj); // Returns "YYYY-MM-DD"
    return formattedDate === targetLocalDateStr;
  } catch (error) {
    console.error(`Error calculating timezone bounds for: ${targetLocalDateStr}`, error);
    return false;
  }
}
