from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from app.bdd.base import Base
from app.modeles import *  # noqa: F403
from app.noyau.configuration import configuration

config = context.config
url_bdd_chaine = configuration.url_bdd.render_as_string(hide_password=False)
config.set_main_option("sqlalchemy.url", url_bdd_chaine.replace("%", "%%"))
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def executer_migrations_hors_ligne() -> None:
    context.configure(
        url=configuration.url_bdd.render_as_string(hide_password=False),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def executer_migrations_en_ligne() -> None:
    connectable = engine_from_config(
        {"sqlalchemy.url": configuration.url_bdd.render_as_string(hide_password=False)},
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connexion:
        context.configure(
            connection=connexion,
            target_metadata=target_metadata,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    executer_migrations_hors_ligne()
else:
    executer_migrations_en_ligne()
