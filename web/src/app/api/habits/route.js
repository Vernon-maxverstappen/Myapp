import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    // Get user's habits with today's completion status
    const habits = await sql`
      SELECT 
        h.*,
        CASE 
          WHEN hc.completed_date = CURRENT_DATE THEN true 
          ELSE false 
        END as completed
      FROM habits h
      LEFT JOIN habit_completions hc ON h.id = hc.habit_id AND hc.completed_date = CURRENT_DATE
      WHERE h.user_id = ${userId} AND h.is_active = true
      ORDER BY h.created_at
    `;

    return Response.json({ habits });
  } catch (error) {
    console.error("Error fetching habits:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const {
      userId,
      name,
      icon,
      category,
      xpReward = 10,
    } = await request.json();

    if (!userId || !name || !icon || !category) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const habits = await sql`
      INSERT INTO habits (user_id, name, icon, category, xp_reward)
      VALUES (${userId}, ${name}, ${icon}, ${category}, ${xpReward})
      RETURNING *
    `;

    const habit = habits[0];
    habit.completed = false; // New habits are not completed

    return Response.json({ habit });
  } catch (error) {
    console.error("Error creating habit:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
