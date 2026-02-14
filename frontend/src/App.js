import React, { useState } from 'react';
import Particles from 'react-tsparticles';
import './App.css';

function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("");
  const [error, setError] = useState("");
  const [clarifyQuestion, setClarifyQuestion] = useState("");
  const [translateLang, setTranslateLang] = useState("English");
  const [metrics, setMetrics] = useState(null);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [reportText, setReportText] = useState("");
  const [flowSteps, setFlowSteps] = useState([]);

  const API_BASE = "http://127.0.0.1:8000";

  const particlesOptions = {
    fpsLimit: 60,
    particles: {
      number: { value: 35, density: { enable: true, area: 900 } },
      color: { value: '#ffffff' },
      opacity: { value: 0.06 },
      size: { value: 3 },
      move: { enable: true, speed: 0.6, outModes: { default: 'out' } },
      links: { enable: true, distance: 120, color: '#ffffff', opacity: 0.03, width: 1 }
    },
    interactivity: { detectsOn: 'canvas', events: { onHover: { enable: false } } },
    detectRetina: true,
  };

  async function callAPI(path, extraData = {}) {
    if (!text.trim()) {
      setError("Please enter text to process");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");
    setFlowSteps([]);
    setReportText("");
    setMetrics(null);

    try {
      const payload = { text, ...extraData };
      const response = await fetch(`${API_BASE}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.status === "error") {
        setError(data.message || "API Error");
        setResult("");
      } else {
        // Extract clean text output instead of showing JSON
        let outputText = "";
        
        if (path === "simplify") {
          outputText = data.result || "";
        } else if (path === "keypoints") {
          outputText = Array.isArray(data.points) ? data.points.join("\n") : JSON.stringify(data.points, null, 2);
        } else if (path === "levels") {
          outputText = `SIMPLE:\n${data.simple}\n\nMEDIUM:\n${data.medium}\n\nDETAILED:\n${data.detailed}`;
        } else if (path === "summary") {
          outputText = data.flow ? (Array.isArray(data.flow) ? data.flow.join("\n") : data.flow) : "";
        } else if (path === "clarify") {
          outputText = data.clarification || "";
        } else if (path.startsWith("translate")) {
          outputText = data.translated || "";
        } else {
          outputText = JSON.stringify(data, null, 2);
        }
        
        setResult(outputText);
        setActiveTab(path);
      }
    } catch (err) {
      setError(`API Error: ${err.message}`);
      setResult("");
    } finally {
      setLoading(false);
    }
  }

  function parseFlow(flowText) {
    // Convert AI flow text into an array of steps.
    const lines = flowText.split('\n').map(l => l.trim()).filter(l => l);
    // Remove leading bullets or numbering
    return lines.map(l => l.replace(/^[-\u2022\d\.\)\s]+/, '').trim());
  }

  async function fetchMetrics() {
    if (!text.trim()) { setError('Please enter text to get metrics'); return; }
    setLoading(true); setError(''); setMetrics(null);
    try {
      const res = await fetch(`${API_BASE}/metrics`, {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ text })
      });
      const d = await res.json();
      if (d.status === 'error') throw new Error(d.message || 'Metrics error');
      setMetrics(d);
      setActiveTab('metrics');
      setResult(JSON.stringify(d, null, 2));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function submitFeedback() {
    if (!text.trim()) { setError('Please enter text before submitting feedback'); return; }
    setLoading(true); setError('');
    try {
      const payload = { text, rating: feedbackRating, comment: feedbackComment };
      const res = await fetch(`${API_BASE}/feedback`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload) });
      const d = await res.json();
      if (d.status !== 'stored') throw new Error(d.message || 'Feedback not stored');
      alert('Thank you — feedback stored');
      setFeedbackComment(''); setFeedbackRating(5);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function generateReport() {
    if (!text.trim()) { setError('Please enter text to create report'); return; }
    setLoading(true); setError(''); setReportText('');
    try {
      const res = await fetch(`${API_BASE}/report`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ text }) });
      const d = await res.json();
      if (d.status === 'error') throw new Error(d.message || 'Report error');
      setReportText(d.report || d.report_text || JSON.stringify(d));
      setActiveTab('report');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  function downloadReport() {
    if (!reportText) return alert('No report to download');
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'clarity_report.txt'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  return (
    <div className="App">
      <Particles className="particles" options={particlesOptions} />
      <header className="App-header">
        <h1>🎯 Adaptive Clarity System</h1>
        <p className="subtitle">AI-Powered Clarity & Comprehension</p>
      </header>

      <main className="app-container">
        {/* Input Section */}
        <section className="input-section card">
          <label htmlFor="input-text">📝 Paste text to analyze:</label>
          <textarea
            id="input-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter complex text, articles, technical docs, research papers, etc."
            rows="6"
            className="input-textarea"
          />
          <p className="char-count">{text.length} characters</p>
        </section>

        {/* Core Actions Section */}
        <section className="buttons-section card">
          <h3 className="section-title">🚀 Core Actions</h3>
          <div className="button-grid">
            <button
              className="btn btn-simplify"
              onClick={() => callAPI("simplify")}
              disabled={loading}
              title="Make text simple and easy to understand"
            >
              ✨ Simplify
            </button>
            <button
              className="btn btn-levels"
              onClick={() => callAPI("levels")}
              disabled={loading}
              title="See 3 versions: simple, medium, detailed"
            >
              📊 Clarity Levels
            </button>
            <button
              className="btn btn-keypoints"
              onClick={() => callAPI("keypoints")}
              disabled={loading}
              title="Extract the 5 most important points"
            >
              🔑 Key Points
            </button>
            <button
              className="btn btn-summary"
              onClick={() => callAPI("summary")}
              disabled={loading}
              title="Create a flow-style summary"
            >
              📋 Visual Flow
            </button>
          </div>
        </section>

        {/* Advanced Actions Section */}
        <section className="advanced-section card">
          <h3 className="section-title">🧠 Advanced Features</h3>
          
          {/* Translation Section */}
          <div className="feature-box">
            <label htmlFor="translate-lang">🌍 Translate to:</label>
            <div className="translate-controls">
              <select
                id="translate-lang"
                value={translateLang}
                onChange={(e) => setTranslateLang(e.target.value)}
                className="select-dropdown"
              >
                <option>English</option>
                <option>Spanish</option>
                <option>French</option>
                <option>German</option>
                <option>Chinese (Simplified)</option>
                <option>Japanese</option>
                <option>Arabic</option>
                <option>Portuguese</option>
                <option>Tamil</option>
                <option>Hindi</option>
              </select>
              <button
                className="btn btn-translate"
                onClick={() => {
                  // API expects language path segment in lowercase simple name
                  const langPath = translateLang.toLowerCase().split(' ')[0];
                  callAPI(`translate/${langPath}`);
                }}
                disabled={loading}
              >
                🌐 Translate
              </button>
            </div>
          </div>

          {/* Clarification Chat Section */}
          <div className="feature-box">
            <label htmlFor="clarify-question">💡 Ask a Question About the Text:</label>
            <div className="clarify-controls">
              <input
                id="clarify-question"
                type="text"
                value={clarifyQuestion}
                onChange={(e) => setClarifyQuestion(e.target.value)}
                placeholder="e.g., 'What does this mean in simple terms?'"
                className="input-question"
              />
              <button
                className="btn btn-clarify"
                onClick={() => callAPI("clarify", { question: clarifyQuestion })}
                disabled={loading || !clarifyQuestion.trim()}
              >
                💬 Ask
              </button>
            </div>
          </div>

          {/* Metrics + Feedback + Report Section (Phase 4) */}
          <div className="feature-box">
            <label>📊 Clarity Metrics</label>
            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button className="btn btn-levels" onClick={fetchMetrics} disabled={loading}>Get Metrics</button>
              <button className="btn btn-summary" onClick={() => callAPI('summary')} disabled={loading}>Visual Flow</button>
              <button className="btn btn-keypoints" onClick={() => callAPI('keypoints')} disabled={loading}>Key Points</button>
            </div>
            {metrics && (
              <div style={{ marginTop: 12 }}>
                <div><strong>Flesch Reading Ease:</strong> {metrics.reading_ease}</div>
                <div><strong>Flesch-Kincaid Grade:</strong> {metrics.grade_level}</div>
                <div><strong>Sentence Count:</strong> {metrics.sentence_count}</div>
              </div>
            )}
          </div>

          <div className="feature-box">
            <label>⭐ Submit Feedback</label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
              <select value={feedbackRating} onChange={(e) => setFeedbackRating(Number(e.target.value))} className="select-dropdown">
                <option value={5}>5 - Excellent</option>
                <option value={4}>4 - Good</option>
                <option value={3}>3 - Okay</option>
                <option value={2}>2 - Poor</option>
                <option value={1}>1 - Bad</option>
              </select>
              <input className="input-question" placeholder="Short comment (optional)" value={feedbackComment} onChange={(e) => setFeedbackComment(e.target.value)} />
              <button className="btn btn-clarify" onClick={submitFeedback} disabled={loading}>Submit</button>
            </div>
          </div>

          <div className="feature-box">
            <label>🗂️ Export Report</label>
            <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
              <button className="btn btn-translate" onClick={generateReport} disabled={loading}>Generate Report</button>
              <button className="btn btn-copy" onClick={downloadReport} disabled={!reportText}>Download</button>
            </div>
            {reportText && <pre style={{ marginTop: 12, maxHeight: 200, overflow: 'auto' }}>{reportText}</pre>}
          </div>
        </section>

        {/* Error Display */}
        {error && (
          <section className="error-section">
            <p className="error-message">⚠️ {error}</p>
          </section>
        )}

        {/* Loading Indicator */}
        {loading && (
          <section className="loading-section">
            <p>🔄 AI is processing your request...</p>
          </section>
        )}

        {/* Results Section */}
        {(flowSteps && flowSteps.length > 0) ? (
          <section className="results-section">
            <div className="results-header">
              <h3 className="section-title">📋 Visual Flow</h3>
            </div>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              {flowSteps.map((step, i) => (
                <div key={i} style={{ background: '#fff', padding: 16, borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}>
                  <div style={{ fontSize: 14, color: '#1e3c72', fontWeight: 700 }}>Step {i + 1}</div>
                  <div style={{ marginTop: 8, color: '#333' }}>{step}</div>
                </div>
              ))}
            </div>
          </section>
        ) : activeTab === 'metrics' && metrics ? (
          <section className="results-section">
            <div className="results-header">
              <h3 className="section-title">📊 Clarity Metrics</h3>
              <button className="btn btn-copy" onClick={() => { navigator.clipboard.writeText(JSON.stringify(metrics, null, 2)); alert('Copied metrics'); }}>📋 Copy</button>
            </div>
            <div className="result-output" style={{ display: 'grid', gap: 8 }}>
              <div><strong>Flesch Reading Ease:</strong> {metrics.reading_ease}</div>
              <div><strong>Flesch-Kincaid Grade:</strong> {metrics.grade_level}</div>
              <div><strong>Sentence Count:</strong> {metrics.sentence_count}</div>
            </div>
          </section>
        ) : activeTab === 'report' && reportText ? (
          <section className="results-section">
            <div className="results-header">
              <h3 className="section-title">🗂️ Clarity Report</h3>
              <div>
                <button className="btn btn-copy" onClick={() => { navigator.clipboard.writeText(reportText); alert('Report copied'); }}>📋 Copy</button>
                <button className="btn btn-copy" style={{ marginLeft: 8 }} onClick={downloadReport}>⬇️ Download</button>
              </div>
            </div>
            <div className="result-box">{reportText}</div>
          </section>
        ) : result ? (
          <section className="results-section">
            <div className="results-header">
              <h3 className="section-title">✅ Results ({activeTab})</h3>
              <button
                className="btn btn-copy"
                onClick={() => {
                  navigator.clipboard.writeText(result);
                  alert("✓ Copied to clipboard!");
                }}
              >
                📋 Copy
              </button>
            </div>
            <div className="result-box">{result}</div>
          </section>
        ) : null}

        {/* Features Info */}
        <section className="info-section">
          <h3 className="section-title">📚 How Each Feature Works</h3>
          <div className="feature-list">
            <div className="feature-item">
              <strong>✨ Simplify:</strong> Uses AI to rephrase text in very simple language
            </div>
            <div className="feature-item">
              <strong>📊 Clarity Levels:</strong> Generates 3 versions (simple, medium, detailed) at different complexity levels
            </div>
            <div className="feature-item">
              <strong>🔑 Key Points:</strong> AI extracts the 5 most important action items or concepts
            </div>
            <div className="feature-item">
              <strong>📋 Visual Flow:</strong> Converts text into step-by-step flow or bullet-point structure
            </div>
            <div className="feature-item">
              <strong>🌐 Translate:</strong> AI translates your text to 7 different languages
            </div>
            <div className="feature-item">
              <strong>💬 Clarify:</strong> Ask any question about the text and get AI-powered explanations
            </div>
          </div>
        </section>

        {/* API Documentation */}
        <section className="api-docs-section">
          <p>📖 <strong>View API Docs:</strong> <a href="http://127.0.0.1:8000/docs" target="_blank" rel="noopener noreferrer">Interactive API Documentation</a></p>
        </section>
      </main>
    </div>
  );
}

export default App;
