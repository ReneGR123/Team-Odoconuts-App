import "./FriendsTab.css";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    searchUsers,
    getFriends,
    addFriend,
    removeFriend,
    acceptFriend,
} from "../../services/friendService";
import { getProfilePictureUrl } from "../../services/photoService";

const sortByUsername = (a, b) =>
    (a.username ?? "").localeCompare(b.username ?? "");

export function FriendsTab({ isOpen, onClose }) {
    const navigate = useNavigate();
    const [activeSection, setActiveSection] = useState("add");
    const [searchText, setSearchText] = useState("");
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    // accepted fellow questers
    const [friends, setFriends] = useState([]);
    // requests you sent that they haven't answered yet
    const [sent, setSent] = useState([]);
    // requests other questers sent to you
    const [received, setReceived] = useState([]);
    // id of the quester whose button is being processed
    const [busyID, setBusyID] = useState(null);
    const [actionError, setActionError] = useState("");
    // quester whose grey button was clicked open to show their choices
    const [openID, setOpenID] = useState(null);

    // load fellow questers and requests every time the panel opens
    useEffect(() => {
        if (!isOpen) {
            return;
        }

        let ignore = false;

        getFriends()
            .then((data) => {
                if (!ignore) {
                    // ?? [] keeps the panel from crashing if the
                    // backend sends back something unexpected
                    setFriends(data?.friends ?? []);
                    setSent(data?.sent ?? []);
                    setReceived(data?.received ?? []);
                }
            })
            .catch((err) => {
                console.error("Could not load fellow questers:", err.message);
            });

        return () => {
            ignore = true;
        };
    }, [isOpen]);

    // Add Questers: search the database a moment after the user stops typing
    useEffect(() => {
        const query = searchText.trim();

        if (activeSection !== "add" || !query) {
            return;
        }

        let ignore = false;

        const timer = setTimeout(async () => {
            try {
                const data = await searchUsers(query);
                if (!ignore) {
                    setResults(data);
                    setError("");
                }
            } catch (err) {
                if (!ignore) {
                    setResults([]);
                    setError(err.message);
                }
            } finally {
                if (!ignore) {
                    setIsLoading(false);
                }
            }
        }, 300);

        // if the user types again before 300ms, cancel the old search
        return () => {
            ignore = true;
            clearTimeout(timer);
        };
    }, [searchText, activeSection]);

    if (!isOpen) {
        return null;
    }

    // quick lookups for where each quester stands with you
    const friendIDs = new Set(friends.map((quester) => quester.id));
    const sentIDs = new Set(sent.map((quester) => quester.id));
    const receivedIDs = new Set(received.map((quester) => quester.id));

    // runs an add/cancel/remove and handles the busy + error state
    async function runAction(quester, action) {
        setBusyID(quester.id);
        setActionError("");

        try {
            await action();
            // action worked, so close the choices
            setOpenID(null);
        } catch (err) {
            setActionError(err.message);
        } finally {
            setBusyID(null);
        }
    }

    function handleAdd(quester) {
        return runAction(quester, async () => {
            await addFriend(quester.id);
            setSent((prev) => [...prev, quester].sort(sortByUsername));
        });
    }

    function handleCancel(quester) {
        return runAction(quester, async () => {
            await removeFriend(quester.id);
            setSent((prev) => prev.filter((q) => q.id !== quester.id));
        });
    }

    function handleAccept(quester) {
        return runAction(quester, async () => {
            await acceptFriend(quester.id);
            // move them from requests into fellow questers
            setReceived((prev) => prev.filter((q) => q.id !== quester.id));
            setFriends((prev) => [...prev, quester].sort(sortByUsername));
        });
    }

    function handleDecline(quester) {
        return runAction(quester, async () => {
            await removeFriend(quester.id);
            setReceived((prev) => prev.filter((q) => q.id !== quester.id));
        });
    }

    function handleRemove(quester) {
        return runAction(quester, async () => {
            await removeFriend(quester.id);
            setFriends((prev) => prev.filter((q) => q.id !== quester.id));
        });
    }

    function switchSection(section) {
        setActiveSection(section);
        setActionError("");
        setOpenID(null);
        // each tab starts with an empty search bar
        setSearchText("");
        setResults([]);
        setError("");
        setIsLoading(false);
    }

    function handleSearchChange(e) {
        const value = e.target.value;
        setSearchText(value);
        setOpenID(null);

        if (activeSection !== "add") {
            return;
        }

        if (value.trim()) {
            setIsLoading(true);
        } else {
            // search bar was cleared, so wipe the old results
            setResults([]);
            setError("");
            setIsLoading(false);
        }
    }

    // grey button that opens into choices + Cancel when clicked.
    // choices = [{ label, variant, onClick }]
    function renderChoices(quester, tagLabel, choices) {
        if (openID !== quester.id) {
            return (
                <button
                    type="button"
                    className="quester-tag quester-tag-button"
                    onClick={() => setOpenID(quester.id)}
                >
                    {tagLabel}
                </button>
            );
        }

        const isBusy = busyID === quester.id;

        return (
            <div className="quester-actions">
                {choices.map((choice) => (
                    <button
                        key={choice.label}
                        type="button"
                        className={`quester-action ${choice.variant ?? ""}`}
                        disabled={isBusy}
                        onClick={choice.onClick}
                    >
                        {choice.label}
                    </button>
                ))}
                <button
                    type="button"
                    className="quester-action cancel"
                    disabled={isBusy}
                    onClick={() => setOpenID(null)}
                >
                    Cancel
                </button>
            </div>
        );
    }

    // someone you're already fellow questers with
    function renderFriendAction(quester) {
        return renderChoices(quester, "Fellow quester", [
            { label: "Remove", variant: "remove", onClick: () => handleRemove(quester) },
        ]);
    }

    // someone you sent a request to
    function renderSentAction(quester) {
        return renderChoices(quester, "Requested", [
            { label: "Unsend", variant: "remove", onClick: () => handleCancel(quester) },
        ]);
    }

    // someone who sent you a request: Accept and Decline show right away
    function renderReceivedAction(quester) {
        const isBusy = busyID === quester.id;

        return (
            <div className="quester-actions">
                <button
                    type="button"
                    className="quester-action"
                    disabled={isBusy}
                    onClick={() => handleAccept(quester)}
                >
                    Accept
                </button>
                <button
                    type="button"
                    className="quester-action remove"
                    disabled={isBusy}
                    onClick={() => handleDecline(quester)}
                >
                    Decline
                </button>
            </div>
        );
    }

    // button for a search result, based on where they stand with you
    function renderSearchAction(quester) {
        if (friendIDs.has(quester.id)) {
            return renderFriendAction(quester);
        }

        if (sentIDs.has(quester.id)) {
            return renderSentAction(quester);
        }

        if (receivedIDs.has(quester.id)) {
            return renderReceivedAction(quester);
        }

        return (
            <button
                type="button"
                className="quester-action"
                disabled={busyID === quester.id}
                onClick={() => handleAdd(quester)}
            >
                {busyID === quester.id ? "Adding..." : "Add"}
            </button>
        );
    }
    // go to their page and close the panel
    function openProfile(quester) {
        onClose();
        navigate(`/profile/${quester.id}`);
    }

    function renderQuesterList(questers, renderAction) {
        return (
            <ul className="quester-results">
                {questers.map((quester) => {
                    const pictureUrl = getProfilePictureUrl(quester.profile_pic);
                    return (
                        <li key={quester.id} className="quester-result">
                            {/* picture + name open their page */}
                            <button
                                type="button"
                                className="quester-link"
                                onClick={() => openProfile(quester)}
                            >
                                {pictureUrl ? (
                                    <img
                                        className="quester-avatar"
                                        src={pictureUrl}
                                        alt=""
                                    />
                                ) : (
                                    <div className="quester-avatar quester-avatar-empty">
                                        {quester.username?.[0]?.toUpperCase() ?? "?"}
                                    </div>
                                )}
                                <span className="quester-name">{quester.username}</span>
                            </button>
                            {renderAction(quester)}
                        </li>
                    );
                })}
            </ul>
        );
    }

    // what the Add tab shows before you type anything
    function renderRequests() {
        if (received.length === 0 && sent.length === 0) {
            return <p className="friends-message">Search for Questers.</p>;
        }

        return (
            <>
                {received.length > 0 && (
                    <>
                        <h3 className="friends-subheading">Wants to add you</h3>
                        {renderQuesterList(received, renderReceivedAction)}
                    </>
                )}
                {sent.length > 0 && (
                    <>
                        <h3 className="friends-subheading">Pending requests</h3>
                        {renderQuesterList(sent, renderSentAction)}
                    </>
                )}
            </>
        );
    }

    function renderAddSection() {
        if (!searchText.trim()) {
            return renderRequests();
        }

        if (isLoading) {
            return <p className="friends-message">Searching...</p>;
        }

        if (error) {
            return <p className="friends-message">{error}</p>;
        }

        if (results.length === 0) {
            return <p className="friends-message">No questers found.</p>;
        }

        return renderQuesterList(results, renderSearchAction);
    }

    function renderFriendsSection() {
        if (friends.length === 0) {
            return (
                <p className="friends-message">
                    Your fellow Questers will appear here.
                </p>
            );
        }

        // friends are already loaded, so just filter them here
        const query = searchText.trim().toLowerCase();
        const matchingFriends = friends.filter((friend) =>
            friend.username?.toLowerCase().includes(query)
        );

        if (matchingFriends.length === 0) {
            return <p className="friends-message">No fellow questers match.</p>;
        }

        return renderQuesterList(matchingFriends, renderFriendAction);
    }

    return (
        <div className="friends-overlay" onClick={onClose}>
            <div className="overlay-Bg">
                <div
                    className="friends-container"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="friends-header">
                        <h2>Questers</h2>
                        <button type="button" onClick={onClose}>
                            Close
                        </button>
                    </div>
                    <div className="friend-nav">
                        <div>
                            <button
                                className={activeSection === "add" ? "active" : ""}
                                type="button"
                                onClick={() => switchSection("add")}
                            >
                                Add Questers
                            </button>
                        </div>

                        <div>
                            <button
                                className={activeSection === "friends" ? "active" : ""}
                                type="button"
                                onClick={() => switchSection("friends")}
                            >
                                Fellow Questers
                            </button>
                        </div>
                    </div>
                    <hr className="custom-line" />
                    <div className="friends-search-field">
                        <form onSubmit={(e) => e.preventDefault()}>
                            <label htmlFor="search" className="friend-search" />
                            <input
                                type="text"
                                id="search"
                                name="friend-search"
                                placeholder={
                                    activeSection === "add"
                                        ? "Discover other questers"
                                        : "Search your fellow questers"
                                }
                                autoComplete="off"
                                value={searchText}
                                onChange={handleSearchChange}
                            />
                        </form>
                    </div>
                    <div className="friends-section">
                        {actionError && (
                            <p className="friends-message friends-error">{actionError}</p>
                        )}
                        {activeSection === "add" && renderAddSection()}
                        {activeSection === "friends" && renderFriendsSection()}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default FriendsTab;
