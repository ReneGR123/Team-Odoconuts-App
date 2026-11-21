import { supabase } from "../utils/supabase";

export async function getTags() {
  const { data, error } = await supabase
    .from("tags")
    .select("id, slug, label, category")
    .order("label");

  if (error) {
    throw error;
  }

  return data;
}