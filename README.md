# JB³ SuperAgents — Nexus Command Centre

**A separate full-stack agent management dashboard prototype.**

## Overview

The repository includes a **React frontend** in `frontend/` and a **FastAPI backend** in `backend/`. Its design specification identifies the interface as the *JB³Ai Nexus Command Centre*, with agent cards and expanded profiles for roles, skills, status, operating principles and automation settings.

This is separate from the Base44-connected Agent Builder repository. It should not be described as a deployed or synchronised part of that application without further integration verification.

## Technology

- Frontend: React, Create React App/CRACO, Tailwind and component libraries
- Backend: Python, FastAPI, Motor/MongoDB, Pydantic and an LLM integration dependency
- Project resources: `design_guidelines.json`, `tests/`, `test_reports/`, `test_result.md`

## Local development

The frontend declares these scripts:

```bash
cd frontend
npm install
npm start
```

Frontend test/build commands are `npm test` and `npm run build`.

The backend loads environment variables and expects `MONGO_URL` and `DB_NAME`. It also reads an optional `EMERGENT_LLM_KEY`. Review `backend/requirements.txt` and the FastAPI server before local startup. Do not commit real credentials or connect to production databases for demonstrations.

These are descriptions of source/configuration; no services, tests or deployments were executed during this documentation review.

## Related projects

- [SuperAgents demo configuration library](https://github.com/JB3Ai/JB3ai_SuperAgents) — sample agent files.
- [Base44 Agent Builder](https://github.com/JB3Ai/agentbuilderbase44) — separate Base44-connected frontend.

## Development status

**Full-stack prototype.** Agent and dashboard structures exist in source, but production readiness, model integration, access controls and end-to-end operation have not been independently verified.

## JB³ portfolio

Part of [JB³](https://github.com/JB3Ai/JB3Ai); any OS³ runtime integration remains to be established.
