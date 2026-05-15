import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Landing } from "@/pages/landing";
import { Track } from "@/pages/track";
import { Dashboard } from "@/pages/dashboard";
import { Calm } from "@/pages/calm";
import { Journal } from "@/pages/journal";
import { Support } from "@/pages/support";
import { Nav } from "@/components/layout/nav";
import { Disclaimer } from "@/components/disclaimer";
import { AuthProvider } from "@/auth/auth-context";
import { Protected } from "@/auth/protected";
import { Login } from "@/pages/login";
import { Register } from "@/pages/register";
import Onboarding from "@/pages/onboarding";
import Chat from "@/pages/chat";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
              <Nav />
              <main className="flex-1 flex flex-col">
                <Switch>
                  <Route path="/" component={Landing} />
                  <Route path="/login" component={Login} />
                  <Route path="/register" component={Register} />
                  <Route path="/onboarding">
                    <Protected>
                      <Onboarding />
                    </Protected>
                  </Route>
                  <Route path="/track">
                    <Protected>
                      <Track />
                    </Protected>
                  </Route>
                  <Route path="/dashboard">
                    <Protected>
                      <Dashboard />
                    </Protected>
                  </Route>
                  <Route path="/calm">
                    <Protected>
                      <Calm />
                    </Protected>
                  </Route>
                  <Route path="/journal">
                    <Protected>
                      <Journal />
                    </Protected>
                  </Route>
                  <Route path="/support">
                    <Protected>
                      <Support />
                    </Protected>
                  </Route>
                  <Route path="/chat/:roomId">
                    <Protected>
                      <Chat />
                    </Protected>
                  </Route>
                  <Route component={NotFound} />
                </Switch>
              </main>
              <Disclaimer />
            </div>
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
