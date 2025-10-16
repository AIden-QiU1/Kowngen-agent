export const fetcher = (input: RequestInfo, init?: RequestInit) =>
  fetch(input, init).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });
