import { supabase } from "../supabase.js";

const RELATED_TABLES = [
  "questPhotos",
  "questComplete",
  "questTags",
  "questFavorites",
  "questPlanned",
];

export async function deleteQuestAndRelated(questID) {
  for (const table of RELATED_TABLES) {
    const { error } = await supabase.from(table).delete().eq("questID", questID);

    if (error) {
      return { error, step: table };
    }
  }

  const { error: questDeleteError } = await supabase
    .from("quests")
    .delete()
    .eq("id", questID);

  if (questDeleteError) {
    return { error: questDeleteError, step: "quests" };
  }

  return { error: null };
}