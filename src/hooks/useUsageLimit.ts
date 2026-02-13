import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

const FREE_DAILY_LIMIT = 30;
const STORAGE_KEY = "mahmudai-usage";

interface UsageData {
  count: number;
  date: string;
}

export function useUsageLimit() {
  const today = new Date().toISOString().slice(0, 10);

  const [usage, setUsage] = useState<UsageData>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (stored.date === today) return stored;
      return { count: 0, date: today };
    } catch {
      return { count: 0, date: today };
    }
  });

  const [isPro, setIsPro] = useState(false);
  const [proLoading, setProLoading] = useState(true);

  // Check pro status from database
  const checkProStatus = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setIsPro(false); setProLoading(false); return; }

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-pro`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        },
      });
      const data = await resp.json();
      setIsPro(!!data.isPro);
    } catch {
      setIsPro(false);
    } finally {
      setProLoading(false);
    }
  }, []);

  useEffect(() => {
    checkProStatus();
  }, [checkProStatus]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usage));
  }, [usage]);

  const canSend = isPro || usage.count < FREE_DAILY_LIMIT;
  const remaining = FREE_DAILY_LIMIT - usage.count;

  const increment = () => {
    if (isPro) return;
    setUsage(prev => {
      const d = new Date().toISOString().slice(0, 10);
      if (prev.date !== d) return { count: 1, date: d };
      return { ...prev, count: prev.count + 1 };
    });
  };

  return { count: usage.count, limit: FREE_DAILY_LIMIT, canSend, remaining, isPro, increment, proLoading, refreshPro: checkProStatus };
}
