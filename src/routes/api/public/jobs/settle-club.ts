import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { deliverPendingGifts } from "@/lib/gifts.server";

export const Route = createFileRoute("/api/public/jobs/settle-club")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const [battles, seasons] = await Promise.all([
          supabaseAdmin.rpc("settle_battle_results"),
          supabaseAdmin.rpc("settle_expired_seasons"),
        ]);
        if (battles.error || seasons.error) return Response.json({ error: "Club settlement could not finish." }, { status: 500 });
        const gifts = await deliverPendingGifts();
        return Response.json({ battles: battles.data, seasonsClosed: seasons.data, gifts });
      },
    },
  },
});
