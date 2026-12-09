import { useNavigate, useParams, useLocation } from "react-router-dom";
import { ArrowLeft, BookOpen, Heart, Pencil, Footprints, Users, BarChart3, Plus, Menu, X, LogOut } from "lucide-react";
import "./UserProfile.css";
import QuestCard from "../quest/QuestCard";
import EditQuest from "../quest/EditQuest";
import { getMyCreatedQuests, updateQuest, deleteQuest } from "../../services/questService";
import { supabase } from "../../utils/supabase";
import { useEffect, useState } from "react";
import {logOut} from "../../services/authService.js";
import { getFavoriteQuests } from "../../services/favoriteService";
import { uploadProfilePicture, saveProfilePicture, getProfilePictureUrl, getMyProfile } from "../../services/photoService"; 
import { getCompletedQuests } from "../../services/questCompleteService";
import slapLogo from "../../assets/SLAP_Logo.svg";
import { getPlannedQuests } from "../../services/plannedService";
import { getQuesterProfile } from "../../services/friendService";
import { useAuth } from "../../services/authContext";
import { FellowQuesters } from "../friends/FellowQuesters";
import CreateQuest from "../quest/CreateQuest";
import { saveQuestDraft, getQuestDraft, clearQuestDraft } from "../../services/questDraft";
import { Leaderboard } from "../leaderboard/Leaderboard";

function UserProfile() {
	const { userID } = useParams();
	return <ProfilePage key={userID ?? "me"} />;
}

