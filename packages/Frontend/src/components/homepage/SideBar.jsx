import { useState } from "react";
import {
  Compass,
  Plus,
  Users,
  Heart,
  BarChart3,
  Sparkles,
} from "lucide-react";

import { Leaderboard } from "../leaderboard/Leaderboard";
import "./SideBar.css";

// activePanel: which panel is open right now ("create", "explore", "friends",
// "favorites", or null), so its button can stay purple
function SideBar({ onCreateQuest, onFavorites, onFriends, onExplore, activePanel }) {
  // Hall of Fame overlay
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  // the button for the open panel gets the "active" class, which keeps it purple
  function buttonClass(isActive) {
    return `sidebar-button ${isActive ? "active" : ""}`;
  }

  return (
    <div className="side-bar">
      <button
        className={buttonClass(activePanel === "create")}
        aria-label="Add Quest"
        aria-pressed={activePanel === "create"}
        onClick={onCreateQuest}
      >
        <Plus />
      </button>

      <div className="sidebar-divider"></div>

      <button
        className={buttonClass(activePanel === "explore")}
        aria-label="Explore"
        aria-pressed={activePanel === "explore"}
        onClick={onExplore}
      >
        <Compass />
      </button>

      <button
        className={buttonClass(activePanel === "friends")}
        aria-label="Friends"
        aria-pressed={activePanel === "friends"}
        onClick={onFriends}
      >
        <Users />
      </button>

      <button
        className={buttonClass(activePanel === "favorites")}
        aria-label="Favorites"
        aria-pressed={activePanel === "favorites"}
        onClick={onFavorites}
      >
        <Heart />
      </button>

      <button
        className={buttonClass(isLeaderboardOpen)}
        aria-label="Leaderboard"
        aria-pressed={isLeaderboardOpen}
        onClick={() => setIsLeaderboardOpen(true)}
      >
        <BarChart3 />
      </button>

      {/* same Hall of Fame overlay as the profile menu */}
      {isLeaderboardOpen && (
        <Leaderboard onClose={() => setIsLeaderboardOpen(false)} />
      )}

      <button className="sidebar-button" aria-label="Randomness">
        <Sparkles />
      </button>
    </div>
  );
}

export default SideBar;