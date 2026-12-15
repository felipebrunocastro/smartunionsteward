'use client';
import { useEffect, useState } from 'react';

// True once the local date is after the contract's last day. Worked out in the browser,
// so the label appears on the day after expiry without a new deployment.
export function isExpired(expires, now = new Date()) {
  if (!expires) return false;
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return today > expires;
}
export function useExpired(expires) {
  const [v, setV] = useState(false);
  useEffect(() => { setV(isExpired(expires)); }, [expires]);
  return v;
}
