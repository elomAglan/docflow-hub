import { useState, useEffect, useRef } from "react";
import { Send, Search, User, Paperclip, MoreVertical, Phone, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { authService } from "@/services/authService";

// Types fictifs pour la démo
interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
}

interface Contact {
  id: string;
  name: string;
  status: "online" | "offline";
  lastMessage: string;
  avatar?: string;
}

const ChatPage = () => {
  const user = authService.getUser();
  const [messages, setMessages] = useState<Message[]>([
    { id: "1", senderId: "other", text: "Bonjour ! Comment avance le dossier DocFlow ?", timestamp: "10:00" },
    { id: "2", senderId: user?.id || "me", text: "Ça avance bien, je finalise la partie chat !", timestamp: "10:02" },
  ]);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll vers le bas
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const msg: Message = {
      id: Date.now().toString(),
      senderId: user?.id || "me",
      text: newMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages([...messages, msg]);
    setNewMessage("");
  };

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-white">
      {/* 👥 Sidebar Contacts */}
      <aside className="w-80 border-r flex flex-col bg-slate-50/50">
        <div className="p-4 border-b bg-white">
          <h1 className="text-xl font-bold mb-4">Messages</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 bg-slate-100 border-none h-9" placeholder="Rechercher un collègue..." />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {/* Exemple de contact actif */}
          <div className="p-4 flex items-center gap-3 bg-blue-50 border-r-4 border-blue-500 cursor-pointer">
            <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">JD</div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-sm">Jean Dupont</span>
                <span className="text-[10px] text-slate-400">10:02</span>
              </div>
              <p className="text-xs text-slate-500 truncate">Ça avance bien, je finalise la partie chat !</p>
            </div>
          </div>
        </div>
      </aside>

      {/* 💬 Zone de Discussion */}
      <main className="flex-1 flex flex-col relative bg-white">
        {/* Header Chat */}
        <header className="h-16 border-b flex items-center justify-between px-6 bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 uppercase text-sm">JD</div>
            <div>
              <h2 className="font-semibold text-sm">Jean Dupont</h2>
              <span className="text-[10px] text-green-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> en ligne
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon"><Phone className="w-4 h-4" /></Button>
            <Button variant="ghost" size="icon"><Video className="w-4 h-4" /></Button>
            <Button variant="ghost" size="icon"><MoreVertical className="w-4 h-4" /></Button>
          </div>
        </header>

        {/* Liste des Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.senderId === user?.id || msg.senderId === 'me' ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm shadow-sm ${
                msg.senderId === user?.id || msg.senderId === 'me' 
                ? "bg-blue-600 text-white rounded-tr-none" 
                : "bg-white border text-slate-700 rounded-tl-none"
              }`}>
                <p>{msg.text}</p>
                <span className={`text-[10px] block mt-1 ${msg.senderId === user?.id || msg.senderId === 'me' ? "text-blue-100" : "text-slate-400"}`}>
                  {msg.timestamp}
                </span>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Message */}
        <footer className="p-4 border-t bg-white">
          <form onSubmit={handleSendMessage} className="flex items-center gap-2 max-w-4xl mx-auto">
            <Button type="button" variant="ghost" size="icon" className="shrink-0">
              <Paperclip className="w-5 h-5 text-slate-400" />
            </Button>
            <Input 
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Écrivez votre message ici..." 
              className="flex-1 bg-slate-100 border-none focus-visible:ring-1 focus-visible:ring-blue-500"
            />
            <Button type="submit" size="icon" className="shrink-0 bg-blue-600 hover:bg-blue-700">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </footer>
      </main>
    </div>
  );
};

export default ChatPage;