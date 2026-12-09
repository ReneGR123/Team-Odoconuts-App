
import { useEffect, useRef, useState } from "react";
import { createQuest } from "../../services/questService";
import "./CreateQuest.css"
import { uploadQuestPhoto, saveQuestPhoto } from "../../services/photoService";
import { getTags } from "../../services/tagService";
import { tagCatalog } from "../tags/tagCatalog";
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";
import { CloseButton } from "../common/CloseButton";
import { MapPin } from "lucide-react";
import { getTerritories } from "../../services/territoryService";
import { findRegion } from "../../utils/findRegion";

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
 
function CreateQuest({
	pickedLocation, 
	onChooseLocation, 
	onClose, 
	onQuestCreated, 
	initialDraft = null, 
}) {
	const [title, setTitle] = useState(initialDraft?.title ?? ""); 
	const [description, setDescription] = useState(initialDraft?.description ?? ""); 
	const [locationName, setLocationName] = useState(initialDraft?.locationName ?? ""); 
	const [photos, setPhotos] = useState(initialDraft?.photos ?? []);
    const [tags, setTags] = useState([]);
    const [selectedTagIds, setSelectedTagIds] = useState(initialDraft?.selectedTagIds ?? []);
    // all the regions, so we can say which one the chosen spot is in (null until loaded)
    const [territories, setTerritories] = useState(null);

    useEffect(() => {
        getTerritories()
            .then((data) => setTerritories(data))
            .catch(() => setTerritories([]));
    }, []);

    // the region the chosen spot is inside, or null if it's not in one
    const region = findRegion(pickedLocation, territories);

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
    const [slaps, setSlaps] = useState(initialDraft?.slaps ?? null);
    const [duration, setDuration] = useState(
        initialDraft?.duration ?? {
            days: 0,
            hours: 0,
            minutes: 0,
        }
    );
    const slapOptions = [1, 2, 3, 4, 5];
    const [hoveredSlaps, setHoveredSlaps] = useState(null);
    // rebuild the photo preview from the saved photos, if there are any
    const [photoPreview, setPhotoPreview] = useState(() =>
        initialDraft?.photos?.length > 0
            ? URL.createObjectURL(initialDraft.photos[0])
            : null
    );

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
        const totalMinutes =
            duration.days * 24 * 60 +
            duration.hours * 60 +
            duration.minutes;

        try {
            const newQuest = await createQuest({
                title,
                description,
                estTime: totalMinutes,
                slaps,
                locationName,
                latitude: pickedLocation.latitude,
                longitude: pickedLocation.longitude,
                selectedTagIds,            
            });
	    onQuestCreated?.();
	    onClose();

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
    }

    const orderedTags = [...tags].sort(
        (a, b) =>
            tagCatalog.findIndex((item) => item.slug === a.slug) -
            tagCatalog.findIndex((item) => item.slug === b.slug)
    );


    return (
        <div className="quest-container">
                <div className="quest-header">
                    <h2>Creating Quest</h2>
                    <CloseButton label="Close" onClick={onClose} />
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

                            {/* where the quest is: which region it's in, and a button to pick or change the spot */}
                            <div className="quest-location">
                                {pickedLocation && (
                                    <p className="quest-location-region">
                                        Creating quest in{" "}
                                        <strong>
                                            {territories === null
                                                ? "..."
                                                : region?.name ?? "SLO"}
                                        </strong>
                                    </p>
                                )}

                                {/* hands over everything filled in so far, so the
                                    profile page can bring it back after the map */}
                                <button
                                    type="button"
                                    className="quest-location-button"
                                    onClick={() =>
                                        onChooseLocation({
                                            title,
                                            description,
                                            locationName,
                                            photos,
                                            selectedTagIds,
                                            slaps,
                                            duration,
                                        })
                                    }
                                >
                                    <MapPin size={18} />
                                    {pickedLocation ? "Change location" : "Choose location"}
                                </button>
                            </div>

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

                            <fieldset className="tag-picker">
                                <legend>Tags</legend>

                                <div className="tag-options">
                                    {orderedTags.map((tag) => {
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
                                <button type="submit" className="create-quest-button">
                                    Create Quest
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
    );
}

export default CreateQuest;