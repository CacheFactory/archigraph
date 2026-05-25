import { Routes, Route } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { HomePage } from './pages/HomePage';
import { SchemaEditorPage } from './pages/SchemaEditorPage';
import { AppShell } from './components/layout';
import { useWorkspaceStore } from './stores/workspaceStore';
import { useProjectStore } from './stores';
import { WelcomeScreen } from './components/layout/WelcomeScreen';
import { NewWorkspaceDialog } from './components/layout/NewWorkspaceDialog';
import { ImportFromCodeDialog } from './components/build/ImportFromCodeDialog';
import { SettingsDialog } from './components/settings';
import './index.css';

const isElectron = !!window.electronAPI;

function App() {
  const init = useWorkspaceStore((s) => s.init);
  const projectLoaded = useProjectStore((s) => s.loaded);
  const [newWorkspaceDir, setNewWorkspaceDir] = useState<string | null>(null);
  const [importCodeDir, setImportCodeDir] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (!isElectron) {
      init();
    }
  }, [init]);

  // Listen for File > Open Folder from native menu
  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;
    return api.menu.onOpenFolder(() => {
      useProjectStore.getState().openFolder();
    });
  }, []);

  // Listen for File > New Workspace from native menu
  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;
    return api.menu.onNewWorkspace(async () => {
      const dir = await api.dialog.openDirectory();
      if (dir) setNewWorkspaceDir(dir);
    });
  }, []);

  // Listen for File > Settings from native menu (global — works on all screens)
  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return;
    return api.menu.onSettings(() => setShowSettings(true));
  }, []);

  const handleNewWorkspaceSelect = async (schemaYaml: string) => {
    if (!newWorkspaceDir) return;
    const dir = newWorkspaceDir;
    setNewWorkspaceDir(null);
    await useProjectStore.getState().createWorkspace(dir, schemaYaml);
  };

  // Electron mode: show welcome screen or AppShell
  if (isElectron) {
    return (
      <>
        {projectLoaded ? <AppShell /> : (
          <WelcomeScreen />
        )}
        {newWorkspaceDir && (
          <NewWorkspaceDialog
            onSelect={handleNewWorkspaceSelect}
            onClose={() => setNewWorkspaceDir(null)}
          />
        )}
        {importCodeDir && (
          <ImportFromCodeDialog
            dir={importCodeDir}
            onClose={() => setImportCodeDir(null)}
          />
        )}
        {showSettings && (
          <SettingsDialog onClose={() => setShowSettings(false)} />
        )}
      </>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/:schemaId/edit" element={<SchemaEditorPage />} />
      <Route path="/:schemaId/:archigraphId" element={<AppShell />} />
    </Routes>
  );
}

export default App;
