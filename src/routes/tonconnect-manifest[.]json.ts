import { createFileRoute } from "@tanstack/react-router";
import putyaArt from "@/assets/putya-original.jpg.asset.json";

export const Route = createFileRoute("/tonconnect-manifest.json")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        return Response.json(
          {
            url: origin,
            name: "Putya's Club",
            description: "Craft your Putya, make memes and climb Most Wanted before $putya launches.",
            iconUrl: `${origin}${putyaArt.url}`,
          },
          { headers: { "Cache-Control": "public, max-age=300" } },
        );
      },
    },
  },
});
