import React, { useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import UploadPage from '../pages/UploadPage'
import ResultsPage from '../pages/ResultsPage'

export default function AnalysisRoutes({ onSave }) {
  const [data, setData] = useState(null)
  function save(value) {
    setData(value)
    onSave?.(value)
  }
  return (
    <Routes>
      <Route path="/upload" element={<UploadPage setAnalysisResult={save} clearAnalysisResult={() => setData(null)} />} />
      <Route path="/results" element={<ResultsPage analysisResult={data} onReset={() => setData(null)} />} />
    </Routes>
  )
}
