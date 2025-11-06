import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    let users = await sql`
      SELECT * FROM users WHERE id = ${userId}
    `;

    // If user doesn't exist and it's the demo user, create it
    if (users.length === 0 && userId === "demo-user-id") {
      await sql`
        INSERT INTO users (id, name)
        VALUES (${userId}, 'Sir Adventurer')
      `;

      // Create default habits for new user
      await sql`
        INSERT INTO habits (user_id, name, icon, category, xp_reward)
        VALUES 
          (${userId}, 'Drink 8 glasses of water', 'water', 'Health', 10),
          (${userId}, 'Eat healthy breakfast', 'food', 'Nutrition', 15),
          (${userId}, 'Exercise for 30 minutes', 'exercise', 'Fitness', 20),
          (${userId}, 'Read for 20 minutes', 'read', 'Learning', 15),
          (${userId}, 'Sleep 8 hours', 'sleep', 'Rest', 25)
      `;

      users = await sql`
        SELECT * FROM users WHERE id = ${userId}
      `;
    }

    if (users.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const user = users[0];

    // Check if character should be resting
    const shouldRest = Math.random() < 0.33; // 33% chance
    const now = new Date();

    if (
      shouldRest &&
      (!user.resting_until || now > new Date(user.resting_until))
    ) {
      const restingStates = ["inn", "camping", "tavern", "monastery", "castle"];
      const restingLocations = {
        inn: [
          "The Prancing Pony Inn",
          "Golden Griffin Inn",
          "Sleeping Dragon Inn",
        ],
        camping: ["Forest Clearing", "Mountain Cave", "Riverside Camp"],
        tavern: [
          "The Boisterous Boar",
          "Silver Stag Tavern",
          "Wanderer's Rest",
        ],
        monastery: ["Temple of Serenity", "Monastery of Light", "Sacred Grove"],
        castle: ["Castle Battlements", "Royal Gardens", "Castle Courtyard"],
      };

      const restingState =
        restingStates[Math.floor(Math.random() * restingStates.length)];
      const locationOptions = restingLocations[restingState];
      const restingLocation =
        locationOptions[Math.floor(Math.random() * locationOptions.length)];
      const restingUntil = new Date(
        now.getTime() + (2 + Math.random() * 4) * 60 * 60 * 1000,
      ); // 2-6 hours

      await sql`
        UPDATE users 
        SET resting_state = ${restingState}, 
            resting_location = ${restingLocation}, 
            resting_until = ${restingUntil},
            updated_at = NOW()
        WHERE id = ${userId}
      `;

      user.resting_state = restingState;
      user.resting_location = restingLocation;
      user.resting_until = restingUntil;
    } else if (user.resting_until && now > new Date(user.resting_until)) {
      // Clear resting state if time has passed
      await sql`
        UPDATE users 
        SET resting_state = NULL, 
            resting_location = NULL, 
            resting_until = NULL,
            updated_at = NOW()
        WHERE id = ${userId}
      `;

      user.resting_state = null;
      user.resting_location = null;
      user.resting_until = null;
    }

    return Response.json({ user });
  } catch (error) {
    console.error("Error fetching user:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { name = "Sir Adventurer" } = await request.json();

    const users = await sql`
      INSERT INTO users (name)
      VALUES (${name})
      RETURNING *
    `;

    const user = users[0];

    // Create default habits for new user
    await sql`
      INSERT INTO habits (user_id, name, icon, category, xp_reward)
      VALUES 
        (${user.id}, 'Drink 8 glasses of water', 'water', 'Health', 10),
        (${user.id}, 'Eat healthy breakfast', 'food', 'Nutrition', 15),
        (${user.id}, 'Exercise for 30 minutes', 'exercise', 'Fitness', 20),
        (${user.id}, 'Read for 20 minutes', 'read', 'Learning', 15),
        (${user.id}, 'Sleep 8 hours', 'sleep', 'Rest', 25)
    `;

    return Response.json({ user });
  } catch (error) {
    console.error("Error creating user:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const { userId, ...updateFields } = body;

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    // Build dynamic update query
    const fields = [];
    const values = [];
    let paramIndex = 1;

    for (const [key, value] of Object.entries(updateFields)) {
      if (value !== undefined) {
        fields.push(`${key} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }
    }

    if (fields.length === 0) {
      return Response.json({ error: "No fields to update" }, { status: 400 });
    }

    fields.push(`updated_at = NOW()`);
    values.push(userId);

    const query = `
      UPDATE users 
      SET ${fields.join(", ")}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const users = await sql(query, values);

    if (users.length === 0) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    return Response.json({ user: users[0] });
  } catch (error) {
    console.error("Error updating user:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
