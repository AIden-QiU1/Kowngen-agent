import { create } from "zustand";

export type ProviderItem = {
  id: string;
  name: string;
  models: { id: string; name: string }[];
};

type ProvideState = {
  provides: Array<ProviderItem>;
  currentModel: string;
  isLoading: boolean;
  error: string | null;
  setProvides: (items: Array<ProviderItem>) => void;
  setCurrentModel: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (msg: string | null) => void;
};

export const useProviderStore = create<ProvideState>((set, get) => ({
  provides: [],
  currentModel: null,
  isLoading: false,
  error: null,
  setProvides: (items) => set({ provides: items }),
  setCurrentModel: (id) => set({ currentModel: id }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (msg) => set({ error: msg }),
}));
