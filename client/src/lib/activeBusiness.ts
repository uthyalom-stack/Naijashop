import { useEffect, useSyncExternalStore } from "react";
import { trpc } from "@/lib/trpc";

const STORAGE_KEY = "naijashop-active-business";
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(listener => listener());
}

export function getActiveBusinessId(): number | null {
  const value = Number(localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function setActiveBusinessId(id: number) {
  localStorage.setItem(STORAGE_KEY, String(id));
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useActiveBusiness(options?: { enabled?: boolean }) {
  const query = trpc.businesses.list.useQuery(undefined, { enabled: options?.enabled ?? true });
  const storedId = useSyncExternalStore(subscribe, getActiveBusinessId, () => null);
  const business = query.data?.find(item => item.id === storedId) ?? query.data?.[0];

  useEffect(() => {
    if (business && business.id !== storedId) setActiveBusinessId(business.id);
  }, [business, storedId]);

  return { business, businesses: query.data ?? [], isLoading: query.isLoading };
}
