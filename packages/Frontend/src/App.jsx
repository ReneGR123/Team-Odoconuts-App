import { BrowserRouter, Routes, Route } from "react-router-dom";

import HomePage from "./components/homepage/HomePage";
import SignUp from "./components/userauth/SignUp";
import LogIn from "./components/userauth/LogIn";
import UserProfile from "./components/userprofile/UserProfile";
import ExplorePage from "./components/explore/ExplorePanel";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/login" element={<LogIn />} />
        <Route path="/profile" element={<UserProfile />} />
        <Route path="/profile/:userID" element={<UserProfile />} />
        <Route path="/explore" element={<ExplorePage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
