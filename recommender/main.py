
import os
import secrets
from pydantic import BaseModel, Field
from uuid import UUID
from fastapi import Depends
from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import (
    FastAPI,
    HTTPException,
    Header,
    Query,
    Depends,
)

from engine import RecommendationEngine

engine = RecommendationEngine()

API_KEY = os.environ["RECOMMENDER_API_KEY"]


def verify_api_key(
    x_internal_key: str = Header(default="")
):
    if not secrets.compare_digest(
        x_internal_key, API_KEY
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid internal API key",
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    stats = engine.refresh()

    print("Recommendation service initialized")
    print(stats)

    yield


app = FastAPI(
    title="LearnHub Recommendation Service",
    description="TF-IDF based course recommendations",
    version="1.0.0",
    lifespan=lifespan,
)


@app.get("/")
def root():
    return {
        "service": "LearnHub Recommender",
        "status": "running",
    }


@app.get("/health")
def health():
    with engine.lock:
        return {
            "status": "healthy",
            "courses": len(engine.courses),
        }


@app.get(
    "/recommendations/{user_id}",
    dependencies=[Depends(verify_api_key)],
)
def recommend_courses(
    user_id: UUID,
    limit: int = Query(default=10, ge=1, le=50),
):
    recommendations = engine.recommend_for_user(
        str(user_id),
        limit,
    )

    return {
        "userId": str(user_id),
        "count": len(recommendations),
        "recommendations": recommendations,
    }


@app.get(
    "/similar/{course_id}",
    dependencies=[Depends(verify_api_key)],
)
def similar_courses(
    course_id: UUID,
    limit: int = Query(default=5, ge=1, le=50),
):
    with engine.lock:
        if str(course_id) not in engine.course_index:
            raise HTTPException(
                status_code=404,
                detail="Course not found",
            )

        recommendations = engine.similar_courses(
            str(course_id),
            limit,
        )

    return {
        "courseId": str(course_id),
        "count": len(recommendations),
        "recommendations": recommendations,
    }


@app.get(
    "/popular",
    dependencies=[Depends(verify_api_key)],
)
def popular_courses(
    limit: int = Query(default=10, ge=1, le=50),
):
    recommendations = engine.popular_courses(limit)

    return {
        "count": len(recommendations),
        "recommendations": recommendations,
    }


@app.post(
    "/refresh",
    dependencies=[Depends(verify_api_key)],
)
def refresh_engine():
    stats = engine.refresh()

    return {
        "message": "Recommendation engine refreshed",
        **stats,
    }

class SkillGapRequest(BaseModel):
    userId: UUID

    missingSkillIds: list[UUID] = Field(
        max_length=100
    )

    excludedCourseIds: list[UUID] = Field(
        default_factory=list
    )

    limit: int = Field(
        default=10,
        ge=1,
        le=50,
    )


@app.post(
    "/skill-gap",
    dependencies=[Depends(verify_api_key)],
)
def skill_gap_recommendations(
    request: SkillGapRequest,
):
    recommendations = engine.recommend_skill_gap(
        user_id=str(request.userId),
        missing_skill_ids=[
            str(skill_id)
            for skill_id in request.missingSkillIds
        ],
        excluded_course_ids=[
            str(course_id)
            for course_id in request.excludedCourseIds
        ],
        limit=request.limit,
    )

    return {
        "userId": str(request.userId),
        "count": len(recommendations),
        "recommendations": recommendations,
    }

