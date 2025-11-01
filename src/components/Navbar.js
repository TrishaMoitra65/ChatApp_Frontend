import { useNavigate } from "react-router-dom";

const ChatList = () => {
  const navigate = useNavigate();

  return (
    <div className="chat-list">
      <h2>Your Chats</h2>
      {/* Existing chat items */}
      <button
        onClick={() => navigate("/schedule")}
        className="bg-purple-600 text-white px-4 py-2 rounded mt-3"
      >
        Schedule Message
      </button>
    </div>
  );
};
