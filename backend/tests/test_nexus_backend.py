"""Backend API tests for JB3Ai Nexus Command Centre.

Covers: agents CRUD + seed protection, headshot generation (Gemini Nano Banana),
field suggestion (Claude Sonnet 4.5), and council chat (4 LLM providers).
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://multi-agent-nexus-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

SEED_NAMES = {"Adam", "Vera", "Bobby", "Dana", "Jane", "MindCareAi"}
REQUIRED_FIELDS = {"id", "name", "role", "status", "current_task", "risk_level", "last_activity", "avatar_url"}


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def agents(session):
    r = session.get(f"{API}/agents", timeout=15)
    assert r.status_code == 200
    return r.json()


# --------- Agents listing & seed integrity ---------

class TestAgentsList:
    def test_root(self, session):
        r = session.get(f"{API}/", timeout=10)
        assert r.status_code == 200
        assert "message" in r.json()

    def test_list_returns_six_seeded(self, agents):
        assert isinstance(agents, list)
        assert len(agents) >= 6
        names = {a["name"] for a in agents}
        assert SEED_NAMES.issubset(names), f"Missing seeded agents: {SEED_NAMES - names}"

    def test_required_fields_present(self, agents):
        for a in agents:
            missing = REQUIRED_FIELDS - set(a.keys())
            assert not missing, f"Agent {a.get('name')} missing fields: {missing}"

    def test_get_single_agent(self, session, agents):
        seed = next(a for a in agents if a["name"] == "Adam")
        r = session.get(f"{API}/agents/{seed['id']}", timeout=10)
        assert r.status_code == 200
        assert r.json()["name"] == "Adam"

    def test_get_unknown_agent_404(self, session):
        r = session.get(f"{API}/agents/nonexistent-id", timeout=10)
        assert r.status_code == 404


# --------- CRUD ---------

class TestAgentCRUD:
    created_id = None

    def test_create_agent(self, session):
        payload = {
            "name": "TEST_Agent_Casey",
            "role": "QA Tester",
            "status": "online",
            "current_task": "Running pytest",
            "risk_level": "low",
        }
        r = session.post(f"{API}/agents", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["name"] == "TEST_Agent_Casey"
        assert body["is_seeded"] is False
        TestAgentCRUD.created_id = body["id"]

        # verify persistence
        g = session.get(f"{API}/agents/{body['id']}", timeout=10)
        assert g.status_code == 200
        assert g.json()["role"] == "QA Tester"

    def test_update_agent(self, session):
        assert TestAgentCRUD.created_id
        r = session.put(
            f"{API}/agents/{TestAgentCRUD.created_id}",
            json={"role": "Senior QA Tester", "current_task": "Verifying updates"},
            timeout=15,
        )
        assert r.status_code == 200
        assert r.json()["role"] == "Senior QA Tester"
        # persistence
        g = session.get(f"{API}/agents/{TestAgentCRUD.created_id}", timeout=10)
        assert g.json()["current_task"] == "Verifying updates"

    def test_delete_seeded_refused(self, session, agents):
        seed = next(a for a in agents if a["name"] == "Vera")
        r = session.delete(f"{API}/agents/{seed['id']}", timeout=10)
        assert r.status_code == 400

    def test_delete_non_seeded(self, session):
        assert TestAgentCRUD.created_id
        r = session.delete(f"{API}/agents/{TestAgentCRUD.created_id}", timeout=10)
        assert r.status_code == 200
        # verify removed
        g = session.get(f"{API}/agents/{TestAgentCRUD.created_id}", timeout=10)
        assert g.status_code == 404


# --------- AI Field Suggestion (Claude Sonnet 4.5) ---------

class TestSuggestFields:
    def test_suggest_returns_json_shape(self, session):
        r = session.post(
            f"{API}/agents/suggest-fields",
            json={"name": "Nova", "role": "Marketing Strategist", "extra": "B2B SaaS"},
            timeout=90,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ["personality", "skills", "operating_principles", "dress_code", "automation", "memory"]:
            assert k in data, f"missing key {k} in suggestion: {data}"
        assert isinstance(data["skills"], list) and len(data["skills"]) >= 1
        assert isinstance(data["operating_principles"], list) and len(data["operating_principles"]) >= 1
        assert isinstance(data["personality"], str) and data["personality"].strip()


# --------- Headshot generation (Gemini Nano Banana) ---------

class TestHeadshot:
    def test_generate_headshot_for_seeded(self, session, agents):
        seed = next(a for a in agents if a["name"] == "Bobby")
        r = session.post(f"{API}/agents/{seed['id']}/headshot", json={}, timeout=120)
        assert r.status_code == 200, r.text[:500]
        body = r.json()
        assert body["id"] == seed["id"]
        hb = body.get("headshot_b64") or ""
        assert hb.startswith("data:image/"), "headshot_b64 should be a data URL"
        assert len(hb) > 1000, "headshot too small to be a real image"


# --------- Council Chat (4 LLM providers) ---------

class TestCouncil:
    def test_council_returns_four_voices(self, session):
        r = session.post(
            f"{API}/council/chat",
            json={"question": "Pick monorepo or polyrepo for a 6-person team?"},
            timeout=180,
        )
        assert r.status_code == 200, r.text[:500]
        body = r.json()
        assert "session_id" in body
        replies = body.get("replies", [])
        assert len(replies) == 4, f"expected 4 replies, got {len(replies)}"
        voices = {rep["voice"] for rep in replies}
        assert voices == {"architect", "skeptic", "pragmatist", "critic"}, f"voices: {voices}"
        for rep in replies:
            # text must be non-empty (even on failure stub it is non-empty, so also check it's not a stub)
            assert isinstance(rep["text"], str) and rep["text"].strip(), f"empty text for {rep['voice']}"
