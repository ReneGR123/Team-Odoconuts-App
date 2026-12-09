import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRecentQuests } from "../../services/questService";
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";
import "./ExplorePanel.css";

function formatEstimatedTime(totalMinutes) {
  const minutes = Math.round(Number(totalMinutes));

  const days = Math.floor(minutes / (24 * 60));
  const hours = Math.floor((minutes % (24 * 60)) / 60);
  const remainingMinutes = minutes % 60;

  return [
    days > 0 && `${days} ${days === 1 ? "day" : "days"}`,
    hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`,
    remainingMinutes > 0 &&
      `${remainingMinutes} ${remainingMinutes === 1 ? "minute" : "minutes"}`,
  ]
    .filter(Boolean)
    .join(" ");
}

function ExplorePanel({ isOpen, onClose, onSelectQuest }) {
  const [quests, setQuests] = useState([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    async function loadRecentQuests() {
      if (!isOpen) return;

      try {
        const data = await getRecentQuests();
        setQuests(data);
      } catch (error) {
        console.error("Could not load recent quests:", error.message);
        setError("Could not load recent quests.");
      }
    }

    loadRecentQuests();
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="explore-overlay" onClick={onClose}>
      <div
        className="explore-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="explore-header">
          <div>
            <h2>Explore</h2>
            <p>Recently created quests</p>
          </div>

          <button
            type="button"
            className="explore-close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {error && <p>{error}</p>}

        <div className="explore-list">
          {quests.map((quest) => (
            <div
              key={quest.id}
              className="explore-quest-card"
              onClick={() => onSelectQuest(quest)}
            >
              <h3>{quest.title}</h3>

              {quest.creator && (
                <p className="explore-quest-creator">
                  by:{" "}
                  <button
                    type="button"
                    className="explore-quest-creator-link"
                    onClick={(event) => {
                      event.stopPropagation();
                      onClose();
                      navigate(`/profile/${quest.creator.id}`);
                    }}
                  >
                    {quest.creator.username}
                  </button>
                </p>
              )}

              <div className="explore-quest-slaps">
                {[1, 2, 3, 4, 5].map((value) => (
                  <img
                    key={value}
                    src={value <= (quest.slaps ?? 0) ? RatedSlap : defaultSlap}
                    alt=""
                  />
                ))}
              </div>

              <p>{quest.description}</p>

              <div className="explore-quest-details">
                <span>⏱ {formatEstimatedTime(quest.estTime) || "0 minutes"}</span>
                <span>📍 {quest.location?.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ExplorePanel;