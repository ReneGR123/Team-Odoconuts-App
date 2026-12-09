import { useEffect, useState } from "react"; 
import { getFavoriteQuests } from "../../services/favoriteService"; 
import "./FavoritesPanel.css"; 
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";
import { CloseButton } from "../common/CloseButton";
import { useNavigate } from "react-router-dom"; 

function FavoritesPanel({ isOpen, onClose, onSelectQuest }) {
	const [favoriteQuests, setFavoriteQuests] = useState([]);
	const navigate = useNavigate();

	useEffect(() => {
		async function loadFavorites() {
			if (!isOpen) return; 

			try {
				const data = await getFavoriteQuests(); 
				setFavoriteQuests(data); 
			} catch (error) {
				console.error("Could not load favorite quests:", error.message); 
			}
		}

		loadFavorites(); 
	}, [isOpen]); 

	if (!isOpen) {
		return null; 
	}

	return (
		<div className="favorites-overlay" onClick={onClose}>
		 <div
		    className="favorites-panel"
		    onClick={(e) => e.stopPropagation()}
		 >
		  <div className="favorites-header">
		    <h2>Your Favorite Quests</h2>

		    <CloseButton label="Close favorites" onClick={onClose} /> 
		 </div>

		<div className="favorites-list">
		  {favoriteQuests.length === 0 ? (
			  <p>No Favorites yet...</p>
		  ) : (
			  favoriteQuests.map((favorite) => {
				  const totalMinutes = favorite.quest.estTime ?? 0; 
				  const days = Math.floor(totalMinutes / (24 * 60)); 
				  const hours = Math.floor((totalMinutes % (24 * 60)) /60); 
				  const minutes = totalMinutes % 60; 

				  const formattedTime = [
					  days > 0 && `${days} ${days === 1 ? "day" : "days"}`, 
					  hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`, 
					  minutes > 0 && `${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
				  ]
			  	  .filter(Boolean)
			  	  .join(" "); 
			  	
			  	 return (
				  <div
				    className="favorite-quest-card" key={favorite.questID}
				        onClick={() => onSelectQuest(favorite.quest)}
				  >

				  <h3>{favorite.quest.title}</h3>
				      
				     {favorite.quest.creator && (
					     <p className="favorite-quest-creator">
					       by:{" "}
					        <button 
					     	  type="button"
					     	  className="favorite-quest-creator-link"
					     	  onClick={(e) => {
							  e.stopPropagation();
							  onClose();
							  navigate(`/profile/${favorite.quest.creator.id}`);
						  }}
					     >
					     	{favorite.quest.creator.username}
					       </button>
					     </p>
				     )}
				   <div className="favorite-quest-slaps">
					 {[1, 2, 3, 4, 5].map((value) => (
						 <img
						   key={value}
						   src={
							   value <= (favorite.quest.slaps ?? 0)
							     ? RatedSlap
							     : defaultSlap
						   }
						   alt=""
						 />
					 ))}
			          </div>

				  <p>{favorite.quest.description}</p>

				  <div className="favorite-quest-details">
				    <span>⏱ {formattedTime || "0 minutes"}</span>
				    <span>📍 {favorite.quest.location?.name}</span>
				  </div>
		                 </div>
				 );
		  })
		  )}
		</div>
	    </div>
	</div>
	);
}

export default FavoritesPanel;