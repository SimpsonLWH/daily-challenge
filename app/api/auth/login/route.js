import { loginWithPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 },
      );
    }

    const user = await loginWithPassword(parsed.data);

    return Response.json({
      user: {
        id: String(user._id),
        username: user.username,
        displayName: user.displayName,
      },
    });
  } catch (error) {
    return Response.json(
      { error: error.message || "Login failed." },
      { status: 401 },
    );
  }
}
