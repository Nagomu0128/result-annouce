import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppStateProvider } from './hooks/useAppState'
import { SetupPage } from './pages/SetupPage'
import { StagePage } from './pages/StagePage'

export function App() {
  return (
    <AppStateProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<SetupPage />} />
          <Route path="/stage" element={<StagePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AppStateProvider>
  )
}
