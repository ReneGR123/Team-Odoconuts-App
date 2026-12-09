import { useEffect, useRef, useState } from "react";
import "./CreateQuest.css";
import { getQuestPhotoUrl, uploadQuestPhoto, saveQuestPhoto, deleteQuestPhoto, } from "../../services/photoService"; 
import { getTags } from "../../services/tagService"; 
import { tagCatalog } from "../tags/tagCatalog"; 
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";

const WHEEL_ITEM_HEIGHT = 44;

function WheelPicker({ label, max, value, onChange }) {
    const listRef = useRef(null);
    const scrollTimer = useRef(null);
    const options = Array.from({ length: max + 1 }, (_, i) => i); 

    useEffect(() => {
        const list = listRef.current;

        if (
            list &&
            Math.round(list.scrollTop / WHEEL_ITEM_HEIGHT) !== value
        ) {
            list.scrollTop = value * WHEEL_ITEM_HEIGHT;
        }
    }, [value]);

    useEffect(() => () => clearTimeout(scrollTimer.current), []);

    function handleScroll() {
        clearTimeout(scrollTimer.current);

        scrollTimer.current = setTimeout(() => {
            const index = Math.round(
                listRef.current.scrollTop / WHEEL_ITEM_HEIGHT
            );

            if (index !== value) {
                onChange(index);
            }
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
                    {options.map((number) => (
                        <div
                            key={number}
                            role="option"
                            aria-selected={number === value}
                            className={`wheel-item ${
                                number === value
                                    ? "wheel-item--selected"
                                    : ""
                            }`}
                            onClick={() => onChange(number)}
                        >
                            {number}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function EditQuest({ quest, onSave, onClose }) {
    const totalMinutes = quest.estTime || 0;

    const [title, setTitle] = useState(quest.title || "");
    const [description, setDescription] = useState(
        quest.description || ""
    );

    const [locationName, setLocationName] = useState(
        quest.location?.name || ""
    );

    const [duration, setDuration] = useState({
        days: Math.floor(totalMinutes / 1440),
        hours: Math.floor((totalMinutes % 1440) / 60),
        minutes: totalMinutes % 60,
    });

    const [tags, setTags] = useState([]); 
    const [selectedTagIds, setSelectedTagIds] = useState(
	    quest.questTags
	      ?.map((questTag) => questTag.tag?.id)
	      .filter(Boolean) ?? []
    ); 

    const existingPhoto = quest.photos?.[0] ?? null; 

    const [newPhoto, setNewPhoto] = useState(null); 

    const [photoPreview, setPhotoPreview] = useState(
	    existingPhoto
	      ? getQuestPhotoUrl(existingPhoto.storagePath)
	      : null
    ); 
    const [slaps, setSlaps] = useState(quest.slaps ?? null); 
    const [hoveredSlaps, setHoveredSlaps] = useState(null); 

    const slapOptions = [1, 2, 3, 4, 5]; 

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

		    // only one either $, $$, or $$$
		    if (tag.category === "price") {
			    return [
				    ...currentIds.filter(
					    (id) => findTag(id)?.category !== "price"
				    ), 
				    tag.id, 
			    ]; 
		    }

		    if (tag.slug === "open-24-7") {
			    return [
				    ...currentIds.filter(
					    (id) => findTag(id)?.category !== "time"
				    ), 
				    tag.id, 
			    ]; 
		    }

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

        const newTotalMinutes =
            duration.days * 24 * 60 +
            duration.hours * 60 +
            duration.minutes;

	try {
          await onSave({
            ...quest,
            title,
            description,
	    slaps,
            estTime: newTotalMinutes,
	    selectedTagIds,
            location: {
                ...quest.location,
                name: locationName,
            },
        });

	if (newPhoto) {
		const storagePath = await uploadQuestPhoto(
			quest.id, 
			newPhoto
		); 

		await saveQuestPhoto(
			quest.id, 
			storagePath
		); 

		if (existingPhoto) {
			await deleteQuestPhoto(existingPhoto.id); 
		}
	}
		onClose(); 
	} catch (error) {
		console.error("Could not save quest changes:", error); 
	}
    }

    return (
        <div className="quest-overlay">
	    <div className="overlay-Bg edit-quest-bg">
	      <div className="quest-container edit-quest-container">
	       
	       <div className="quest-header">
	         <h2>Edit Quest</h2>

	         <button
	    	    type="button"
	    	    className="close-button"
	    	    onClick={onClose}
	    	 >
	    		Close
	         </button>
	    	</div>
	    	
	    	<form className="quest-form" onSubmit={handleSubmit}>
	    	    <div className="quest-layout">

                        {/* Left side */}
                        <div className="quest-photo">
                            <input
	    		      id="edit-quest-photo"
	    		      className="photo-input"
	    		      type="file"
	    		      accept="image/*"
	    		      onChange={(event) => {
				      const file = event.target.files?.[0]; 

				      if (!file) {
					      return; 
				      }
				      setNewPhoto(file); 

				      setPhotoPreview((currentPreview) => {
					      if (
						      currentPreview &&
						      currentPreview.startsWith("blob:")
					      ) {
						      URL.revokeObjectURL(currentPreview); 
					      }

					      return URL.createObjectURL(file); 
				      }); 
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
	    		     htmlFor="edit-quest-photo"
	    		     className={`photo-picker ${
				     photoPreview ? "photo-picker--change" : ""
			     }`}
	                   >
	    		     {photoPreview ? "Change photo" : "Select from device"}
	     		   </label>
	    		   
	    		  <p className="photo-prompt">
	    			Add photo here
	    		  </p>
                        </div>

                        {/* Right side */}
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
	    		    {/* rating */}
	    		    <fieldset className="slaps">
	    		      <legend>How many slaps?</legend>
	    		
	    		      <div
	    			className="slap-rating"
	    			onMouseLeave={() => setHoveredSlaps(null)}
	    		      >
	    			{slapOptions.map((value) => {
					const previewRating = hoveredSlaps ?? slaps;

					return (
						<label
						  key={value}
						  className="slap-option"
						  onMouseEnter={() => setHoveredSlaps(value)}
						>
						  <input
						    type="radio"
						    name="edit-slaps"
						    value={value}
						    checked={slaps === value}
						    onChange={() => setSlaps(value)}
						    aria-label={`${value} ${value === 1 ? "slap" : "slaps"}`}
						  />

						  <img
						    src={
							    previewRating !== null && value <= previewRating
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

                            <fieldset className="duration-picker">
                                <legend>
                                    How long was your venture?
                                </legend>

                                <WheelPicker
                                    label="Days"
                                    max={30}
                                    value={duration.days}
                                    onChange={(value) =>
                                        setDuration((current) => ({
                                            ...current,
                                            days: value,
                                        }))
                                    }
                                />

                                <WheelPicker
                                    label="Hours"
                                    max={23}
                                    value={duration.hours}
                                    onChange={(value) =>
                                        setDuration((current) => ({
                                            ...current,
                                            hours: value,
                                        }))
                                    }
                                />

                                <WheelPicker
                                    label="Minutes"
                                    max={59}
                                    value={duration.minutes}
                                    onChange={(value) =>
                                        setDuration((current) => ({
                                            ...current,
                                            minutes: value,
                                        }))
                                    }
                                />
                            </fieldset>

	    		    {/* displaying and picking tags */}
	    		    <fieldset className="tag-picker"> 
	     		      <legend>Tags</legend>
	    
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
						  className={`tag-option ${
							  isSelected ? "selected" : ""
						  }`}
						  onClick={() => toggleTag(tag)}
						  style={{
							  "--tag-color": visualTag?.color, 
						  }}
						>
						  {TagIcon && <TagIcon size={20} />}
						   {tag.label}
						</button>
					);
				})}
	                     </div>
	                   </fieldset>

                            <div>
                                <label htmlFor="editLocationName">
                                    Where exactly?
                                </label>

                                <textarea
                                    id="editLocationName"
                                    value={locationName}
                                    onChange={(event) =>
                                        setLocationName(
                                            event.target.value
                                        )
                                    }
                                    placeholder="A specific store, floor, or spot"
                                />
                            </div>

                            <div>
                                <label htmlFor="editDescription">
                                    Describe your Quest.
                                </label>

                                <textarea
                                    id="editDescription"
                                    value={description}
                                    onChange={(event) =>
                                        setDescription(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Tell people what you did, what to look for, and any tips..."
                                />
                            </div>

                            <div className="create-quest">
                                <button type="submit">
                                    Save Changes
                                </button>
                            </div>

                        </div>
                    </div>
                </form>
            </div>
        </div>
     </div>
    );
}

export default EditQuest;
