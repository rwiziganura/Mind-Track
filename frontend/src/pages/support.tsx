import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { HeartHandshake, Phone, MessageCircle, Wind, PhoneCall, Copy, ShieldAlert } from "lucide-react";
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

export function Support() {
  const { toast } = useToast();

  const handleCopyResources = () => {
    const resources = `Mental Health Resources:
- National Suicide Prevention Lifeline: 988 (US)
- Crisis Text Line: Text HOME to 741741 (US)
- Samaritans: 116 123 (UK)
- Emergency Services: 911 (US) / 999 (UK) / 112 (EU)

Please reach out if you need help. You are not alone.`;
    navigator.clipboard.writeText(resources);
    toast({
      title: "Resources copied",
      description: "Crisis resources have been copied to your clipboard.",
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-4 py-12 space-y-12">
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
          <HeartHandshake className="w-8 h-8" />
        </div>
        <h1 className="text-4xl font-serif text-foreground">You're not alone.</h1>
        <p className="text-lg text-muted-foreground">
          MindTrack is here to help you reflect, but it is not a substitute for professional help. 
          If things feel like too much, please reach out to someone who can support you.
        </p>
      </div>

      <Card className="border-destructive/20 bg-destructive/5 shadow-sm">
        <CardHeader className="pb-4 border-b border-destructive/10">
          <CardTitle className="flex items-center gap-2 text-destructive">
            <ShieldAlert className="w-5 h-5" />
            Crisis Resources
          </CardTitle>
          <CardDescription className="text-destructive/80 text-base">
            If you are in immediate danger or experiencing a crisis, please reach out now.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4 text-sm text-foreground/90">
            <p><strong>Emergency Services:</strong> Contact your local emergency services immediately (e.g., 911 in the US, 999 in the UK, 112 in the EU).</p>
            <p><strong>Crisis Lines:</strong> Many countries have free, confidential, 24/7 crisis lines. In the US, you can call or text 988. You can also text HOME to 741741.</p>
            <p>If you are in crisis, please contact your local emergency services or a crisis helpline in your country.</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm bg-card/50 backdrop-blur">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-4 h-full">
            <div className="w-12 h-12 rounded-full bg-chart-3/20 text-chart-3 flex items-center justify-center">
              <MessageCircle className="w-6 h-6" />
            </div>
            <h3 className="font-medium text-lg">Talk to a friend</h3>
            <p className="text-sm text-muted-foreground flex-1">
              Sometimes just saying it out loud helps. Reach out to someone you trust.
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/50 backdrop-blur">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-4 h-full">
            <div className="w-12 h-12 rounded-full bg-chart-2/20 text-chart-2 flex items-center justify-center">
              <Wind className="w-6 h-6" />
            </div>
            <h3 className="font-medium text-lg">Take a break</h3>
            <p className="text-sm text-muted-foreground flex-1">
              Step away for a moment. Try a guided breathing exercise to reset your nervous system.
            </p>
            <Button asChild variant="outline" className="w-full rounded-full">
              <Link href="/calm">Open Calm Zone</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm bg-card/50 backdrop-blur">
          <CardContent className="p-6 flex flex-col items-center text-center space-y-4 h-full">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <PhoneCall className="w-6 h-6" />
            </div>
            <h3 className="font-medium text-lg">Professional Help</h3>
            <p className="text-sm text-muted-foreground flex-1">
              Connect with a therapist or counselor who can provide dedicated support.
            </p>
            
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button className="w-full rounded-full">Contact Help</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Simulated Action</AlertDialogTitle>
                  <AlertDialogDescription>
                    This is a simulated action. In a real app, this would connect you to support services. 
                    Would you like to copy a list of common crisis resources to your clipboard?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleCopyResources} className="gap-2">
                    <Copy className="w-4 h-4" /> Copy Resources
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
