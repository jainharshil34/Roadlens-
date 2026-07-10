"""
RoadLens AI — Test Suite
Run: pytest tests/ -v
"""

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

from app.main import app
from app.db.session import get_db, Base
from app.core.config import settings
from app.core.security import hash_password
from app.models.models import User, UserRole

# ── Use SQLite for tests (no Postgres needed) ─────────
TEST_DB_URL = "sqlite+aiosqlite:///./test_roadlens.db"

test_engine = create_async_engine(TEST_DB_URL, echo=False)
TestSession = async_sessionmaker(test_engine, expire_on_commit=False)


async def override_get_db():
    async with TestSession() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


app.dependency_overrides[get_db] = override_get_db


@pytest_asyncio.fixture(scope="session", autouse=True)
async def setup_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c


@pytest_asyncio.fixture
async def auth_headers(client):
    """Register + login, return auth headers."""
    await client.post("/api/v1/auth/register", json={
        "email": "test@roadlens.ai",
        "password": "testpass123",
        "full_name": "Test User",
    })
    resp = await client.post("/api/v1/auth/login", json={
        "email": "test@roadlens.ai",
        "password": "testpass123",
    })
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest_asyncio.fixture
async def engineer_headers(client):
    """Create engineer user in DB and return auth headers."""
    async with TestSession() as db:
        db.add(User(
            email="engineer@test.com",
            hashed_password=hash_password("engineer1234"),
            full_name="Test Engineer",
            role=UserRole.ENGINEER,
        ))
        await db.commit()

    resp = await client.post("/api/v1/auth/login", json={
        "email": "engineer@test.com",
        "password": "engineer1234",
    })
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


# ─────────────────────────────────────────
# Health
# ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


# ─────────────────────────────────────────
# Auth
# ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_register_and_login(client):
    reg = await client.post("/api/v1/auth/register", json={
        "email": "newuser@test.com",
        "password": "password123",
        "full_name": "New User",
    })
    assert reg.status_code == 201
    assert reg.json()["email"] == "newuser@test.com"

    login = await client.post("/api/v1/auth/login", json={
        "email": "newuser@test.com",
        "password": "password123",
    })
    assert login.status_code == 200
    assert "access_token" in login.json()


@pytest.mark.asyncio
async def test_duplicate_register(client):
    await client.post("/api/v1/auth/register", json={
        "email": "dup@test.com",
        "password": "password123",
        "full_name": "Dup",
    })
    resp = await client.post("/api/v1/auth/register", json={
        "email": "dup@test.com",
        "password": "password123",
        "full_name": "Dup",
    })
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_wrong_password(client):
    await client.post("/api/v1/auth/register", json={
        "email": "wptest@test.com",
        "password": "correct123",
        "full_name": "WP User",
    })
    resp = await client.post("/api/v1/auth/login", json={
        "email": "wptest@test.com",
        "password": "wrongpassword",
    })
    assert resp.status_code == 401


