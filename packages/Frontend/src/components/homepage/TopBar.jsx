import { User } from "lucide-react";
import { useNavigate } from "react-router-dom"; 
import "./TopBar.css";
import { supabase } from "../../utils/supabase"; 
import icon from "../../assets/SLAP_icon_white.png";
import { useEffect, useRef, useState } from "react"; 
import { tagCatalog } from "../tags/tagCatalog";

function TopBar({ onSearch, searchResults = { quests: [], regions: [] }, onSelectQuest, onSelectRegion, activeTagSlug, onTagClick }) {
  const navigate = useNavigate(); 
  const [searchText, setSearchText] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false); 
  const searchContainerRef = useRef(null); 

  useEffect(() => {
	  function handleClickOutside(event) {
		  if (
			  searchContainerRef.current &&
			  !searchContainerRef.current.contains(event.target)
		  ) {
			  setIsSearchOpen(false); 
		  }
	  }

	  document.addEventListener("mousedown", handleClickOutside); 

	  return () => {
		  document.removeEventListener("mousedown", handleClickOutside);
	  };
  }, []);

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
      <div className="search-container" ref={searchContainerRef}>
        <div className="icon-container">
          <img className="Slap-icon-white" src={icon} alt="icon" />
        </div>

        <input 
          className="search-bar"
          type="text"
          placeholder="where to..."
	  value={searchText}
	  onFocus={() => setIsSearchOpen(true)}
	  onChange={(event) => { 
	     const value = event.target.value; 
	     setSearchText(value); 
             setIsSearchOpen(true); 
	     onSearch(value); 
	  }}
        />

	  {searchText.trim() && isSearchOpen && (
	     <div className="search-results">
		{searchResults.regions?.length > 0 && (
			<>
		  <div className="search-results-heading">Regions</div>

		  {searchResults.regions.map((region) => (
			  <button
			    key={`region-${region.id}`}
			    type="button"
			    className="search-result-item search-region-item"
			    onClick={() => {
				    onSelectRegion(region);
				    setIsSearchOpen(false);
			    }}
			  >
		      <span className="search-result-title">
			   {region.name}
			   </span>

		     <span className="search-result-location">
			  Region
		     </span>
                     </button>
		  ))}
		 </>
	  )}
	        {searchResults.quests?.length > 0 && (
			<>
		  <div className="search-results-heading">Quests</div>

		  {searchResults.quests.map((quest) => (
			  <button 
			    key={`quest-${quest.id}`}
			    type="button"
			    className="search-result-item"
			    onClick={() => {
				    onSelectQuest(quest); 
				    setIsSearchOpen(false); 
			    }}
			  >

			   <span className="search-result-title">
			      {quest.title}
			   </span>

			  <span className="search-result-location">
			     {quest.location?.name || quest.location?.address}
			  </span>
			 </button>
		  ))}
	        </>
  )}
		{searchResults.regions?.length === 0 &&
				searchResults.quests?.length === 0 && (
                     <div className="search-no-results">
                         No results found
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
