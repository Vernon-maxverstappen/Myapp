"use client";

import React, { useState, useEffect, useRef } from "react";
import { Crown, Star, Heart, Zap, Bed, Home } from "lucide-react";

export default function QuestJourneyApp() {
  const scrollAnimation = useRef(null);
  const characterBounce = useRef(null);

  // User data from API
  const [user, setUser] = useState(null);
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // For demo purposes, we'll use a hardcoded user ID
  // In a real app, this would come from authentication
  const userId = "demo-user-id";

  // Load user data and habits
  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setError(null);

      // First try to get existing user, if not found create one
      let userResponse = await fetch(`/api/user?userId=${userId}`);

      if (userResponse.status === 404) {
        // Create new user
        const createResponse = await fetch("/api/user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: "Sir Adventurer" }),
        });

        if (!createResponse.ok) {
          throw new Error("Failed to create user");
        }

        userResponse = await fetch(`/api/user?userId=${userId}`);
      }

      if (!userResponse.ok) {
        throw new Error("Failed to load user data");
      }

      const userData = await userResponse.json();
      setUser(userData.user);

      // Load habits
      const habitsResponse = await fetch(`/api/habits?userId=${userId}`);
      if (!habitsResponse.ok) {
        throw new Error("Failed to load habits");
      }

      const habitsData = await habitsResponse.json();
      setHabits(habitsData.habits);
    } catch (error) {
      console.error("Error loading data:", error);
      setError("Failed to load your journey data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Start background scrolling animation only when not resting
  useEffect(() => {
    if (user?.resting_state || !scrollAnimation.current) return;

    const element = scrollAnimation.current;
    let position = 0;

    const animate = () => {
      position -= 1;
      if (position <= -100) position = 0;
      element.style.transform = `translateX(${position}px)`;
      requestAnimationFrame(animate);
    };

    const animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, [user?.resting_state]);

  // Character bounce animation
  useEffect(() => {
    if (!characterBounce.current) return;

    const element = characterBounce.current;
    let bounceDirection = 1;
    let bounceAmount = 0;

    const bounce = () => {
      const maxBounce = user?.resting_state ? 2 : 4;
      bounceAmount += bounceDirection * 0.1;

      if (bounceAmount >= maxBounce || bounceAmount <= -maxBounce) {
        bounceDirection *= -1;
      }

      element.style.transform = `translateY(${bounceAmount}px)`;
      requestAnimationFrame(bounce);
    };

    const animationId = requestAnimationFrame(bounce);
    return () => cancelAnimationFrame(animationId);
  }, [user?.resting_state]);

  const getCharacterEmoji = () => {
    if (!user) return "🚶‍♂️";

    const { transport, clothing, resting_state } = user;

    // Show resting character
    if (resting_state) {
      switch (resting_state) {
        case "inn":
          return "🛏️";
        case "camping":
          return "⛺";
        case "tavern":
          return "🍺";
        case "monastery":
          return "🙏";
        case "castle":
          return "🏰";
        default:
          return "😴";
      }
    }

    // Moving character
    if (transport === "wagon") return "🏰";
    if (transport === "horse") return "🐎";

    // Walking character variations
    if (clothing === "royal") return "👑";
    if (clothing === "noble") return "🤴";
    if (clothing === "simple") return "🧙‍♂️";
    return "🚶‍♂️";
  };

  const getProgressColor = () => {
    if (!habits.length) return "#6B7280";

    const completedCount = habits.filter((h) => h.completed).length;
    const percentage = completedCount / habits.length;

    if (percentage >= 0.8) return "#10B981"; // Green
    if (percentage >= 0.6) return "#F59E0B"; // Yellow
    if (percentage >= 0.4) return "#EF4444"; // Red
    return "#6B7280"; // Gray
  };

  const getRestingBackground = () => {
    if (!user?.resting_state) return null;

    const restingBackgrounds = {
      inn: "#8B4513", // Brown for inn
      camping: "#228B22", // Forest green for camping
      tavern: "#DAA520", // Golden rod for tavern
      monastery: "#E6E6FA", // Lavender for monastery
      castle: "#4B0082", // Indigo for castle
    };

    return restingBackgrounds[user.resting_state] || "#87CEEB";
  };

  const renderBackground = () => {
    // Resting background
    if (user?.resting_state) {
      return (
        <div className="absolute inset-0">
          <div
            className="h-full w-full"
            style={{ backgroundColor: getRestingBackground() }}
          />

          {/* Resting location scenery */}
          <div className="absolute bottom-80 left-0 right-0 flex h-32 items-center justify-center">
            {user.resting_state === "inn" && (
              <span className="text-8xl">🏠</span>
            )}
            {user.resting_state === "camping" && (
              <span className="text-8xl">🌲</span>
            )}
            {user.resting_state === "tavern" && (
              <span className="text-8xl">🍻</span>
            )}
            {user.resting_state === "monastery" && (
              <span className="text-8xl">⛪</span>
            )}
            {user.resting_state === "castle" && (
              <span className="text-8xl">🏰</span>
            )}
          </div>
        </div>
      );
    }

    // Moving/traveling background
    return (
      <div className="absolute inset-0">
        {/* Sky gradient */}
        <div className="h-full w-full bg-gradient-to-b from-blue-300 to-blue-400" />

        {/* Animated path elements */}
        <div
          ref={scrollAnimation}
          className="absolute bottom-48 left-0 right-0 h-24"
        >
          {/* Path stones */}
          <div className="mt-20 flex h-5 w-[300%] items-center bg-amber-800">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className="mx-1 mt-1 h-2 w-10 rounded bg-amber-700"
              />
            ))}
          </div>
        </div>

        {/* Trees and scenery */}
        <div
          className="absolute bottom-72 left-0 right-0 h-32"
          style={{ transform: "translateX(-50px)" }}
        >
          <div className="flex w-[300%] items-end justify-around">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="text-6xl">
                {i % 3 === 0 ? "🌲" : i % 3 === 1 ? "🏔️" : "🌳"}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const handleCompleteHabit = async () => {
    if (!habits.length) {
      alert(
        "No Habits",
        "Go to the Habits tab to set up your daily quests first!",
      );
      return;
    }

    // Find first incomplete habit
    const incompleteHabit = habits.find((h) => !h.completed);
    if (!incompleteHabit) {
      alert("Great Job! You've completed all your habits for today! 🎉");
      return;
    }

    try {
      const response = await fetch("/api/habits/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: userId,
          habitId: incompleteHabit.id,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to complete habit");
      }

      const result = await response.json();

      // Update user data
      setUser(result.user);

      // Update habits
      setHabits((prev) =>
        prev.map((h) =>
          h.id === incompleteHabit.id
            ? { ...h, completed: true, streak: result.habit.streak }
            : h,
        ),
      );

      // Show achievement if any
      if (result.newAchievements?.length > 0) {
        const achievement = result.newAchievements[0];
        alert(
          `🏆 Achievement Unlocked!\n${achievement.name}\n${achievement.description}`,
        );
      } else {
        alert(
          `Quest Complete! You earned ${incompleteHabit.xp_reward} XP! Keep going, hero! ⚔️`,
        );
      }
    } catch (error) {
      console.error("Error completing habit:", error);
      alert("Error: Failed to complete habit. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gradient-to-b from-blue-300 to-blue-400">
        <div className="text-2xl font-bold text-purple-900">
          Loading your journey...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-gradient-to-b from-blue-300 to-blue-400 p-8">
        <div className="mb-8 text-center text-xl text-red-600">{error}</div>
        <button
          onClick={loadUserData}
          className="rounded-full bg-purple-900 px-8 py-4 font-bold text-yellow-400 hover:bg-purple-800"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!user) return null;

  const completedCount = habits.filter((h) => h.completed).length;

  return (
    <div
      className="relative h-screen w-full overflow-hidden"
      style={{
        backgroundColor: getRestingBackground() || "#87CEEB",
      }}
    >
      {renderBackground()}

      {/* Header with stats */}
      <div className="relative z-10 rounded-b-3xl bg-purple-900/90 p-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-yellow-400">
            {user.resting_state ? "Resting at" : "Quest Journey"}
          </h1>
          <div className="flex items-center rounded-full bg-yellow-400/20 px-4 py-2">
            <Crown size={20} color="#FCD34D" />
            <span className="ml-2 font-bold text-yellow-400">
              Level {user.level}
            </span>
          </div>
        </div>

        {/* Show resting location or progress */}
        {user.resting_state ? (
          <div className="mb-4 rounded-2xl bg-yellow-400/20 p-4">
            <div className="text-center font-bold text-yellow-400">
              📍 {user.resting_location}
            </div>
            <div className="mt-2 text-center text-sm text-blue-200">
              Your character is taking a well-deserved rest
            </div>
          </div>
        ) : (
          <>
            {/* Progress bar */}
            <div className="mb-4 h-2 rounded-full bg-white/20">
              <div
                className="h-2 rounded-full transition-all duration-300"
                style={{
                  backgroundColor: getProgressColor(),
                  width: habits.length
                    ? `${(completedCount / habits.length) * 100}%`
                    : "0%",
                }}
              />
            </div>

            <div className="flex justify-between">
              <div className="flex items-center">
                <Star size={16} color="#FCD34D" />
                <span className="ml-2 font-semibold text-yellow-400">
                  {completedCount}/{habits.length} Today
                </span>
              </div>
              <div className="flex items-center">
                <Zap size={16} color="#FF6B6B" />
                <span className="ml-2 font-semibold text-yellow-400">
                  {user.current_streak} Day Streak
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Character area */}
      <div className="absolute bottom-32 left-0 right-0 z-10 flex flex-col items-center">
        <div ref={characterBounce}>
          <span className="text-8xl">{getCharacterEmoji()}</span>
        </div>

        {/* Character status */}
        <div className="mt-4 rounded-full bg-purple-900/90 px-6 py-3">
          <div className="text-center font-bold text-yellow-400">
            {user.resting_state
              ? `Resting ${
                  user.resting_state === "inn"
                    ? "at Inn"
                    : user.resting_state === "camping"
                      ? "while Camping"
                      : user.resting_state === "tavern"
                        ? "at Tavern"
                        : user.resting_state === "monastery"
                          ? "at Monastery"
                          : "at Castle"
                }`
              : user.transport === "walking"
                ? "On Foot"
                : user.transport === "horse"
                  ? "Riding Horse"
                  : "Royal Wagon"}
          </div>
        </div>
      </div>

      {/* Quick actions - only show if not resting */}
      {!user.resting_state && (
        <div className="absolute bottom-8 left-0 right-0 z-10 flex justify-center">
          <button
            onClick={handleCompleteHabit}
            className="flex items-center rounded-full bg-green-600/90 px-8 py-4 font-bold text-white hover:bg-green-700/90 transition-colors"
          >
            <Heart size={24} color="white" />
            <span className="ml-3">Complete Quest</span>
          </button>
        </div>
      )}

      {/* Habit list for desktop */}
      <div className="absolute right-8 top-32 z-10 w-80 rounded-2xl bg-white/10 backdrop-blur-sm p-6">
        <h3 className="mb-4 text-xl font-bold text-white">Daily Quests</h3>
        <div className="space-y-3">
          {habits.map((habit) => (
            <div
              key={habit.id}
              className={`flex items-center justify-between rounded-lg p-3 ${
                habit.completed
                  ? "bg-green-600/20 text-green-100"
                  : "bg-white/10 text-white"
              }`}
            >
              <div className="flex items-center">
                <span className="mr-3 text-lg">
                  {habit.completed ? "✅" : "⭕"}
                </span>
                <span className="font-medium">{habit.name}</span>
              </div>
              <span className="text-sm font-bold">+{habit.xp_reward} XP</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
