
import os
import psycopg

from pathlib import Path
from dotenv import load_dotenv
from psycopg.rows import dict_row

load_dotenv(Path(__file__).resolve().parent / ".env")

DATABASE_URL = os.environ["DATABASE_URL"]


def get_connection():
    return psycopg.connect(
        DATABASE_URL,
        row_factory=dict_row,
        connect_timeout=10,
    )


def load_courses():
    query = """
        SELECT
            c.id,
            c.title,
            c.slug,
            c.description,
            c.category,
            c.difficulty::text AS difficulty,
            c."thumbnailUrl",
            c."instructorId",
            u.name AS "instructorName",

            ARRAY(
                SELECT s.name
                FROM course_skills cs
                JOIN skills s ON s.id = cs."skillId"
                WHERE cs."courseId" = c.id
            ) AS skills,

            ARRAY(
                SELECT cs."skillId"
                FROM course_skills cs
                WHERE cs."courseId" = c.id
            ) AS "skillIds",

            COALESCE(
                (
                    SELECT AVG(r.score)
                    FROM ratings r
                    WHERE r."courseId" = c.id
                ), 0
            )::float AS "averageRating",

            (
                SELECT COUNT(*)
                FROM enrollments e
                WHERE e."courseId" = c.id
            ) AS "enrollmentCount"

        FROM courses c
        JOIN users u ON u.id = c."instructorId"
        WHERE c.status = 'PUBLISHED'
        ORDER BY c.id;
    """

    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(query)
            return cursor.fetchall()


def load_interactions():
    query = """
        SELECT
            id,
            "userId",
            "courseId",
            "lessonId",
            type::text AS type,
            metadata,
            "createdAt"
        FROM interactions
        ORDER BY "createdAt";
    """

    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(query)
            return cursor.fetchall()


def load_enrollments():
    query = """
        SELECT
            "userId",
            "courseId",
            status::text AS status
        FROM enrollments;
    """

    with get_connection() as conn:
        with conn.cursor() as cursor:
            cursor.execute(query)
            return cursor.fetchall()


if __name__ == "__main__":
    courses = load_courses()
    interactions = load_interactions()
    enrollments = load_enrollments()

    print("PostgreSQL connection successful!")
    print(f"Published courses: {len(courses)}")
    print(f"User interactions: {len(interactions)}")
    print(f"Enrollments: {len(enrollments)}")

    print("\nAvailable courses:")

    for course in courses:
        print(f"- {course['title']}")
