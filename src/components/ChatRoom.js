import React, { useEffect, useState } from "react";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import API from "../api/axiosConfig";

const ChatRoom = () => {
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messageContent, setMessageContent] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [stompClient, setStompClient] = useState(null);
  const [username, setUsername] = useState("");
  const [receiverUsername, setReceiverUsername] = useState("");
  const [loadingChats, setLoadingChats] = useState(true);

  // ✅ Load username
  useEffect(() => {
    const stored = localStorage.getItem("username");
    if (stored) setUsername(stored);
    else {
      const name = prompt("Enter your username:");
      if (name) {
        localStorage.setItem("username", name);
        setUsername(name);
      }
    }
  }, []);
   

  // ✅ Setup WebSocket
  useEffect(() => {
    if (!username) return;

    const socket = new SockJS("http://localhost:8080/ws");
    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
      debug: (msg) => console.log("[STOMP DEBUG]", msg),
      onConnect: () => {
        console.log("✅ WebSocket Connected");
        loadChats();
      },
      onStompError: (frame) => console.error("❌ STOMP Error", frame),
    });

    client.activate();
    setStompClient(client);

    return () => client.deactivate();
  }, [username]);

  // ✅ Load user chats
  const loadChats = async () => {
    try {
      const res = await API.get(`/api/chats/user/${username}`);
      setChats(res.data);
    } catch (err) {
      console.error("❌ Error fetching chats:", err);
      alert("Failed to load chats.");
    } finally {
      setLoadingChats(false);
    }
  };

  // ✅ Create private chat
  const createChat = async () => {
    if (!receiverUsername.trim()) return alert("Enter receiver username!");
    try {
      const res = await fetch(
        `http://localhost:8080/api/chats/create?senderUsername=${encodeURIComponent(
          username
        )}&receiverUsername=${encodeURIComponent(receiverUsername)}`,
        { method: "POST" }
      );
      if (!res.ok) throw new Error("Chat creation failed");
      await res.json();
      await loadChats();
      setReceiverUsername("");
    } catch (err) {
      console.error("❌ Chat creation failed:", err);
      alert("Failed to create chat.");
    }
  };

  // ✅ Load messages for selected chat
  const loadMessages = async (chatId) => {
    try {
      const res = await API.get(`/api/messages/chat/${chatId}`);
      setMessages(res.data);
    } catch (err) {
      console.error("❌ Error loading messages:", err);
    }
  };

  // ✅ Subscribe to messages when chat changes
  useEffect(() => {
    if (stompClient && selectedChat) {
      const chatId = selectedChat.id;
      console.log(`📡 Subscribing to /topic/messages/${chatId}`);

      const subscription = stompClient.subscribe(
        `/topic/messages/${chatId}`,
        (payload) => {
          const msg = JSON.parse(payload.body);
          console.log("📩 Received:", msg);
          if (msg.chat?.id === selectedChat.id) {
            setMessages((prev) => [...prev, msg]);
          }
        }
      );

      loadMessages(chatId);

      return () => {
        console.log(`🧹 Unsubscribing from chat ${chatId}`);
        subscription.unsubscribe();
      };
    }
  }, [stompClient, selectedChat]);

  // ✅ Send normal message
  const sendMessage = () => {
    if (!messageContent.trim() || !selectedChat || !stompClient) return;
    const msg = {
      chat: { id: selectedChat.id },
      sender: username,
      content: messageContent,
    };
    stompClient.publish({
      destination: "/app/chat.sendMessage",
      body: JSON.stringify(msg),
    });
    setMessageContent("");
  };

  // ✅ Schedule message
 const scheduleMessage = async () => {
  if (!messageContent.trim() || !scheduledTime || !selectedChat) {
    alert("Enter message and schedule time first!");
    return;
  }

  try {
    const msg = {
      content: messageContent,
      sender: username,
      chatId: selectedChat.id,
      scheduledTime,
    };

    await API.post("/api/messages/schedule", msg);
    alert(`Message scheduled for ${scheduledTime}`);
    setMessageContent("");
    setScheduledTime("");
    // ❌ Removed loadMessages() call
  } catch (err) {
    console.error("❌ Scheduling failed:", err.response?.data || err.message);
    alert("Failed to schedule message.");
  }
};



  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        backgroundColor: "#f4f6f8",
        fontFamily: "Segoe UI, sans-serif",
      }}
    >
      {/* Sidebar */}
      <div
        style={{
          width: "25%",
          backgroundColor: "#fff",
          borderRight: "1px solid #ccc",
          padding: "20px",
          boxShadow: "2px 0 8px rgba(0,0,0,0.05)",
        }}
      >
        <h2>💬 My Chats ({username})</h2>
        <div style={{ marginBottom: "20px" }}>
          <input
            type="text"
            placeholder="Enter receiver username"
            value={receiverUsername}
            onChange={(e) => setReceiverUsername(e.target.value)}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              marginBottom: "10px",
            }}
          />
          <button
            onClick={createChat}
            style={{
              width: "100%",
              padding: "10px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "#007bff",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            ➕ Create Private Chat
          </button>
        </div>

        {loadingChats ? (
          <p>Loading chats...</p>
        ) : chats.length === 0 ? (
          <p>No chats yet</p>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => setSelectedChat(chat)}
              style={{
                padding: "10px",
                borderRadius: "6px",
                marginBottom: "8px",
                cursor: "pointer",
                backgroundColor:
                  selectedChat?.id === chat.id ? "#e3f2fd" : "#fff",
                border: "1px solid #ccc",
              }}
            >
              {chat.user1?.username} & {chat.user2?.username}
            </div>
          ))
        )}
      </div>

      {/* Chat Window */}
      <div
        style={{
          flex: 1,
          padding: "20px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {selectedChat ? (
          <>
            <h2>
              Chat with{" "}
              {selectedChat.user1?.username === username
                ? selectedChat.user2?.username
                : selectedChat.user1?.username}
            </h2>

            <div
              style={{
                flex: 1,
                overflowY: "auto",
                border: "1px solid #ccc",
                borderRadius: "8px",
                padding: "10px",
                backgroundColor: "#fafafa",
                marginBottom: "10px",
              }}
            >
              {messages.length === 0 ? (
                <p style={{ textAlign: "center", color: "#777" }}>
                  No messages yet
                </p>
              ) : (
                messages.map((msg, i) => (
                  <div
                    key={i}
                    style={{
                      textAlign: msg.sender === username ? "right" : "left",
                      margin: "6px 0",
                    }}
                  >
                    <span
                      style={{
                        backgroundColor:
                          msg.sender === username ? "#d4edda" : "#ffffff",
                        padding: "8px 12px",
                        borderRadius: "10px",
                        display: "inline-block",
                        maxWidth: "70%",
                      }}
                    >
                      <b>{msg.sender}:</b> {msg.content}
                      {msg.scheduledTime && (
                        <small
                          style={{
                            color: "#888",
                            display: "block",
                            fontSize: "0.8em",
                          }}
                        >
                          (Scheduled for{" "}
                          {new Date(msg.scheduledTime).toLocaleString()})
                        </small>
                      )}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                alignItems: "center",
              }}
            >
              <input
                type="text"
                placeholder="Type a message..."
                value={messageContent}
                onChange={(e) => setMessageContent(e.target.value)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #ccc",
                }}
              />

              <input
                type="datetime-local"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #ccc",
                }}
              />

              <button
                onClick={sendMessage}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#28a745",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                Send
              </button>

              <button
                onClick={scheduleMessage}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#ff9800",
                  color: "#fff",
                  cursor: "pointer",
                }}
              >
                Schedule
              </button>
            </div>
          </>
        ) : (
          <p style={{ textAlign: "center", color: "#555", marginTop: "20px" }}>
            Select a chat to start messaging
          </p>
        )}
      </div>
    </div>
  );
};

export default ChatRoom;
