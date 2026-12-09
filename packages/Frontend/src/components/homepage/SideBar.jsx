import { useState } from "react";
import {
  Compass,
  Plus,
  Users,
  Heart,
  BarChart3,
  Sparkles,
} from "lucide-react";

import { FriendsTab } from "../friends/FriendsTab";
import { Leaderboard } from "../leaderboard/Leaderboard";
import "./SideBar.css";

function SideBar({ onCreateQuest, onFavorites, onFriends, onExplore }) {
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  // Hall of Fame overlay
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);

  return (
    <div className="side-bar">
      <button
        className="sidebar-button"
        aria-label="Add Quest"
        onClick={onCreateQuest}
      >
        <Plus />
      </button>

      <div className="sidebar-divider"></div>

      <button
        className="sidebar-button"
        aria-label="Explore"
        onClick={onExplore}
      >
        <Compass />
      </button>

      <button
        className="sidebar-button"
        aria-label="Friends"
        onClick={() => {
		setIsOverlayOpen((prev) => !prev); 
		onFriends(); 
	}}
      >
        <Users />
      </button>

      <FriendsTab
        isOpen={isOverlayOpen}
        onClose={() => setIsOverlayOpen(false)}
      />

      <button
        className="sidebar-button"
        aria-label="Favorites"
        onClick={onFavorites}
      >
        <Heart />
      </button>

      <button
        className="sidebar-button"
        aria-label="Leaderboard"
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
