from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.dependances import obtenir_bdd
from app.bdd.base import Base
from app.main import application


@pytest.fixture
def fabrique_session() -> Generator[sessionmaker[Session], None, None]:
    moteur = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(moteur)
    fabrique = sessionmaker(bind=moteur, autoflush=False, expire_on_commit=False)
    try:
        yield fabrique
    finally:
        Base.metadata.drop_all(moteur)
        moteur.dispose()


@pytest.fixture
def client(fabrique_session: sessionmaker[Session]) -> Generator[TestClient, None, None]:
    def obtenir_bdd_test() -> Generator[Session, None, None]:
        with fabrique_session() as bdd:
            yield bdd

    application.dependency_overrides[obtenir_bdd] = obtenir_bdd_test
    with TestClient(application) as client_test:
        yield client_test
    application.dependency_overrides.clear()
