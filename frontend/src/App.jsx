import React, { useMemo, useState } from 'react'

function ScoreBar({ score }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0))
  const color = clamped >= 75 ? '#16a34a' : clamped >= 50 ? '#f59e0b' : '#ef4444'
  return (
    <div className="scoreWrap">
      <div className="scoreHeader">
        <div className="scoreLabel">Matching score</div>
        <div className="scoreValue">{clamped}</div>
      </div>
      <div className="bar">
        <div className="barFill" style={{ width: `${clamped}%`, background: color }} />
      </div>
    </div>
  )
}

export default function App() {
  const apiBaseUrl = useMemo(() => {
    return import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
  }, [])

  const [file, setFile] = useState(null)
  const [jobDescription, setJobDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const apiAuthToken = useMemo(() => {
    return import.meta.env.VITE_API_AUTH_TOKEN || ''
  }, [])

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setResult(null)

    if (!file) {
      setError('Please select a PDF resume.')
      return
    }
    if (!jobDescription.trim()) {
      setError('Please paste a job description.')
      return
    }

    const form = new FormData()
    form.append('resume_pdf', file)
    form.append('job_description', jobDescription)

    setLoading(true)
    try {
      const headers = {}
      if (apiAuthToken) {
        headers['Authorization'] = `Bearer ${apiAuthToken}`
      }

      const resp = await fetch(`${apiBaseUrl}/api/analyze`, {
        method: 'POST',
        headers,
        body: form
      })

      const data = await resp.json().catch(() => ({}))
      if (!resp.ok) {
        throw new Error(data.detail || 'Request failed')
      }
      setResult(data)
    } catch (err) {
      setError(err?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <header className="header">
        <div className="brand">AI Resume Analyzer</div>
        <div className="subtitle">Upload your resume, paste a job description, and get actionable improvements.</div>
      </header>

      <main className="main">
        <form className="card" onSubmit={onSubmit}>
          <div className="grid">
            <div className="field">
              <label className="label">PDF resume</label>
              <input
                className="input"
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <div className="hint">Your file is processed temporarily and not stored.</div>
            </div>

            <div className="field">
              <label className="label">Job description</label>
              <textarea
                className="textarea"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description here…"
                rows={10}
              />
            </div>
          </div>

          {error ? <div className="error">{error}</div> : null}

          <div className="actions">
            <button className="button" type="submit" disabled={loading}>
              {loading ? 'Analyzing…' : 'Analyze'}
            </button>
          </div>
        </form>

        {result ? (
          <section className="results">
            <div className="card">
              <ScoreBar score={result.matching_score} />
            </div>

            <div className="twoCol">
              <div className="card">
                <div className="cardTitle">Missing skills</div>
                {result.missing_skills?.length ? (
                  <ul className="list">
                    {result.missing_skills.map((s, i) => (
                      <li key={`${s}-${i}`}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="empty">No obvious missing skills found.</div>
                )}
              </div>

              <div className="card">
                <div className="cardTitle">Suggested improvements</div>
                {result.suggested_improvements?.length ? (
                  <ul className="list">
                    {result.suggested_improvements.map((s, i) => (
                      <li key={`${s}-${i}`}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <div className="empty">No suggestions returned.</div>
                )}
              </div>
            </div>

            {result.extracted ? (
              <div className="card">
                <div className="cardTitle">Extracted sections</div>
                <div className="threeCol">
                  <div>
                    <div className="miniTitle">Skills</div>
                    <div className="pillWrap">
                      {(result.extracted.skills || []).slice(0, 30).map((x, i) => (
                        <span className="pill" key={`sk-${i}`}>{x}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="miniTitle">Education</div>
                    <ul className="list compact">
                      {(result.extracted.education || []).slice(0, 10).map((x, i) => (
                        <li key={`ed-${i}`}>{x}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="miniTitle">Experience</div>
                    <ul className="list compact">
                      {(result.extracted.experience || []).slice(0, 10).map((x, i) => (
                        <li key={`ex-${i}`}>{x}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </main>

      <footer className="footer">No permanent storage. Your data stays ephemeral.</footer>
    </div>
  )
}
