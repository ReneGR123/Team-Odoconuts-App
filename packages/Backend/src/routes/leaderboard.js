import { Router } from "express"; 
import { requireAuth } from "../middleware/requireAuth.js"; 
import { supabase } from "../supabase.js"; 

const router = Router(); 

// ties go in alphabetical order by username (ignoring upper/lower case)
function byUsername(a, b) {
	return a.username.localeCompare(b.username, undefined, { sensitivity: "base" });
}

//get all the quests authenticated user had completed
router.get("/quests-completed", requireAuth, async (req, res) => {
	const { data, error } = await supabase
	  .from("questComplete")
	  .select("userID"); 

	//throw any errors if connection cannot happen 
	if (error) {
		console.error("Error loading leaderboard:", error); 
		return res.status(500).json({
			error: "Could not load leaderboard.", 
		}); 
	}

	// get username
	const { data: users, error: usersError } = await supabase
	   .from("users")
	   .select("id, username, profile_pic"); 

	if (usersError) {
		console.error("Error loading leaderboard users:", usersError); 
		return res.status(500).json({
			error: "Could not load leaderboard users.", 
		}); 
	}

	//count how many quests the user has done in TOTAL
	const completedCounts = {}; 

	for (const completion of data) {
		const userID = completion.userID; 

		if (completedCounts[userID]) {
			completedCounts[userID]++; 
		} else {
			completedCounts[userID] = 1; 
		}
	}

	//sort the users from highest to lowest
	const leaderboard = Object.entries(completedCounts)
	  .map(([userID, questsCompleted]) => {
		  const user = users.find((user) => user.id === userID); 

		  return {
			  userID, 
			  username: user?.username ?? "Unknown User", 
			  profile_pic: user?.profile_pic ?? null, 
			  questsCompleted,
		  }; 
	  })
	.sort((a, b) => b.questsCompleted - a.questsCompleted || byUsername(a, b));

	return res.json(leaderboard);
}); 

router.get("/quests-created", requireAuth, async (req, res) => {
	const { data: quests, error: questsError } = await supabase
	.from("quests")
	.select("creatorID");

	if (questsError) {
		console.error("Error loading created quests:", questsError);
		return res.status(500).json({
			error: "Could not load created quests.",
		});
	}

	const { data: users, error: usersError } = await supabase
	.from("users")
	.select("id, username, profile_pic");

	if (usersError) {
		console.error("Error loading leaderboard users:", usersError);
		return res.status(500).json({
			error: "Could not load leaderboard users.",
		});
	} 

	const createdCounts = {};

	for (const quest of quests) {
		const userID = quest.creatorID;

		if (createdCounts[userID]) {
			createdCounts[userID]++;
		} else {
			createdCounts[userID] = 1;
		}
	}

	const leaderboard = Object.entries(createdCounts)
	.map(([userID, questsCreated]) => {
		const user = users.find((user) => user.id === userID);

		return {
			userID, 
			username: user?.username ?? "Unknown User",
			profile_pic: user?.profile_pic ?? null,
			questsCreated,
		};
	})

	.sort((a, b) => b.questsCreated - a.questsCreated || byUsername(a, b));

	return res.json(leaderboard);
});

//get all the hours done by the authenticated user
router.get("/hours-completed", requireAuth, async (req, res) => {
	const { data, error } = await supabase
	  .from("questComplete")
	  .select("userID, quest:quests	(estTime)");

	if (error) {
		console.error("Error loading leaderboard:", error); 
		return res.status(500).json({
			error: "Could not load leaderboard.", 
		}); 
	  }

	const {data: users, error: usersError } = await supabase
	  .from("users")
	  .select("id, username, profile_pic");

	  if (usersError) {
		console.error("Error loading leaderboard users:", usersError); 
		return res.status(500).json({
			error: "Could not load leaderboard users.", 
		}); 
	  }

	  const minutesByUser = {};

	  for (const completion of data) {
		const userID = completion.userID; 
		const estTime = completion.quest?.estTime ?? 0;

		if (minutesByUser[userID]) {
			minutesByUser[userID] += estTime; 
		} else {
			minutesByUser[userID] = estTime; 
		}
	}

	//sort the users from highest to lowest in terms of time
	const leaderboard = Object.entries(minutesByUser)
	  .map(([userID, totalMinutes]) => {
		const user = users.find((user) => user.id === userID);

		return {
			userID, 
			username: user?.username ?? "Unknown User", 
			profile_pic: user?.profile_pic ?? null, 
			hoursQuested: Math.round((totalMinutes / 60)* 10) /10, // convert minutes to hours
		}; 
	  })
	.sort((a, b) => b.hoursQuested - a.hoursQuested || byUsername(a, b));
	
	return res.json(leaderboard); 
	});

export default router;
