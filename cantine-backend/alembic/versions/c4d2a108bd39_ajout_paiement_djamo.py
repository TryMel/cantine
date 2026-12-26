"""Ajout des champs Djamo et des réservations de stock.

Revision ID: c4d2a108bd39
Revises: 9b5f5060e086
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c4d2a108bd39"
down_revision: Union[str, None] = "9b5f5060e086"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    connexion = op.get_bind()
    montants_non_entiers = connexion.execute(
        sa.text("SELECT COUNT(*) FROM paiements WHERE montant <> ROUND(montant, 0)")
    ).scalar_one()
    references_trop_longues = connexion.execute(
        sa.text("SELECT COUNT(*) FROM paiements WHERE LENGTH(reference_operateur) > 100")
    ).scalar_one()
    if montants_non_entiers:
        raise RuntimeError(
            "Migration Djamo interrompue : des paiements existants ont un montant fractionnaire."
        )
    if references_trop_longues:
        raise RuntimeError(
            "Migration Djamo interrompue : des références existantes dépassent 100 caractères."
        )
    op.add_column(
        "plats",
        sa.Column("quantite_reservee", sa.Integer(), server_default=sa.text("0"), nullable=False),
    )
    op.add_column("paiements", sa.Column("id_charge_djamo", sa.String(length=100), nullable=True))
    op.add_column("paiements", sa.Column("reference_externe", sa.String(length=100), nullable=True))
    op.add_column("paiements", sa.Column("url_paiement", sa.Text(), nullable=True))
    op.add_column(
        "paiements",
        sa.Column("statut_djamo", sa.String(length=30), server_default="created", nullable=True),
    )
    op.add_column(
        "paiements",
        sa.Column("modifie_le", sa.DateTime(), server_default=sa.func.now(), nullable=True),
    )
    op.execute(
        sa.text(
            "UPDATE paiements "
            "SET reference_externe = reference_operateur, "
            "statut_djamo = CASE "
            "WHEN statut = 'REUSSI' THEN 'paid' "
            "WHEN statut = 'ECHOUE' THEN 'dropped' "
            "WHEN statut = 'REMBOURSE' THEN 'refunded' "
            "ELSE 'created' END"
        )
    )
    with op.batch_alter_table("paiements") as modification:
        modification.alter_column(
            "montant",
            existing_type=sa.Numeric(precision=10, scale=2),
            type_=sa.Integer(),
            existing_nullable=False,
        )
        modification.alter_column(
            "operateur",
            existing_type=sa.Enum(
                "SIMULATION", "WAVE", "ORANGE_MONEY", "MTN_MOMO", name="operateur_paiement"
            ),
            type_=sa.String(length=50),
            existing_nullable=False,
        )
        modification.alter_column(
            "reference_externe",
            existing_type=sa.String(length=100),
            nullable=False,
        )
        modification.alter_column(
            "statut_djamo",
            existing_type=sa.String(length=30),
            server_default="created",
            nullable=False,
        )
        modification.alter_column(
            "modifie_le",
            existing_type=sa.DateTime(),
            server_default=sa.func.now(),
            nullable=False,
        )
        modification.create_unique_constraint(
            "uq_paiements_id_charge_djamo", ["id_charge_djamo"]
        )
        modification.create_unique_constraint(
            "uq_paiements_reference_externe", ["reference_externe"]
        )
    with op.batch_alter_table("commandes") as modification:
        modification.alter_column(
            "code_ticket",
            existing_type=sa.String(length=12),
            nullable=True,
        )


def downgrade() -> None:
    connexion = op.get_bind()
    charges_djamo = connexion.execute(
        sa.text("SELECT COUNT(*) FROM paiements WHERE operateur = 'DJAMO'")
    ).scalar_one()
    commandes_sans_ticket = connexion.execute(
        sa.text("SELECT COUNT(*) FROM commandes WHERE code_ticket IS NULL")
    ).scalar_one()
    if charges_djamo or commandes_sans_ticket:
        raise RuntimeError(
            "Rollback impossible : supprimez ou finalisez les paiements Djamo et commandes sans ticket."
        )
    with op.batch_alter_table("commandes") as modification:
        modification.alter_column(
            "code_ticket",
            existing_type=sa.String(length=12),
            nullable=False,
        )
    with op.batch_alter_table("paiements") as modification:
        modification.drop_constraint("uq_paiements_reference_externe", type_="unique")
        modification.drop_constraint("uq_paiements_id_charge_djamo", type_="unique")
        modification.alter_column(
            "reference_externe",
            existing_type=sa.String(length=100),
            nullable=True,
        )
        modification.alter_column(
            "montant",
            existing_type=sa.Integer(),
            type_=sa.Numeric(precision=10, scale=2),
            existing_nullable=False,
        )
        modification.alter_column(
            "operateur",
            existing_type=sa.String(length=50),
            type_=sa.Enum(
                "SIMULATION", "WAVE", "ORANGE_MONEY", "MTN_MOMO", name="operateur_paiement"
            ),
            existing_nullable=False,
        )
    op.drop_column("paiements", "modifie_le")
    op.drop_column("paiements", "statut_djamo")
    op.drop_column("paiements", "url_paiement")
    op.drop_column("paiements", "reference_externe")
    op.drop_column("paiements", "id_charge_djamo")
    op.drop_column("plats", "quantite_reservee")
