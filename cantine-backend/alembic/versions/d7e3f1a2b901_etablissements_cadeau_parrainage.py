"""Ajout etablissements, comptes cantine libres, parrainage, cadeaux et reductions.

Revision ID: d7e3f1a2b901
Revises: c4d2a108bd39
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d7e3f1a2b901"
down_revision: Union[str, None] = "c4d2a108bd39"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "etablissements",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nom", sa.String(length=180), nullable=False),
        sa.Column("code_cantine", sa.String(length=40), nullable=False),
        sa.Column("telephone", sa.String(length=40), nullable=True),
        sa.Column("est_actif", sa.Boolean(), server_default=sa.text("1"), nullable=False),
        sa.Column("cree_le", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("code_cantine", name="uq_etablissements_code_cantine"),
    )
    op.create_index("ix_etablissements_code_cantine", "etablissements", ["code_cantine"], unique=True)

    op.add_column("utilisateurs", sa.Column("telephone", sa.String(length=40), nullable=True))
    op.add_column("utilisateurs", sa.Column("photo_url", sa.String(length=500), nullable=True))
    op.add_column("utilisateurs", sa.Column("code_cantine", sa.String(length=40), nullable=True))
    op.add_column("utilisateurs", sa.Column("etablissement_id", sa.Integer(), nullable=True))
    op.add_column("utilisateurs", sa.Column("code_parrainage", sa.String(length=20), nullable=True))
    op.add_column("utilisateurs", sa.Column("parraine_par_id", sa.Integer(), nullable=True))
    op.add_column(
        "utilisateurs",
        sa.Column(
            "bonus_parrainage",
            sa.Numeric(precision=10, scale=2),
            server_default=sa.text("0"),
            nullable=False,
        ),
    )
    op.create_index("ix_utilisateurs_code_cantine", "utilisateurs", ["code_cantine"], unique=True)
    op.create_index("ix_utilisateurs_etablissement_id", "utilisateurs", ["etablissement_id"])
    op.create_index("ix_utilisateurs_code_parrainage", "utilisateurs", ["code_parrainage"], unique=True)
    op.create_foreign_key(
        "fk_utilisateurs_etablissement",
        "utilisateurs",
        "etablissements",
        ["etablissement_id"],
        ["id"],
    )
    op.create_foreign_key(
        "fk_utilisateurs_parrain",
        "utilisateurs",
        "utilisateurs",
        ["parraine_par_id"],
        ["id"],
    )

    op.add_column(
        "plats",
        sa.Column("reduction_pourcent", sa.Integer(), server_default=sa.text("0"), nullable=False),
    )

    op.add_column(
        "commandes",
        sa.Column(
            "remise_parrainage",
            sa.Numeric(precision=10, scale=2),
            server_default=sa.text("0"),
            nullable=False,
        ),
    )
    op.add_column(
        "commandes",
        sa.Column("est_cadeau", sa.Boolean(), server_default=sa.text("0"), nullable=False),
    )
    op.add_column("commandes", sa.Column("destinataire_nom", sa.String(length=150), nullable=True))
    op.add_column("commandes", sa.Column("destinataire_contact", sa.String(length=80), nullable=True))
    op.add_column("commandes", sa.Column("message_cadeau", sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column("commandes", "message_cadeau")
    op.drop_column("commandes", "destinataire_contact")
    op.drop_column("commandes", "destinataire_nom")
    op.drop_column("commandes", "est_cadeau")
    op.drop_column("commandes", "remise_parrainage")
    op.drop_column("plats", "reduction_pourcent")

    op.drop_constraint("fk_utilisateurs_parrain", "utilisateurs", type_="foreignkey")
    op.drop_constraint("fk_utilisateurs_etablissement", "utilisateurs", type_="foreignkey")
    op.drop_index("ix_utilisateurs_code_parrainage", table_name="utilisateurs")
    op.drop_index("ix_utilisateurs_etablissement_id", table_name="utilisateurs")
    op.drop_index("ix_utilisateurs_code_cantine", table_name="utilisateurs")
    op.drop_column("utilisateurs", "bonus_parrainage")
    op.drop_column("utilisateurs", "parraine_par_id")
    op.drop_column("utilisateurs", "code_parrainage")
    op.drop_column("utilisateurs", "etablissement_id")
    op.drop_column("utilisateurs", "code_cantine")
    op.drop_column("utilisateurs", "photo_url")
    op.drop_column("utilisateurs", "telephone")

    op.drop_index("ix_etablissements_code_cantine", table_name="etablissements")
    op.drop_table("etablissements")
