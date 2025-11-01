import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Login from "./components/Login";
import Register from "./components/Register";
import ChatDashboard from "./components/ChatDashboard";
import ScheduleMessage from "./components/ScheduleMessage";
import ChatRoom from "./components/ChatRoom";
import Navbar from "./components/Navbar";

function App() {
  return (

    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
           <Route path="/login" element={<Login />} />
          <Route path="/chat" element={<ChatDashboard />} />
           <Route path="/chatroom" element={<ChatRoom />} />
          <Route path="/schedule" element={<ScheduleMessage />} />

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
