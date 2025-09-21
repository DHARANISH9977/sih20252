import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VoiceNavigationProps {
  language: "english" | "tamil";
  onNavigate: (section: string) => void;
  isActive?: boolean;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onstart: () => void;
  onend: () => void;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

declare global {
  interface Window {
    SpeechRecognition: {
      new (): SpeechRecognition;
    };
    webkitSpeechRecognition: {
      new (): SpeechRecognition;
    };
  }
}

const VoiceNavigation: React.FC<VoiceNavigationProps> = ({ 
  language, 
  onNavigate, 
  isActive = false 
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const { toast } = useToast();

  // Voice command mappings
  const voiceCommands = useMemo(() => ({
    english: {
      "go to dashboard": "dashboard",
      "open dashboard": "dashboard",
      "dashboard": "dashboard",
      "go to product registration": "qrGeneration",
      "open product registration": "qrGeneration",
      "product registration": "qrGeneration",
      "register product": "qrGeneration",
      "qr generation": "qrGeneration",
      "go to analysis": "analysis",
      "open analysis": "analysis",
      "analysis": "analysis",
      "analytics": "analysis",
      "go to pm schemes": "pmSchemes",
      "open pm schemes": "pmSchemes",
      "pm schemes": "pmSchemes",
      "government schemes": "pmSchemes",
      "schemes": "pmSchemes",
      "go to seasonal crops": "seasonalCrops",
      "open seasonal crops": "seasonalCrops",
      "seasonal crops": "seasonalCrops",
      "crops": "seasonalCrops",
      "go to profile": "profile",
      "open profile": "profile",
      "profile": "profile",
      "my profile": "profile"
    },
    tamil: {
      "டாஷ்போர்டுக்கு செல்": "dashboard",
      "டாஷ்போர்டு திற": "dashboard",
      "டாஷ்போர்டு": "dashboard",
      "தயாரிப்பு பதிவுக்கு செல்": "qrGeneration",
      "தயாரிப்பு பதிவு திற": "qrGeneration",
      "தயாரிப்பு பதிவு": "qrGeneration",
      "QR உருவாக்கம்": "qrGeneration",
      "பகுப்பாய்வுக்கு செல்": "analysis",
      "பகுப்பாய்வு திற": "analysis",
      "பகுப்பாய்வு": "analysis",
      "PM திட்டங்களுக்கு செல்": "pmSchemes",
      "PM திட்டங்கள் திற": "pmSchemes",
      "PM திட்டங்கள்": "pmSchemes",
      "அரசு திட்டங்கள்": "pmSchemes",
      "திட்டங்கள்": "pmSchemes",
      "பருவகால பயிர்களுக்கு செல்": "seasonalCrops",
      "பருவகால பயிர்கள் திற": "seasonalCrops",
      "பருவகால பயிர்கள்": "seasonalCrops",
      "பயிர்கள்": "seasonalCrops",
      "சுயவிவரத்திற்கு செல்": "profile",
      "சுயவிவரம் திற": "profile",
      "சுயவிவரம்": "profile"
    }
  }), []);

  // Speech synthesis for feedback
  const speak = useCallback((text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === "tamil" ? "ta-IN" : "en-US";
      utterance.rate = 0.8;
      speechSynthesis.speak(utterance);
    }
  }, [language]);

  const processCommand = useCallback((command: string) => {
    const normalizedCommand = command.toLowerCase().trim();
    const commands = voiceCommands[language];
    
    // Find matching command
    const matchedSection = commands[normalizedCommand as keyof typeof commands];
    
    if (matchedSection) {
      onNavigate(matchedSection);
      const successMessage = language === "tamil" 
        ? `${normalizedCommand} பிரிவுக்கு செல்கிறோம்`
        : `Navigating to ${matchedSection}`;
      
      speak(successMessage);
      toast({
        title: language === "tamil" ? "வாய்ஸ் கட்டளை வெற்றிகரம்" : "Voice Command Successful",
        description: successMessage,
      });
    } else {
      const errorMessage = language === "tamil"
        ? "கட்டளை புரியவில்லை. மீண்டும் முயற்சிக்கவும்."
        : "Command not recognized. Please try again.";
      
      speak(errorMessage);
      toast({
        title: language === "tamil" ? "பிழை" : "Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  }, [language, onNavigate, toast]);

  useEffect(() => {
    // Check if speech recognition is supported
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
      
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = language === "tamil" ? "ta-IN" : "en-US";
      
      recognition.onstart = () => {
        setIsListening(true);
        console.log("Voice recognition started");
      };
      
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        setTranscript(transcript);
        console.log("Voice input:", transcript);
        processCommand(transcript);
      };
      
      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
        toast({
          title: language === "tamil" ? "பிழை" : "Error",
          description: language === "tamil" 
            ? "வாய்ஸ் அடையாளம் காணுதலில் பிழை"
            : "Voice recognition error",
          variant: "destructive"
        });
      };
      
      recognition.onend = () => {
        setIsListening(false);
        console.log("Voice recognition ended");
      };
      
      recognitionRef.current = recognition;
    } else {
      setIsSupported(false);
      console.log("Speech recognition not supported");
    }
  }, [language, processCommand, toast]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setTranscript("");
      recognitionRef.current.start();
      
      const startMessage = language === "tamil"
        ? "வாய்ஸ் கட்டளைக்காக கேட்கிறேன்"
        : "Listening for voice command";
      
      speak(startMessage);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
    }
  };

  if (!isSupported) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5" />
            {language === "tamil" ? "வாய்ஸ் நேவிகேஷன்" : "Voice Navigation"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {language === "tamil" 
              ? "வாய்ஸ் அடையாளம் காணுதல் ஆதரிக்கப்படவில்லை"
              : "Voice recognition is not supported in this browser"}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full max-w-md transition-all duration-300 ${isActive ? 'ring-2 ring-blue-500' : ''}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="h-5 w-5" />
          {language === "tamil" ? "வாய்ஸ் நேவிகேஷன்" : "Voice Navigation"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <Button
            onClick={isListening ? stopListening : startListening}
            variant={isListening ? "destructive" : "default"}
            className="flex items-center gap-2"
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {isListening 
              ? (language === "tamil" ? "நிறுத்து" : "Stop")
              : (language === "tamil" ? "கேட்க ஆரம்பி" : "Start Listening")
            }
          </Button>
          {isListening && (
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-red-500">
                {language === "tamil" ? "கேட்கிறேன்..." : "Listening..."}
              </span>
            </div>
          )}
        </div>
        
        {transcript && (
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm font-medium">
              {language === "tamil" ? "கடைசி கட்டளை:" : "Last Command:"}
            </p>
            <p className="text-sm text-muted-foreground">"{transcript}"</p>
          </div>
        )}
        
        <div className="text-xs text-muted-foreground">
          <p className="font-medium mb-1">
            {language === "tamil" ? "கட்டளை உதாரணங்கள்:" : "Example Commands:"}
          </p>
          <ul className="space-y-1">
            {language === "tamil" ? (
              <>
                <li>"டாஷ்போர்டுக்கு செல்"</li>
                <li>"தயாரிப்பு பதிவுக்கு செல்"</li>
                <li>"பகுப்பாய்வுக்கு செல்"</li>
                <li>"PM திட்டங்களுக்கு செல்"</li>
              </>
            ) : (
              <>
                <li>"Go to dashboard"</li>
                <li>"Go to product registration"</li>
                <li>"Go to analysis"</li>
                <li>"Go to PM schemes"</li>
              </>
            )}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default VoiceNavigation;