import {Router} from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { supabase } from "../supabase.js";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { validateQuestData } from "../utils/questValidation.js";

const router = Router();

//API calls
//--------------------------
//get quests
router.get("/", async (req, res) => {
const { data, error } = await supabase
        .from("quests")
        .select(`*, location:locations(*), territory:territory(id, name), creator:users!quests_creatorID_fkey(id, username), photos:questPhotos(id, storagePath), primaryTag:tags!quests_primaryTagID_fkey(id, slug, label), questTags(tag:tags(id, slug, label))`);

    if (error) {
        console.error("Error getting quests:", error);
        return res.status(500).json({ error: "couldn't load quests" });
    }

  return res.json(data);
});

// get most recently created quests
router.get("/recent", async (req, res) => {
  const { data, error } = await supabase
    .from("quests")
    .select(`
      *,
      location:locations(*),
      territory:territory(id, name),
      photos:questPhotos(id, storagePath),
      primaryTag:tags!quests_primaryTagID_fkey(id, slug, label),
      questTags(tag:tags(id, slug, label)),
      creator:users!quests_creatorID_fkey(id, username)
    `)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    console.error("Error loading recent quests:", error);
    return res.status(500).json({
      error: "Could not load recent quests.",
    });
  }

  return res.json(data);
});

//create a new quest
router.post("/", requireAuth , async (req, res) => { 

  const questData = req.body ?? {}; 
	const validation = validateQuestData(questData); 

	if (!validation.valid) {
		return res.status(400).json({
			error: validation.error, 
		}); 
	}

	const { title, description, estTime, slaps, locationName, address, latitude, longitude, selectedTagIds , } = questData; 

    const {data : territories, error : territoryError} = await supabase
    .from("territory")
    .select("id, boundary");


    if (territoryError) {
        console.error("Error getting territories:", territoryError);
        return res.status(500).json({ error: "Could not create quest." });
    }
    
    let territoryID = null;
    const point = {
        type: "Point",
        coordinates: [longitude, latitude],
    };

    for (const territory of territories) {
      if(!territory.boundary) {
        continue; // Skip if boundary is null
      }

    if (booleanPointInPolygon(point, territory.boundary)) {
        territoryID = territory.id;
        break;
    }

  }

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
      slaps,
      creatorID: req.user.id,
      locationID: location.id,
      primaryTagID: tagIds[0],
      territoryID
    })
    .select("*, location:locations(*), territory:territory(id, name)")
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

  const { data: completedData, error: completeError } = await supabase
	.from("questComplete") 
	.insert({
		userID: req.user.id, 
		questID: quest.id,
	})
	.select(); 

  if (completeError) {
	  console.error("Error automatically completing created quest:", completeError); 
	  return res.status(500).json({
		  error: "Quest was created, but could not be added to completed quests.", 
	  }); 
  }

  return res.status(201).json(quest);

});

//get created quests by user
// GET /api/quests/mine: quests created by the logged in user
router.get("/mine", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("quests")
    .select(`*, location:locations(*), photos:questPhotos(id, storagePath), primaryTag:tags!quests_primaryTagID_fkey(id, slug, label), questTags(tag:tags(id, slug, label))`)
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
  const { title, description, estTime, locationName, address, latitude, longitude, selectedTagIds, slaps, } = req.body ?? {}; 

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

  const tagIds = Array.isArray(selectedTagIds)
	? [...new Set(selectedTagIds)]
	: [];

      if (tagIds.length === 0) {
	      return res.status(400).json({
		      error: "At least one tag is required.", 
	      }); 
      }

  const { data: validTags, error: tagValidationError } = await supabase
	.from("tags")
	.select("id")
	.in("id", tagIds); 

    if (tagValidationError) {
	    console.error("Error validating tags:", tagValidationError); 
	    return res.status(500).json({
		    error: "Could not validate tags.", 
	    }); 
    }

    if (validTags.length !== tagIds.length) {
	    return res.status(400).json({
		    error: "One or more selected tags are invalid.", 
	    }); 
    }

  //update the quest information
  const { error: questError } = await supabase
    .from("quests")
    .update({ title, description, estTime, slaps, primaryTagID: tagIds[0], })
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

  const { error: deleteTagsError } = await supabase
	.from("questTags")
	.delete()
	.eq("questID", questID); 

   if (deleteTagsError) {
	   console.error("Error removing old quest tags:", deleteError); 
	   return res.status(500).json({
		   error: "Quest updated, but old tags could not be removed.", 
	   }); 
   }

  const questTagRows = tagIds.map((tagID) => ({
	  questID, 
	  tagID, 
  })); 

  const { error: insertTagsError } = await supabase
	.from("questTags")
	.insert(questTagRows); 

   if (insertTagsError) {
	   console.error("Error saving new quest tags:", insertTagsError); 
	   return res.status(500).json({
		   error: "Quest updated, but new tags could not be saved.", 
	   }); 
   }

    // Return the newly updated quest
  const { data: updatedQuest, error: updatedQuestError } = await supabase
    .from("quests")
    .select(`*, location:locations(*), photos:questPhotos(id, storagePath), 
	    primaryTag:tags!quests_primaryTagID_fkey(id, slug, label), 
	    questTags(tag:tags(id, slug, label))`)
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

  // completely deleting a quest from the user profile (includes all other tabs) 
  const { error: completeDeleteError } = await supabase
	.from("questComplete")
	.delete()
	.eq("questID", questID); 

  if (completeDeleteError) {
	  console.error("Error deleting quest completions:", completeDeleteError); 
	  return res.status(500).json({
		  error: "Could not delete quest completions.", 
	  }); 
  }

  const { error: tagDeleteError } = await supabase
	.from("questTags")
	.delete()
	.eq("questID", questID); 

  if (tagDeleteError) {
	  console.error("Error deleting quest tags:", tagDeleteError); 
	  return res.status(500).json({
		  error: "Could not delete quest tags.", 
	  }); 
  }

  const { error: favoriteDeleteError } = await supabase
	.from("questFavorites")
	.delete()
	.eq("questID", questID); 

  if (favoriteDeleteError) {
	  console.error("Error deleting quest favorites:", favoriteDeleteError); 
	  return status(500).json({
		  error: "Could not delete quest favorites.", 
	  }); 
  }

  const { error: plannedDeleteError } = await supabase
	.from("questPlanned")
	.delete()
	.eq("questID", questID); 

  if (plannedDeleteError) {
	  console.error("Error deleting planned quest enteries:", plannedDeleteError); 
	  return res.status(500).json({
		  error: "Could not delete planned quest enteries.", 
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
	    details: deleteError.message, 
	    code: deleteError.code, 
    });
  }

  return res.json({
    message: "Quest deleted successfully.",
    questID,
  });
});

export default router;
