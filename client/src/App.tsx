import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import AuthPage from "./components/AuthPage";
import AccountRecovery from "./pages/AccountRecovery";
import WebsiteBuilder from "./pages/WebsiteBuilder";
import PublicStorefront from "./pages/PublicStorefront";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/merchant/website" component={WebsiteBuilder} />
      <Route path="/merchant" component={Home} />
      <Route path="/login" component={() => <AuthPage initialMode="login" />} />
      <Route path="/register" component={() => <AuthPage initialMode="register" />} />
      <Route path="/forgot-password" component={AccountRecovery} />
      <Route path="/account-recovery" component={AccountRecovery} />
      <Route path="/reset-password" component={AccountRecovery} />
      <Route path="/store/:slug" component={PublicStorefront} />
      <Route path="/store/:slug/:page" component={PublicStorefront} />
      <Route path="/onboarding" component={Home} />
      <Route path="/admin" component={Home} />
      <Route path="/pricing" component={Home} />
      <Route path="/templates" component={Home} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
