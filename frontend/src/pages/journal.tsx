import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, HeartHandshake, Trash2, Send } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useJournal, useJournalClear, useJournalSendMessage } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type Role = "user" | "system";
type Message = { id: string; role: Role; text: string };

// Responses are generated on the backend and stored per-user.

export function Journal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading } = useJournal();
  const sendMessage = useJournalSendMessage();
  const clearJournal = useJournalClear();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!data) return;
    setMessages(
      data.map((m) => ({
        id: String(m.id),
        role: m.role,
        text: m.content,
      })),
    );
  }, [data]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = async (text: string) => {
    setError(null);
    if (!text.trim()) {
      setError("Please type a message before sending.");
      return;
    }

    const userMessage: Message = { id: Date.now().toString(), role: "user", text: text.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const response = await sendMessage.mutateAsync(text.trim());
      const systemMessage: Message = {
        id: String(response.id || (Date.now() + 1)),
        role: "system",
        text: response.reply,
      };
      setMessages((prev) => [...prev, systemMessage]);
      queryClient.invalidateQueries({ queryKey: ["journal"] });
    } catch (err: any) {
      const msg = err?.message ?? "Please try again.";
      setError(msg);
      toast({
        title: "Message failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(input);
    }
  };

  const clearConversation = () => {
    clearJournal.mutate(undefined, {
      onSuccess: () => {
        setMessages([]);
        queryClient.invalidateQueries({ queryKey: ["journal"] });
      },
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-3xl mx-auto w-full bg-background relative">
      <div className="flex items-center justify-between p-4 border-b bg-background/80 backdrop-blur z-10 sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-secondary/20 text-secondary flex items-center justify-center">
            <HeartHandshake className="w-4 h-4" />
          </div>
          <h1 className="font-serif font-medium text-lg">Self-Reflection Journal</h1>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-muted-foreground h-8 text-xs">
              <Trash2 className="w-3 h-3 mr-2" />
              Clear
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear conversation?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete your journal history on this device. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={clearConversation} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Clear
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading && (
          <div className="text-sm text-muted-foreground">Loading journal…</div>
        )}
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 text-muted-foreground pb-20">
            <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-secondary" />
            </div>
            <div className="space-y-2">
              <p className="text-xl font-serif text-foreground">What's on your mind?</p>
              <p className="text-sm">This is a private space to reflect. I'm here to listen.</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 max-w-sm pt-4">
              {["I feel overwhelmed", "I had a good day", "I can't sleep"].map((chip) => (
                <button
                  key={chip}
                  onClick={() => handleSend(chip)}
                  className="text-xs px-3 py-1.5 bg-muted rounded-full hover:bg-muted/80 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                  {msg.role === "system" && (
                    <div className="w-8 h-8 rounded-full bg-secondary/20 text-secondary flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}
                  <div
                    className={`p-3 rounded-2xl text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-secondary/10 text-foreground rounded-tl-sm border border-secondary/20"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
        
        {isTyping && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
            <div className="flex gap-3 max-w-[85%] flex-row">
              <div className="w-8 h-8 rounded-full bg-secondary/20 text-secondary flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="p-4 rounded-2xl bg-secondary/10 text-foreground rounded-tl-sm border border-secondary/20 flex gap-2 items-center">
                <span className="text-xs text-muted-foreground mr-1">Luna is typing</span>
                <motion.div className="w-1.5 h-1.5 rounded-full bg-secondary/50" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0 }} />
                <motion.div className="w-1.5 h-1.5 rounded-full bg-secondary/50" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }} />
                <motion.div className="w-1.5 h-1.5 rounded-full bg-secondary/50" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }} />
              </div>
            </div>
          </motion.div>
        )}
        <div ref={endOfMessagesRef} />
      </div>

      {error && (
        <div className="px-4 pt-2 max-w-3xl mx-auto">
          <div className="p-2 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
            {error}
          </div>
        </div>
      )}
      <div className="p-4 bg-background border-t">
        <div className="max-w-3xl mx-auto relative flex items-end gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your thoughts here..."
            className="resize-none min-h-[60px] max-h-[120px] rounded-2xl pr-12 bg-muted/50 focus-visible:bg-background"
            rows={1}
          />
          <Button 
            size="icon" 
            className="rounded-full h-10 w-10 shrink-0 absolute right-2 bottom-2" 
            disabled={!input.trim()}
            onClick={() => handleSend(input)}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
