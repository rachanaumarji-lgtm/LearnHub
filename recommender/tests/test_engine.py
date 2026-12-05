
from engine import RecommendationEngine


def make_engine():
    engine = RecommendationEngine()

    engine.courses = [
        {
            "id": "course-python",
            "title": "Python",
            "skillIds": ["python"],
            "averageRating": 4.5,
            "enrollmentCount": 10,
        },
        {
            "id": "course-web",
            "title": "Web Development",
            "skillIds": ["html", "css", "javascript"],
            "averageRating": 4.0,
            "enrollmentCount": 5,
        },
    ]

    return engine


def test_skill_gap_matches_course():
    engine = make_engine()

    result = engine.recommend_skill_gap(
        user_id="student",
        missing_skill_ids=["html", "css"],
    )

    assert len(result) == 1
    assert result[0]["id"] == "course-web"
    assert result[0]["skillCoverage"] == 100


def test_no_missing_skills():
    engine = make_engine()

    result = engine.recommend_skill_gap(
        user_id="student",
        missing_skill_ids=[],
    )

    assert result == []


def test_unavailable_skill():
    engine = make_engine()

    result = engine.recommend_skill_gap(
        user_id="student",
        missing_skill_ids=["sql"],
    )

    assert result == []


def test_excluded_course():
    engine = make_engine()

    result = engine.recommend_skill_gap(
        user_id="student",
        missing_skill_ids=["python"],
        excluded_course_ids=["course-python"],
    )

    assert result == []


def test_partial_skill_coverage():
    engine = make_engine()

    result = engine.recommend_skill_gap(
        user_id="student",
        missing_skill_ids=["html", "sql"],
    )

    assert result[0]["skillCoverage"] == 50


def test_recommendation_limit():
    engine = make_engine()

    result = engine.recommend_skill_gap(
        user_id="student",
        missing_skill_ids=["python", "html"],
        limit=1,
    )

    assert len(result) == 1
