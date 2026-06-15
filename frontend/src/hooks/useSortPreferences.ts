import { useEffect, useState } from "react";

import type { EntryFilter, SortField, SortOrder, SortPreferences } from "../types";

const STORAGE_KEY = "path-size-sort-preferences";

const DEFAULT_PREFERENCES: SortPreferences = {
  sort: "name",
  order: "asc",
  filter: "all",
};

function readPreferences(): SortPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PREFERENCES;
    }
    const parsed = JSON.parse(raw) as Partial<SortPreferences>;
    return {
      sort: parsed.sort ?? DEFAULT_PREFERENCES.sort,
      order: parsed.order ?? DEFAULT_PREFERENCES.order,
      filter: parsed.filter ?? DEFAULT_PREFERENCES.filter,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function useSortPreferences() {
  const [preferences, setPreferences] = useState<SortPreferences>(readPreferences);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  }, [preferences]);

  const setSort = (sort: SortField) => {
    setPreferences((current) => ({ ...current, sort }));
  };

  const setOrder = (order: SortOrder) => {
    setPreferences((current) => ({ ...current, order }));
  };

  const setFilter = (filter: EntryFilter) => {
    setPreferences((current) => ({ ...current, filter }));
  };

  const toggleOrder = () => {
    setPreferences((current) => ({
      ...current,
      order: current.order === "asc" ? "desc" : "asc",
    }));
  };

  return {
    preferences,
    setSort,
    setOrder,
    setFilter,
    toggleOrder,
  };
}
