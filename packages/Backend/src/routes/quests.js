import {Router} from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { supabase } from "../supabase.js";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { validateQuestData } from "../utils/questValidation.js";
import { deleteQuestAndRelated } from "../utils/deleteQuest.js";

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

// get one quest with everything the quest popup shows
// GET /api/quests/:questID
// (has to come after /recent and /mine, or Express would treat "mine" as an id)
router.get("/:questID", async (req, res) => {
  const { questID } = req.params;

  const { data, error } = await supabase
    .from("quests")
    .select(`*, location:locations(*), territory:territory(id, name), creator:users!quests_creatorID_fkey(id, username), photos:questPhotos(id, storagePath), primaryTag:tags!quests_primaryTagID_fkey(id, slug, label), questTags(tag:tags(id, slug, label))`)
    .eq("id", questID)
    .maybeSingle();

  if (error) {
    console.error("Error getting quest:", error);
    return res.status(500).json({ error: "Could not load this quest." });
  }

  if (!data) {
    return res.status(404).json({ error: "Quest not found." });
  }

  return res.json(data);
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

  // remove the quest and everything that points at it (photos, completions, tags, favorites, planned)
  const { error: deleteError, step } = await deleteQuestAndRelated(questID);

  if (deleteError) {
    console.error(`Error deleting quest (${step}):`, deleteError);

    return res.status(500).json({
      error: `Could not delete quest (${step}).`,
      details: deleteError.message,
      code: deleteError.code,
    });
  }

  return res.json({
    message: "Quest deleted successfully.",
    questID,
  });
});

const REPORTS_TO_DELETE = 3;

router.post("/:questID/report", requireAuth, async (req, res) => {
  const { questID } = req.params;
  const reporterID = req.user.id;

  // make sure the quest exists
  const { data: quest, error: findError } = await supabase
    .from("quests")
    .select("id, creatorID")
    .eq("id", questID)
    .maybeSingle();

  if (findError) {
    console.error("Error finding quest to report:", findError);
    return res.status(500).json({ error: "Could not report quest." });
  }

  if (!quest) {
    return res.status(404).json({ error: "Quest not found." });
  }

  if (quest.creatorID === reporterID) {
    return res.status(400).json({ error: "You can't report your own quest." });
  }

  // save the report. The unique constraint blocks a second report from the same user.
  const { error: insertError } = await supabase
    .from("questReports")
    .insert({ questID, reporterID });

  if (insertError) {
    if (insertError.code === "23505") {
      return res.status(409).json({ error: "You already reported this quest." });
    }

    console.error("Error saving quest report:", insertError);
    return res.status(500).json({ error: "Could not report quest." });
  }

  // count how many people have reported this quest so far
  const { count: reportCount, error: countError } = await supabase
    .from("questReports")
    .select("id", { count: "exact", head: true })
    .eq("questID", questID);

  if (countError) {
    console.error("Error counting quest reports:", countError);
    return res.status(500).json({ error: "Report saved, but could not count reports." });
  }

  if (reportCount < REPORTS_TO_DELETE) {
    return res.status(201).json({ reportCount, deleted: false });
  }

  // enough reports: remove the quest and everything attached to it
  const { error: deleteError, step } = await deleteQuestAndRelated(questID);

  if (deleteError) {
    console.error(`Error deleting reported quest (${step}):`, deleteError);
    return res.status(500).json({ error: `Report saved, but could not delete quest (${step}).` });
  }

  return res.status(201).json({ reportCount, deleted: true });
});

export default router;