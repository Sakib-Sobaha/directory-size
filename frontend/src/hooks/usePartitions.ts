import { useQuery } from "@tanstack/react-query";

import { fetchPartitions } from "../api/client";

export function usePartitions() {
  return useQuery({
    queryKey: ["partitions"],
    queryFn: fetchPartitions,
  });
}
