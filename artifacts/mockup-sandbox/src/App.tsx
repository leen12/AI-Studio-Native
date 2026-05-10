import { Route, Switch } from "wouter";
import { Toaster } from "sonner";
import { AppProvider, useApp } from "@/context/AppContext";
import { Sidebar } from "@/components/Sidebar";
import { ChatPage } from "@/pages/ChatPage";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { EditorPage } from "@/pages/EditorPage";
import { ModelsPage } from "@/pages/ModelsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { NetworkPage } from "@/pages/NetworkPage";
import { DevCLI } from "@/lib/devcli";
import { useEffect } from "react";

/**
 * Bridge component that lives inside AppProvider and wires up the DevCLI
 * with the app context and keyboard shortcut registration.
 */
function DevCLIBridge() {
  const ctx = useApp();

  useEffect(() => {
    // Register keyboard shortcut (Ctrl+Shift+D)
    DevCLI.register();
    // Pass app context to DevCLI for state inspection
    DevCLI.setContext(ctx);

    return () => {
      DevCLI.unregister();
    };
  }, [ctx]);

  return null;
}

function AppLayout() {
  return (
    <div className="flex h-screen bg-background text-foreground">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <Switch>
          <Route path="/" component={ChatPage} />
          <Route path="/projects" component={ProjectsPage} />
          <Route path="/editor" component={EditorPage} />
          <Route path="/models" component={ModelsPage} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/network" component={NetworkPage} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <DevCLIBridge />
      <AppLayout />
      <Toaster />
    </AppProvider>
  );
}

export default App;
