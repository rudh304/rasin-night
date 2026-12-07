// غرفة التحقيق: تُحمَّل عند فتحها فقط، فلا تثقل وضع المذاكرة.
import { Route, Routes } from 'react-router'
import { CardsPage } from './pages/CardsPage'
import { CasesPage } from './pages/CasesPage'
import { ComparePage } from './pages/ComparePage'
import { GlossaryPage } from './pages/GlossaryPage'
import { Hub } from './pages/Hub'
import { MistakesPage } from './pages/MistakesPage'
import { NightPage } from './pages/NightPage'
import { MatchPage, OrderPage } from './pages/OrderPage'
import { ProgressPage } from './pages/ProgressPage'
import { QuizPage } from './pages/QuizPage'
import './lab.css'

export default function LabRoutes() {
  return (
    <Routes>
      <Route index element={<Hub />} />
      <Route path="quiz" element={<QuizPage />} />
      <Route path="cards" element={<CardsPage />} />
      <Route path="cases" element={<CasesPage />} />
      <Route path="compare" element={<ComparePage />} />
      <Route path="order" element={<OrderPage />} />
      <Route path="match" element={<MatchPage />} />
      <Route path="mistakes" element={<MistakesPage />} />
      <Route path="glossary" element={<GlossaryPage />} />
      <Route path="night" element={<NightPage />} />
      <Route path="progress" element={<ProgressPage />} />
      <Route path="*" element={<Hub />} />
    </Routes>
  )
}