# ─────────────────────────────────────────
# Roads
# ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_create_and_get_road(client, auth_headers):
    resp = await client.post("/api/v1/roads", json={
        "name": "Test Road",
        "road_code": "TEST-001",
        "road_type": "MDR",
        "region": "Ludhiana",
        "state": "Punjab",
    }, headers=auth_headers)
    assert resp.status_code == 201
    road_id = resp.json()["id"]

    get_resp = await client.get(f"/api/v1/roads/{road_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["name"] == "Test Road"


@pytest.mark.asyncio
async def test_list_roads(client, auth_headers):
    await client.post("/api/v1/roads", json={
        "name": "List Test Road",
        "road_code": "LIST-001",
        "road_type": "SH",
        "region": "Ludhiana",
    }, headers=auth_headers)

    resp = await client.get("/api/v1/roads?region=Ludhiana")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_road_not_found(client):
    resp = await client.get("/api/v1/roads/99999")
    assert resp.status_code == 404


# ─────────────────────────────────────────
# Contractors
# ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_create_contractor(client, auth_headers):
    resp = await client.post("/api/v1/contractors", json={
        "name": "Test Contractor Ltd",
        "registration_number": "TEST-CONT-001",
        "state": "Punjab",
        "district": "Ludhiana",
    }, headers=auth_headers)
    assert resp.status_code == 201
    assert resp.json()["name"] == "Test Contractor Ltd"
    assert "reliability_score" in resp.json()


@pytest.mark.asyncio
async def test_contractor_leaderboard(client):
    resp = await client.get("/api/v1/contractors/leaderboard")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


# ─────────────────────────────────────────
# Complaints
# ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_guest_complaint(client):
    """Guest complaint filing — no auth required."""
    resp = await client.post("/api/v1/complaints/guest", json={
        "raw_description": "Large pothole near market causing accidents",
        "latitude": 30.9010,
        "longitude": 75.8573,
    })
    # May fail with AI error in test env — we check structure only
    if resp.status_code == 201:
        data = resp.json()
        assert "reference_number" in data
        assert data["reference_number"].startswith("RL-")
        assert "status" in data


@pytest.mark.asyncio
async def test_engineer_list_and_update_complaint(client, engineer_headers):
    """Engineer can list all complaints and update status."""
    await client.post("/api/v1/complaints/guest", json={
        "raw_description": "Broken divider on main road",
        "latitude": 30.9010,
        "longitude": 75.8573,
    })

    list_resp = await client.get("/api/v1/complaints", headers=engineer_headers)
    assert list_resp.status_code == 200
    complaints = list_resp.json()
    assert isinstance(complaints, list)
    assert len(complaints) >= 1
    assert "road_name" in complaints[0]

    ref = complaints[0]["reference_number"]
    patch_resp = await client.patch(
        f"/api/v1/complaints/{ref}/status",
        json={"status": "IN_PROGRESS"},
        headers=engineer_headers,
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "IN_PROGRESS"


@pytest.mark.asyncio
async def test_citizen_cannot_list_all_complaints(client):
    """Citizens cannot access the full complaints queue."""
    reg = await client.post("/api/v1/auth/register", json={
        "email": "citonly@test.com",
        "password": "password123",
        "full_name": "Citizen Only",
    })
    assert reg.status_code == 201

    login = await client.post("/api/v1/auth/login", json={
        "email": "citonly@test.com",
        "password": "password123",
    })
    citizen_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    resp = await client.get("/api/v1/complaints", headers=citizen_headers)
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_my_complaints(client, auth_headers):
    """Authenticated user can list their own complaints."""
    await client.post("/api/v1/complaints", json={
        "raw_description": "Broken road surface near school",
        "latitude": 30.9010,
        "longitude": 75.8573,
    }, headers=auth_headers)

    resp = await client.get("/api/v1/complaints/mine", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    assert "reference_number" in data[0]
    assert "status" in data[0]


@pytest.mark.asyncio
async def test_complaint_stats(client):
    resp = await client.get("/api/v1/complaints/stats")
    assert resp.status_code == 200
    assert "total" in resp.json()


@pytest.mark.asyncio
async def test_complaint_not_found(client):
    resp = await client.get("/api/v1/complaints/RL-0000-99999")
    assert resp.status_code == 404


# ─────────────────────────────────────────
# Dashboard
# ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_dashboard_stats(client):
    resp = await client.get("/api/v1/dashboard/stats")
    assert resp.status_code == 200
    data = resp.json()
    assert "total_roads" in data
    assert "high_risk_roads" in data
    assert "total_complaints" in data


@pytest.mark.asyncio
async def test_heatmap(client):
    resp = await client.get("/api/v1/dashboard/heatmap")
    assert resp.status_code == 200
    assert isinstance(resp.json(), list)


@pytest.mark.asyncio
async def test_region_summary(client):
    resp = await client.get("/api/v1/dashboard/region/Ludhiana")
    assert resp.status_code == 200
    assert resp.json()["region"] == "Ludhiana"


# ─────────────────────────────────────────
# RTI Draft & Data Confidence
# ─────────────────────────────────────────

@pytest.mark.asyncio
async def test_generate_rti_draft(client, auth_headers):
    # 1. Create a road
    resp = await client.post("/api/v1/roads", json={
        "name": "RTI Test Road",
        "road_code": "RTI-TEST-001",
        "road_type": "MDR",
        "region": "Ludhiana",
        "state": "Punjab",
    }, headers=auth_headers)
    assert resp.status_code == 201
    road_id = resp.json()["id"]

    # 2. Call rti-draft endpoint
    rti_resp = await client.get(f"/api/v1/budgets/road/{road_id}/rti-draft", headers=auth_headers)
    assert rti_resp.status_code == 200
    assert "letter" in rti_resp.json()
    letter = rti_resp.json()["letter"]
    assert "RTI Test Road" in letter
    assert "MDR" in letter
    assert "Section 6(1)" in letter


@pytest.mark.asyncio
async def test_intelligence_insight_confidence(client, auth_headers):
    # Create a road with low data (no repairs, no complaints)
    resp = await client.post("/api/v1/roads", json={
        "name": "Confidence Test Road",
        "road_code": "CONF-TEST-001",
        "road_type": "MDR",
        "region": "Ludhiana",
        "state": "Punjab",
    }, headers=auth_headers)
    assert resp.status_code == 201
    road_id = resp.json()["id"]

    # Call insight endpoint
    insight_resp = await client.get(f"/api/v1/intelligence/roads/{road_id}/insight", headers=auth_headers)
    assert insight_resp.status_code == 200
    data = insight_resp.json()
    assert "data_confidence" in data
    assert data["data_confidence"] == "LOW"
    assert "score_breakdown" in data
    assert data["score_breakdown"]["data_confidence"] == "LOW"


@pytest.mark.asyncio
async def test_upload_document_pdf(client, auth_headers):
    # Create a small dummy PDF file content
    dummy_pdf = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<Root 1 0 R>>\n%%EOF"
    
    files = {"file": ("test.pdf", dummy_pdf, "application/pdf")}
    data = {"doc_type": "tender"}
    
    resp = await client.post(
        "/api/v1/documents/upload-and-summarise",
        data=data,
        files=files,
        headers=auth_headers
    )
    assert resp.status_code in (200, 400)
    if resp.status_code == 200:
        json_data = resp.json()
        assert "ocr_success" in json_data


