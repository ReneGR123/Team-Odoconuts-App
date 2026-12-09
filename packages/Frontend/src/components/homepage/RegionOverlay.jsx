import "./RegionOverlay.css";
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";
import { useNavigate } from "react-router-dom";

// Side panel listing every quest in one region.
// Doesn't cover the map, so you can still pan around while it's open.
function RegionOverlay({ isOpen, regionName, quests, selectedQuestId, onSelectQuest, onClose }) {
    const navigate = useNavigate();
    const ratedQuests = quests.filter((quest) => (quest.slaps ?? 0) > 0); 

    const regionRating = 
		ratedQuests.length > 0
		  ? ratedQuests.reduce((total, quest) => total + quest.slaps, 0)
		  / ratedQuests.length : 0; 

    if (!isOpen) {
        return null;
    }

    return (
        <aside className="region-overlay">
            <div className="region-header">
                <div>
                    <h2>{regionName ?? "Region"}</h2>

	    	     <div className="region-rating">
	    		{[1, 2, 3, 4, 5].map((value) => (
				<img
				  key={value}
				  src={value <= Math.round(regionRating) ? RatedSlap : defaultSlap}
				  alt=""
				/>
			))}
	    		<span>{regionRating.toFixed(1)}</span>
	             </div>

                    <p className="region-count">
                        {quests.length} {quests.length === 1 ? "quest" : "quests"}
                    </p>
                </div>
                <button type="button" className="region-close" onClick={onClose}>
                    Close
                </button>
            </div>

            <hr className="region-line" />

            {quests.length === 0 ? (
                <p className="region-empty">No quests here yet.</p>
            ) : (
                <ul className="region-list">
                    {quests.map((quest) => {
			    const totalMinutes = quest.estTime ?? 0;
			    const days = Math.floor(totalMinutes / (24 * 60));
			    const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
			    const minutes = totalMinutes % 60;

			    const formattedTime = [
    				    days > 0 && `${days} ${days === 1 ? "day" : "days"}`,
   			            hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`,
        			    minutes > 0 && `${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
			    ]
     			   .filter(Boolean)
  		           .join(" ");
		       
		      return (
                        <li key={quest.id}>
                            <button
                                type="button"
                                className={`region-quest ${quest.id === selectedQuestId ? "is-selected" : ""}`}
                                onClick={() => onSelectQuest(quest)}
                            >
                                <span className="region-quest-title">{quest.title}</span>

			          {quest.creator && (
					  <span className="region-quest-creator">
					    by:{" "}
					    <span
					      className="region-quest-creator-link"
					      role="link"
					      tabIndex={0}
					      onClick={(e) => {
						      e.stopPropagation();
						      navigate(`/profile/${quest.creator.id}`);
					      }}
					      onKeyDown={(e) => {
						      if (e.key === "Enter" || e.key === " ") {
							      e.preventDefault();
							      e.stopPropagation();
							      navigate(`/profile/${quest.creator.id}`);
						      }
					      }}
					  >
					      {quest.creator.username}
					  </span>
					</span>
				  )}

			      <div className="region-quest-slaps">
			        {[1, 2, 3, 4, 5].map((value) => (
					<img 
					  key={value}
					  src={
						  value <= (quest.slaps ?? 0)
						    ? RatedSlap
						    : defaultSlap
					  }
					  alt=""
					/>
				))}
			      </div>
                                {quest.description && (
                                    <span className="region-quest-description">{quest.description}</span>
                                )}
                                <span className="region-quest-meta">
                                    ⏱ {formattedTime || "0 minutes"}
                                    {quest.location?.name && <> · {quest.location.name}</>}
                                </span>
                            </button>
                        </li>
		      );
		    })}
                </ul>
            )}
        </aside>
    );
}

export default RegionOverlay;
