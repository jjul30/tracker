import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

export function useAllLocations() {
  return useQuery({
    queryKey: [api.locations.list.path],
    queryFn: async () => {
      const res = await fetch(api.locations.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch locations");
      return res.json();
    },
    refetchInterval: 5000, // Auto-refresh every 5s to see active drivers
  });
}

export function useLocationHistory(driverId: number | undefined) {
  return useQuery({
    queryKey: [api.locations.history.path, driverId],
    queryFn: async () => {
      if (!driverId) return [];
      const url = buildUrl(api.locations.history.path, { driverId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch location history");
      return res.json();
    },
    enabled: !!driverId,
    refetchInterval: 5000,
  });
}

export function useUpdateLocation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: z.infer<typeof api.locations.update.input>) => {
      const res = await fetch(api.locations.update.path, {
        method: api.locations.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Failed to update location");
      return res.json();
    },
    onSuccess: (_, variables) => {
      // Optimistically invalidate history if we knew the driver ID, 
      // but we rely on server auth. Just invalidating the lists.
      queryClient.invalidateQueries({ queryKey: [api.locations.list.path] });
    },
  });
}
