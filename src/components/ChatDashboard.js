import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axiosConfig";

export default function ChatDashboard() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    const res = await axiosInstance.get("/messages");
    setMessages(res.data);
  };

  const sendMessage = async () => {
    await axiosInstance.post("/messages/send", { content: text });
    setText("");
    fetchMessages();
  };

  return (
    <div className="chat">
      <h2>Chat Room</h2>
      <div className="messages">
        {messages.map((m, i) => (
          <p key={i}>{m.sender}: {m.content}</p>
        ))}
      </div>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message" />
      <button onClick={sendMessage}>Send</button>
    </div>
  );
}
