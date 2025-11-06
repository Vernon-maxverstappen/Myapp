import sql from "@/app/api/utils/sql";

export async function POST(request) {
  try {
    const { userId, habitId } = await request.json();

    if (!userId || !habitId) {
      return Response.json(
        { error: "User ID and Habit ID are required" },
        { status: 400 },
      );
    }

    // Start transaction to ensure data consistency
    const result = await sql.transaction([
      // Check if habit exists and get details
      sql`SELECT * FROM habits WHERE id = ${habitId} AND user_id = ${userId}`,

      // Check if already completed today
      sql`SELECT * FROM habit_completions WHERE habit_id = ${habitId} AND completed_date = CURRENT_DATE`,

      // Get user data
      sql`SELECT * FROM users WHERE id = ${userId}`,
    ]);

    const [habits, existingCompletions, users] = result;

    if (habits.length === 0) {
      return Response.json({ error: "Habit not found" }, { status: 404 });
    }

    if (users.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    if (existingCompletions.length > 0) {
      return Response.json(
        { error: "Habit already completed today" },
        { status: 400 },
      );
    }

    const habit = habits[0];
    const user = users[0];

    // Calculate new user stats
    const newTotalXP = user.total_xp + habit.xp_reward;
    const newLevel = Math.floor(newTotalXP / 300) + 1;
    const newTotalHabitsCompleted = user.total_habits_completed + 1;

    // Calculate streak
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const yesterdayCompletions = await sql`
      SELECT COUNT(*) as count FROM habit_completions 
      WHERE user_id = ${userId} AND completed_date = ${yesterday.toISOString().split("T")[0]}
    `;

    const hadCompletionsYesterday = yesterdayCompletions[0].count > 0;
    let newCurrentStreak;

    if (hadCompletionsYesterday || user.current_streak === 0) {
      newCurrentStreak = user.current_streak + 1;
    } else {
      newCurrentStreak = 1; // Reset streak if there was a gap
    }

    const newLongestStreak = Math.max(user.longest_streak, newCurrentStreak);

    // Determine character upgrades based on level and progress
    let transport = user.transport;
    let clothing = user.clothing;

    // Transport upgrades
    if (newLevel >= 15 && newCurrentStreak >= 20) {
      transport = "wagon";
    } else if (newLevel >= 8 && newCurrentStreak >= 10) {
      transport = "horse";
    }

    // Clothing upgrades
    if (newLevel >= 20 && newCurrentStreak >= 25) {
      clothing = "royal";
    } else if (newLevel >= 12 && newCurrentStreak >= 15) {
      clothing = "noble";
    } else if (newLevel >= 6 && newCurrentStreak >= 7) {
      clothing = "simple";
    }

    // Update everything in a transaction
    const updateResult = await sql.transaction([
      // Insert habit completion
      sql`
        INSERT INTO habit_completions (user_id, habit_id, xp_earned)
        VALUES (${userId}, ${habitId}, ${habit.xp_reward})
        RETURNING *
      `,

      // Update habit streak
      sql`
        UPDATE habits 
        SET streak = streak + 1, updated_at = NOW()
        WHERE id = ${habitId}
        RETURNING *
      `,

      // Update user stats
      sql`
        UPDATE users 
        SET 
          total_xp = ${newTotalXP},
          level = ${newLevel},
          current_streak = ${newCurrentStreak},
          longest_streak = ${newLongestStreak},
          total_habits_completed = ${newTotalHabitsCompleted},
          transport = ${transport},
          clothing = ${clothing},
          last_active_date = CURRENT_DATE,
          updated_at = NOW()
        WHERE id = ${userId}
        RETURNING *
      `,
    ]);

    const [completion, updatedHabit, updatedUser] = updateResult;

    // Check for achievements
    const achievements = [];

    if (newTotalHabitsCompleted === 1) {
      achievements.push({
        key: "first_steps",
        name: "First Steps",
        description: "Complete your first habit",
        icon: "👶",
      });
    }
    if (newCurrentStreak === 7) {
      achievements.push({
        key: "week_warrior",
        name: "Week Warrior",
        description: "Maintain a 7-day streak",
        icon: "⚔️",
      });
    }
    if (newTotalHabitsCompleted === 100) {
      achievements.push({
        key: "habit_master",
        name: "Habit Master",
        description: "Complete 100 habits",
        icon: "🎯",
      });
    }
    if (newCurrentStreak === 30) {
      achievements.push({
        key: "consistency_king",
        name: "Consistency King",
        description: "Maintain a 30-day streak",
        icon: "👑",
      });
    }
    if (newLevel === 20) {
      achievements.push({
        key: "legendary",
        name: "Legendary",
        description: "Reach level 20",
        icon: "🏆",
      });
    }

    // Insert new achievements
    for (const achievement of achievements) {
      try {
        await sql`
          INSERT INTO achievements (user_id, achievement_key, achievement_name, achievement_description, achievement_icon)
          VALUES (${userId}, ${achievement.key}, ${achievement.name}, ${achievement.description}, ${achievement.icon})
          ON CONFLICT (user_id, achievement_key) DO NOTHING
        `;
      } catch (err) {
        console.warn("Achievement already exists:", achievement.key);
      }
    }

    return Response.json({
      completion: completion[0],
      habit: updatedHabit[0],
      user: updatedUser[0],
      newAchievements: achievements,
    });
  } catch (error) {
    console.error("Error completing habit:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { userId, habitId } = await request.json();

    if (!userId || !habitId) {
      return Response.json(
        { error: "User ID and Habit ID are required" },
        { status: 400 },
      );
    }

    // Remove today's completion
    const deletedCompletions = await sql`
      DELETE FROM habit_completions 
      WHERE habit_id = ${habitId} AND completed_date = CURRENT_DATE AND user_id = ${userId}
      RETURNING *
    `;

    if (deletedCompletions.length === 0) {
      return Response.json(
        { error: "No completion found to remove" },
        { status: 404 },
      );
    }

    const completion = deletedCompletions[0];

    // Update user stats (subtract XP and habits completed)
    const updatedUsers = await sql`
      UPDATE users 
      SET 
        total_xp = GREATEST(0, total_xp - ${completion.xp_earned}),
        total_habits_completed = GREATEST(0, total_habits_completed - 1),
        updated_at = NOW()
      WHERE id = ${userId}
      RETURNING *
    `;

    // Update habit streak (decrease by 1)
    await sql`
      UPDATE habits 
      SET streak = GREATEST(0, streak - 1), updated_at = NOW()
      WHERE id = ${habitId}
    `;

    return Response.json({
      message: "Habit completion removed",
      user: updatedUsers[0],
    });
  } catch (error) {
    console.error("Error removing habit completion:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
