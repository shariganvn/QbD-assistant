import { useEffect, useState } from "react";
import { get } from "./api";

/** Loads one API path; a lost sign-in sends the person back to the sign-in page. */
export function useData<T>(path: string) {
  const [state, setState] = useState<{ path: string; data?: T; error?: string }>({ path });
  useEffect(() => {
    let stale = false;
    get<T>(path).then(
      (data) => !stale && setState({ path, data }),
      (e: Error) => {
        if (!stale) setState({ path, error: e.message });
      },
    );
    return () => { stale = true; };
  }, [path]);
  const current = state.path === path ? state : { path };
  return { ...current, set: (data: T) => setState({ path, data }) };
}
