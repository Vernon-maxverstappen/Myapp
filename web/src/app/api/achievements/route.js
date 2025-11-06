import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    // Get user's achievements
    const achievements = await sql`
      SELECT * FROM achievements 
      WHERE user_id = ${userId} 
      ORDER BY unlocked_at DESC
    `;

    // Define all possible achievements
    const allAchievements = [
      {
        key: "first_steps",
        name: "First Steps",
        description: "Complete your first habit",
        icon: "👶",
      },
      {
        key: "week_warrior",
        name: "Week Warrior",
        description: "Maintain a 7-day streak",
        icon: "⚔️",
      },
      {
        key: "habit_master",
        name: "Habit Master",
        description: "Complete 100 habits",
        icon: "🎯",
      },
      {
        key: "social_butterfly",
        name: "Social Butterfly",
        description: "Add 5 friends",
        icon: "🦋",
      },
      {
        key: "consistency_king",
        name: "Consistency King",
        description: "Maintain a 30-day streak",
        icon: "👑",
      },
      {
        key: "legendary",
        name: "Legendary",
        description: "Reach level 20",
        icon: "🏆",
      },
    ];

    const unlockedKeys = achievements.map((a) => a.achievement_key);

    const unlockedAchievements = achievements.map((a) => ({
      id: a.id,
      name: a.achievement_name,
      description: a.achievement_description,
      icon: a.achievement_icon,
      unlocked: true,
      unlockedAt: a.unlocked_at,
    }));

    const lockedAchievements = allAchievements
      .filter((a) => !unlockedKeys.includes(a.key))
      .map((a) => ({
        key: a.key,
        name: a.name,
        description: a.description,
        icon: a.icon,
        unlocked: false,
      }));

    return Response.json({
      unlockedAchievements,
      lockedAchievements,
      totalAchievements: allAchievements.length,
      unlockedCount: unlockedAchievements.length,
    });
  } catch (error) {
    console.error("Error fetching achievements:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
