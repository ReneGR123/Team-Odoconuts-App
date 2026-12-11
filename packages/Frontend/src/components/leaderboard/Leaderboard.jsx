import "./Leaderboard.css";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Flag, Hourglass, PencilRuler, Star, Trophy } from "lucide-react";
import { getLeaderboards } from "../../services/leaderboardService";
import { getProfilePictureUrl } from "../../services/photoService";
import { useAuth } from "../../services/authContext";
import { CloseButton } from "../common/CloseButton";

// how many questers each column shows
const TOP_COUNT = 10;

// the three columns. color and tint come from the app's tag colors
const COLUMNS = [
    {
        key: "completed",
        title: "Most Quests Done",
        Icon: Flag,
        color: "#39A768", // Free tag green
        tint: "#EEF8F1",
        value: (entry) => entry.questsCompleted,
        unit: (value) => (value === 1 ? "quest" : "quests"),
    },
    {
        key: "hours",
        title: "Most Hours Questing",
        Icon: Hourglass,
        color: "#D6983F", // $$ tag amber
        tint: "#FDF6EA",
        value: (entry) => entry.hoursQuested,
        unit: (value) => (value === 1 ? "hour" : "hours"),
    },
    {
        key: "created",
        title: "Top Creators",
        Icon: PencilRuler,
        color: "#D26A91", // Artistic tag pink
        tint: "#FCF0F5",
        value: (entry) => entry.questsCreated,
        unit: (value) => (value === 1 ? "quest" : "quests"),
    },
];

// gold, silver, bronze for the top three
const MEDALS = ["gold", "silver", "bronze"];

// avatar colors for people without a profile picture (also tag colors)
const AVATAR_COLORS = [
    "#7C5CE0", "#E65A45", "#3F82C4", "#39A768", "#D6983F",
    "#C361A5", "#5E9C8A", "#D26A91", "#C47B44",
];

// turns a username into a number, so the same username always gets the same color
function avatarColor(username = "") {
    let total = 0;
    for (const letter of username.toLowerCase()) {
        total = (total * 31 + letter.charCodeAt(0)) >>> 0;
    }
    return AVATAR_COLORS[total % AVATAR_COLORS.length];
}

// "Hall of Fame" overlay with the three leaderboards side by side
export function Leaderboard({ onClose }) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [boards, setBoards] = useState(null);
    const [error, setError] = useState("");

    // load all three lists when the overlay opens
    useEffect(() => {
        let ignore = false;

        getLeaderboards()
            .then((data) => {
                if (!ignore) setBoards(data);
            })
            .catch((err) => {
                if (!ignore) setError(err.message);
            });

        return () => {
            ignore = true;
        };
    }, []);

    // Escape closes it
    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Escape") onClose();
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    // go to their profile (yours if it's you), passing the name + picture
    function openProfile(entry) {
        onClose();

        if (entry.userID === user?.id) {
            navigate("/profile");
            return;
        }

        navigate(`/profile/${entry.userID}`, {
            state: {
                quester: {
                    id: entry.userID,
                    username: entry.username,
                    profile_pic: entry.profile_pic,
                },
            },
        });
    }

    function renderRank(rank) {
        if (rank <= MEDALS.length) {
            return (
                <span className={`lb-medal ${MEDALS[rank - 1]}`} aria-label={`Rank ${rank}`}>
                    <Star />
                </span>
            );
        }

        return <span className="lb-rank">{rank}</span>;
    }

    function renderAvatar(entry) {
        const pictureUrl = getProfilePictureUrl(entry.profile_pic);

        if (pictureUrl) {
            return <img className="lb-avatar" src={pictureUrl} alt="" />;
        }

        return (
            <div
                className="lb-avatar lb-avatar-empty"
                style={{ backgroundColor: avatarColor(entry.username) }}
            >
                {entry.username?.[0]?.toUpperCase() ?? "?"}
            </div>
        );
    }

    function renderList(column) {
        if (error) {
            return <p className="lb-message">{error}</p>;
        }

        if (!boards) {
            return <p className="lb-message">Loading...</p>;
        }

        const entries = (boards[column.key] ?? []).slice(0, TOP_COUNT);

        if (entries.length === 0) {
            return <p className="lb-message">No one here yet. Go be the first!</p>;
        }

        return (
            <ol className="lb-list">
                {entries.map((entry, i) => {
                    const rank = i + 1;
                    const value = column.value(entry);
                    const isYou = entry.userID === user?.id;
                    const medal = rank <= MEDALS.length ? MEDALS[rank - 1] : "";

                    return (
                        // --i staggers the slide-in animation, one row after another
                        <li key={entry.userID} style={{ "--i": i }}>
                            <button
                                type="button"
                                className={`lb-row ${medal} ${isYou ? "is-you" : ""}`}
                                onClick={() => openProfile(entry)}
                            >
                                {renderRank(rank)}
                                {renderAvatar(entry)}
                                <span className="lb-name">
                                    {/* the username gets its own span so long names can end in "..." */}
                                    <span className="lb-name-text" title={entry.username}>
                                        {entry.username}
                                    </span>
                                    {isYou && <span className="lb-you">You</span>}
                                </span>

                                <span className="lb-score">
                                    <strong>{value}</strong>
                                    <small>{column.unit(value)}</small>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        );
    }

    return (
        <div className="lb-backdrop" onClick={onClose}>
            <div
                className="lb-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="lb-title"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="lb-header">
                    <div className="lb-heading">
                        <span className="lb-trophy">
                            <Trophy />
                        </span>
                        <div>
                            <h2 id="lb-title">Hall of Fame</h2>
                            <p>SLO's most legendary questers</p>
                        </div>
                    </div>

                    <CloseButton label="Close leaderboard" onClick={onClose} />
                </div>

                <div className="lb-columns">
                    {COLUMNS.map((column) => (
                        <section
                            key={column.key}
                            className="lb-column"
                            // each column's color, used by its icon, numbers and background
                            style={{ "--col": column.color, "--tint": column.tint }}
                        >
                            <h3>
                                <span className="lb-column-icon">
                                    <column.Icon />
                                </span>
                                {column.title}
                            </h3>
                            {renderList(column)}
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default Leaderboard;