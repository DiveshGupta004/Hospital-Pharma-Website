import { useState, useEffect } from "react";
import { api } from "../services/api";

export default function Loader({ path, token, children }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    setError("");
    setData(null);
    api(path, null, token)
      .then((x) => {
        if (live) setData(x);
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [path, token, attempt]);
  if (error)
    return (
      <div role="alert">
        {error}{" "}
        <button className="link" onClick={() => retry(attempt + 1)}>
          Retry
        </button>
      </div>
    );
  return data ? children(data) : <p role="status">Loading…</p>;
}
