"""Ajout de catégories génériques pour les produits de cantine.

Revision ID: f6a4b9d1c2e3
Revises: e8f4a1b2c3d4
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f6a4b9d1c2e3"
down_revision: Union[str, None] = "e8f4a1b2c3d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    connexion = op.get_bind()
    for nom in ("Boissons", "Autres produits"):
        existe = connexion.execute(
            sa.text("SELECT id FROM categories WHERE LOWER(nom) = LOWER(:nom)"),
            {"nom": nom},
        ).first()
        if existe is None:
            connexion.execute(
                sa.text("INSERT INTO categories (nom) VALUES (:nom)"),
                {"nom": nom},
            )


def downgrade() -> None:
    pass
