/**
 * Sanitizes object payload before sending to Firestore.
 * Removes any fields with 'undefined' value to prevent Firestore exceptions,
 * or replaces them with null / omits them.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as any;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForFirestore(item)) as any;
  }

  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleanObj: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) {
        continue; // omit undefined keys
      }
      cleanObj[key] = sanitizeForFirestore(value);
    }
    return cleanObj as T;
  }

  return data;
}
