import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Send, AlertTriangle, Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useChatMessages, useSendMessage, useChatRoom, useStartChat, type ChatMessage, type ChatPeer } from "@/lib/api";
import { moodConfig } from "@/lib/moods";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/auth/auth-context";

export default function Chat() {
  const { roomId } = useParams<{ roomId: string }>();
  const [, setLocation] = useLocation();
  const { userId } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peer, setPeer] = useState<ChatPeer | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastTs, setLastTs] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const roomIdNum = roomId ? Number(roomId) : 0;
  const { data: roomData, isLoading: roomLoading } = useChatRoom(roomIdNum);
  const { data: messagesData, isLoading: messagesLoading } = useChatMessages(roomIdNum, lastTs);
  const sendMessage = useSendMessage();

  // Update messages when new data arrives
  useEffect(() => {
    if (messagesData?.messages) {
      const newMessages = messagesData.messages.filter(
        m => !messages.some(existing => existing.id === m.id)
      );
      if (newMessages.length > 0) {
        setMessages(prev => [...prev, ...newMessages]);
        const maxTs = Math.max(...messagesData.messages.map(m => new Date(m.createdAt).getTime()));
        setLastTs(maxTs);
      }
    }
    if (messagesData?.peer) {
      setPeer(messagesData.peer);
    }
  }, [messagesData, messages]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async () => {
    setError(null);
    if (!input.trim()) {
      setError("Please type a message before sending.");
      return;
    }
    if (!roomIdNum || sending || blocked) return;
    setSending(true);
    const content = input.trim();
    setInput("");
    try {
      const res = await sendMessage.mutateAsync({ roomId: roomIdNum, text: content });
      if (res.blocked) {
        setWarning(res.warning || "Your message was flagged.");
        if (res.blocked) {
          setBlocked(true);
        }
      } else {
        setWarning(null);
      }
    } catch (e: any) {
      const msg = e?.message || "Could not send. Please try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  if (roomLoading || messagesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 to-teal-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary/50" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-teal-50 flex flex-col">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur border-b border-indigo-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/dashboard")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center text-white font-bold">
            {peer?.username?.charAt(0).toUpperCase() || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-slate-800 truncate">{peer?.username || "Unknown"}</div>
            <div className="text-xs text-slate-500 flex items-center gap-1">
              <Shield className="w-3 h-3" />
              Anonymous & moderated
              {peer?.mood && (
                <span className="ml-2">
                  · Feeling {moodConfig[peer.mood as any]?.label || peer.mood}
                </span>
              )}
            </div>
          </div>
          <div className={`w-2 h-2 rounded-full ${peer?.online ? "bg-green-500" : "bg-gray-400"}`} title={peer?.online ? "Online" : "Offline"} />
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto max-w-3xl mx-auto w-full px-4 py-4 space-y-3">
        <Card className="p-4 bg-indigo-50/60 border-indigo-200 text-sm text-slate-700">
          💬 You're connected anonymously with {peer?.username || "this person"}. Please be kind and respectful. Messages are monitored for safety.
        </Card>

        {messages.length === 0 && (
          <div className="text-center text-slate-500 py-12">
            <div className="text-5xl mb-3">👋</div>
            <div className="font-medium mb-1">Say hello to break the ice.</div>
            <div className="text-sm">Start the conversation — your messages are anonymous and safe.</div>
          </div>
        )}

        {messages.map((m) => {
          const isMe = m.userId === userId;
          return (
            <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[75%] px-4 py-2.5 rounded-2xl ${
                  isMe
                    ? "bg-indigo-600 text-white rounded-br-sm"
                    : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                } ${m.isFlagged ? "ring-2 ring-red-300" : ""}`}
              >
                <div className="whitespace-pre-wrap break-words">{m.content}</div>
                {m.isFlagged && (
                  <div className={`text-xs mt-1 flex items-center gap-1 ${isMe ? "text-red-100" : "text-red-600"}`}>
                    <AlertTriangle className="w-3 h-3" />
                    Flagged
                  </div>
                )}
                <div className={`text-xs mt-1 ${isMe ? "text-indigo-200" : "text-slate-400"}`}>
                  {formatDistanceToNow(new Date(m.createdAt), { addSuffix: true })}
                </div>
              </div>
            </div>
          );
        })}

        {roomData?.status === "flagged" && (
          <Alert className="border-red-300 bg-red-50">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <AlertDescription className="text-red-700">
              This room was flagged. Please be mindful of community guidelines.
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Warning */}
      {warning && (
        <div className="max-w-3xl mx-auto w-full px-4">
          <Alert className="border-amber-300 bg-amber-50 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <AlertDescription className="text-amber-800 text-sm">
              {warning}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="max-w-3xl mx-auto w-full px-4 pt-2">
          <div className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
            {error}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="bg-white/80 backdrop-blur border-t border-indigo-100 sticky bottom-0">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-2">
          <Input
            placeholder={blocked ? "You are temporarily blocked" : "Type a message..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={blocked || sending}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={blocked || sending || !input.trim()}
            className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
