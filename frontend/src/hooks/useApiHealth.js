import { useEffect, useState } from "react";
import { checkHealth } from "../services/api.js";

export default function useApiHealth() {
  const [state, setState] = useState({ loading: true, healthy: false });

  useEffect(() => {
    let active = true;
    checkHealth()
      .then((data) => {
        if (active) setState({ loading: false, healthy: Boolean(data?.ok) });
      })
      .catch(() => {
        if (active) setState({ loading: false, healthy: false });
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}
