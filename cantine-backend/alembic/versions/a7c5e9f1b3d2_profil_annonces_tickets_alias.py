"""Alias de tickets, profil étudiant et annonces de la plateforme.

Revision ID: a7c5e9f1b3d2
Revises: d4a9f6b2c731
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a7c5e9f1b3d2"
down_revision: Union[str, None] = "d4a9f6b2c731"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "profils_etudiants", sa.Column("groupe_sanguin", sa.String(length=3), nullable=True)
    )
    op.add_column(
        "profils_etudiants",
        sa.Column("alias_recuperation", sa.String(length=30), nullable=True),
    )
    op.create_index(
        "uq_profils_etudiants_alias_recuperation",
        "profils_etudiants",
        ["alias_recuperation"],
        unique=True,
    )
    op.add_column(
        "commandes", sa.Column("destinataire_id", sa.Integer(), nullable=True)
    )
    op.create_foreign_key(
        "fk_commandes_destinataire_id",
        "commandes",
        "utilisateurs",
        ["destinataire_id"],
        ["id"],
    )
    op.create_index(
        "ix_commandes_destinataire_id", "commandes", ["destinataire_id"]
    )
    op.create_table(
        "annonces_plateforme",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("titre", sa.String(length=120), nullable=False),
        sa.Column("contenu", sa.Text(), nullable=False),
        sa.Column("admin_id", sa.Integer(), nullable=False),
        sa.Column(
            "est_active", sa.Boolean(), server_default=sa.text("1"), nullable=False
        ),
        sa.Column(
            "cree_le", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.ForeignKeyConstraint(["admin_id"], ["utilisateurs.id"]),
    )
    op.create_index(
        "ix_annonces_plateforme_admin_id", "annonces_plateforme", ["admin_id"]
    )


def downgrade() -> None:
    op.drop_index("ix_annonces_plateforme_admin_id", table_name="annonces_plateforme")
    op.drop_table("annonces_plateforme")
    op.drop_index("ix_commandes_destinataire_id", table_name="commandes")
    op.drop_constraint("fk_commandes_destinataire_id", "commandes", type_="foreignkey")
    op.drop_column("commandes", "destinataire_id")
    op.drop_index(
        "uq_profils_etudiants_alias_recuperation", table_name="profils_etudiants"
    )
    op.drop_column("profils_etudiants", "alias_recuperation")
    op.drop_column("profils_etudiants", "groupe_sanguin")
