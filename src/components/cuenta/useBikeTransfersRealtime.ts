"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export interface BikeTransferRealtimeNotice {
  id: string;
  tone: "info" | "success" | "warning";
  title: string;
  description: string;
  actionLabel?: string;
  targetView?: "bicicletas";
}

interface TransferPayloadRow {
  id?: number;
  status?: string;
  from_user_id?: string;
  to_user_id?: string;
  updated_at?: string;
}

function asTransferRow(raw: unknown): TransferPayloadRow {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  return raw as TransferPayloadRow;
}

const REFRESH_DEBOUNCE_MS = 250;
const VISIBILITY_THROTTLE_MS = 3000;
const FALLBACK_POLL_MS = 20000;

/**
 * Subscribes to Supabase Realtime `postgres_changes` on `public.bike_transfers`
 * while the cyclist dashboard is open, refreshing server data and emitting
 * live non-duplicate notices for the affected counterparty.
 */
export function useBikeTransfersRealtime(
  userId: string,
  onNotice: (notice: BikeTransferRealtimeNotice) => void
) {
  const router = useRouter();
  const onNoticeRef = React.useRef(onNotice);

  React.useEffect(() => {
    onNoticeRef.current = onNotice;
  }, [onNotice]);

  React.useEffect(() => {
    if (!userId) return;

    const supabase = createClient();
    let disposed = false;
    let refreshTimer: number | null = null;
    let fallbackInterval: number | null = null;
    let lastRefreshAt = Date.now();
    const seenEvents = new Set<string>();

    function triggerRefresh(immediate = false) {
      if (disposed) return;

      if (immediate) {
        if (refreshTimer !== null) {
          window.clearTimeout(refreshTimer);
          refreshTimer = null;
        }
        lastRefreshAt = Date.now();
        React.startTransition(() => {
          router.refresh();
        });
        return;
      }

      if (refreshTimer !== null) {
        window.clearTimeout(refreshTimer);
      }
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        if (disposed) return;
        lastRefreshAt = Date.now();
        React.startTransition(() => {
          router.refresh();
        });
      }, REFRESH_DEBOUNCE_MS);
    }

    function stopFallbackPolling() {
      if (fallbackInterval !== null) {
        window.clearInterval(fallbackInterval);
        fallbackInterval = null;
      }
    }

    function startFallbackPolling() {
      if (fallbackInterval !== null || disposed) return;
      fallbackInterval = window.setInterval(() => {
        if (!disposed && document.visibilityState === "visible") {
          triggerRefresh(true);
        }
      }, FALLBACK_POLL_MS);
    }

    function buildNotice(
      eventType: string,
      nextRow: TransferPayloadRow,
      prevRow: TransferPayloadRow
    ): BikeTransferRealtimeNotice | null {
      const id = nextRow.id ?? 0;
      const status = nextRow.status ?? "";
      const oldStatus = prevRow.status;

      if (eventType === "UPDATE" && oldStatus && oldStatus === status) {
        return null;
      }

      if (
        nextRow.to_user_id === userId &&
        eventType === "INSERT" &&
        status === "pending"
      ) {
        return {
          id: `transfer-in-${id}-${Date.now()}`,
          tone: "info",
          title: "Nueva transferencia de bicicleta",
          description:
            "Alguien quiere transferirte una bicicleta. Revísala para aceptar o rechazar.",
          actionLabel: "Ver solicitud",
          targetView: "bicicletas",
        };
      }

      if (
        nextRow.to_user_id === userId &&
        eventType === "UPDATE" &&
        status === "cancelled"
      ) {
        return {
          id: `transfer-cancel-${id}-${Date.now()}`,
          tone: "info",
          title: "Transferencia cancelada",
          description:
            "El remitente canceló una solicitud de transferencia pendiente.",
        };
      }

      if (
        nextRow.from_user_id === userId &&
        eventType === "UPDATE" &&
        status === "accepted"
      ) {
        return {
          id: `transfer-accept-${id}-${Date.now()}`,
          tone: "success",
          title: "¡Transferencia aceptada!",
          description:
            "Tu bicicleta fue aceptada y ya pasó a la cuenta del nuevo dueño.",
        };
      }

      if (
        nextRow.from_user_id === userId &&
        eventType === "UPDATE" &&
        status === "rejected"
      ) {
        return {
          id: `transfer-reject-${id}-${Date.now()}`,
          tone: "warning",
          title: "Transferencia rechazada",
          description:
            "La solicitud no fue aceptada. Tu bicicleta sigue disponible en tu cuenta.",
        };
      }

      return null;
    }

    function handleChangePayload(payload: {
      eventType: string;
      new: Record<string, unknown>;
      old: Record<string, unknown>;
    }) {
      if (disposed) return;

      const nextRow = asTransferRow(payload.new);
      const prevRow = asTransferRow(payload.old);
      const eventKey = `${payload.eventType}:${nextRow.id ?? prevRow.id ?? "0"}:${nextRow.status ?? ""}:${nextRow.updated_at ?? ""}`;

      if (seenEvents.has(eventKey)) {
        return;
      }
      seenEvents.add(eventKey);
      if (seenEvents.size > 40) {
        const oldest = seenEvents.values().next().value;
        if (oldest) seenEvents.delete(oldest);
      }

      triggerRefresh(false);

      const notice = buildNotice(payload.eventType, nextRow, prevRow);
      if (notice) {
        onNoticeRef.current(notice);
      }
    }

    const channel = supabase
      .channel(`bike-transfers:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bike_transfers",
          filter: `to_user_id=eq.${userId}`,
        },
        handleChangePayload
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bike_transfers",
          filter: `from_user_id=eq.${userId}`,
        },
        handleChangePayload
      );

    const {
      data: { subscription: authSubscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        !disposed &&
        session?.access_token &&
        (event === "TOKEN_REFRESHED" || event === "SIGNED_IN")
      ) {
        void supabase.realtime.setAuth(session.access_token);
      }
    });

    async function connectRealtime() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (disposed) return;

      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token);
      }
      if (disposed) return;

      channel.subscribe((status) => {
        if (disposed) return;
        if (status === "SUBSCRIBED") {
          stopFallbackPolling();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          startFallbackPolling();
        }
      });
    }

    function handleVisibilityChange() {
      if (disposed || document.visibilityState !== "visible") return;
      if (Date.now() - lastRefreshAt >= VISIBILITY_THROTTLE_MS) {
        triggerRefresh(true);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    void connectRealtime();

    return () => {
      disposed = true;
      if (refreshTimer !== null) {
        window.clearTimeout(refreshTimer);
      }
      stopFallbackPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      authSubscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, [userId, router]);
}
