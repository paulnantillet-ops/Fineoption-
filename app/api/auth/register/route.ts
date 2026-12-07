import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";

const Body = z.object({
  name: z.string().trim().max(80).optional(),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, "8 caractères minimum").max(200),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Email ou mot de passe invalide (8 caractères minimum)." }, { status: 400 });
  const { email, password, name } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) {
    return Response.json({ error: "Un compte existe déjà avec cet email." }, { status: 409 });
  }
  const user = await db.user.create({
    data: { email, name: name || null, passwordHash: await bcrypt.hash(password, 12) },
  });
  await createSession(user.id);
  return Response.json({ ok: true });
}
