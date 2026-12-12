"use client";

import { useCallback, useEffect, useState } from "react";
import { listBloodRequests } from "@/lib/requests/api";
import type { BloodRequest } from "@/lib/bloodconnect";

export function useBloodRequests({
  hospitalId,
  enabled = true,
}: {
  hospitalId?: string;
  enabled?: boolean;
} = {}) {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  const reload = useCallback(() => {
    setError("");
    setStatus("idle");
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let active = true;

    listBloodRequests()
      .then((data) => {
        if (active) {
          setRequests(
            hospitalId ? data.filter((request) => request.hospitalId === hospitalId) : data,
          );
          setStatus("success");
        }
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Could not load blood requests.");
          setStatus("error");
        }
      })

    return () => {
      active = false;
    };
  }, [enabled, hospitalId, version]);

  return { requests, loading: enabled && status === "idle", error, reload };
}
