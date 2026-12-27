import { appUrl, findOwnedSurvey, json, requireCreator } from "@/lib/api";
import { sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/rate-limit";
import { shareEmailSchema } from "@/lib/survey-schemas";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const auth = await requireCreator();
  if ("error" in auth) return auth.error;
  if (!(await rateLimit(`share:${auth.user.id}`, 10, 60 * 60 * 1000))) return json({ error: "Too many emails sent. Try later." }, 429);

  const survey = await findOwnedSurvey(params.id, auth.user.id);
  if (!survey) return json({ error: "Not found" }, 404);
  if (survey.status !== "ACTIVE") return json({ error: "Activate the survey before sharing it" }, 409);

  const parsed = shareEmailSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Provide 1–10 valid email addresses" }, 400);

  const link = `${appUrl()}/survey/${survey.shareableLink}`;
  const note = parsed.data.message ? `${parsed.data.message}\n\n` : "";
  try {
    // One message per recipient so addresses aren't exposed to each other
    for (const to of parsed.data.emails) {
      await sendMail({
        to,
        subject: `${auth.user.name ?? "Someone"} invited you to a survey: ${survey.title}`,
        text: `${note}You're invited to take a short survey: "${survey.title}".\n${link}`,
      });
    }
  } catch (e) {
    console.error("share email failed", e);
    return json({ error: "Could not send emails" }, 502);
  }
  return json({ ok: true, sent: parsed.data.emails.length });
}
