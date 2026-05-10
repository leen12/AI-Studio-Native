import { Route, Switch } from "wouter";
import { Toaster } from "sonner";
import { AppProvider } from "@/context/AppContext";
import { Sidebar } from "@/components/Sidebar";
import { ChatPage } from "@/pages/ChatPage";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { EditorPage } from "@/pages/EditorPage";
import { ModelsPage } from "@/pages/ModelsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { NetworkPage } from "@/pages/NetworkPage";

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
      <AppLayout />
      <Toaster />
    </AppProvider>
  );
}

export default App;
