const CACHE = new Map();

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === "/api/find-video") {
      const id = url.searchParams.get("id");
      const title = (url.searchParams.get("title") || "").slice(0, 120);
      const year = (url.searchParams.get("year") || "").slice(0, 4);

      if (!id || !title) {
        return Response.json({ error: "Faltan parámetros" }, { status: 400 });
      }

      if (CACHE.has(id)) {
        return Response.json({ videoId: CACHE.get(id), cached: true });
      }

      const apiKey = env.YT_API_KEY;
      if (!apiKey) {
        return Response.json({ error: "Falta YT_API_KEY en el Worker" }, { status: 500 });
      }

      const q = encodeURIComponent(`${title} ${year} trailer`);
      const ytUrl =
        `https://www.googleapis.com/youtube/v3/search` +
        `?part=snippet&type=video&videoEmbeddable=true&maxResults=1&q=${q}&key=${encodeURIComponent(apiKey)}`;

      try {
        const res = await fetch(ytUrl);
        if (!res.ok) {
          return Response.json({ videoId: "", error: `YouTube ${res.status}` }, { status: 502 });
        }

        const data = await res.json();
        const videoId = data?.items?.[0]?.id?.videoId || "";
        if (videoId) CACHE.set(id, videoId);

        return Response.json({ videoId, cached: false });
      } catch (err) {
        return Response.json({ videoId: "", error: "Error de red con YouTube" }, { status: 502 });
      }
    }

    return env.ASSETS.fetch(req);
  }
};
