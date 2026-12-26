from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.noyau.configuration import configuration

engine = create_engine(
    configuration.url_bdd,
    pool_pre_ping=True,
    pool_recycle=1800,
    pool_size=10,
    max_overflow=20,
)
SessionLocale = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
