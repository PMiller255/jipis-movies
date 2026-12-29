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

      const cacheKey = `${id}:es-ES`;
      if (CACHE.has(cacheKey)) {
        return Response.json({ videoId: CACHE.get(cacheKey), cached: true });
      }

      const apiKey = env.YT_API_KEY;
      if (!apiKey) {
        return Response.json({ error: "Falta YT_API_KEY en el Worker" }, { status: 500 });
      }

      const q = encodeURIComponent(`${title} ${year} trailer castellano`);
      const ytUrl =
        `https://www.googleapis.com/youtube/v3/search` +
        `?part=snippet&type=video&videoEmbeddable=true&relevanceLanguage=es&regionCode=ES&maxResults=5&q=${q}&key=${encodeURIComponent(apiKey)}`;

      try {
        const res = await fetch(ytUrl);
        if (!res.ok) {
          return Response.json({ videoId: "", error: `YouTube ${res.status}` }, { status: 502 });
        }

        const data = await res.json();
        const items = Array.isArray(data?.items) ? data.items : [];
        const preferred =
          items.find((item) => /castellano|españa|espana/i.test(item?.snippet?.title || "")) ||
          items[0];
        const videoId = preferred?.id?.videoId || "";

        if (videoId) CACHE.set(cacheKey, videoId);
        return Response.json({ videoId, cached: false });
      } catch (err) {
        return Response.json({ videoId: "", error: "Error de red con YouTube" }, { status: 502 });
      }
    }

    return env.ASSETS.fetch(req);
  }
};
