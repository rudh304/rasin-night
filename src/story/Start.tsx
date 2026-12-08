// شاشة البدء (CHANGES-4 §5، المشهد 0): لقطة افتتاح للمبنى ليلًا ببطء، والاسم، وزران فقط.
import { INTRO } from './script'
import { arm } from './sound'
import './story.css'

export function StartScreen({ onEnter, onStudy, onPlot }: { onEnter: () => void; onStudy: () => void; onPlot: () => void }) {
  return (
    <div className="start" role="dialog" aria-modal="true" aria-label="رَصين">
      <div className="start-art start-shot" aria-hidden="true"><img src="/intro.jpg" alt="" /></div>
      <h1 className="start-title">ليلة في رَصين</h1>
      <div className="start-actions">
        <button type="button" className="btn btn-torch btn-wide" onClick={() => { arm(); onEnter() }}>{INTRO.enter}</button>
        <button type="button" className="btn btn-night btn-wide" onClick={onStudy}>{INTRO.study}</button>
        <button type="button" className="start-plot" onClick={() => { arm(); onPlot() }}>{INTRO.plot}</button>
      </div>
    </div>
  )
}
