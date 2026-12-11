import { Router } from "express";
import { supabase } from "../supabase.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

router.get("/me", requireAuth, async (req, res) => {
    const { data, error} = await supabase
	.from("users")
	.select("*")
	.eq("id", req.user.id)
	.single();

    if(error){
        console.error("Error getting users:", error);
        return res.status(500).json({error: "couldn't load user profile."});
    }

    return res.json(data);
    });
// search users by user, for friends tab
router.get("/search", requireAuth, async (req, res) => {
    const query = (req.query.q ?? "").trim();

    if (!query) {
        return res.json([]);
    }

    // escape % and _ so they are treated as normal characters in ilike
    const safeQuery = query.replace(/[\\%_]/g, (char) => `\\${char}`);

    const { data, error } = await supabase
        .from("users")
        .select("id, username, profile_pic")
        .ilike("username", `%${safeQuery}%`)
        .neq("id", req.user.id)
        .order("username", { ascending: true })
        .limit(20);

    if (error) {
        console.error("Error searching users:", error);
        return res.status(500).json({ error: "Could not search questers." });
    }

    return res.json(data);
});

// user ids are uuids, so anything else is a bad link
const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// another quester's public profile: name, picture, created + completed quests
// GET /api/users/:userID/profile
router.get("/:userID/profile", requireAuth, async (req, res) => {
    const { userID } = req.params;

    if (!UUID_PATTERN.test(userID)) {
        return res.status(400).json({ error: "Invalid quester." });
    }

    // all three queries run at the same time instead of one after another
    const [userResult, createdResult, completedResult] = await Promise.all([
        // only the public fields, never email or anything private
        supabase
            .from("users")
            .select("id, username, profile_pic")
            .eq("id", userID)
            .maybeSingle(),

        // same fields as /api/quests/mine, but for this user
        supabase
            .from("quests")
            .select(`*, location:locations(*), photos:questPhotos(id, storagePath), primaryTag:tags!quests_primaryTagID_fkey(id, slug, label), questTags(tag:tags(id, slug, label))`)
            .eq("creatorID", userID),

        // same fields as GET /api/quest-complete, but for this user
        supabase
            .from("questComplete")
            .select(`*, quest:quests (
                id,
                title,
                description,
                estTime,
		slaps,
                location:locations (
                    name,
                    address),
                photos:questPhotos (
                    id,
                    storagePath))`)
            .eq("userID", userID),
    ]);

    const error = userResult.error || createdResult.error || completedResult.error;

    if (error) {
        console.error("Error getting quester profile:", error);
        return res.status(500).json({ error: "Could not load this quester." });
    }

    if (!userResult.data) {
        return res.status(404).json({ error: "Quester not found." });
    }

    const user = userResult.data;
    const createdQuests = createdResult.data;
    const completedQuests = completedResult.data;

    return res.json({ user, createdQuests, completedQuests });
});

router.patch("/profile-picture", requireAuth, async (req, res) => {
    const { storagePath } = req.body ?? {}; 

    if (!storagePath) {
	return res.status(400).json({
	   error: "storagePath is required", 
	}); 
    }

    const { data, error } = await supabase
        .from("users")
	.update({
	   profile_pic: storagePath, 
	})
	.eq("id", req.user.id)
	.select()
	.single(); 
    
   if (error) {
	console.error("Error updating profile picture:", error); 
	return res.status(500).json({
	   error: "Could not update profile picture.", 
	}); 
   }

   return res.json(data); 
}); 

export default router;
