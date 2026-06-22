@echo off
echo Starting Industrial Safety AI Backend...
echo.
call .\venv\Scripts\activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
