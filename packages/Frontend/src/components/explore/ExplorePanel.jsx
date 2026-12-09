import { useEffect, useRef, useState } from "react";import { getRecentQuests } from "../../services/questService";
import "./ExplorePanel.css";

function formatEstimatedTime(totalMinutes) {
  const minutes = Math.round(Number(totalMinutes));

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (remainingMinutes === 0) {
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }

  return `${hours} ${hours === 1 ? "hour" : "hours"} ${remainingMinutes} min`;
}

function ExplorePanel({ isOpen, onClose, onSelectQuest }) {
  const [quests, setQuests] = useState([]);
  const [error, setError] = useState("");
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    async function loadRecentQuests() {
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

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function closeWhenClickedOutside(event) {
      if (!panelRef.current?.contains(event.target)) {
        onClose();
      }
    }

    document.addEventListener("mousedown", closeWhenClickedOutside);

    return () => {
      document.removeEventListener("mousedown", closeWhenClickedOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="explore-overlay">
      <section ref={panelRef} className="explore-panel">
        <div className="explore-header">
          <div>
            <h2>Explore</h2>
            <p>Recently created quests</p>
          </div>

          <button
            type="button"
            className="explore-close"
            onClick={onClose}
            aria-label="Close Explore"
          >
            ×
          </button>
        </div>

        {error && <p>{error}</p>}

        <div className="explore-list">
          {quests.map((quest) => (
            <button
              key={quest.id}
              type="button"
              className="explore-quest-card"
              onClick={() => onSelectQuest(quest)}
            >
              <h3>{quest.title}</h3>

              {quest.description && <p>{quest.description}</p>}

              <div className="explore-quest-details">
                <span>⏱ {formatEstimatedTime(quest.estTime)}</span>
                <span>{quest.location?.name || quest.location?.address}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

export default ExplorePanel;