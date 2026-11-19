# API Contracts: METRIX Mobile Client ↔ Backend Server

**Base URL**: `https://metrix-ruddy.vercel.app/api`
**Authorization**: `Bearer <supabase_access_token>`

## Endpoints

### 1. Goal Plan Generation
- **POST** `/goal/plan`
- **Request Body**:
  ```json
  {
    "title": "Learn React Native",
    "category": "Tech",
    "timeline": "30 days",
    "answers": { ... }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "goal": {
      "title": "Learn React Native",
      "tasks": [
        { "title": "Setup environment", "weight": 10, "period": "daily" }
      ]
    }
  }
  ```

### 2. Daily Progress AI Evaluation
- **POST** `/goal/milestone` or `/ai/evaluate`
- **Request Body**:
  ```json
  {
    "goalId": "uuid-here",
    "logContent": "Today I built the navigation flow.",
    "tasksCompleted": ["task-1", "task-2"]
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "score": 85,
    "feedback": "Great focus on core navigation.",
    "criteria": [
      { "criterion": "Core navigation functional", "met": true, "comment": "Verified" }
    ]
  }
  ```

### 3. Voice Note Audio Transcription
- **POST** `/transcribe`
- **Request**: Multipart Form Data (`audio` file blob)
- **Response (200 OK)**:
  ```json
  {
    "transcription": "Arabic or English transcribed text."
  }
  ```
