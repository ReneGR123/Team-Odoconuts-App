import { User } from "lucide-react";
import { useNavigate } from "react-router-dom"; 
import "./TopBar.css";
import { supabase } from "../../utils/supabase"; 
import icon from "../../assets/SLAP_icon_white.png";
import { useState } from "react"; 
import { tagCatalog } from "../tags/tagCatalog";

function TopBar({ onSearch, searchResults = [], onSelectQuest }{ activeTagSlug, onTagClick }) {
  const navigate = useNavigate(); 
  const [searchText, setSearchText] = useState(""); 

  async function handleProfileClick() {
      const { 
	data: { user }
      } = await supabase.auth.getUser(); 
      
      if (user) {
	navigate("/profile"); 
      } else {
	navigate("/signup"); 
      }
  }
  
  return (
    <div className="top-bar">
      <div className="search-container">
        <div className="icon-container">
          <img className="Slap-icon-white" src={icon} alt="icon" />
        </div>

        <input 
          className="search-bar"
          type="text"
          placeholder="where to..."
	  value={searchText}
	  onChange={(event) => { 
	     const value = event.target.value; 
	     setSearchText(value); 
	     onSearch(value); 
	  }}
        />

	  {searchText.trim() && (
	     <div className="search-results">
		{searchResults.length > 0 ? (
	           searchResults.map((quest) => (
		     <button
		     key={quest.id}
	             type="button"
	  	     className="search-result-item"
		     onClick={() => onSelectQuest(quest)}
		     >
		     <span className="search-result-title">
			   {quest.title}
			   </span>

		     <span className="search-result-location">
			  {quest.location?.name || quest.location?.address}
		     </span>
                     </button>
                    ))
                 ) : (
                     <div className="search-no-results">
                         No quests found
                     </div>
                   )}
                </div>
             )}
	  </div>

      <div className="filter-container">
        {tagCatalog.map((tag) => {
          const TagIcon = tag.Icon;
          const isActive = activeTagSlug === tag.slug;

        return (
          <button
            key={tag.slug}
            type="button"
            className={`filter-button ${isActive ? "active" : ""}`}
            onClick={() => onTagClick(isActive ? null : tag.slug)}
            style={{ "--tag-color": tag.color }}
          >
          <TagIcon size={26} />
            {tag.label}
          </button>
        );
        })}
      </div>

      <button className="profile-button" aria-label="Profile" onClick={ handleProfileClick }>
        <User />
      </button>
    </div>
  );
}

export default TopBar;
