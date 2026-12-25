# Internship Finder

FastAPI and React internship tracker with a fictional starter profile. Replace sample details before drafting applications. Configure GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI and a random SECRET_KEY in the backend environment for Gmail integration. Keep OAuth credentials private.

## Local setup

Use Python 3.12 in a fresh virtual environment and Node.js with npm.

```sh
cd backend
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000

# In another terminal from the repository root
cd frontend
npm install
npm run dev
```
