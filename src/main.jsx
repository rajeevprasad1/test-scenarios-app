import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const exampleRequirement =
  'As a customer, I should be able to reset my password using a verified email link.';

function App() {
  const [requirement, setRequirement] = useState(exampleRequirement);
  const [scenarios, setScenarios] = useState([]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [source, setSource] = useState('');

  const canSubmit = useMemo(
    () => requirement.trim().length > 0 && status !== 'loading',
    [requirement, status],
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('loading');
    setError('');
    setSource('');

    try {
      const response = await fetch('http://127.0.0.1:5000/api/generate-scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requirement }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Generation failed.');
      }

      setScenarios(data.scenarios || []);
      setSource(data.source || '');
      setStatus('success');
    } catch (err) {
      setError(err.message);
      setStatus('error');
    }
  }

  return (
    <main className="app-shell">
      <section className="generator-panel" aria-label="Requirement input">
        <div className="title-block">
          <p className="eyebrow">QA Scenario Builder</p>
          <h1>Generate test scenarios from a software requirement</h1>
        </div>

        <form onSubmit={handleSubmit} className="requirement-form">
          <label htmlFor="requirement">Software requirement</label>
          <textarea
            id="requirement"
            value={requirement}
            onChange={(event) => setRequirement(event.target.value)}
            placeholder="Enter a user story, acceptance criterion, or feature requirement..."
            rows={7}
          />
          <div className="form-actions">
            <button type="button" onClick={() => setRequirement(exampleRequirement)}>
              Use sample
            </button>
            <button type="submit" disabled={!canSubmit}>
              {status === 'loading' ? 'Generating...' : 'Generate scenarios'}
            </button>
          </div>
        </form>

        {error && <p className="error-message">{error}</p>}
      </section>

      <section className="results-panel" aria-label="Generated test scenarios">
        <div className="results-header">
          <div>
            <p className="eyebrow">Generated Output</p>
            <h2>Test scenario table</h2>
          </div>
          {source && <span className="source-pill">{source === 'openai' ? 'AI API' : 'Local demo'}</span>}
        </div>

        {scenarios.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Scenario</th>
                  <th>Preconditions</th>
                  <th>Steps</th>
                  <th>Expected Result</th>
                  <th>Priority</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.scenario}</td>
                    <td>{item.preconditions}</td>
                    <td>{item.steps}</td>
                    <td>{item.expectedResult}</td>
                    <td>
                      <span className={`priority ${item.priority.toLowerCase()}`}>{item.priority}</span>
                    </td>
                    <td>{item.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <h2>No scenarios yet</h2>
            <p>Enter a requirement and generate structured QA coverage in seconds.</p>
          </div>
        )}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
