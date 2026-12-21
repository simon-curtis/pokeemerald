import '../styles.css'
import '../app/preferences'
import { createRoot } from 'react-dom/client'
import { PlayPage } from './page'

createRoot(document.getElementById('app')!).render(<PlayPage />)
