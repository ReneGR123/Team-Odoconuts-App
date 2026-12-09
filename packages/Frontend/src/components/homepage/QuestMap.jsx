import Map, { Marker, Popup, Source, Layer} from "react-map-gl/maplibre";
import "./QuestMap.css"
import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { Heart, ImageOff, Flag } from "lucide-react";
import { completeQuest } from "../../services/questCompleteService";

// added questimports
import { useEffect, useRef, useState } from "react";
import { getQuests, reportQuest} from "../../services/questService";
import { getTerritories } from "../../services/territoryService";
import RegionOverlay from "./RegionOverlay";
import {TERRITORY_COLORS, DEFAULT_TERRITORY_COLOR} from "./territoryColors";
import { useNavigate } from "react-router-dom";

//favorite imports
import { favoriteQuest, unfavoriteQuest, getFavoriteQuests } from "../../services/favoriteService";

//photos imports  
import { getQuestPhotoUrl } from "../../services/photoService";
import { planQuest, unplanQuest, getPlannedQuests, } from "../../services/plannedService"; 
import { tagCatalog } from "../tags/tagCatalog";
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";

// configure the map worker for vite
setWorkerUrl(workerUrl);

function QuestMap({isPickingLocation, pickedLocation, onPickLocation, activeTagSlugs, searchQuery, onSearchResults, searchedQuest, searchedRegion, refreshKey, openQuestID, }) {

        // lets us move the map from code (flyTo)
        const mapRef = useRef(null);
        // the quest clicked on a profile, once it's been opened (so it only opens once)
        const openedQuestIDRef = useRef(null);
        const [quests, setQuests] = useState([]);
        const [selectedQuest, setSelectedQuest] = useState(null);
        const [territories,setTerritories] = useState([]);
        // id of the territory we're filtering to, null = show every quest
        const [regionFilter, setRegionFilter] = useState(null);
		const navigate = useNavigate();

        const features = territories.map((territory) => ({
                type: "Feature",
                properties: {
                        id: territory.id,
                        name: territory.name,
                        color: TERRITORY_COLORS[territory.id] ?? DEFAULT_TERRITORY_COLOR,
                },
                geometry: territory.boundary,
        }));

        const territoryGeoJSON = {
                type: "FeatureCollection",
                features: features,
        };

        // name of the filtered territory, for the overlay header
        const filteredRegionName = territories.find((territory) => String(territory.id) === String(regionFilter))?.name;

        function handleRegionClick(territory) {
                setRegionFilter(territory.id);
                setSelectedQuest(null); // close the popup, its quest might get hidden
        }

        // clicking a quest in the region list: open its popup and move the map to it
        function handleSelectQuestFromList(quest) {
                setSelectedQuest(quest);
                mapRef.current?.flyTo({
                        center: [quest.location.longitude, quest.location.latitude],
                        zoom: Math.max(mapRef.current.getZoom(), 16),
                        duration: 800,
                });
        }
	const [favoriteQuestIDs, setFavoriteQuestIDs] = useState([]); 
	const [plannedQuestIDs, setPlannedQuestIDs] = useState([]); 

	async function handleFavorite() {
	   if (!selectedQuest) return; 
	
	   const questID = selectedQuest.id; 
	   const isFavorited = favoriteQuestIDs.includes(questID); 
	   
	   try {
	      if (isFavorited) {
	         await unfavoriteQuest(questID); 

		 setFavoriteQuestIDs(favoriteQuestIDs.filter((id) => id !==  questID)); 
		 console.log("Quest unfavorited");
	      } else {
		 await favoriteQuest(questID);
		 setFavoriteQuestIDs([...favoriteQuestIDs, questID]); 
		 console.log("Quest favorited"); 
	      }
	   } catch (error) {
	       console.error("Could not update favorite:", error.message); 
	   }
	}

	async function handleCompleteQuest() {
	  if (!selectedQuest) return; 
	    
	  try {
	     const completedQuest = await completeQuest(selectedQuest.id); 

	     console.log("Quest completed!!", completedQuest); 
	  } catch (error) {
	     console.error("Could not complete quest:", error.message); 
	  }
	}

	const [reportedQuestIDs, setReportedQuestIDs] = useState([]);

	async function handleReportQuest() {
		if (!selectedQuest) return;

		const questID = selectedQuest.id;

	   try {
	      const result = await reportQuest(questID);
	      setReportedQuestIDs([...reportedQuestIDs, questID]);

	      if (result.deleted) {
	         // 3rd report: the backend deleted it, so take it off the map
	         setQuests(quests.filter((quest) => quest.id !== questID));
	         setSelectedQuest(null);
	         console.log("Quest reported and removed");
	      } else {
	         console.log(`Quest reported (${result.reportCount} so far)`);
	      }
	   } catch (error) {
	      // already reported (409) still counts as reported for the button
	      if (error.message.includes("already reported")) {
	         setReportedQuestIDs([...reportedQuestIDs, questID]);
	      }
	      console.error("Could not report quest:", error.message);
	   }
	}

	async function handlePlanQuest() {
	   if (!selectedQuest) return;
	  
	   const questID = selectedQuest.id;
           const isPlanned = plannedQuestIDs.includes(questID);

           try {
             if (isPlanned) {
                 await unplanQuest(questID);

                 setPlannedQuestIDs(
                    plannedQuestIDs.filter((id) => id !== questID),
                 );

                 console.log("Quest removed from planned");
              } else {
                 await planQuest(questID);

                 setPlannedQuestIDs([...plannedQuestIDs, questID]);

                 console.log("Quest planned!");
              }
             } catch (error) {
                 console.error("Could not update planned quest:", error.message);
           }
          }

        useEffect(() => {
                async function loadQuests() {
                        try {
                                const data = await getQuests();
                                setQuests(data);

                                // coming from a profile: open the quest that was clicked
                                if (openQuestID && openedQuestIDRef.current !== openQuestID) {
                                        const quest = data.find((q) => String(q.id) === String(openQuestID));

                                        if (quest) {
                                                openedQuestIDRef.current = openQuestID;
                                                setSelectedQuest(quest);
                                                mapRef.current?.flyTo({
                                                        center: [quest.location.longitude, quest.location.latitude],
                                                        zoom: 16,
                                                        duration: 1500,
                                                        // aim a bit below the middle so the popup above the pin isn't under the search bar
                                                        offset: [0, 180],
                                                });
                                        }
                                }
                        } catch (error) {
                                console.error("Could not load quests:", error.message);
                        }
                }

		async function loadFavorites() {
		    try {
		      const data = await getFavoriteQuests(); 
		      setFavoriteQuestIDs(data.map((favorite) => favorite.questID));
		    } catch (error) {
		      console.error("Could not load favorites:", error.message); 
		    }
		}

		async function loadPlannedQuests() {
		   try {
		      const data = await getPlannedQuests(); 
		      setPlannedQuestIDs(data.map((planned) => planned.questID)); 
		   } catch (error) {
		      console.error("Could not load planned quests:", error.message); 
		   }
		}	 

                loadQuests();
		loadFavorites();
		loadPlannedQuests(); 
        }, [refreshKey, openQuestID]);

        useEffect(() => {
                async function loadTerritories() {
                        try {
                                const data = await getTerritories();
                                setTerritories(data);
                        } catch (error) {
                                console.error("Could not load territories:", error.message);
                        }
                }

                loadTerritories();
        }, []);
        
		const selectedTagSlugs = activeTagSlugs ?? [];

        const visibleQuests = quests.filter((quest) => {
                const matchesSelectedTags =
					selectedTagSlugs.length === 0 ||
					selectedTagSlugs.every((selectedSlug) =>
						quest.questTags?.some(
						(questTag) => questTag.tag?.slug === selectedSlug
						)
					);

                const matchesSelectedRegion =
                        !regionFilter || String(quest.territoryID) === String(regionFilter);

                return matchesSelectedTags && matchesSelectedRegion;
        });

	useEffect(() => {
	  const search = (searchQuery || "").toLowerCase().trim(); 
	 
	  const filteredQuests = quests.filter((quest) => {
		  if (!search) {
			  return true; 
		  }
		  const matchesTag = quest.questTags?.some(
			(questTag) =>
				questTag.tag?.label?.toLowerCase().includes(search) ||
				questTag.tag?.slug?.toLowerCase().includes(search)
			);

			return (
			quest.title?.toLowerCase().includes(search) ||
			quest.description?.toLowerCase().includes(search) ||
			quest.location?.name?.toLowerCase().includes(search) ||
			quest.location?.address?.toLowerCase().includes(search) ||
			matchesTag
			);
	  });

	  const filteredRegions = territories.filter((territory) => {
		  if (!search) {
			  return false; 
		  }
		  return territory.name?.toLowerCase().includes(search); 
	  }); 
	  onSearchResults({
		  quests: filteredQuests, 
		  regions: filteredRegions, 
	  }); 
	}, [searchQuery, quests, territories, onSearchResults]); 

	//fly to quest
	useEffect(() => {
	  if (!searchedQuest || !mapRef.current) {
	     return; 
	  }
	  
	  setSelectedQuest(searchedQuest); 

	  mapRef.current.flyTo({
	     center: [
		searchedQuest.location.longitude, 
		searchedQuest.location.latitude,
	     ], 
	     zoom: 16, 
	     duration: 1500, 
	  });
	}, [searchedQuest]); 

	//fly to region
	useEffect(() => {
		if (!searchedRegion || !mapRef.current) {
			return; 
		}

		const region = searchedRegion.region;

		setRegionFilter(region.id);
		setSelectedQuest(null); 

		const coordinates = region.boundary?.coordinates; 

		if (!coordinates) {
			return; 
		}

		const points = coordinates.flat(1); 

		const longitudes = points.map((point) => point[0]); 
		const latitudes = points.map((point) => point[1]); 

		const bounds = [
			[Math.min(...longitudes), Math.min(...latitudes)], 
			[Math.max(...longitudes), Math.max(...latitudes)], 
		]; 

		mapRef.current.fitBounds(bounds, {
			padding: 100, 
			duration: 1500, 
		}); 
	}, [searchedRegion]); 

        return (
                <>
                <Map 
		  ref={mapRef} 
		  interactiveLayerIds={["territory-fill"]} 
		  initialViewState={{ longitude: -120.6596, latitude: 35.2828, zoom: 14 }}

		  maxBounds={[
			  [-120.72, 35.23],
			  [-120.61, 35.33],
		  ]}
                        style={{ width: "100vw", height: "100vh" }} 
                        mapStyle="https://tiles.openfreemap.org/styles/liberty" 
                        onClick={(event) => {
                                if (isPickingLocation) {
                                        onPickLocation({
                                                latitude: event.lngLat.lat,
                                                longitude: event.lngLat.lng,
                                        });
                                        return;
                                }

                                const clickedTerritory = event.features?.find(
                                        (feature) => feature.layer?.id === "territory-fill"
                                );

								if (selectedQuest) {
									setSelectedQuest(null);
									return;
								}

                                if (clickedTerritory) {
                                        setRegionFilter(clickedTerritory.properties.id);
                                        setSelectedQuest(null);
                                return;
                                }

                                setSelectedQuest(null);
                                }}
                >

                {visibleQuests.filter((quest) => quest.location).map((quest) => {
					const selectedVisualTag = (activeTagSlugs ?? [])
						.map((slug) => tagCatalog.find((tag) => tag.slug === slug))
						.find(
						(tag) =>
							tag &&
							quest.questTags?.some(
							(questTag) => questTag.tag?.slug === tag.slug
							)
						);

					const visualTag =
						selectedVisualTag ??
						tagCatalog.find((tag) => tag.slug === quest.primaryTag?.slug);

					const QuestIcon = visualTag?.Icon;

					return (
						<Marker
						key={quest.id}
						longitude={quest.location.longitude}
						latitude={quest.location.latitude}
						onClick={(event) => {
							event.originalEvent.stopPropagation();

							setSelectedQuest((currentQuest) =>
							currentQuest?.id === quest.id ? null : quest
							);
						}}
						>
						<button
							type="button"
							className="quest-marker"
							style={{ "--marker-color": visualTag?.color ?? "#555" }}
						>
							{QuestIcon ? <QuestIcon size={22} /> : "!"}
						</button>
						</Marker>
					);
				})}
                <Source id="territories" type="geojson" data={territoryGeoJSON}>
                        {/* each territory is shaded with its own color from territoryColors.js */}
                        <Layer id="territory-fill" type="fill" paint={{ "fill-color": ["get", "color"], "fill-opacity": 0.2 }} />
                        <Layer id="territory-outline" type="line" paint={{ "line-color": ["get", "color"], "line-width": 2, "line-dasharray": [2, 2] }} />
                </Source>

                {isPickingLocation && pickedLocation && (
                        <Marker
                                longitude={pickedLocation.longitude}
                                latitude={pickedLocation.latitude}
                        >
                                <div className="picked-location-marker">📍</div>
                        </Marker>
                )}

                {selectedQuest && (
                        <Popup 
			   longitude={selectedQuest.location.longitude} 
			   latitude={selectedQuest.location.latitude} 
			   closeButton={false} 
			   closeOnClick={false} 
			   onClose={() => setSelectedQuest(null)} 
			   className="map-quest-content-popup" >

			<div className="quest-popup-content">
			  
			  <div className="quest-popup-layout">
			    
		 	    <div className="quest-popup-photo-container">
			      
			        {selectedQuest.photos?.length > 0 ? (
                                     <img
                                       src={getQuestPhotoUrl(
                                               selectedQuest.photos[0].storagePath
                                       )}
                                       alt={selectedQuest.title}
                                       className="quest-photo"
                                     />
				 ) : (
				    <div className="quest-photo-placeholder">
					 <ImageOff size={48} />
					 <span>No Photo Available</span>
			  	    </div>
                                )}

			  <button 
			    type="button" 
			    className="favorite-button" 
			    aria-label="Favorite quest" 
			    onClick={handleFavorite}> 
			     <Heart
			       fill={favoriteQuestIDs.includes(selectedQuest.id)
				       ? "currentColor" : "none"} />
			  </button>
			   </div>
			<div className="quest-popup-details">
			   
			   <h2 className="quest-popup-title">
				{selectedQuest.title}

			   <p className="quest-popup-creator">
			      by: {" "}
				<button 
				  type="button"
				  className="quest-popup-creator-link"
				  onClick={() => navigate(`/profile/${selectedQuest.creator.id}`)}
			       >
				  {selectedQuest.creator?.username ?? "Unknown User"}
			       </button>
			   </p>

			   </h2>
			<div className="quest-popup-slaps">
            	{[1, 2, 3, 4, 5].map((value) => (
                     <img
                        key={value}
                        src={
                             value <= (selectedQuest.slaps ?? 0)
                            ? RatedSlap
                            : defaultSlap
                        }
                        alt=""
                    />
                ))}
            </div>
			
			<div className="quest-tags">
				{selectedQuest.questTags?.map((questTag) => {
					const visualTag = tagCatalog.find(
					(tag) => tag.slug === questTag.tag?.slug
					);

					const TagIcon = visualTag?.Icon;

					return (
					<span
						key={questTag.tag?.id}
						className="quest-tag"
						style={{
						borderColor: visualTag?.color,
						color: visualTag?.color,
						}}
					>
						{TagIcon && <TagIcon size={16} />}
						{questTag.tag?.label}
					</span>
					);
				})}
			</div>

                           <p className="quest-popup-description">
			        {selectedQuest.description}
			   </p>
                                
       
			    <p className="quest-popup-info">
			        ⏱ {(() => {
					const totalMinutes = selectedQuest.estTime ?? 0; 

					const days = Math.floor(totalMinutes / (24 * 60)); 
					const hours = Math.floor((totalMinutes % (24 * 60)) / 60); 
					const minutes = totalMinutes % 60; 

					return [ 
						days > 0 && `${days} ${days === 1 ? "day" : "days"}`, 
						hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`, 
						minutes > 0 && `${minutes} ${minutes === 1 ? "minute" : "minutes"}`, 
					]
					.filter(Boolean)
					.join(" "); 
				})()}
			    </p>

                            <p className="quest-popup-info">
			        {selectedQuest.location.address}
			    </p>

			<div className="quest-popup-actions">
			   <button 
			      type="button"
			      className="plan-quest-button" 
			      onClick={handlePlanQuest}
			   >
			     {plannedQuestIDs.includes(selectedQuest.id)
				 ? "Remove from Planned"
				 : "Plan Quest"}
		           </button> 
			    
			    <button 
			       type="button"
			       className="complete-quest-button"
			       onClick={handleCompleteQuest}
			    > 
			       Complete Quest 
			    </button> 
			</div>

			<button
			   type="button"
			   className="report-quest-button"
			   onClick={handleReportQuest}
			   disabled={reportedQuestIDs.includes(selectedQuest.id)}
			>
			   <Flag size={14} />
			   {reportedQuestIDs.includes(selectedQuest.id) ? "Reported" : "Report"}
			</button>

			{selectedQuest.territory ? (
			    <p className="quest-popup-region">
			      Region:{" "}
			      <span
				className="quest-region-link"
				onClick={() =>
				  handleRegionClick(selectedQuest.territory)
				}> 
			        {selectedQuest.territory.name}
			     </span>
			   </p>
			  ) : ( 
			   <p className="quest-popup-region"> 
			     Region: None
			   </p>
			  )}
			  </div>
			</div>
		       </div>
                      </Popup>
                )}
                </Map>

                <RegionOverlay
                        isOpen={regionFilter !== null && !isPickingLocation}
                        regionName={filteredRegionName}
                        quests={visibleQuests}
                        selectedQuestId={selectedQuest?.id}
                        onSelectQuest={handleSelectQuestFromList}
                        onClose={() => {
                                setRegionFilter(null); // closing the panel shows every quest again
                                setSelectedQuest(null);
                        }}
                />

                </>
        );
}

export default QuestMap;