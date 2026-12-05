# LearnHub — Intelligent Learning Management System

LearnHub is a full-stack Learning Management System (LMS) with a machine learning-based recommendation engine. It provides personalized learning experiences, course management, progress tracking, quizzes, skill-based recommendations, and administrative analytics.

## Features

- Secure user registration and JWT authentication.
- Student, Instructor, and Administrator roles.
- Course creation and management.
- Advanced course search and filtering.
- Personalized course recommendations.
- Content-based course similarity using TF-IDF and cosine similarity.
- Skill-gap analysis and personalized learning goals.
- Course enrollment and lesson progress tracking.
- Interactive quizzes and performance evaluation.
- User interaction tracking.
- Administrative analytics dashboard.
- Automated nightly maintenance and recommendation updates.
- Docker-based deployment.
- Automated testing.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Backend | NestJS, Node.js |
| Recommendation Engine | Python, FastAPI, Scikit-learn |
| Database | PostgreSQL |
| ORM | Prisma |
| Search Engine | Meilisearch |
| Background Jobs | Redis, BullMQ |
| Authentication | JWT, Argon2 |
| Analytics Visualization | Recharts |
| Testing | Pytest, Playwright, API Smoke Tests |
| Deployment | Docker, Docker Compose |

## System Architecture

```text
             User / Administrator
                      |
               Next.js Frontend
                      |
                 NestJS API
                      |
     +----------------+----------------+
     |                |                |
 PostgreSQL       Meilisearch        Redis
     |                                 |
     |                              BullMQ
     |                                 |
     +------ FastAPI Recommender ------+
```

## Project Structure

```text
LearnHub/
├── frontend/
├── backend/
│   ├── prisma/
│   ├── src/
│   └── scripts/
├── recommender/
│   └── tests/
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Git
- Docker Desktop
- Docker Compose
- Node.js 22 for local development
- Python for local recommender development

### 1. Clone the Repository

Clone this repository using its GitHub URL and navigate into the LearnHub directory.

### 2. Configure Environment Variables

Copy the root `.env.example` file to `.env`.

```powershell
Copy-Item .env.example .env
```

Generate a separate secure random value for each secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Replace the placeholders in the `.env` file with the generated values.

Never commit actual environment files or secret credentials.

### 3. Start the Application

```bash
docker compose up -d --build
```

### 4. Verify Services

```bash
docker compose ps -a
```

## Application URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:4000/api |
| Recommendation Engine | http://localhost:8000 |
| Meilisearch | http://localhost:7700 |
| Admin Analytics | http://localhost:3000/admin/analytics |

## Initial Data Setup

A fresh installation starts with an empty application database.

Register users through the application and configure authorized instructor and administrator accounts through controlled database administration.

To seed the available skills:

```bash
docker compose exec backend node prisma/seed-skills.cjs
```

Instructors can create courses, lessons, and quizzes. Students can enroll in published courses and begin learning.

## Recommendation System

The recommendation engine uses content-based filtering to analyze course information, user interactions, and learning preferences.

It supports:

- Personalized user recommendations.
- Similar course recommendations.
- Popular course recommendations.
- Skill-gap recommendations based on learning goals.

TF-IDF vectorization and cosine similarity are used to identify relevant courses.

## Analytics Dashboard

The administrator dashboard provides:

- Total students.
- Total published courses.
- Active learners.
- Total enrollments.
- Course completion rate.
- Quiz pass rate.
- Average quiz score.
- Average course rating.
- Recommendation click-through rate.
- Popular courses.
- Historical analytics.
- Background job execution status.

## Background Jobs

Automated maintenance runs daily at 2:00 AM using the Asia/Kolkata timezone.

The scheduled job refreshes recommendations, updates the course search index, and generates analytics snapshots.

Administrators can also trigger maintenance manually.

## Testing

### Backend API Tests

```bash
cd backend
node scripts/api-smoke-test.cjs
```

### Recommendation Engine Tests

Run inside the configured Python environment:

```bash
cd recommender
python -m pytest tests -v
```

### Frontend Tests

```bash
cd frontend
npx playwright install chromium
npx playwright test
```

The application services must be running for the API and browser tests.

## Security

LearnHub implements:

- Argon2 password hashing.
- JWT authentication.
- Role-based access control.
- Input validation.
- Protected administrative endpoints.
- API rate limiting.
- HTTP security headers.
- Internal recommendation service authentication.
- Environment-based secret management.

## Current Limitations

LearnHub is an educational prototype rather than a production-ready platform.

- Some backend dependency vulnerability warnings remain unresolved.
- Rating and wishlist workflows are not fully implemented.
- Recommendation interaction metrics are based on client-generated events.
- Automated tests cover selected functionality rather than every possible scenario.
- Production deployment requires additional security hardening, HTTPS, and scalability improvements.

## Future Enhancements

- Collaborative filtering.
- AI-powered learning assistance.
- Course completion certificates.
- Advanced student performance predictions.
- Discussion forums.
- Mobile application support.
- Improved recommendation attribution.

## Stop the Application

```bash
docker compose down
```

## Conclusion

LearnHub combines modern web development, machine learning, database management, and microservice architecture to provide an intelligent and personalized digital learning platform.