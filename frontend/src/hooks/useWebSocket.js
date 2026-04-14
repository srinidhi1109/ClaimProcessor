import { useEffect, useRef, useState, useCallback } from 'react';
import wsService from '../services/ws';

/**
 * React hook for WebSocket real-time updates.
 * Subscribes to message types and provides latest data.
 */
export function useWebSocket() {
  const [claims, setClaims] = useState({});
  const [metrics, setMetrics] = useState(null);
  const connectedRef = useRef(false);

  useEffect(() => {
    if (!connectedRef.current) {
      wsService.connect();
      connectedRef.current = true;
    }

    const unsubClaim = wsService.on('claim_update', (data) => {
      setClaims((prev) => ({ ...prev, [data.claim_id]: data }));
    });

    const unsubMetrics = wsService.on('metrics_update', (data) => {
      setMetrics(data);
    });

    return () => {
      unsubClaim();
      unsubMetrics();
    };
  }, []);

  return { wsClaims: claims, wsMetrics: metrics };
}
