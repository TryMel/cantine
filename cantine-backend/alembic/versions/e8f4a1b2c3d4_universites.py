"""Ajout du référentiel universitaire.

Revision ID: e8f4a1b2c3d4
Revises: d7e3f1a2b901
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e8f4a1b2c3d4"
down_revision: Union[str, None] = "d7e3f1a2b901"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "universites",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nom", sa.String(length=180), nullable=False),
        sa.Column("est_active", sa.Boolean(), server_default=sa.text("1"), nullable=False),
        sa.Column("cree_le", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("nom", name="uq_universites_nom"),
    )
    op.add_column("etablissements", sa.Column("universite_id", sa.Integer(), nullable=True))
    op.create_index("ix_etablissements_universite_id", "etablissements", ["universite_id"])
    op.create_foreign_key(
        "fk_etablissements_universite",
        "etablissements",
        "universites",
        ["universite_id"],
        ["id"],
    )
    op.add_column("utilisateurs", sa.Column("universite_id", sa.Integer(), nullable=True))
    op.create_index("ix_utilisateurs_universite_id", "utilisateurs", ["universite_id"])
    op.create_foreign_key(
        "fk_utilisateurs_universite",
        "utilisateurs",
        "universites",
        ["universite_id"],
        ["id"],
    )

    connexion = op.get_bind()
    universites_par_nom: dict[str, int] = {}
    etablissements = connexion.execute(
        sa.text("SELECT id, nom FROM etablissements ORDER BY id")
    ).mappings()
    for etablissement in etablissements:
        nom = etablissement["nom"].strip()
        cle = nom.casefold()
        universite_id = universites_par_nom.get(cle)
        if universite_id is None:
            existante = connexion.execute(
                sa.text("SELECT id FROM universites WHERE LOWER(nom) = LOWER(:nom)"),
                {"nom": nom},
            ).first()
            if existante is None:
                resultat = connexion.execute(
                    sa.text("INSERT INTO universites (nom) VALUES (:nom)"),
                    {"nom": nom},
                )
                universite_id = resultat.lastrowid
            else:
                universite_id = existante.id
            universites_par_nom[cle] = universite_id

        connexion.execute(
            sa.text("UPDATE etablissements SET universite_id = :universite_id WHERE id = :id"),
            {"universite_id": universite_id, "id": etablissement["id"]},
        )
        connexion.execute(
            sa.text(
                "UPDATE utilisateurs SET universite_id = :universite_id "
                "WHERE etablissement_id = :etablissement_id"
            ),
            {
                "universite_id": universite_id,
                "etablissement_id": etablissement["id"],
            },
        )


def downgrade() -> None:
    op.drop_constraint("fk_utilisateurs_universite", "utilisateurs", type_="foreignkey")
    op.drop_index("ix_utilisateurs_universite_id", table_name="utilisateurs")
    op.drop_column("utilisateurs", "universite_id")
    op.drop_constraint("fk_etablissements_universite", "etablissements", type_="foreignkey")
    op.drop_index("ix_etablissements_universite_id", table_name="etablissements")
    op.drop_column("etablissements", "universite_id")
    op.drop_table("universites")
