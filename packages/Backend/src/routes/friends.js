import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { supabase } from "../supabase.js";

const router = Router();

// user ids are uuids. checking the format keeps anything weird
// out of the .or() filters below.
const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// filter that matches the row between me and them, whoever sent it
function pairFilter(myID, theirID) {
    return `and(userID.eq.${myID},friendID.eq.${theirID}),and(userID.eq.${theirID},friendID.eq.${myID})`;
}

// get fellow questers plus pending requests in both directions
// GET /api/friends
// returns { friends: [...], sent: [...], received: [...] }
router.get("/", requireAuth, async (req, res) => {
    const myID = req.user.id;

    const { data: rows, error } = await supabase
        .from("friends")
        .select("userID, friendID, status")
        .or(`userID.eq.${myID},friendID.eq.${myID}`);

    if (error) {
        console.error("Error getting friends:", error);
        return res.status(500).json({ error: "Could not load fellow questers." });
    }

    if (rows.length === 0) {
        return res.json({ friends: [], sent: [], received: [] });
    }

    // the other person in each row
    const otherIDs = rows.map((row) =>
        row.userID === myID ? row.friendID : row.userID
    );

    const { data: users, error: usersError } = await supabase
        .from("users")
        .select("id, username, profile_pic")
        .in("id", otherIDs)
        .order("username", { ascending: true });

    if (usersError) {
        console.error("Error getting friend profiles:", usersError);
        return res.status(500).json({ error: "Could not load fellow questers." });
    }

    const friends = [];
    const sent = [];
    const received = [];

    // users is already sorted by username, so each list stays sorted
    for (const user of users) {
        const row = rows.find(
            (r) => r.userID === user.id || r.friendID === user.id
        );

        if (row.status === "accepted") {
            friends.push(user);
        } else if (row.userID === myID) {
            sent.push(user); // I added them, waiting on them
        } else {
            received.push(user); // they added me, waiting on me
        }
    }

    return res.json({ friends, sent, received });
});

// send a friend request
// POST /api/friends/:friendID
router.post("/:friendID", requireAuth, async (req, res) => {
    const myID = req.user.id;
    const { friendID } = req.params;

    if (!UUID_PATTERN.test(friendID)) {
        return res.status(400).json({ error: "Invalid quester." });
    }

    if (friendID === myID) {
        return res.status(400).json({ error: "You can't add yourself." });
    }

    // is there already a row between us, in either direction?
    const { data: existing, error: existingError } = await supabase
        .from("friends")
        .select("userID, status")
        .or(pairFilter(myID, friendID))
        .maybeSingle();

    if (existingError) {
        console.error("Error checking friend request:", existingError);
        return res.status(500).json({ error: "Could not add quester." });
    }

    if (existing) {
        if (existing.status === "accepted") {
            return res.status(409).json({ error: "Already a fellow quester." });
        }
        if (existing.userID === myID) {
            return res.status(409).json({ error: "Request already sent." });
        }
        return res.status(409).json({ error: "They already sent you a request." });
    }

    const { data, error } = await supabase
        .from("friends")
        .insert({
            userID: myID,
            friendID: friendID,
            status: "pending",
        })
        .select()
        .single();

    if (error) {
        // 23505 = a row for this pair showed up at the same moment
        if (error.code === "23505") {
            return res.status(409).json({ error: "Request already exists." });
        }

        console.error("Error adding friend:", error);
        return res.status(500).json({ error: "Could not add quester." });
    }

    return res.status(201).json(data);
});
// PATCH /api/friends/:friendID/accept
router.patch("/:friendID/accept", requireAuth, async (req, res) => {
    const myID = req.user.id;
    const { friendID } = req.params;

    if (!UUID_PATTERN.test(friendID)) {
        return res.status(400).json({ error: "Invalid quester." });
    }

    // only the person who RECEIVED the request can accept it,
    // so they must be userID (sender) and I must be friendID
    const { data, error } = await supabase
        .from("friends")
        .update({ status: "accepted" })
        .eq("userID", friendID)
        .eq("friendID", myID)
        .eq("status", "pending")
        .select()
        .maybeSingle();

    if (error) {
        console.error("Error accepting friend request:", error);
        return res.status(500).json({ error: "Could not accept request." });
    }

    if (!data) {
        return res.status(404).json({ error: "No pending request from this quester." });
    }

    return res.json(data);
});

// cancel a request you sent, or remove a fellow quester
// DELETE /api/friends/:friendID
router.delete("/:friendID", requireAuth, async (req, res) => {
    const myID = req.user.id;
    const { friendID } = req.params;

    if (!UUID_PATTERN.test(friendID)) {
        return res.status(400).json({ error: "Invalid quester." });
    }

    const { error } = await supabase
        .from("friends")
        .delete()
        .or(pairFilter(myID, friendID));

    if (error) {
        console.error("Error removing friend:", error);
        return res.status(500).json({ error: "Could not remove quester." });
    }

    return res.status(200).json({ message: "Quester removed." });
});

export default router;