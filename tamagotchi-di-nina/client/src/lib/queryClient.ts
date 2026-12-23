// QueryClient TanStack condiviso dell'app (Lotto 4D): stesse opzioni storiche (`retry: 1`, `refetchOnWindowFocus: false`),
// senza dipendere da shim di pacchetti esterni.

import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default queryClient;
