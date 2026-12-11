import "../homepage/QuestMap.css";
import "./QuestDetails.css";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flag, Heart, ImageOff, MapPin } from "lucide-react";
import { getQuest, reportQuest } from "../../services/questService";
import { getQuestPhotoUrl } from "../../services/photoService";
import { favoriteQuest, unfavoriteQuest, getFavoriteQuests } from "../../services/favoriteService";
import { planQuest, unplanQuest, getPlannedQuests } from "../../services/plannedService";
import { completeQuest } from "../../services/questCompleteService";
import { tagCatalog } from "../tags/tagCatalog";
import { CloseButton } from "../common/CloseButton";
import defaultSlap from "../../assets/Hand-Default.svg";
import RatedSlap from "../../assets/Hand-Rated.svg";

// turns minutes into "1 hour 30 minutes"
function formatTime(totalMinutes = 0) {
    const days = Math.floor(totalMinutes / (24 * 60));
    const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
    const minutes = totalMinutes % 60;

    return [
        days > 0 && `${days} ${days === 1 ? "day" : "days"}`,
        hours > 0 && `${hours} ${hours === 1 ? "hour" : "hours"}`,
        minutes > 0 && `${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
    ]
        .filter(Boolean)
        .join(" ") || "0 minutes";
}

// The whole quest in an overlay: same look and buttons as the map's quest popup.
// onChange is called after favoriting, planning or completing, so the page behind can refresh.
export function QuestDetails({ questID, onClose, onChange }) {
    const navigate = useNavigate();
    const [quest, setQuest] = useState(null);
    const [error, setError] = useState("");
    const [isFavorited, setIsFavorited] = useState(false);
    const [isPlanned, setIsPlanned] = useState(false);
    const [isCompleted, setIsCompleted] = useState(false);
    const [isReported, setIsReported] = useState(false);
    const [message, setMessage] = useState("");

    // load the quest, plus whether you've favorited or planned it
    useEffect(() => {
        let ignore = false;

        getQuest(questID)
            .then((data) => {
                if (!ignore) setQuest(data);
            })
            .catch((err) => {
                if (!ignore) setError(err.message);
            });

        getFavoriteQuests()
            .then((data) => {
                if (!ignore) setIsFavorited(data.some((f) => f.questID === questID));
            })
            .catch(() => {});

        getPlannedQuests()
            .then((data) => {
                if (!ignore) setIsPlanned(data.some((p) => p.questID === questID));
            })
            .catch(() => {});

        return () => {
            ignore = true;
        };
    }, [questID]);

    // Escape closes it
    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Escape") onClose();
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    async function handleFavorite() {
        try {
            if (isFavorited) {
                await unfavoriteQuest(questID);
            } else {
                await favoriteQuest(questID);
            }
            setIsFavorited(!isFavorited);
            onChange?.();
        } catch (err) {
            setMessage(err.message);
        }
    }

    async function handlePlan() {
        try {
            if (isPlanned) {
                await unplanQuest(questID);
            } else {
                await planQuest(questID);
            }
            setIsPlanned(!isPlanned);
            onChange?.();
        } catch (err) {
            setMessage(err.message);
        }
    }

    async function handleComplete() {
        try {
            await completeQuest(questID);
            setIsCompleted(true);
            setMessage("Quest completed! Nice work.");
            onChange?.();
        } catch (err) {
            setMessage(err.message);
        }
    }

    async function handleReport() {
        try {
            const result = await reportQuest(questID);
            setIsReported(true);
            setMessage(result.deleted ? "Quest reported and removed." : "Thanks, quest reported.");
            if (result.deleted) onChange?.();
        } catch (err) {
            // already reported still counts as reported for the button
            if (err.message.includes("already reported")) setIsReported(true);
            setMessage(err.message);
        }
    }

    function openCreatorProfile() {
        onClose();
        navigate(`/profile/${quest.creator.id}`, { state: { quester: quest.creator } });
    }

    // the same quest on the map, with its popup open
    function showOnMap() {
        onClose();
        navigate("/", { state: { openQuestID: questID } });
    }

    function renderBody() {
        if (error) {
            return <p className="quest-details-message">{error}</p>;
        }

        if (!quest) {
            return <p className="quest-details-message">Loading quest...</p>;
        }

        return (
            <div className="quest-popup-content">
                <div className="quest-popup-layout">
                    <div className="quest-popup-photo-container">
                        {quest.photos?.length > 0 ? (
                            <img
                                src={getQuestPhotoUrl(quest.photos[0].storagePath)}
                                alt={quest.title}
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
                            aria-label={isFavorited ? "Unfavorite quest" : "Favorite quest"}
                            onClick={handleFavorite}
                        >
                            <Heart fill={isFavorited ? "currentColor" : "none"} />
                        </button>
                    </div>

                    <div className="quest-popup-details">
                        <h2 className="quest-popup-title">{quest.title}</h2>

                        <p className="quest-popup-creator">
                            by:{" "}
                            {quest.creator ? (
                                <button
                                    type="button"
                                    className="quest-popup-creator-link"
                                    onClick={openCreatorProfile}
                                >
                                    {quest.creator.username}
                                </button>
                            ) : (
                                "Unknown User"
                            )}
                        </p>

                        <div className="quest-popup-slaps">
                            {[1, 2, 3, 4, 5].map((value) => (
                                <img
                                    key={value}
                                    src={value <= (quest.slaps ?? 0) ? RatedSlap : defaultSlap}
                                    alt=""
                                />
                            ))}
                        </div>

                        <div className="quest-tags">
                            {quest.questTags?.map((questTag) => {
                                const visualTag = tagCatalog.find(
                                    (tag) => tag.slug === questTag.tag?.slug
                                );
                                const TagIcon = visualTag?.Icon;

                                return (
                                    <span
                                        key={questTag.tag?.id}
                                        className="quest-tag"
                                        style={{ borderColor: visualTag?.color, color: visualTag?.color }}
                                    >
                                        {TagIcon && <TagIcon size={16} />}
                                        {questTag.tag?.label}
                                    </span>
                                );
                            })}
                        </div>

                        <p className="quest-popup-description">{quest.description}</p>

                        <p className="quest-popup-info">⏱ {formatTime(quest.estTime ?? 0)}</p>

                        <p className="quest-popup-info">{quest.location?.address}</p>

                        <div className="quest-popup-actions">
                            <button type="button" className="plan-quest-button" onClick={handlePlan}>
                                {isPlanned ? "Remove from Planned" : "Plan Quest"}
                            </button>

                            <button
                                type="button"
                                className="complete-quest-button"
                                onClick={handleComplete}
                                disabled={isCompleted}
                            >
                                {isCompleted ? "Completed!" : "Complete Quest"}
                            </button>
                        </div>

                        <div className="quest-details-links">
                            <button
                                type="button"
                                className="report-quest-button"
                                onClick={handleReport}
                                disabled={isReported}
                            >
                                <Flag size={14} />
                                {isReported ? "Reported" : "Report"}
                            </button>

                            <button type="button" className="quest-details-map-link" onClick={showOnMap}>
                                <MapPin size={14} />
                                Show on map
                            </button>
                        </div>

                        {message && <p className="quest-details-note">{message}</p>}

                        <p className="quest-popup-region">
                            Region: {quest.territory?.name ?? "None"}
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="quest-details-backdrop" onClick={onClose}>
            {/* map-quest-content-popup gives it the exact look of the map's quest popup */}
            <div
                className="quest-details-box map-quest-content-popup"
                role="dialog"
                aria-modal="true"
                aria-label={quest?.title ?? "Quest"}
                onClick={(event) => event.stopPropagation()}
            >
                <CloseButton className="quest-details-close" label="Close quest" onClick={onClose} />
                {renderBody()}
            </div>
        </div>
    );
}

export default QuestDetails;