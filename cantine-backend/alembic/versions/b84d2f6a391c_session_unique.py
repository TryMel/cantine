"""Invalidate previous device sessions when an account signs in."""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b84d2f6a391c"
down_revision: Union[str, None] = "a7c5e9f1b3d2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "utilisateurs",
        sa.Column(
            "version_session",
            sa.Integer(),
            server_default=sa.text("0"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("utilisateurs", "version_session")
