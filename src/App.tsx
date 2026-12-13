import React from 'react';
import { PresetBar } from './components/ui/PresetBar';
import { ControlSidebar } from './components/ui/ControlSidebar';
import { StudioViewport } from './components/viewport/StudioViewport';
import { CameraPreview } from './components/viewport/CameraPreview';
import { useStudioStore } from './store/useStudioStore';

export const App: React.FC = () => {
  const previewLayout = useStudioStore((s) => s.previewLayout);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-studio-bg text-zinc-100">
      <a
        href="#main-studio"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-amber-500 focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-slate-950 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-white"
      >
        Skip to studio workspace
      </a>

      {/* Top Lash Preset & Export Bar */}
      <PresetBar />

      {/* Main Split-Screen Studio Workspace + Collapsible Inspector */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <main
          id="main-studio"
          tabIndex={-1}
          className="relative flex flex-1 min-w-0 min-h-0 overflow-hidden focus:outline-none"
        >
          {previewLayout === 'split' ? (
            <div className="grid h-full w-full grid-cols-1 lg:grid-cols-12">
              {/* Main Orbitable 3D Studio Viewport */}
              <section className="relative h-full min-h-0 lg:col-span-7 border-b lg:border-b-0 lg:border-r border-studio-border">
                <StudioViewport />
              </section>

              {/* Live Studio Camera Preview (Split-Screen) */}
              <section className="relative h-full min-h-0 lg:col-span-5">
                <CameraPreview />
              </section>
            </div>
          ) : (
            <div className="relative h-full w-full">
              <StudioViewport />
              {/* Picture-in-Picture Floating Live Camera Preview */}
              <div className="absolute bottom-4 right-4 z-30 h-[420px] w-[420px] max-w-[46vw] overflow-hidden rounded-xl border border-studio-border shadow-2xl">
                <CameraPreview compact />
              </div>
            </div>
          )}
        </main>

        {/* Collapsible Dark Studio Side Controls */}
        <ControlSidebar />
      </div>
    </div>
  );
};

export default App;
