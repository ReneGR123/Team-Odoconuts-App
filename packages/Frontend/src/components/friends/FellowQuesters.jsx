import "./FriendsTab.css";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getFriends, removeFriend } from "../../services/friendService";
import { getProfilePictureUrl } from "../../services/photoService";

// your fellow questers, shown inside the profile side menu
export function FellowQuesters() {
    const navigate = useNavigate();
    const [friends, setFriends] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [searchText, setSearchText] = useState("");
    // quester whose "Fellow quester" button was clicked open
    const [openID, setOpenID] = useState(null);
    // quester whose Remove is being processed
    const [busyID, setBusyID] = useState(null);
    const [actionError, setActionError] = useState("");

    // load your fellow questers when this view opens
    useEffect(() => {
        let ignore = false;

        getFriends()
            .then((data) => {
                if (!ignore) {
                    setFriends(data?.friends ?? []);
                }
            })
            .catch((err) => {
                if (!ignore) {
                    setLoadError(err.message);
                }
            })
            .finally(() => {
                if (!ignore) {
                    setIsLoading(false);
                }
            });

        return () => {
            ignore = true;
        };
    }, []);

    async function handleRemove(quester) {
        setBusyID(quester.id);
        setActionError("");

        try {
            await removeFriend(quester.id);
            setFriends((prev) => prev.filter((q) => q.id !== quester.id));
            setOpenID(null);
        } catch (err) {
            setActionError(err.message);
        } finally {
            setBusyID(null);
        }
    }

    // go to their page, passing the name + picture so it shows right away
    function openProfile(quester) {
        navigate(`/profile/${quester.id}`, { state: { quester } });
    }

    // "Fellow quester" button that opens into Remove + Cancel
    function renderAction(quester) {
        if (openID !== quester.id) {
            return (
                <button
                    type="button"
                    className="quester-tag quester-tag-button"
                    onClick={() => setOpenID(quester.id)}
                >
                    Fellow quester
                </button>
            );
        }

        const isBusy = busyID === quester.id;

        return (
            <div className="quester-actions">
                <button
                    type="button"
                    className="quester-action remove"
                    disabled={isBusy}
                    onClick={() => handleRemove(quester)}
                >
                    {isBusy ? "Removing..." : "Remove"}
                </button>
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

    // friends are already loaded, so the search just filters them
    const query = searchText.trim().toLowerCase();
    const matchingFriends = friends.filter((friend) =>
        friend.username?.toLowerCase().includes(query)
    );

    function renderList() {
        if (isLoading) {
            return <p className="friends-message">Loading...</p>;
        }

        if (loadError) {
            return <p className="friends-message friends-error">{loadError}</p>;
        }

        if (friends.length === 0) {
            return (
                <p className="friends-message">
                    Your fellow Questers will appear here.
                </p>
            );
        }

        if (matchingFriends.length === 0) {
            return <p className="friends-message">No fellow questers match.</p>;
        }

        return (
            <ul className="quester-results">
                {matchingFriends.map((quester) => {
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

    return (
        <div className="fellow-questers">
            <input
                type="text"
                className="fellow-questers-search"
                placeholder="Search your fellow questers"
                aria-label="Search your fellow questers"
                autoComplete="off"
                value={searchText}
                onChange={(e) => {
                    setSearchText(e.target.value);
                    setOpenID(null);
                }}
            />

            {actionError && (
                <p className="friends-message friends-error">{actionError}</p>
            )}

            <div className="fellow-questers-list">{renderList()}</div>
        </div>
    );
}

export default FellowQuesters;