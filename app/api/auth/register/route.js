import { registerWithPassword } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 },
      );
    }

    const user = await registerWithPassword(parsed.data);

    return Response.json({
      user: {
        id: String(user._id),
        username: user.username,
        displayName: user.displayName,
      },
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Registration failed." },
      { status: 400 },
    );
  }
}
