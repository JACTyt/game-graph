from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import graph, query


def create_app() -> FastAPI:
    app = FastAPI(title="GameGraph API")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173"],
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(graph.router)
    app.include_router(query.router)
    return app


app = create_app()
