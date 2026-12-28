import { auth } from "@/lib/auth";
import { mailMode } from "@/lib/mail";

const sendsEmail = new Set([
  "/sign-up/email",
  "/send-verification-email",
  "/request-password-reset",
]);
export async function GET(request: Request) {
  const mode = mailMode();
  const endpoint = new URL(request.url).pathname
    .slice("/api/auth".length)
    .replace(/\/$/, "");
  if (mode === "unconfigured" && sendsEmail.has(endpoint)) {
    return Response.json(
      {
        code: "EMAIL_UNAVAILABLE",
        message: "Account email is unavailable. Contact your administrator.",
      },
      { status: 503 },
    );
  }
  const result = await auth().handler(request);
  if (mode === "preview" && result.status === 200)
    result.headers.set("X-AirBell-Mail", "preview");
  return result;
}
export const POST = GET;
