import { useEffect, useRef, useState } from "react";
import { createQuest } from "../../services/questService";
import "./CreateQuest.css"
import { uploadQuestPhoto, saveQuestPhoto } from "../../services/photoService";
import { getTags } from "../../services/tagService";
import { tagCatalog } from "../tags/tagCatalog";
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";

const WHEEL_ITEM_HEIGHT = 44; // keep in sync with --wheel-item in the CSS

function WheelPicker({ label, max, value, onChange }) {
    const listRef = useRef(null);
    const scrollTimer = useRef(null);
    const options = Array.from({ length: max + 1 }, (_, i) => i);

    // Scroll the wheel to the current value (on load and after clicks/arrow keys)
    useEffect(() => {
        const list = listRef.current;
        if (list && Math.round(list.scrollTop / WHEEL_ITEM_HEIGHT) !== value) {
            list.scrollTop = value * WHEEL_ITEM_HEIGHT;
        }
    }, [value]);

    useEffect(() => () => clearTimeout(scrollTimer.current), []);

    // When scrolling stops, read which number landed in the middle
    function handleScroll() {
        clearTimeout(scrollTimer.current);
        scrollTimer.current = setTimeout(() => {
            const index = Math.round(
                listRef.current.scrollTop / WHEEL_ITEM_HEIGHT
            );
            if (index !== value) onChange(index);
        }, 80);
    }

    function handleKeyDown(event) {
        if (event.key === "ArrowDown") {
            event.preventDefault();
            onChange(Math.min(max, value + 1));
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            onChange(Math.max(0, value - 1));
        }
    }

    return (
        <div className="duration-field">
            <span className="wheel-label">{label}</span>
            <div className="wheel">
                <div className="wheel-highlight" />
                <div
                    ref={listRef}
                    className="wheel-list"
                    role="listbox"
                    aria-label={label}
                    tabIndex={0}
                    onScroll={handleScroll}
                    onKeyDown={handleKeyDown}
                >
                    {options.map((n) => (
                        <div
                            key={n}
                            role="option"
                            aria-selected={n === value}
                            className={`wheel-item ${
                                n === value ? "wheel-item--selected" : ""
                            }`}
                            onClick={() => onChange(n)}
                        >
                            {n}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
 
function CreateQuest({ pickedLocation, onClose }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [locationName, setLocationName] = useState("");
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
    const [slaps, setSlaps] = useState(null);
    const [duration, setDuration] = useState({
        days: 0,
        hours: 0,
        minutes: 0,
    });
    const slapOptions = [1, 2, 3, 4, 5];
    const [hoveredSlaps, setHoveredSlaps] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);

    useEffect(() => {
	    return () => {
		    if (photoPreview) {
			    URL.revokeObjectURL(photoPreview); 
		    }
	    }; 
    }, [photoPreview]); 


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
        const totalHours =
            duration.days * 24 +
            duration.hours +
            duration.minutes / 60;

        try {
            const newQuest = await createQuest({
                title,
                description,
                estTime: totalHours,
                slaps: slaps,
                latitude: pickedLocation.latitude,
                longitude: pickedLocation.longitude,
                selectedTagIds,            
            });

	    
	    //adding multiple photos to one quest
	    if (photos.length > 0) {
		for (const photo of photos) {
		  const storagePath = await uploadQuestPhoto(
		    newQuest.id, photo
		); 

	    await saveQuestPhoto(
	        newQuest.id, 
		storagePath
	    ); 

	    }
	  }
        } catch (error) {
            console.error(error.message);
        }
        onClose();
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

return (
    <div className="quest-overlay">
        <div className="overlay-Bg" onClick={onClose}>
            <div className="quest-container" onClick={(e) => e.stopPropagation()}>
                <div className="quest-header">
                    <h2>Creating Quest in Region...</h2>
                    <button type="button" onClick={onClose}>
                        Close
                    </button>
                </div>

                <form className="quest-form" onSubmit={handleSubmit}>
                    <div className="quest-layout">
                        <div className="quest-photo">
                            <input
                                id="quest-photos"
                                className="photo-input"
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(event) => {
                                    const selectedPhotos = Array.from(event.target.files); 
				    
				    setPhotos(selectedPhotos); 

				    if (selectedPhotos.length > 0) {
					    setPhotoPreview(URL.createObjectURL(selectedPhotos[0])); 
				    } else {
					    setPhotoPreview(null); 
				    } 
				}}
                            />

                            {photoPreview && (
                                <img
                                    className="quest-photo-preview"
                                    src={photoPreview}
                                    alt="Quest photo preview"
                                />
                            )}

                            <label
                                htmlFor="quest-photos"
                                className={`photo-picker ${
                                    photoPreview ? "photo-picker--change" : ""
                                }`}
                            >
                                {photoPreview ? "Change photos" : "Select from device"}
                            </label>
                            <p className="photo-prompt">Add photos here</p>
                        </div>

                        <div className="quest-fields">
                            <input
                                id="title"
                                name="title"
                                aria-label="Quest title"
                                value={title}
                                onChange={(event) =>
                                    setTitle(event.target.value)
                                }
                                placeholder="Name your quest..."
                            />

                            <fieldset className="slaps">
                                <legend>How many slaps?</legend>
                                <div
                                    className="slap-rating"
                                    onMouseLeave={() => setHoveredSlaps(null)}
                                >
                                    {slapOptions.map((value) => {
                                        const previewRating =
                                            hoveredSlaps ?? slaps;

                                        return (
                                            <label
                                                key={value}
                                                className="slap-option"
                                                onMouseEnter={() =>
                                                    setHoveredSlaps(value)
                                                }
                                            >
                                                <input
                                                    type="radio"
                                                    name="slaps"
                                                    value={value}
                                                    checked={slaps === value}
                                                    onChange={() =>
                                                        setSlaps(value)
                                                    }
                                                    aria-label={`${value} ${
                                                        value === 1
                                                            ? "slap"
                                                            : "slaps"
                                                    }`}
                                                    required
                                                />
                                                <img
                                                    src={
                                                        previewRating !== null &&
                                                        value <= previewRating
                                                            ? RatedSlap
                                                            : defaultSlap
                                                    }
                                                    alt=""
                                                />
                                            </label>
                                        );
                                    })}
                                </div>
                            </fieldset>

                            {/*<div className="cost">
                                <p>Rate the expenses.</p>
                            </div>*/}

                            <fieldset className="duration-picker">
                                <legend>How long was your venture?</legend>
                                    <WheelPicker
                                        label="Days"
                                        max={30}
                                        value={duration.days}
                                        onChange={(v) => setDuration((c) => ({ ...c, days: v }))}
                                    />
                                    <WheelPicker
                                        label="Hours"
                                        max={23}
                                        value={duration.hours}
                                        onChange={(v) => setDuration((c) => ({ ...c, hours: v }))}
                                    />
                                    <WheelPicker
                                        label="Minutes"
                                        max={59}
                                        value={duration.minutes}
                                        onChange={(v) => setDuration((c) => ({ ...c, minutes: v }))}
                                    />
                            </fieldset>  

                            <div>
                                <label htmlFor="locationName">
                                    Where exactly? 
                                </label>
                                <textarea
                                    id="locationName"
                                    name="locationName"
                                    value={locationName}
                                    onChange={(event) =>
                                        setLocationName(event.target.value)
                                    }
                                    placeholder="A specific store, floor, or spot"
                                />
                            </div>

                            <div>
                                <label htmlFor="description">Describe your Quest.</label>
                                    <textarea
                                        id="description"
                                        name="description"
                                        value={description}
                                        onChange={(event) =>
                                            setDescription(event.target.value)
                                        }
                                        placeholder="Tell people what you did, what to look for, and any tips..."
                                    />
                            </div>

                            <div className="create-quest">
                                <button type="submit">Create Quest</button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    </div>
)};
export default CreateQuest;
