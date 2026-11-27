import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// 共通スタイルを先に読み込み、各画面の CSS で上書きできるようにする
import './styles/tokens.css'
import './styles/global.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
