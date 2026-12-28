"""Notifications, calendrier de service et demandes de reversement.

Revision ID: d4a9f6b2c731
Revises: c8d6e2a1f504
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d4a9f6b2c731"
down_revision: Union[str, None] = "c8d6e2a1f504"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "notifications_utilisateurs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "utilisateur_id",
            sa.Integer(),
            sa.ForeignKey("utilisateurs.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("type_notification", sa.String(length=40), nullable=False),
        sa.Column("titre", sa.String(length=120), nullable=False),
        sa.Column("message", sa.String(length=500), nullable=False),
        sa.Column("lien", sa.String(length=255), nullable=True),
        sa.Column(
            "est_lue", sa.Boolean(), server_default=sa.false(), nullable=False
        ),
        sa.Column(
            "cree_le", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
    )
    op.create_index(
        "ix_notifications_utilisateur_date",
        "notifications_utilisateurs",
        ["utilisateur_id", "cree_le"],
    )

    op.create_table(
        "horaires_service_cantine",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "utilisateur_id",
            sa.Integer(),
            sa.ForeignKey("utilisateurs.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("date_service", sa.Date(), nullable=False),
        sa.Column(
            "est_ouvert", sa.Boolean(), server_default=sa.true(), nullable=False
        ),
        sa.Column("heure_debut", sa.Time(), nullable=True),
        sa.Column("heure_fin", sa.Time(), nullable=True),
        sa.Column(
            "cree_le", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "modifie_le",
            sa.DateTime(),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint(
            "utilisateur_id", "date_service", name="uq_horaire_cantine_jour"
        ),
    )
    op.create_index(
        "ix_horaire_cantine_date", "horaires_service_cantine", ["date_service"]
    )

    op.create_table(
        "demandes_reversement",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "utilisateur_id",
            sa.Integer(),
            sa.ForeignKey("utilisateurs.id"),
            nullable=False,
        ),
        sa.Column("montant", sa.Numeric(10, 2), nullable=False),
        sa.Column("numero_reception", sa.String(length=25), nullable=False),
        sa.Column(
            "statut",
            sa.String(length=20),
            server_default="EN_ATTENTE",
            nullable=False,
        ),
        sa.Column("motif", sa.Text(), nullable=True),
        sa.Column("admin_id", sa.Integer(), sa.ForeignKey("utilisateurs.id")),
        sa.Column(
            "transaction_id",
            sa.Integer(),
            sa.ForeignKey("transactions_portefeuille.id"),
            unique=True,
        ),
        sa.Column(
            "cree_le", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.Column("traitee_le", sa.DateTime(), nullable=True),
    )
    op.create_index(
        "ix_demandes_reversement_cantine_statut",
        "demandes_reversement",
        ["utilisateur_id", "statut"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_demandes_reversement_cantine_statut", table_name="demandes_reversement"
    )
    op.drop_table("demandes_reversement")
    op.drop_index("ix_horaire_cantine_date", table_name="horaires_service_cantine")
    op.drop_table("horaires_service_cantine")
    op.drop_index(
        "ix_notifications_utilisateur_date",
        table_name="notifications_utilisateurs",
    )
    op.drop_table("notifications_utilisateurs")
