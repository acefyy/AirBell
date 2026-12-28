import { auth } from "@/lib/auth";
import { z } from "zod";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { database } from "@/db";
import { schools } from "@/db/schema";
export async function GET(r: Request) {
  const demoId = (await cookies()).get("air-demo")?.value;
  const demo = z.uuid().safeParse(demoId);
  const localDemo =
    demo.success &&
    (
      await database()
        .select({ data: schools.data })
        .from(schools)
        .where(eq(schools.id, demo.data))
    )[0]?.data.demo;
  if (
    !localDemo &&
    !(await auth().api.getSession({ headers: r.headers }))?.user.emailVerified
  )
    return Response.json([], { status: 401 });
  const name = new URL(r.url).searchParams.get("q")?.trim();
  if (!name || name.length > 100) return Response.json([]);
  try {
    const res = await fetch(
      "https://geocoding-api.open-meteo.com/v1/search?count=8&name=" +
        encodeURIComponent(name),
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return Response.json([], { status: 502 });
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
