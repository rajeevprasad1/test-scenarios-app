# AI Test Scenario Generator

A simple React + Node.js app where a user enters a software requirement and receives generated test scenarios in a table.

## Run locally

```bash
npm install
npm run dev
```

The React app runs on `http://127.0.0.1:5173` and the Node API runs on `http://127.0.0.1:5000`.

## AI mode

The app works out of the box with a local demo generator. To use the OpenAI API, copy `.env.example` to `.env` and set:

```bash
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4.1-mini
```

Then restart the server.
