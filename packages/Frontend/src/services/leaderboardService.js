import { apiRequest } from "./api";

// all three leaderboards at once
export async function getLeaderboards() {
  const [completed, hours, created] = await Promise.all([
    apiRequest("/leaderboard/quests-completed"),
    apiRequest("/leaderboard/hours-completed"),
    apiRequest("/leaderboard/quests-created"),
  ]);

  return { completed, hours, created };
}