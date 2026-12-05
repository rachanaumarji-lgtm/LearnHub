
import numpy as np

from threading import RLock
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from database import (
    load_courses,
    load_interactions,
    load_enrollments,
)


class RecommendationEngine:

    EVENT_WEIGHTS = {
        "VIEW": 1,
        "CLICK": 2,
        "START_LESSON": 3,
        "WISHLIST_ADD": 4,
        "ENROLL": 5,
        "COMPLETE_LESSON": 4,
        "COMPLETE_COURSE": 6,
        "RATE": 3,
        "RECOMMENDATION_CLICK": 2,
        "RECOMMENDATION_ENROLL": 5,
    }

    def recommend_skill_gap(
        self,
        user_id,
        missing_skill_ids,
        excluded_course_ids=None,
        limit=10,
    ):
        missing = set(missing_skill_ids)
        excluded = set(excluded_course_ids or [])

        if not missing:
            return []

        with self.lock:
            courses = list(self.courses)

        recommendations = []

        for course in courses:
            course_id = str(course["id"])

            if course_id in excluded:
                continue

            course_skills = set(
                str(skill_id)
                for skill_id in course.get("skillIds", [])
            )

            matched = missing.intersection(course_skills)

            if not matched:
                continue

            coverage = len(matched) / len(missing)

            rating = float(
                course.get("averageRating") or 0
            )

            enrollment_count = int(
                course.get("enrollmentCount") or 0
            )

            popularity = (
                0.6 * (rating / 5)
                + 0.4
                * (
                    enrollment_count
                    / (enrollment_count + 10)
                )
            )

            score = (
                0.9 * coverage
                + 0.1 * popularity
            )

            recommendations.append({
                **course,
                "score": round(score, 4),
                "reason": (
                    f"Covers {len(matched)} of "
                    f"{len(missing)} missing skills"
                ),
                "matchedSkillIds": sorted(matched),
                "skillCoverage": round(
                    coverage * 100, 2
                ),
            })

        recommendations.sort(
            key=lambda item: (
                item["score"],
                item["skillCoverage"],
            ),
            reverse=True,
        )

        return recommendations[:limit]


    def __init__(self):
        self.lock = RLock()
        self.courses = []
        self.interactions = []
        self.enrollments = []
        self.course_index = {}
        self.similarity_matrix = None

    def refresh(self):
        courses = load_courses()
        interactions = load_interactions()
        enrollments = load_enrollments()

        course_index = {
            course["id"]: index
            for index, course in enumerate(courses)
        }

        similarity_matrix = None

        if courses:
            documents = []

            for course in courses:
                document = " ".join([
                    course["title"],
                    course["title"],
                    course["description"],
                    course["category"],
                    course["difficulty"],
                    " ".join(course["skills"] or []),
                ])

                documents.append(document)

            vectorizer = TfidfVectorizer(
                stop_words="english",
                ngram_range=(1, 2),
            )

            tfidf_matrix = vectorizer.fit_transform(
                documents
            )

            similarity_matrix = cosine_similarity(
                tfidf_matrix
            )

        with self.lock:
            self.courses = courses
            self.interactions = interactions
            self.enrollments = enrollments
            self.course_index = course_index
            self.similarity_matrix = similarity_matrix

        return {
            "courses": len(courses),
            "interactions": len(interactions),
            "enrollments": len(enrollments),
        }

    def format_course(self, course, score, reason):
        return {
            **course,
            "score": round(float(score), 4),
            "reason": reason,
        }

    def popularity_score(self, course):
        rating = course["averageRating"] or 0
        enrollments = course["enrollmentCount"] or 0

        return (
            0.6 * (rating / 5)
            + 0.4 * (enrollments / (enrollments + 10))
        )

    def popular_courses(self, limit=10, exclude=None):
        with self.lock:
            exclude = exclude or set()

            candidates = [
                course
                for course in self.courses
                if course["id"] not in exclude
            ]

            candidates.sort(
                key=self.popularity_score,
                reverse=True,
            )

            return [
                self.format_course(
                    course,
                    self.popularity_score(course),
                    "Popular course",
                )
                for course in candidates[:limit]
            ]

    def similar_courses(self, course_id, limit=5):
        with self.lock:
            if course_id not in self.course_index:
                return []

            if self.similarity_matrix is None:
                return []

            index = self.course_index[course_id]
            scores = self.similarity_matrix[index]

            ranked_indices = np.argsort(-scores)

            results = []

            for candidate_index in ranked_indices:
                if candidate_index == index:
                    continue

                score = scores[candidate_index]

                if score <= 0:
                    continue

                course = self.courses[candidate_index]

                results.append(
                    self.format_course(
                        course,
                        score,
                        "Similar course content",
                    )
                )

                if len(results) >= limit:
                    break

            return results

    def recommend_for_user(self, user_id, limit=10):
        with self.lock:
            if not self.courses:
                return []

            enrolled = {
                enrollment["courseId"]
                for enrollment in self.enrollments
                if enrollment["userId"] == user_id
                and enrollment["status"] != "CANCELLED"
            }

            user_weights = {}

            for event in self.interactions:
                if event["userId"] != user_id:
                    continue

                course_id = event["courseId"]

                if course_id not in self.course_index:
                    continue

                if event["type"] == "WISHLIST_REMOVE":
                    user_weights[course_id] = max(
                        0,
                        user_weights.get(course_id, 0) - 4,
                    )
                    continue

                weight = self.EVENT_WEIGHTS.get(
                    event["type"], 0
                )

                user_weights[course_id] = (
                    user_weights.get(course_id, 0)
                    + weight
                )

            for course_id in enrolled:
                if course_id in self.course_index:
                    user_weights[course_id] = (
                        user_weights.get(course_id, 0) + 5
                    )

            total_weight = sum(user_weights.values())

            if total_weight == 0:
                return self.popular_courses(
                    limit,
                    exclude=enrolled,
                )

            scores = np.zeros(len(self.courses))

            for course_id, weight in user_weights.items():
                index = self.course_index[course_id]

                scores += (
                    self.similarity_matrix[index] * weight
                )

            scores /= total_weight

            results = []

            for index, course in enumerate(self.courses):
                if course["id"] in enrolled:
                    continue

                score = (
                    0.85 * scores[index]
                    + 0.15 * self.popularity_score(course)
                )

                results.append(
                    self.format_course(
                        course,
                        score,
                        "Based on your learning activity",
                    )
                )

            results.sort(
                key=lambda course: course["score"],
                reverse=True,
            )

            return results[:limit]


if __name__ == "__main__":
    engine = RecommendationEngine()

    stats = engine.refresh()

    print("Recommendation engine loaded successfully!")
    print(stats)

    print("\nPopular courses:")

    for course in engine.popular_courses():
        print(course["title"], "-", course["score"])

    if engine.courses:
        first_course = engine.courses[0]

        print(
            "\nSimilar courses for:",
            first_course["title"],
        )

        for course in engine.similar_courses(
            first_course["id"]
        ):
            print(course["title"], "-", course["score"])
