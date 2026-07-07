"""
Stress test for AI Interview Platform using Locust.
Run: pip install locust && locust -f locustfile.py --host=http://localhost:5000
"""
from locust import HttpUser, task, between
import json
import random

class InterviewPlatformUser(HttpUser):
    wait_time = between(1, 3)
    token = None

    def on_start(self):
        """Register and login on start."""
        email = f"test_{random.randint(10000, 99999)}@example.com"
        # Register
        res = self.client.post("/api/auth/register", json={
            "name": "Test User",
            "email": email,
            "password": "test123456",
            "targetRole": "Full Stack Developer"
        })
        if res.status_code == 201:
            data = res.json()
            self.token = data.get("token")
        else:
            # Try login
            res = self.client.post("/api/auth/login", json={
                "email": email,
                "password": "test123456"
            })
            if res.status_code == 200:
                self.token = res.json().get("token")

    @property
    def headers(self):
        return {"Authorization": f"Bearer {self.token}"} if self.token else {}

    @task(3)
    def upload_resume(self):
        self.client.post("/api/resume/upload", json={
            "resumeText": "Experienced developer with skills in Python, JavaScript, React, Node.js, MongoDB, Docker, AWS. Built scalable web applications using MERN stack." * 3,
            "targetRole": random.choice(["Frontend Developer", "Backend Developer", "Full Stack Developer"]),
            "fileName": "resume.txt"
        }, headers=self.headers)

    @task(5)
    def start_and_answer_interview(self):
        # Start interview
        res = self.client.post("/api/interview/start", json={
            "targetRole": "Full Stack Developer",
            "difficulty": random.choice(["easy", "medium", "hard"]),
            "questionCount": 3
        }, headers=self.headers)

        if res.status_code == 201:
            session = res.json().get("data", {})
            session_id = session.get("_id")
            if session_id and session.get("questions"):
                # Answer first question
                self.client.post(f"/api/interview/{session_id}/answer", json={
                    "answer": "This is a comprehensive answer that demonstrates my understanding of the concept. I would approach this by first analyzing the requirements, then designing a scalable solution using appropriate design patterns and best practices.",
                    "questionIndex": 0
                }, headers=self.headers)

    @task(2)
    def get_analytics(self):
        self.client.get("/api/analytics/dashboard", headers=self.headers)

    @task(1)
    def get_trends(self):
        self.client.get("/api/analytics/trends", headers=self.headers)

    @task(1)
    def health_check(self):
        self.client.get("/api/health")