function ProfilePage() {
  	const navigate = useNavigate();
	// /profile is your page, /profile/:userID is someone else's
	const { userID } = useParams();
	const { user } = useAuth();
	const isOwnProfile = !userID || userID === user?.id;
	const location = useLocation();
	const previewQuester = location.state?.quester ?? null;
	// Create Quest overlay. It reopens by itself when you come back from the map
	const isResumingQuest = location.state?.resumeCreateQuest === true;
	const [isCreateQuestOpen, setIsCreateQuestOpen] = useState(isResumingQuest);
	const [pickedLocation, setPickedLocation] = useState(
		isResumingQuest ? location.state.pickedLocation ?? null : null
	);
	// what was filled in before going to the map
	const [questDraft, setQuestDraft] = useState(() =>
		isResumingQuest ? getQuestDraft() : null
	);
	// goes up by one after the overlay closes, so your created quests reload
	const [questsVersion, setQuestsVersion] = useState(0);
	// Hall of Fame overlay
	const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
	const [menuOpen, setMenuOpen] = useState(false);
	// what the side menu is showing: "main" (the buttons) or "questers"
	const [menuView, setMenuView] = useState("main");
	const [quests, setQuests] = useState([]);
	const [activeTab, setActiveTab] = useState("created"); 
	//favorites state 
	const [favoriteQuests, setFavoriteQuests] = useState([]);
	//profile photo
	const [profilePicture, setProfilePicture] = useState(previewQuester?.profile_pic ?? null); 
	//username, quest completed, and hours questing
	const [profile, setProfile] = useState(previewQuester);
	const [completedQuests, setCompletedQuests] = useState([]); 
	//editing a quest
	const [editingQuest, setEditingQuest] = useState(null);
	//planned quest state
	const [plannedQuests, setPlannedQuests] = useState([]); 
	
	

	console.log("ACTIVE TAB:", activeTab); 

	useEffect(() => {
		if (!isOwnProfile) return;

		async function loadMyQuests() {
			try {
				const data = await getMyCreatedQuests();
				setQuests(data);
			} catch (error) {
				console.error("Could not load your quests:", error.message);
			}
		}

		loadMyQuests();
	}, [isOwnProfile, questsVersion]);

	 useEffect(() => {
  if (!isOwnProfile) return;

  async function loadProfile() {
    try {
      const user = await getMyProfile();

      setProfile(user); 

      if (user.profile_pic) {
        setProfilePicture(user.profile_pic);
      }
    } catch (error) {
      console.error("Could not load profile:", error.message);
    }
  }

  loadProfile();
}, [isOwnProfile, location.key]); 

	useEffect(() => {
           async function loadFavorites() {

	     try {
	       const data = await getFavoriteQuests();
	       setFavoriteQuests(data);
	     } catch (error) {
	       console.error("Could not load favorite quests:", error.message);
	     }
	   }

	   loadFavorites();
	}, []);

	useEffect(() => {
	   async function loadPlannedQuests() {
	      if (activeTab !== "planned" || !isOwnProfile) return; 

	      try {
		 const data = await getPlannedQuests(); 
		 setPlannedQuests(data); 
	      } catch (error) {
		 console.error("Could not load planned quests:", error.message); 
	      }
	   }

	   loadPlannedQuests(); 
	}, [activeTab, isOwnProfile]); 

	useEffect(() => {
	   if (!isOwnProfile) return;

	   async function loadCompletedQuests() {
	      try {
		 const data = await getCompletedQuests(); 
		 setCompletedQuests(data); 
	      } catch (error) {
		 console.error("Could not load completed quests:", error.message); 
	      }
	   }

	   loadCompletedQuests(); 
	}, [isOwnProfile, location.key]); 

	// someone else's page: load their name, picture, and quests
	useEffect(() => {
	   if (isOwnProfile) return;

	   let ignore = false;

	   getQuesterProfile(userID)
	      .then((data) => {
		 if (ignore) return;
		 setProfile(data.user);
		 setProfilePicture(data.user.profile_pic ?? null);
		 setQuests(data.createdQuests);
		 setCompletedQuests(data.completedQuests);
	      })
	      .catch((error) => {
		 console.error("Could not load this quester:", error.message);
	      });

	   return () => {
	      ignore = true;
	   };
	}, [isOwnProfile, userID]); 

	 

  //closes the menu when clicking outside of it
  useEffect(() => {
	if (!menuOpen) return;

	function handleKeyDown(event) {
		if (event.key === "Escape") {
			setMenuOpen(false);
			setMenuView("main");
		}
	}

	document.addEventListener("keydown", handleKeyDown);

	return () => {
		document.removeEventListener("keydown", handleKeyDown);
	};
  }, [menuOpen]);

    // clear the "came back from the map" note once it's used, so going back
  // or refreshing doesn't reopen the overlay
  useEffect(() => {
	if (location.state?.resumeCreateQuest) {
		navigate(location.pathname, { replace: true, state: null });
	}
  }, [location.state, location.pathname, navigate]);

  function openCreateQuest() {
	closeMenu();
	setIsCreateQuestOpen(true);
  }

  function openLeaderboard() {
	closeMenu();
	setIsLeaderboardOpen(true);
  }

  function closeCreateQuest() {
	setIsCreateQuestOpen(false);
	setPickedLocation(null);
	setQuestDraft(null);
	clearQuestDraft();
	// a new quest may have just been made, so reload your created quests
	setQuestsVersion((version) => version + 1);
  }

  // the form needs the map to pick a spot: save what's filled in,
  // go to the map, and the map sends you back here when you confirm
  function chooseQuestLocation(draft) {
	saveQuestDraft(draft);
	navigate("/", {
		state: { pickLocationFor: location.pathname, pickedLocation },
	});
  }

  // closing the menu also takes it back to the main buttons
  function closeMenu() {
	setMenuOpen(false);
	setMenuView("main");
  }

  async function handleLogOut() {
	try{
		await logOut();
		setMenuOpen(false);
		navigate("/");
	} catch (error) {
		console.error("Error logging out:", error.message);
	}
	
	setMenuOpen(false);
	navigate("/");
  }
  
  async function handleProfilePictureChange(event) {
    const photo = event.target.files[0]; 

    if (!photo) return; 
   
    try {
	const {
	     data: { user }, 
	} = await supabase.auth.getUser(); 

	if (!user) {
	   console.error("No logged in user."); 
	   return; 
	}

	const storagePath = await uploadProfilePicture(user.id, photo); 
	console.log("Profile picture uploaded:", storagePath); 
	const updatedUser = await saveProfilePicture(storagePath); 
	console.log("Profile picture saved:", updatedUser); 

	setProfilePicture(storagePath); 
    } catch (error) {
	console.error("Could not update profile picture:", error.message); 
    }
  }

  async function handleSaveQuest(editedQuest) { 

     try {
       const updatedQuest = await updateQuest(editedQuest.id, {
	   title: editedQuest.title, 
	   description: editedQuest.description, 
	   estTime: editedQuest.estTime,
	   slaps: editedQuest.slaps,
	   locationName: editedQuest.location?.name, 
	   address: editedQuest.location?.address, 
	   latitude: editedQuest.location?.latitude, 
	   longitude: editedQuest.location?.longitude,
	   selectedTagIds: editedQuest.selectedTagIds,
       }); 

       setQuests((currentQuests) => currentQuests.map((quest) => 
	  quest.id === updatedQuest.id ? updatedQuest : quest)
       );

       setQuests((currentQuests) => 
	       currentQuests.map((quest) =>
		       quest.id === updatedQuest.id ? updatedQuest : quest
	       )
       ); 
     } catch (error) {
	  console.error("Could not update quest:", error.message); 
     }
  }

  async function handleDeleteQuest(quest) {
    const confirmed = window.confirm(`Are you sure you want to delete "${quest.title}"?`);

    if (!confirmed) return;

    try {
       await deleteQuest(quest.id);

       setQuests((currentQuests) =>
          currentQuests.filter((currentQuest) => currentQuest.id !== quest.id));

       setCompletedQuests((currentCompleted) => 
	       currentCompleted.filter(
		       (completed) => completed.quest?.id !== quest.id)); 
       }  catch (error) {
       console.error("Could not delete quest:", error.message);
   }
}
  return (
    <div className={`profile-page ${menuOpen ? "menu-open" : ""}`}>
	
	  {/* top right: logo + hamburger */}
	<div className="profile-side-nav">
	 <button className="profile-slap-logo" onClick={() => navigate("/")} >
	  <img src={slapLogo} alt="SLAP" /> 
	  </button>

	<button
	   className="profile-nav-button"
	   aria-expanded={menuOpen}
	   onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
	>
	   <Menu />
	</button>
       </div>

	{/* side menu, slides in from the right */}
	<aside className={`profile-menu ${menuOpen ? "open" : ""}`} aria-hidden={!menuOpen}>
	  <div className="profile-menu-header">
	    <div className="profile-menu-title">
	      {menuView !== "main" && (
	        <button className="profile-menu-close" aria-label="Back to menu" onClick={() => setMenuView("main")}>
	          <ArrowLeft />
	        </button>
	      )}
	      <h2>{menuView === "questers" ? "Questers" : "Menu"}</h2>
	    </div>
	    <button className="profile-menu-close" aria-label="Close menu" onClick={closeMenu}>
	      <X />
	    </button>
	  </div>

	  {menuView === "questers" ? (
	    <FellowQuesters />
	  ) : (
	    <>
	      <nav className="profile-menu-items">
	        <button className="profile-menu-item" onClick={() => setMenuView("questers")}>
	          <Users />
	          Questers
	        </button>

	        <button className="profile-menu-item" onClick={openLeaderboard}>
	          <BarChart3 />
	          Leaderboard
	        </button>

	        <button className="profile-menu-item" onClick={openCreateQuest}>
	          <Plus />
	          Create Quest
	        </button>
	      </nav>

	      {/* pinned to the bottom */}
	      <button className="profile-menu-item profile-menu-logout" onClick={() => handleLogOut()}>
	        <LogOut />
	        Log Out
	      </button>
	    </>
	  )}
	</aside>

	  {/* back button user profile */}
      <button className="back-button" onClick={() => navigate("/")}>
        <ArrowLeft />
        Back
      </button>

      {/*user pfp, name, and individual stats */}
      <section className="profile-header">
        {isOwnProfile ? (
        <label className="profile-picture">
	  <input
	     type="file"
	     accept="image/*"
	     onChange={handleProfilePictureChange}
	     hidden
	  />

	  {profilePicture ? (
	    <img 
	       src={getProfilePictureUrl(profilePicture)}
	       alt="Profile"
	       className="profile-picture-image"
	    /> 
	  ) : (
	      "Add Photo"
	  )} 
	</label> 
        ) : (
	/* someone else's picture, not clickable */
	<div className="profile-picture profile-picture-readonly">
	  {profilePicture ? (
	    <img 
	       src={getProfilePictureUrl(profilePicture)}
	       alt=""
	       className="profile-picture-image"
	    /> 
	  ) : (
	      profile?.username?.[0]?.toUpperCase()
	  )} 
	</div>
        )}

        <div className="profile-info">
          <h1>{profile?.username || "Username"}</h1>

          <div className="profile-stats">
            <div>
              <p>Quests Pioneered:</p>
              <strong>{completedQuests.length}</strong>
            </div>

            <div>
              <p>Quests Created:</p>
              <strong>{quests.length}</strong>
            </div>

            <div>
              <p>Hours Questing:</p>
              <strong>
	        {( 
		   completedQuests.reduce(
		      (total, completed) => total + (completed.quest?.estTime || 0), 0 ) / 60 ).toFixed(1)}
	      </strong>
            </div>
          </div>
        </div>
      </section>
        
	<div className="profile-tabs">
	  <button className="profile-tab" onClick={() => setActiveTab("history")}> 
	    <BookOpen />
	    Quest History
	  </button> 

	  {isOwnProfile && (
	  <button className="profile-tab" onClick={() => {console.log("FAVORITES PROF CLICKED"); setActiveTab("favorites");}}>
	    <Heart />
	    Favorites
	  </button> 
	  )}

	  <button className="profile-tab" onClick={() => setActiveTab("created")}>
	    <Pencil />
	    Quest Created
	  </button> 

	  {isOwnProfile && (
	  <button className="profile-tab" onClick={() => setActiveTab("planned")}>
	    <Footprints />
	    Planned
	  </button>
	  )}
	</div>
     
     {/* quest grid */}
     <div className="quest-grid">
		{activeTab === "created" && quests.map((quest) => (
    	<QuestCard key={quest.id} quest={quest} editable={isOwnProfile} onEdit={setEditingQuest} onDelete={handleDeleteQuest} initiallyFavorited={favoriteQuests.some((favorite) => favorite.questID === quest.id)}/> ))}

	{activeTab === "favorites" && favoriteQuests.map((favorite) => (
	   <QuestCard key={favorite.questID} 
		      quest={favorite.quest}
		      initiallyFavorited={true}
		      showCreator={true}
		      onFavoriteChange={(questID, isFavorited) => {
			   if (!isFavorited) {
				  setFavoriteQuests((currentFavorites) => 
					currentFavorites.filter(
					   (favorite) => favorite.questID !== questID
					)
				  ); 
			   }
		      }}
		/>
	))}

       {activeTab === "history" && completedQuests.map((completed) => (
	   <QuestCard key={completed.id} 
	       quest={completed.quest}
	       initiallyFavorited={favoriteQuests.some(
		       (favorite) => favorite.questID === completed.quest.id
	       )}
	    />
       ))}
	
       {activeTab === "planned" && plannedQuests.map((planned) => (
	   <QuestCard key={planned.questID} quest={planned.quest}
	     />
       ))}
     </div>
       {/* Hall of Fame */}
       {isLeaderboardOpen && (
	<Leaderboard onClose={() => setIsLeaderboardOpen(false)} />
       )}

       {/* same Create Quest overlay as the map's sidebar */}
       {isCreateQuestOpen && (
	<div className="create-quest-backdrop" onClick={closeCreateQuest}>
	  <div
	    className="create-quest-modal"
	    onClick={(event) => event.stopPropagation()}
	  >
	    <CreateQuest
	      pickedLocation={pickedLocation}
	      initialDraft={questDraft}
	      onChooseLocation={chooseQuestLocation}
	      onClose={closeCreateQuest}
	    />
	  </div>
	</div>
       )}
       
       {editingQuest && (
	       <EditQuest
	         quest={editingQuest}
	         onSave={handleSaveQuest}
	         onClose={() => setEditingQuest(null)}
	       />
       )}
   
    </div>
  );
}

export default UserProfile;
