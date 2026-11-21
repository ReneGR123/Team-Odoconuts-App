import { useEffect, useState } from "react";
import { createQuest } from "../../services/questService";
import { uploadQuestPhoto, saveQuestPhoto } from "../../services/photoService";
import { getTags } from "../../services/tagService";
import { tagCatalog } from "../tags/tagCatalog";

function CreateQuest({ pickedLocation, onChooseLocation }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [estTime, setEstTime] = useState("");
    const [locationName, setLocationName] = useState("");
    const [address, setAddress] = useState("");
    const [photos, setPhotos] = useState([]);
    const [tags, setTags] = useState([]);
    const [selectedTagIds, setSelectedTagIds] = useState([]);

    useEffect(() => {
    async function loadTags() {
        const data = await getTags();
        setTags(data);
    }

    loadTags();
    }, []);

    function toggleTag(tag) {
        setSelectedTagIds((currentIds) => {
            const isSelected = currentIds.includes(tag.id);

            if (isSelected) {
                return currentIds.filter((id) => id !== tag.id);
            }

            const findTag = (id) =>
                tags.find((item) => item.id === id);

            // Only one: Free / $ / $$ / $$$
            if (tag.category === "price") {
                return [
                    ...currentIds.filter(
                    (id) => findTag(id)?.category !== "price"
                    ),
                    tag.id,
                ];
            }

            // 24/7 replaces Daytime and Nighttime.
            if (tag.slug === "open-24-7") {
                return [
                    ...currentIds.filter(
                    (id) => findTag(id)?.category !== "time"
                    ),
                    tag.id,
                ];
            }

            // Daytime/Nighttime remove 24/7 but can both be chosen.
            if (tag.category === "time") {
                return [
                    ...currentIds.filter(
                    (id) => findTag(id)?.slug !== "open-24-7"
                    ),
                    tag.id,
                ];
            }

            return [...currentIds, tag.id];
        });
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!pickedLocation) {
            console.error("Please click a location on the map.");
            return;
        }

        if (selectedTagIds.length === 0) {
            console.error("Please select at least one tag.");
            return;
        }

        try {
            const newQuest = await createQuest({
                title,
                description,
                estTime: Number(estTime),
                locationName,
                address,
                latitude: pickedLocation.latitude,
                longitude: pickedLocation.longitude,
                selectedTagIds,            
            });

	      console.log("Quest created!!", newQuest)
	    
	    //adding multiple photos to one quest
	    if (photos.length > 0) {
		for (const photo of photos) {
		  const storagePath = await uploadQuestPhoto(
		    newQuest.id, photo
		); 

	    console.log("Photo uploaded!!", storagePath); 

	    const savedPhoto = await saveQuestPhoto(
	        newQuest.id, 
		storagePath
	    ); 

	    console.log("Photo saved to database!!", savedPhoto); 
	    }
	  }
        } catch (error) {
            console.error(error.message);
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <button type="button" onClick={onChooseLocation}>
                {pickedLocation
                    ? "Change location on map"
                    : "Choose location on map"}
            </button>

            {pickedLocation && (
                <p>
                    Selected: {pickedLocation.latitude.toFixed(5)},{" "}
                    {pickedLocation.longitude.toFixed(5)}
                </p>
            )}

            <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Quest title"
            />

            <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Quest description"
            />

            <input
                type="number"
                value={estTime}
                onChange={(event) => setEstTime(event.target.value)}
                placeholder="Estimated time in minutes"
            />

            <input
                value={locationName}
                onChange={(event) => setLocationName(event.target.value)}
                placeholder="Location name"
            />

            <input
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Address"
            />

            <div className="tag-picker">
                <p>Tags</p>

                <div className="tag-options">
                    {tags.map((tag) => {
                        const visualTag = tagCatalog.find(
                            (item) => item.slug === tag.slug
                        );

                        const TagIcon = visualTag?.Icon;
                        const isSelected = selectedTagIds.includes(tag.id);

                        return (
                            <button
                                key={tag.id}
                                type="button"
                                className={`tag-option ${isSelected ? "selected" : ""}`}
                                onClick={() => toggleTag(tag)}
                                style={{ "--tag-color": visualTag?.color }}
                            >
                                {TagIcon && <TagIcon size={20} />}
                                {tag.label}
                            </button>
                        );
                    })}
                </div>
            </div>

	    <input 
	    	type="file"
	        accent="image/*"
	        multiple
	        onChange={(event) => setPhotos(Array.from(event.target.files))}
	    />

            <button type="submit">Create Quest</button>
        </form>
    );
}

export default CreateQuest;
