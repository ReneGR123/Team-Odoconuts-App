// Holds a half-filled Create Quest form while you're on the map picking a spot.
// It lives in memory, so it survives going to the map and back, but not a refresh.
let savedDraft = null;

export function saveQuestDraft(draft) {
  savedDraft = draft;
}

export function getQuestDraft() {
  return savedDraft;
}

export function clearQuestDraft() {
  savedDraft = null;
}