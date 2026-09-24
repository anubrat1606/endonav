from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import model_info, predict, procedure_summary

app = FastAPI(
    title="EndoNav API",
    description=(
        "AI-assisted laparoscopic lesion detection — research prototype, not a diagnostic device."
    ),
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(predict.router)
app.include_router(procedure_summary.router)
app.include_router(model_info.router)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
