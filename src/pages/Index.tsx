import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { AnimatedOrb } from "@/components/AnimatedOrb";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProgressPage } from "@/components/ProgressPage";
import { Mic, MicOff } from "lucide-react";
import { RealtimeChat } from "@/utils/RealtimeAudio";
import { useToast } from "@/hooks/use-toast";

type AppState = "idle" | "session" | "progress";

const Index = () => {
  const [appState, setAppState] = useState<AppState>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [isConnecting, setIsConnecting] = useState(false);
  const chatRef = useRef<RealtimeChat | null>(null);
  const { toast } = useToast();

  const handleMessage = (event: any) => {
    console.log('Received message:', event.type);
    
    // Handle different event types for future enhancements
    if (event.type === 'session.created') {
      console.log('Session ready');
    } else if (event.type === 'response.audio.delta') {
      // AI is speaking
    } else if (event.type === 'response.audio.done') {
      // AI finished speaking
    }
  };

  const handleAudioLevel = (level: number) => {
    setAudioLevel(level);
  };

  const startSession = async () => {
    try {
      // Request microphone permission first
      await navigator.mediaDevices.getUserMedia({ audio: true });
      
      setIsConnecting(true);
      setAppState("session");
      
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      
      if (!supabaseUrl || !supabaseKey) {
        throw new Error('Supabase configuration missing');
      }
      
      chatRef.current = new RealtimeChat(handleMessage, handleAudioLevel);
      await chatRef.current.init(supabaseUrl, supabaseKey);
      
      setIsConnecting(false);
      
      toast({
        title: "Session Started",
        description: "You're now connected to your communication coach",
      });
    } catch (error) {
      console.error('Error starting session:', error);
      setIsConnecting(false);
      setAppState("idle");
      
      let errorMessage = 'Failed to start session';
      if (error instanceof Error) {
        if (error.message.includes('Permission denied')) {
          errorMessage = 'Microphone access is required for voice coaching';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Connection Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const endSession = () => {
    if (chatRef.current) {
      chatRef.current.disconnect();
      chatRef.current = null;
    }
    setAudioLevel(0);
    setAppState("progress");
    
    toast({
      title: "Session Ended",
      description: "Great work! Review your progress below.",
    });
  };

  const resetApp = () => {
    if (chatRef.current) {
      chatRef.current.disconnect();
      chatRef.current = null;
    }
    setAudioLevel(0);
    setIsConnecting(false);
    setAppState("idle");
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (chatRef.current) {
        chatRef.current.disconnect();
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-muted/20 pointer-events-none" />
      
      {/* Header */}
      <header className="relative z-10 flex justify-between items-center p-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
            SpeechMate
          </h1>
        </motion.div>
        
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <ThemeToggle />
        </motion.div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-100px)] px-6">
        <AnimatePresence mode="wait">
          {appState === "progress" ? (
            <motion.div
              key="progress"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="w-full"
            >
              <ProgressPage onBack={resetApp} />
            </motion.div>
          ) : (
            <motion.div
              key="main"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center space-y-12"
            >
              {/* Title and Description */}
              <motion.div
                className="space-y-4"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
              >
                <h2 className="text-4xl md:text-5xl font-bold mb-4">
                  {appState === "idle" ? "Ready to Practice?" : "Listening..."}
                </h2>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                  {appState === "idle" 
                    ? "Improve your communication skills with AI-powered coaching. Get real-time feedback on clarity, confidence, and delivery."
                    : "Speak naturally and I'll analyze your communication patterns in real-time."
                  }
                </p>
              </motion.div>

              {/* Animated Orb */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                className="relative z-10"
              >
                <AnimatedOrb 
                  isActive={appState === "session"} 
                  size={240}
                  audioLevel={audioLevel}
                />
              </motion.div>

              {/* Action Buttons */}
              <motion.div
                className="space-y-4 relative z-20 mt-16"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.6 }}
              >
                {appState === "idle" ? (
                  <Button
                    onClick={startSession}
                    size="lg"
                    disabled={isConnecting}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Mic className="mr-2 h-5 w-5" />
                    {isConnecting ? "Connecting..." : "Start Session"}
                  </Button>
                ) : (
                  <Button
                    onClick={endSession}
                    variant="destructive"
                    size="lg"
                    className="px-8 py-4 text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                  >
                    <MicOff className="mr-2 h-5 w-5" />
                    End Session
                  </Button>
                )}
                
                <div className="text-sm text-muted-foreground">
                  {appState === "idle" 
                    ? "Microphone access required • Click to begin"
                    : isConnecting
                    ? "Establishing secure connection..."
                    : "Live coaching session • Speak naturally"
                  }
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="relative z-10 p-6 text-center">
        <motion.p
          className="text-sm text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1 }}
        >
          Powered by AI • Designed for Communication Excellence
        </motion.p>
      </footer>
    </div>
  );
};

export default Index;