import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, MapPin } from "lucide-react";

import QuestMap from "./QuestMap.jsx";
import TopBar from "./TopBar";
import SideBar from "./SideBar";

import CreateQuest from "../quest/CreateQuest.jsx";
import FavoritesPanel from "../favorites/FavoritesPanel";
import ExplorePanel from "../explore/ExplorePanel";
import { FriendsTab } from "../friends/FriendsTab";

function HomePage() {
  const location = useLocation();
  const navigate = useNavigate();
  // set when the profile sent you here to pick a spot for a new quest:
  // the profile page to go back to once you confirm
  const [returnTo, setReturnTo] = useState(
    location.state?.pickLocationFor ?? null
  );
  // the spot that was picked before coming here, kept in case you go back without picking
  const [locationBefore] = useState(location.state?.pickedLocation ?? null);
  const [isCreateQuestOpen, setIsCreateQuestOpen] = useState(false);
  const [isPickingLocation, setIsPickingLocation] = useState(returnTo !== null);
  const [pickedLocation, setPickedLocation] = useState(locationBefore);
  const [isExploreOpen, setIsExploreOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState({
	  quests: [], 
	  regions: [], 
  });
  const [questRefreshKey, setQuestRefreshKey] = useState(0); 
  const [searchedQuest, setSearchedQuest] = useState(null);
  const [searchedRegion, setSearchedRegion] = useState(null); 
  const [activeTagSlugs, setActiveTagSlugs] = useState([]);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  // a quest clicked on a profile page, to open on the map
  const [questToOpenID] = useState(location.state?.openQuestID ?? null);

  // clear the note from the profile once it's used, so going back or
  // refreshing doesn't start picking a spot again
  useEffect(() => {
    if (location.state?.pickLocationFor || location.state?.openQuestID) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  // back to the profile, where the Create Quest overlay reopens with this spot
  function returnToProfile(spot) {
    navigate(returnTo, {
      state: { resumeCreateQuest: true, pickedLocation: spot },
    });
  }

  function closeCreateQuest() {
    setIsCreateQuestOpen(false);
    setIsPickingLocation(false);
  }

  return (
    <div className="home-page">
      <QuestMap
        isPickingLocation={isPickingLocation}
        pickedLocation={pickedLocation}
        onPickLocation={setPickedLocation}
        searchQuery={searchQuery}
        onSearchResults={setSearchResults}
        searchedQuest={searchedQuest}
	      searchedRegion={searchedRegion}
        activeTagSlugs={activeTagSlugs}
	      refreshKey={questRefreshKey}
        openQuestID={questToOpenID}
      />

      <TopBar 
        activeTagSlugs={activeTagSlugs}
        onTagClick={(slug) => {
          setActiveTagSlugs((currentSlugs) =>
            currentSlugs.includes(slug)
              ? currentSlugs.filter((currentSlug) => currentSlug !== slug)
              : [...currentSlugs, slug]
          );
        }}
        onSearch={setSearchQuery}
	      searchResults={searchResults}
	      onSelectQuest={setSearchedQuest}
	      onSelectRegion={(region) => {
		      setSearchedRegion({
			      region, 
			      selectionId: Date.now(), 
		      }); 
	      }} 
	  />

      <SideBar
        // which panel is open, so the sidebar can keep its button purple
        activePanel={
          isCreateQuestOpen ? "create"
          : isExploreOpen ? "explore"
          : isFriendsOpen ? "friends"
          : isFavoritesOpen ? "favorites"
          : null
        }
        onCreateQuest={() => {
          setIsFavoritesOpen(false);
          setIsExploreOpen(false);
          setIsFriendsOpen(false);

          setReturnTo(null);
          setIsCreateQuestOpen(true);
          setIsPickingLocation(false);
        }}
        onFavorites={() => {
          setIsFavoritesOpen((previous) => !previous);
          setIsExploreOpen(false);
          setIsFriendsOpen(false);
        }}
        onFriends={() => {
          setIsFriendsOpen((previous) => !previous);
          setIsFavoritesOpen(false);
          setIsExploreOpen(false);
        }}
        onExplore={() => {
          setIsExploreOpen((previous) => !previous);
          setIsFavoritesOpen(false);
          setIsFriendsOpen(false);
        }}
      />

      <FavoritesPanel
        isOpen={isFavoritesOpen}
        onClose={() => setIsFavoritesOpen(false)}
        onSelectQuest={(quest) => {
          setSearchedQuest(quest); 
          setIsFavoritesOpen(false); 
        }}
      />

      <ExplorePanel
        isOpen={isExploreOpen}
        onClose={() => setIsExploreOpen(false)}
        onSelectQuest={(quest) => {
          setSearchedQuest(quest);
          setIsExploreOpen(false);
        }}
      />

      <FriendsTab
        isOpen={isFriendsOpen}
        onClose={() => setIsFriendsOpen(false)}
      />

      {isCreateQuestOpen && (
        <div
          className={`create-quest-backdrop ${
            isPickingLocation ? "is-hidden" : ""
          }`}
          onClick={closeCreateQuest}
        >
          <div
            className="create-quest-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <CreateQuest
              pickedLocation={pickedLocation}
              onChooseLocation={() => setIsPickingLocation(true)}
              onClose={closeCreateQuest}
	      onQuestCreated={() => {
		      setQuestRefreshKey((current) => current + 1); 
	      }}
            />
          </div>
        </div>
      )}

      {isPickingLocation && (
        <button
          className="confirm-location-button"
          type="button"
          disabled={!pickedLocation}
          onClick={() => {
            if (returnTo) {
              returnToProfile(pickedLocation);
            } else {
              setIsPickingLocation(false);
            }
          }}
        >
          {pickedLocation ? <Check size={20} /> : <MapPin size={20} />}
          {pickedLocation ? "Confirm location" : "Tap the map to pick a spot"}
        </button>
      )}
    </div>
  );
}

export default HomePage;
