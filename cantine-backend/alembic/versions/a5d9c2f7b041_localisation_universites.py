"""Ajout de la localisation des universités.

Revision ID: a5d9c2f7b041
Revises: f6a4b9d1c2e3
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a5d9c2f7b041"
down_revision: Union[str, None] = "f6a4b9d1c2e3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("universites", sa.Column("localisation", sa.String(length=300), nullable=True))


def downgrade() -> None:
    op.drop_column("universites", "localisation")
