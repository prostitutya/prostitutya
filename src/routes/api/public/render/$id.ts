import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/public/render/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const renderId = z.string().uuid().parse(params.id);
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
        const publicClient = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: (input, init) => {
            const headers = new Headers(init?.headers);
            if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
            headers.set("apikey", key);
            return fetch(input, { ...init, headers });
          } },
        });
        const { data: shared, error } = await publicClient.from("community_renders").select("image_path").eq("render_id", renderId).single();
        if (error || !shared) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error: downloadError } = await supabaseAdmin.storage.from("putya-renders").download(shared.image_path);
        if (downloadError || !data) return new Response("Not found", { status: 404 });
        return new Response(data, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300" } });
      },
    },
  },
});
