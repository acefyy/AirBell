import { auth } from "@/lib/auth";
import { z } from "zod";
export async function GET(r: Request) {
  if (!(await auth().api.getSession({ headers: r.headers })))
    return Response.json([], { status: 401 });
  const name = new URL(r.url).searchParams.get("q")?.trim();
  if (!name || name.length > 100) return Response.json([]);
  try {
    const res = await fetch(
      "https://geocoding-api.open-meteo.com/v1/search?count=8&name=" +
        encodeURIComponent(name),
      { signal: AbortSignal.timeout(5000) },
    );
    return Response.json(
      z
        .array(
          z.object({
            name: z.string(),
            country: z.string(),
            admin1: z.string().optional(),
            latitude: z.number(),
            longitude: z.number(),
            timezone: z.string(),
          }),
        )
        .parse((await res.json()).results || []),
    );
  } catch {
    return Response.json([], { status: 502 });
  }
}
