import { useState } from "react"; 
import { Heart, Pencil, Trash2 } from "lucide-react";
import { getQuestPhotoUrl } from "../../services/photoService";
import { favoriteQuest, unfavoriteQuest, } from "../../services/favoriteService"; 
import defaultSlap from "../../assets/Hand-Default.svg"; 
import RatedSlap from "../../assets/Hand-Rated.svg";
import { useNavigate } from "react-router-dom";


// onOpen: called with the quest when someone clicks the card itself
function QuestCard({ quest, initiallyFavorited = false, onFavoriteChange, editable = false, onEdit, onDelete, showCreator = false, onOpen, }) {
  const [isFavorited, setIsFavorited] = useState(initiallyFavorited);
  const navigate = useNavigate();
  const photoUrl = quest.photos?.length > 0 ? getQuestPhotoUrl(quest.photos[0].storagePath) : null;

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

  // keyboard users can open the card with Enter or Space too
  function handleCardKeyDown(event) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpen(quest);
    }
  }

  async function handleFavoriteClick(event) {
    // don't also open the quest when tapping the heart
    event.stopPropagation();

    try {
      if (isFavorited) {
	 await unfavoriteQuest(quest.id); 
	 setIsFavorited(false); 
	 onFavoriteChange?.(quest.id, false); 
      } else {
	 await favoriteQuest(quest.id); 
	 setIsFavorited(true); 
	 onFavoriteChange?.(quest.id, true); 
      } 
    } catch (error) {
	 console.error("Error updating favorite:", error); 
    }
  }

  return (
    <article
      className={`quest-card ${onOpen ? "is-clickable" : ""}`}
      onClick={onOpen ? () => onOpen(quest) : undefined}
      onKeyDown={onOpen ? handleCardKeyDown : undefined}
      tabIndex={onOpen ? 0 : undefined}
      aria-label={onOpen ? `Open ${quest.title}` : undefined}
    >
	  {/* quest image */}
       {photoUrl && (
	  <img 
	     src={photoUrl}
	     alt={quest.title}
	     className="quest-card-image"
	  />
  )}

     {/* favorite button */} 
      <button className="favorite-button" aria-label={isFavorited ? "Unfavorite quest" : "Favorite quest"}
	  onClick={handleFavoriteClick} >
	  <Heart fill={isFavorited ? "currentColor" : "none"} />
      </button>

      {/* quest information */}
      {editable && (
	  <button type="button" className="edit-quest-button" aria-label="Edit quest" onClick={(event) => { event.stopPropagation(); onEdit?.(quest); }}> 
	      <Pencil />
	  </button>
      )}

      {editable && (
	 <button 
	    type="button"
	    className="delete-quest-button"
	    aria-label="delete quest"
	    onClick={(event) => {
	      event.stopPropagation();
	      onDelete?.(quest);
	    }}
	 >
	   <Trash2 /> 
	 </button> 
      )}
      
      

    <div className="quest-card-details"> 
      <h2>{quest.title}</h2>

      {showCreator && quest.creator && (
	      <p className="quest-card-creator">
	        by:{" "}
	        <button
	      	  type="button"
	          className="quest-card-creator-link"
	      	  onClick={(event) => {
	      	    event.stopPropagation();
	      	    navigate(`/profile/${quest.creator.id}`);
	      	  }}
	        >
	      	  {quest.creator.username}
	       </button>
	     </p>
      )}
	   <div className="quest-card-slaps">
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
      <p className="quest-card-description">
	  {quest.description}
      </p>

	 <p>⏱ {formattedTime || "0 minutes"}</p>
	 <p>📍 {quest.location?.name}</p>

    </div>
    </article>
  );
}

export default QuestCard;