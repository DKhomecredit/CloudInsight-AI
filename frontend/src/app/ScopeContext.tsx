import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ScopeContextValue = {
  subscriptionId: string;
  region: string;
  setSubscriptionId: (value: string) => void;
  setRegion: (value: string) => void;
};

const ScopeContext = createContext<ScopeContextValue | undefined>(undefined);

export function ScopeProvider({ children }: { children: ReactNode }) {
  const [subscriptionId, setSubscriptionId] = useState("");
  const [region, setRegion] = useState("");

  const value = useMemo(
    () => ({
      subscriptionId,
      region,
      setSubscriptionId,
      setRegion,
    }),
    [subscriptionId, region],
  );

  return <ScopeContext.Provider value={value}>{children}</ScopeContext.Provider>;
}

export function useScope() {
  const context = useContext(ScopeContext);

  if (!context) {
    throw new Error("useScope must be used within ScopeProvider");
  }

  return context;
}
