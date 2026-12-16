import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";

import { getFeed } from "./feed.functions";
import { toMessage, toOrder } from "./orders";

export const feedQuery = queryOptions({
  queryKey: ["orders", "feed"],
  queryFn: async () => (await getFeed()).map(toOrder),
});

export const myOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ["orders", "mine", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("customer_id", userId)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100);
      if (error) throw error;
      return data.map(toOrder);
    },
  });

export const myDealsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["orders", "deals", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("chef_id", userId)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100);
      if (error) throw error;
      return data.map(toOrder);
    },
  });

export const orderQuery = (orderId: string) =>
  queryOptions({
    queryKey: ["orders", "one", orderId],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("id", orderId).maybeSingle();
      if (error) throw error;
      return data ? toOrder(data) : null;
    },
  });

export const messagesQuery = (orderId: string) =>
  queryOptions({
    queryKey: ["messages", orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at")
        .order("id")
        .limit(500);
      if (error) throw error;
      return data.map(toMessage);
    },
  });

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle();
      if (error) throw error;
      return { displayName: data?.display_name ?? "" };
    },
  });

export const verificationQuery = (userId: string) =>
  queryOptions({
    queryKey: ["verification", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chef_verifications")
        .select("registration_path, medical_path, submitted, verified")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return {
        registration: data?.registration_path ?? null,
        medical: data?.medical_path ?? null,
        verified: data?.verified ?? false,
      };
    },
  });

/** Keeps every order list fresh while a page is open. */
export function useOrdersRealtime() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: ["orders"] }), 250);
    };
    const channel = supabase
      .channel(`orders-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, refresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, refresh)
      .subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);
}

/** Live chat: new messages and status changes of one order. */
export function useDealRealtime(orderId: string) {
  const queryClient = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel(`deal-${orderId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `order_id=eq.${orderId}` },
        () => void queryClient.invalidateQueries({ queryKey: ["messages", orderId] }),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["orders"] });
          void queryClient.invalidateQueries({ queryKey: ["messages", orderId] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, orderId]);
}
