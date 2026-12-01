Testing tools: 
Unit test: Vitest 
System test: supertest 
UI Tests: React Testing Library with Vitest

Test Driven Development: 
Requirement: Reporting a quest should have the backend send the right query with the right information (questID, set isReported) to supabase

Initial Failing test: Using vitest, I created the test to see what it should be sending, which is a questId, along with the right query to supabase. Test failed when ran

import { describe, it , vi, expect} from "vitest";
import { reportQuest } from "../src/utils/reportValidation";

describe("reportQuestData", () => {
    //testing if a quest can be reported
    it("checks that the backend sends the correct info to supabase ", async () =>{
    //Christmas carolers quests
    const questId = "5c614932-be75-4b02-97e0-996e482c88fa"

    const eq = vi.fn().mockResolvedValue({ error: null })
    const update = vi.fn().mockReturnValue({ eq })
    const from = vi.fn().mockReturnValue({ update })
    const fakeDb = { from }

    await reportQuest(fakeDb, questId)
    
    expect(from).toHaveBeenCalledWith("quests");
    expect(update).toHaveBeenCalledWith({isReported : true});
    expect(eq).toHaveBeenCalledWith("id", questId )
    })
})

Passing Implementation:
export async function reportQuest(db, questId) {
  await db.from("quests").update({isReported : true }).eq("id", questId)
}

refactor:
const QUEST_TABLE = "quests"
const REPORTED_COLUMN = "isReported" 


export async function reportQuest(db, questId) {
  await db.from(QUEST_TABLE).update({[REPORTED_COLUMN] : true }).eq("id", questId)
}
##Backend UI test

Downloading instructions: npm i from the backend directory 
npm test

Unit testing: tested quest validation data and making sure all areas of the creation prompts are filled in and valid. None of the prompts should be blank. I also tested making sure a quest is always linked to a territory and if it isn't then null should be returned. 

System testing: tested the backend-frontend connection to supabase through retrieving quests from the frontend to the backend. Also tested that an unauthenticated user cannot make a quest, and that they cannot favorite a quest unless they are logged in. 

## Frontend UI tests

Download instructions: From frontend folder install dependencies and run with test command

npm i
npm test

Search Results test: 

User Story: As a user, I want to search quests by title or key topic so I can quickly and easily find quests that match what I’m searching for. 

Description: This test simulates a user typing a location/establishment into the main search bar and checks that the appropriate quests pop up when the search query is submitted and does not display any unrelated quests/information. This test does not connect to SupaBase but it creates mock data in order to simply test that the search queries are performing properly. 

Create Quest test: 

User Story: As a user, I want to be prompted to select a slap rating before submitting, so that my quest has a rating for other users to see.

Description: This test simulates a user inputting a quest title and description but not putting a slap rating then clicking create quest. This test verifies that the rating is invalid and that the quest form remains open.

## Known testing limitations or further test your team would add

Friends tab functionality 
Search 
Pending requests
All buttons work 
Side menu toggle on profile page is functioning




