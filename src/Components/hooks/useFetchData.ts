// src/hooks/useFetchData.ts
export default function useFetchData() {
    const base = import.meta.env.VITE_API_BASE || "";
  
    async function fetchJson(path: string, params?: Record<string, any>) {
      const url = new URL(`${base}${path}`);
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
        });
      }
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
      return res.json();
    }
  
    return { fetchJson };
  }
  