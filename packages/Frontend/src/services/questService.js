import { apiRequest } from "./api";

export async function getQuests() {
    return apiRequest("/quests");
}

// one quest with all its details (photos, tags, creator, region)
export async function getQuest(questID) {
    return apiRequest(`/quests/${questID}`);
}

export async function createQuest(quest){
  return apiRequest("/quests", {
    method: "POST",
    body: JSON.stringify(quest),
  });
}

export async function getMyCreatedQuests(){
  return apiRequest("/quests/mine");
}

export async function getRecentQuests() {
  return apiRequest("/quests/recent");
}

export async function updateQuest(questID, quest) {
  return apiRequest(`/quests/${questID}`, {
     method: "PATCH", 
     body: JSON.stringify(quest), 
  }); 
}

export async function deleteQuest(questID) {
  return apiRequest(`/quests/${questID}`, {
     method: "DELETE", 
  }); 
}

export async function reportQuest(questID) {
  return apiRequest(`/quests/${questID}/report`, {
    method: "POST",
  });
}