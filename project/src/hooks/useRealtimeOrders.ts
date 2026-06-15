import { useEffect, useRef, useCallback } from 'react';
import { supabase, OrderWithItems } from '../lib/supabase';

export function useRealtimeOrders(
  sessionId: string,
  onOrderChange: (order: OrderWithItems) => void
) {
  const callbackRef = useRef(onOrderChange);
  callbackRef.current = onOrderChange;

  useEffect(() => {
    if (!sessionId) return;

    const channel = supabase
      .channel(`orders-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
          filter: `session_id=eq.${sessionId}`,
        },
        async (payload) => {
          const newRec = payload.new as Record<string, any> | undefined;
          const oldRec = payload.old as Record<string, any> | undefined;
          const orderId = newRec?.id || oldRec?.id;
          if (!orderId) return;

          const { data } = await supabase
            .from('orders')
            .select('*, order_items(*)')
            .eq('id', orderId)
            .single();

          if (data) callbackRef.current(data as OrderWithItems);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);
}

export function playAlertSound(type: 'new-order' | 'ready' | 'delivered') {
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  if (type === 'new-order') {
    oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
    oscillator.frequency.setValueAtTime(660, audioCtx.currentTime + 0.1);
    oscillator.frequency.setValueAtTime(880, audioCtx.currentTime + 0.2);
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.4);
  } else if (type === 'ready') {
    oscillator.frequency.setValueAtTime(523, audioCtx.currentTime);
    oscillator.frequency.setValueAtTime(659, audioCtx.currentTime + 0.15);
    oscillator.frequency.setValueAtTime(784, audioCtx.currentTime + 0.3);
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.5);
  } else {
    oscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.3);
  }
}

export function showNotification(title: string, body: string) {
  if (Notification.permission === 'granted') {
    new Notification(title, { body });
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then((perm) => {
      if (perm === 'granted') {
        new Notification(title, { body });
      }
    });
  }
}

export function useFetchOrders(sessionId: string) {
  const fetchOrders = useCallback(async (): Promise<OrderWithItems[]> => {
    if (!sessionId) return [];
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching orders:', error);
      return [];
    }
    return (data as OrderWithItems[]) || [];
  }, [sessionId]);

  return fetchOrders;
}
