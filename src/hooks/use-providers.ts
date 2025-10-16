import { useProviderStore } from "@/store/index";
import { fetcher } from "@/lib/swr";
import useSWR from "swr";

export const useProviders = () => {
  return useSWR<
    {
      id: string;
      name: string;
      models: {
        id: string;
        name: string;
      }[];
    }[]
  >("/api/models", fetcher, {
    dedupingInterval: 60_000 * 5,
    revalidateOnFocus: false,
    fallbackData: [],

    onSuccess: (data) => {
      const status = useProviderStore.getState();
      if (!status.currentModel) {
        const model = data[0].models[0].id;
        useProviderStore.setState({
          currentModel: model,
        });
      }
    },
  });
};
