import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: ['http://127.0.0.1:5173', 'http://localhost:5173'] }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/generate-scenarios', async (req, res) => {
  const requirement = String(req.body?.requirement || '').trim();

  if (!requirement) {
    return res.status(400).json({ error: 'Please enter a software requirement.' });
  }

  try {
    const scenarios = process.env.OPENAI_API_KEY
      ? await generateWithOpenAI(requirement)
      : generateLocally(requirement);

    res.json({ scenarios, source: process.env.OPENAI_API_KEY ? 'openai' : 'local' });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Could not generate scenarios right now. Please try again.',
    });
  }
});

async function generateWithOpenAI(requirement) {
  const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content:
            'Generate concise software test scenarios. Return only valid JSON with a scenarios array. Each item must have id, scenario, preconditions, steps, expectedResult, priority, and type.',
        },
        {
          role: 'user',
          content: `Requirement: ${requirement}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(content);

  if (!Array.isArray(parsed.scenarios)) {
    throw new Error('OpenAI response did not contain a scenarios array.');
  }

  return parsed.scenarios.map(normalizeScenario);
}

function generateLocally(requirement) {
  const subject = requirement.replace(/\s+/g, ' ');
  const actor = inferActor(subject);
  const action = inferAction(subject);

  return [
    {
      id: 'TS-001',
      scenario: `Verify ${actor} can ${action}`,
      preconditions: 'User has access to the feature and valid test data is available.',
      steps: `Open the feature, enter valid data for "${subject}", and submit the request.`,
      expectedResult: 'The system accepts the request and shows the correct success state.',
      priority: 'High',
      type: 'Positive',
    },
    {
      id: 'TS-002',
      scenario: `Validate required fields for ${action}`,
      preconditions: 'User is on the relevant screen.',
      steps: 'Leave mandatory fields empty or incomplete, then submit the form.',
      expectedResult: 'The system prevents submission and displays clear validation messages.',
      priority: 'High',
      type: 'Negative',
    },
    {
      id: 'TS-003',
      scenario: `Handle invalid data while trying to ${action}`,
      preconditions: 'User is on the relevant screen.',
      steps: 'Enter malformed, unsupported, or out-of-range values and submit.',
      expectedResult: 'The system rejects invalid data without saving changes.',
      priority: 'Medium',
      type: 'Negative',
    },
    {
      id: 'TS-004',
      scenario: `Confirm permissions for ${action}`,
      preconditions: 'A user without the required permission exists.',
      steps: 'Sign in as an unauthorized user and attempt the requirement workflow.',
      expectedResult: 'Access is denied and no restricted operation is completed.',
      priority: 'Medium',
      type: 'Security',
    },
    {
      id: 'TS-005',
      scenario: 'Verify behavior when service dependency fails',
      preconditions: 'The feature depends on an API, database, or external service.',
      steps: 'Simulate a dependency timeout or failure during the workflow.',
      expectedResult: 'The system shows a recoverable error and preserves user-entered data.',
      priority: 'Medium',
      type: 'Resilience',
    },
  ].map(normalizeScenario);
}

function inferActor(requirement) {
  const lower = requirement.toLowerCase();
  if (lower.includes('admin')) return 'an admin user';
  if (lower.includes('customer')) return 'a customer';
  if (lower.includes('manager')) return 'a manager';
  return 'a user';
}

function inferAction(requirement) {
  const match = requirement.match(/\b(?:can|must|should be able to|should|able to)\b\s+(.+)/i);
  return match?.[1]?.replace(/[.?!]$/, '') || 'complete the requested workflow';
}

function normalizeScenario(scenario, index = 0) {
  return {
    id: scenario.id || `TS-${String(index + 1).padStart(3, '0')}`,
    scenario: scenario.scenario || 'Generated test scenario',
    preconditions: scenario.preconditions || 'None',
    steps: scenario.steps || 'Execute the workflow under test.',
    expectedResult: scenario.expectedResult || scenario.expected_result || 'Expected behavior occurs.',
    priority: scenario.priority || 'Medium',
    type: scenario.type || 'Functional',
  };
}

app.listen(port, () => {
  console.log(`API server running at http://127.0.0.1:${port}`);
});
