import { Router } from "express"; 
import { requireAuth } from "../middleware/requireAuth.js"; 
import { supabase } from "../supabase.js"; 

const router = Router(); 

router.post("/", requireAuth, async (req, res) => {
	const { questID, storagePath } = req.body ?? {}; 

	if (!questID || !storagePath) {
		return res.status(400).json({
			error: "questID and storagePath are required", 
		}); 
	}

	const { data, error } = await supabase 
	  .from("questPhotos")
	  .insert({
		  questID, 
		  userID: req.user.id, 
		  storagePath, 
	  })
	  .select()
	  .single(); 

	  if (error) {
		  console.error("Error saving quest photo:", error); 
		  return res.status(500).json({
			  error: "Could not save quest photo.", 
		  }); 
	  }

	  return res.status(201).json(data); 
});

router.delete("/:photoID", requireAuth, async (req, res) => {
	const { photoID } = req.params; 

	const { data: photo, error: findError } = await supabase
	  .from("questPhotos")
	  .select("id, userID, storagePath")
	  .eq("id", photoID)
	  .eq("userID", req.user.id)
	  .single(); 

	if (findError || !photo) {
		return res.status(404).json({
			error: "Photo not found or you do not have permission to delete.", 
		}); 
	}

	const { error: storageError } = await supabase.storage
	  .from("quest-images")
	  .remove([photo.storagePath]); 

	if (storageError) {
		console.error("Error deleting quest photo from storage:", storageError); 

		return res.status(500).json({
			error: "Could not delete quest photo.", 
		}); 
	}

	const { error: deleteError } = await supabase 
	  .from("questPhotos")
	  .delete()
	  .eq("id", photoID)
	  .eq("userID", req.user.id); 

	if (deleteError) {
		console.error("Error deleting quest photo record:", deleteError); 

		return res.status(500).json({
			error: "Could not delete quest photo.", 
		}); 
	}
	
	return res.status(204).send(); 
});

export default router; 
