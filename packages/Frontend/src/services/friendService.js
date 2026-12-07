import { apiRequest } from "./api";

// search other users by username
export async function searchUsers(query) {
  return apiRequest(`/users/search?q=${encodeURIComponent(query)}`);
}

// get everyone the logged in user has added
export async function getFriends() {
  return apiRequest("/friends");
}

// add someone as a fellow quester
export async function addFriend(friendID) {
  return apiRequest(`/friends/${friendID}`, {
    method: "POST",
  });
}

// remove someone from your fellow questers
export async function removeFriend(friendID) {
  return apiRequest(`/friends/${friendID}`, {
    method: "DELETE",
  });
}

// accept a request someone sent you
export async function acceptFriend(friendID) {
  return apiRequest(`/friends/${friendID}/accept`, {
    method: "PATCH",
  });
}

// another quester's public profile page
export async function getQuesterProfile(userID) {
  return apiRequest(`/users/${userID}/profile`);
}