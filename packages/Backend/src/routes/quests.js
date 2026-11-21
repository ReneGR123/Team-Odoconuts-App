import {Router} from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { supabase } from "../supabase.js";

const router = Router();

//API calls
//--------------------------
//get quests
router.get("/", async (req, res) => {
const { data, error } = await supabase
        .from("quests")
        .select(`*, location:locations(*), photos:questPhotos(id, storagePath), primaryTag:tags!quests_primaryTagID_fkey(id, slug, label), quest_tags(tag:tags(id, slug, label))`);

    if (error) {
        console.error("Error getting quests:", error);
        return res.status(500).json({ error: "couldn't load quests" });
    }

  return res.json(data);
});

//filler for post ing a new quest, not final design as quest does not exist yet
router.post("/", requireAuth , async (req, res) => {
  const {title, description, estTime, locationName, address, latitude, longitude, selectedTagIds } = req.body ?? {};

  const tagIds = Array.isArray(selectedTagIds)
      ? [...new Set(selectedTagIds)]
      : [];

    if (tagIds.length === 0) {
      return res.status(400).json({
        error: "Please select at least one tag.",
      });
  }

  const { data: foundTags, error: tagCheckError } = await supabase
    .from("tags")
    .select("id")
    .in("id", tagIds);

  if (tagCheckError || foundTags.length !== tagIds.length) {
    return res.status(400).json({
      error: "One or more selected tags are invalid.",
    });
  }

  const { data: location, error: locationError } = await supabase
    .from("locations")
    .insert({ name: locationName, address, latitude, longitude })
    .select("id")
    .single();

    if (locationError) {
    console.error("Error creating location:", locationError);
    return res.status(500).json({ error: "Could not create quest." });
  }

  const { data: quest, error: questError } = await supabase
    .from("quests")
    .insert({
      title,
      description,
      estTime,
      creatorID: req.user.id,
      locationID: location.id,
      primaryTagID: tagIds[0],
    })
    .select("*, location:locations(*)")
    .single();

  if (questError) {
    // Undo step 1 so we don't leave a location with no quest
    await supabase.from("locations").delete().eq("id", location.id);
    console.error("Error creating quest:", questError);
    return res.status(500).json({ error: "Could not create quest." });
  }

  const { error: questTagsError } = await supabase
    .from("questTags")
    .insert(
      tagIds.map((tagID) => ({
        questID: quest.id,
        tagID,
      }))
    );

  if (questTagsError) {
    // Undo the incomplete quest creation.
    await supabase.from("quests").delete().eq("id", quest.id);
    await supabase.from("locations").delete().eq("id", location.id);

    console.error("Error saving quest tags:", questTagsError);
    return res.status(500).json({
      error: "Could not save quest tags.",
    });
  }

  return res.status(201).json(quest);

});

//get created quests by user
// GET /api/quests/mine: quests created by the logged in user
router.get("/mine", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("quests")
    .select(`*, location:locations(*), photos:questPhotos(id, storagePath), primaryTag:tags!quests_primaryTagID_fkey(id, slug, label), quest_tags(tag:tags(id, slug, label))`);
    .eq("creatorID", req.user.id);

  if (error) {
    console.error("Error getting created quests:", error);
    return res.status(500).json({ error: "Could not load your quests." });
  }

  res.json(data);
});

//edit a quest that belongs to an authenticated user 
router.patch("/:questID", requireAuth, async (req, res) => {
  const { questID } = req.params; 
  const { title, description, estTime, locationName, address, latitude, longitude, } = req.body ?? {}; 

  const { data: existingQuest, error: findError } = await supabase
     .from("quests")
     .select("id, creatorID, locationID")
     .eq("id", questID) 
     .eq("creatorID", req.user.id)
     .single(); 

  //get the quest and make sure it belongs to that authenticated user
  if (findError || !existingQuest) {
     return res.status(404).json({
	error: "Quest not found or you do not have permission to edit it.", 
     }); 
  }

  //update the quest information
  const { error: questError } = await supabase
    .from("quests")
    .update({ title, description, estTime, })
    .eq("id", questID)
    .eq("creatorID", req.user.id); 

  if (questError) {
    console.error("Error updating quest:", questError); 
    return res.status(500).json({
       error: "Could not update quest.", 
    }); 
  }

  //update the quest location
  const { error: locationError } = await supabase
    .from("locations")
    .update({
	 name: locationName, 
	 address, 
	 latitude, 
	 longitude, })
    .eq("id", existingQuest.locationID);

  if (locationError) {
    console.error("Error updating location:", locationError); 
    return res.status(500).json({
        error: "Quest updated, but location could not.", 
    }); 
  }

    // Return the newly updated quest
  const { data: updatedQuest, error: updatedQuestError } = await supabase
    .from("quests")
    .select(`*, location:locations(*), photos:questPhotos(id, storagePath)`)
    .eq("id", questID)
    .single();

  if (updatedQuestError) {
    console.error("Error getting updated quest:", updatedQuestError);
    return res.status(500).json({
      error: "Quest updated, but could not reload it.",
    });
  }

  return res.json(updatedQuest);
});

// delete a quest that belongs to the authenticated user
router.delete("/:questID", requireAuth, async (req, res) => {
  const { questID } = req.params;

  // Find the quest and make sure its made by authenticated user 
  const { data: existingQuest, error: findError } = await supabase
    .from("quests")
    .select("id, creatorID, locationID")
    .eq("id", questID)
    .eq("creatorID", req.user.id)
    .single();

  if (findError || !existingQuest) {
    return res.status(404).json({
      error: "Quest not found or you do not have permission to delete it.",
    });
  }

  const { error: photoDeleteError } = await supabase
     .from("questPhotos")
     .delete()
     .eq("questID", questID); 

  if (photoDeleteError) {
     console.error("Error deleting quest photos:", photoDeleteError); 
     return res.status(500).json({
	error: "Could not delete quest photos.", 
     }); 
  }

  // Delete the quest
  const { error: deleteError } = await supabase
    .from("quests")
    .delete()
    .eq("id", questID)
    .eq("creatorID", req.user.id);

  if (deleteError) {
    console.error("Error deleting quest:", deleteError);
    return res.status(500).json({
      error: "Could not delete quest.",
    });
  }

  return res.json({
    message: "Quest deleted successfully.",
    questID,
  });
});

export default router;
