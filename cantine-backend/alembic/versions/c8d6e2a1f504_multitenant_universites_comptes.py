"""Schéma multi-universités et profils personnalisés.

Revision ID: c8d6e2a1f504
Revises: a5d9c2f7b041
"""
from typing import Sequence, Union

from alembic import op
from sqlalchemy import inspect, text
import sqlalchemy as sa


revision: str = "c8d6e2a1f504"
down_revision: Union[str, None] = "a5d9c2f7b041"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _colonnes(table: str) -> set[str]:
    return {colonne["name"] for colonne in inspect(op.get_bind()).get_columns(table)}


def _index_existe(table: str, nom: str) -> bool:
    return any(index["name"] == nom for index in inspect(op.get_bind()).get_indexes(table))


def _cle_existe(table: str, nom: str) -> bool:
    return any(
        cle["name"] == nom
        for cle in inspect(op.get_bind()).get_foreign_keys(table)
    )


def _unique_existe(table: str, nom: str) -> bool:
    return any(
        contrainte["name"] == nom
        for contrainte in inspect(op.get_bind()).get_unique_constraints(table)
    )


def upgrade() -> None:
    connexion = op.get_bind()
    colonnes_universites = _colonnes("universites")

    references_universite = []
    for table in inspect(connexion).get_table_names():
        for cle in inspect(connexion).get_foreign_keys(table):
            if cle.get("referred_table") == "universites":
                references_universite.append((table, cle))
                op.drop_constraint(cle["name"], table, type_="foreignkey")

    if "id" in colonnes_universites and "id_universite" not in colonnes_universites:
        op.alter_column(
            "universites",
            "id",
            existing_type=sa.Integer(),
            nullable=False,
            new_column_name="id_universite",
            autoincrement=True,
        )
    elif "id_universite" in colonnes_universites:
        op.alter_column(
            "universites",
            "id_universite",
            existing_type=sa.Integer(),
            nullable=False,
            autoincrement=True,
        )
    if "nom" in colonnes_universites and "nom_complet" not in colonnes_universites:
        op.alter_column(
            "universites",
            "nom",
            existing_type=sa.String(180),
            nullable=False,
            new_column_name="nom_complet",
        )

    colonnes_etablissements = _colonnes("etablissements")
    if "universite_id" in colonnes_etablissements and "id_universite" not in colonnes_etablissements:
        op.alter_column(
            "etablissements",
            "universite_id",
            existing_type=sa.Integer(),
            nullable=True,
            new_column_name="id_universite",
        )

    for table, cle in references_universite:
        colonnes_liees = cle["constrained_columns"]
        if table == "etablissements":
            colonnes_liees = [
                "id_universite" if colonne == "universite_id" else colonne
                for colonne in colonnes_liees
            ]
        if not set(colonnes_liees).issubset(_colonnes(table)):
            continue
        op.create_foreign_key(
            cle["name"],
            table,
            "universites",
            colonnes_liees,
            ["id_universite" for _ in cle["referred_columns"]],
            ondelete=cle.get("options", {}).get("ondelete"),
        )

    colonnes = _colonnes("universites")
    ajouts = {
        "code_universite": sa.String(30),
        "sigle": sa.String(30),
        "type_etablissement": sa.Enum(
            "publique", "privee", "grande_ecole", "institut",
            name="type_etablissement_universite",
        ),
        "logo_url": sa.String(255),
        "pays": sa.String(80),
        "ville": sa.String(100),
        "commune_quartier": sa.String(120),
        "adresse_exacte": sa.String(255),
        "latitude": sa.Numeric(10, 8),
        "longitude": sa.Numeric(11, 8),
        "email_contact": sa.String(150),
        "telephone_contact": sa.String(30),
        "site_web": sa.String(255),
        "nom_responsable": sa.String(120),
        "domaine_email_etudiant": sa.String(100),
        "heure_limite_reservation_j1": sa.Time(),
        "commission_plateforme": sa.Numeric(5, 2),
        "effectif_etudiants_estime": sa.Integer(),
        "statut": sa.Enum(
            "en_attente", "active", "suspendue", "archivee",
            name="statut_universite",
        ),
        "modifie_le": sa.DateTime(),
    }
    for nom, type_colonne in ajouts.items():
        if nom not in colonnes:
            if nom in {"pays", "ville", "heure_limite_reservation_j1", "commission_plateforme", "statut"}:
                op.add_column("universites", sa.Column(nom, type_colonne, nullable=True))
            else:
                op.add_column("universites", sa.Column(nom, type_colonne, nullable=True))

    connexion.execute(text(
        "UPDATE universites SET code_universite = COALESCE(code_universite, "
        "CONCAT('UNIV-', LPAD(CAST(id_universite AS CHAR), 4, '0'))) "
        "WHERE code_universite IS NULL"
    ))
    connexion.execute(text(
        "UPDATE universites SET sigle = COALESCE(NULLIF(sigle, ''), "
        "LEFT(REPLACE(nom_complet, ' ', ''), 30))"
    ))
    connexion.execute(text("UPDATE universites SET pays = COALESCE(pays, 'Côte d''Ivoire')"))
    connexion.execute(text("UPDATE universites SET ville = COALESCE(NULLIF(ville, ''), 'Abidjan')"))
    connexion.execute(text(
        "UPDATE universites SET heure_limite_reservation_j1 = "
        "COALESCE(heure_limite_reservation_j1, '20:00:00')"
    ))
    connexion.execute(text(
        "UPDATE universites SET commission_plateforme = "
        "COALESCE(commission_plateforme, 0)"
    ))
    if "est_active" in colonnes:
        connexion.execute(text(
            "UPDATE universites SET statut = IF(est_active = 1, 'active', 'suspendue') "
            "WHERE statut IS NULL"
        ))
    connexion.execute(text("UPDATE universites SET statut = 'en_attente' WHERE statut IS NULL"))
    connexion.execute(text(
        "UPDATE universites SET modifie_le = COALESCE(modifie_le, cree_le)"
    ))

    op.alter_column(
        "universites",
        "code_universite",
        existing_type=sa.String(30),
        nullable=False,
    )
    op.alter_column(
        "universites", "sigle", existing_type=sa.String(30), nullable=False
    )
    op.alter_column(
        "universites", "pays", existing_type=sa.String(80), nullable=False
    )
    op.alter_column(
        "universites", "ville", existing_type=sa.String(100), nullable=False
    )
    op.alter_column(
        "universites",
        "heure_limite_reservation_j1",
        existing_type=sa.Time(),
        nullable=False,
    )
    op.alter_column(
        "universites",
        "commission_plateforme",
        existing_type=sa.Numeric(5, 2),
        nullable=False,
    )
    op.alter_column(
        "universites",
        "statut",
        existing_type=sa.Enum(
            "en_attente", "active", "suspendue", "archivee", name="statut_universite"
        ),
        nullable=False,
    )

    if not _unique_existe("universites", "uq_universites_code_universite"):
        op.create_unique_constraint(
            "uq_universites_code_universite", "universites", ["code_universite"]
        )
    if not _index_existe("universites", "ix_universites_statut"):
        op.create_index("ix_universites_statut", "universites", ["statut"])
    if not _index_existe("universites", "ix_universites_ville"):
        op.create_index("ix_universites_ville", "universites", ["ville"])

    if "campus_universitaires" not in inspect(connexion).get_table_names():
        op.create_table(
            "campus_universitaires",
            sa.Column("id_campus", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("id_universite", sa.Integer(), nullable=False),
            sa.Column("nom_campus", sa.String(120), nullable=False),
            sa.Column("adresse", sa.String(255), nullable=True),
            sa.Column("est_actif", sa.Boolean(), server_default=sa.text("1"), nullable=False),
            sa.Column("cree_le", sa.DateTime(), server_default=sa.func.now(), nullable=False),
            sa.ForeignKeyConstraint(
                ["id_universite"], ["universites.id_universite"], ondelete="CASCADE"
            ),
        )
    if not _index_existe("campus_universitaires", "ix_campus_universitaires_id_universite"):
        op.create_index(
            "ix_campus_universitaires_id_universite",
            "campus_universitaires",
            ["id_universite"],
        )

    colonnes_etablissements = _colonnes("etablissements")
    if "id_campus" not in colonnes_etablissements:
        op.add_column(
            "etablissements",
            sa.Column("id_campus", sa.Integer(), nullable=True),
        )
    if not any(
        cle.get("constrained_columns") == ["id_campus"]
        and cle.get("referred_table") == "campus_universitaires"
        for cle in inspect(connexion).get_foreign_keys("etablissements")
    ):
        op.create_foreign_key(
            "fk_etablissements_id_campus",
            "etablissements",
            "campus_universitaires",
            ["id_campus"],
            ["id_campus"],
        )

    colonnes_utilisateurs = _colonnes("utilisateurs")
    if "id_universite" not in colonnes_utilisateurs:
        op.add_column("utilisateurs", sa.Column("id_universite", sa.Integer(), nullable=True))
    if "id_campus" not in colonnes_utilisateurs:
        op.add_column("utilisateurs", sa.Column("id_campus", sa.Integer(), nullable=True))
    if "identifiant_unique" not in colonnes_utilisateurs:
        op.add_column("utilisateurs", sa.Column("identifiant_unique", sa.String(30), nullable=True))
    if "matricule_etudiant" in colonnes_utilisateurs:
        colonnes_utilisateurs = _colonnes("utilisateurs")

    if "universite_id" in colonnes_utilisateurs:
        connexion.execute(text(
            "UPDATE utilisateurs SET id_universite = universite_id "
            "WHERE id_universite IS NULL AND universite_id IS NOT NULL"
        ))
    connexion.execute(text(
        "UPDATE utilisateurs u JOIN etablissements e ON e.id = u.etablissement_id "
        "SET u.id_universite = e.id_universite "
        "WHERE u.id_universite IS NULL AND e.id_universite IS NOT NULL"
    ))
    universite_a_confirmer_id = connexion.execute(
        text(
            "SELECT id_universite FROM universites "
            "WHERE code_universite = 'UNIV-LEGACY-ATTENTE'"
        )
    ).scalar()
    if universite_a_confirmer_id is None:
        resultat = connexion.execute(
            text(
                "INSERT INTO universites (code_universite, nom_complet, sigle, "
                "type_etablissement, pays, ville, heure_limite_reservation_j1, "
                "commission_plateforme, statut, modifie_le) "
                "VALUES ('UNIV-LEGACY-ATTENTE', 'Université à confirmer', "
                "'À confirmer', 'institut', 'Côte d''Ivoire', 'Abidjan', "
                "'20:00:00', 0, 'en_attente', CURRENT_TIMESTAMP)"
            )
        )
        universite_a_confirmer_id = resultat.lastrowid
    connexion.execute(
        text(
            "UPDATE utilisateurs SET id_universite = :id_universite "
            "WHERE role = 'DAME_CANTINE' AND id_universite IS NULL"
        ),
        {"id_universite": universite_a_confirmer_id},
    )

    if not _index_existe("utilisateurs", "ix_utilisateurs_id_universite"):
        op.create_index("ix_utilisateurs_id_universite", "utilisateurs", ["id_universite"])
    if not _index_existe("utilisateurs", "ix_utilisateurs_id_campus"):
        op.create_index("ix_utilisateurs_id_campus", "utilisateurs", ["id_campus"])
    if not _cle_existe("utilisateurs", "fk_utilisateurs_id_universite"):
        op.create_foreign_key(
            "fk_utilisateurs_id_universite", "utilisateurs", "universites",
            ["id_universite"], ["id_universite"],
        )
    if not _cle_existe("utilisateurs", "fk_utilisateurs_id_campus"):
        op.create_foreign_key(
            "fk_utilisateurs_id_campus", "utilisateurs", "campus_universitaires",
            ["id_campus"], ["id_campus"],
        )

    utilisateurs = connexion.execute(text(
        "SELECT id, role, matricule_etudiant FROM utilisateurs"
    )).mappings()
    compteur_etudiant = 0
    compteur_cantine = 0
    for utilisateur in utilisateurs:
        utilisateur_id = utilisateur["id"]
        role = utilisateur["role"]
        if role == "ETUDIANT":
            compteur_etudiant += 1
            identifiant = f"ETU-2026-{compteur_etudiant:05d}"
        else:
            compteur_cantine += 1
            identifiant = f"CANT-2026-{compteur_cantine:05d}"
        connexion.execute(
            text("UPDATE utilisateurs SET identifiant_unique = :identifiant WHERE id = :id"),
            {"identifiant": identifiant, "id": utilisateur_id},
        )

    op.alter_column("utilisateurs", "identifiant_unique", existing_type=sa.String(30), nullable=False)
    if not _unique_existe("utilisateurs", "uq_utilisateurs_identifiant_unique"):
        op.create_unique_constraint(
            "uq_utilisateurs_identifiant_unique", "utilisateurs", ["identifiant_unique"]
        )

    # Remplace l'unicité globale du matricule par l'unicité composite.
    for contrainte in inspect(connexion).get_unique_constraints("utilisateurs"):
        if "matricule_etudiant" in contrainte["column_names"] and len(
            contrainte["column_names"]
        ) == 1:
            op.drop_constraint(
                contrainte["name"], "utilisateurs", type_="unique"
            )
    if not _unique_existe("utilisateurs", "uq_utilisateur_universite_matricule"):
        op.create_unique_constraint(
            "uq_utilisateur_universite_matricule",
            "utilisateurs",
            ["id_universite", "matricule_etudiant"],
        )

    tables_existantes = set(inspect(connexion).get_table_names())
    if "profils_etudiants" not in tables_existantes:
        op.create_table(
            "profils_etudiants",
            sa.Column("id_profil_etudiant", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("utilisateur_id", sa.Integer(), nullable=False),
            sa.Column("photo_profil_url", sa.String(500), nullable=True),
            sa.Column("filiere", sa.String(120), nullable=True),
            sa.Column("niveau", sa.String(50), nullable=True),
            sa.Column("preferences_alimentaires", sa.Text(), nullable=True),
            sa.Column("allergies", sa.Text(), nullable=True),
            sa.Column(
                "theme_prefere",
                sa.Enum("CLAIR", "SOMBRE", "SYSTEME", name="theme_etudiant"),
                server_default="SYSTEME",
                nullable=False,
            ),
            sa.Column("notifications_actives", sa.Boolean(), server_default=sa.text("1"), nullable=False),
            sa.ForeignKeyConstraint(["utilisateur_id"], ["utilisateurs.id"], ondelete="CASCADE"),
            sa.UniqueConstraint("utilisateur_id"),
        )
    if "profils_cantines" not in tables_existantes:
        op.create_table(
            "profils_cantines",
            sa.Column("id_profil_cantine", sa.Integer(), primary_key=True, autoincrement=True),
            sa.Column("utilisateur_id", sa.Integer(), nullable=False),
            sa.Column("nom_cantine", sa.String(100), nullable=False),
            sa.Column("logo_url", sa.String(500), nullable=True),
            sa.Column("description_cantine", sa.Text(), nullable=True),
            sa.Column("emplacement", sa.String(150), nullable=True),
            sa.Column("horaires_service", sa.String(100), nullable=True),
            sa.Column("telephone_reversement", sa.String(25), nullable=True),
            sa.Column("notifications_commandes", sa.Boolean(), server_default=sa.text("1"), nullable=False),
            sa.ForeignKeyConstraint(["utilisateur_id"], ["utilisateurs.id"], ondelete="CASCADE"),
            sa.UniqueConstraint("utilisateur_id"),
            sa.UniqueConstraint("nom_cantine"),
        )
    connexion.execute(text(
        "INSERT INTO profils_etudiants (utilisateur_id) "
        "SELECT u.id FROM utilisateurs u WHERE u.role = 'ETUDIANT' "
        "AND NOT EXISTS (SELECT 1 FROM profils_etudiants p WHERE p.utilisateur_id = u.id)"
    ))
    connexion.execute(text(
        "INSERT INTO profils_cantines (utilisateur_id, nom_cantine) "
        "SELECT u.id, CASE WHEN ("
        "SELECT COUNT(*) FROM utilisateurs u2 "
        "LEFT JOIN etablissements e2 ON e2.id = u2.etablissement_id "
        "WHERE u2.role = 'DAME_CANTINE' AND LOWER(COALESCE("
        "e2.nom, CONCAT('Cantine ', u2.nom_complet))) = LOWER(COALESCE("
        "e.nom, CONCAT('Cantine ', u.nom_complet)))) > 1 "
        "THEN CONCAT(LEFT(COALESCE(e.nom, CONCAT('Cantine ', u.nom_complet)), 85), "
        "' #', u.id) "
        "ELSE LEFT(COALESCE(e.nom, CONCAT('Cantine ', u.nom_complet)), 100) END "
        "FROM utilisateurs u LEFT JOIN etablissements e ON e.id = u.etablissement_id "
        "WHERE u.role = 'DAME_CANTINE' "
        "AND NOT EXISTS (SELECT 1 FROM profils_cantines p WHERE p.utilisateur_id = u.id)"
    ))

    for table, createur_colonne in (("plats", "cree_par"), ("commandes", "etudiant_id")):
        colonnes_table = _colonnes(table)
        if "id_universite" not in colonnes_table:
            op.add_column(table, sa.Column("id_universite", sa.Integer(), nullable=True))
        if table == "plats":
            connexion.execute(text(
                "UPDATE plats p JOIN utilisateurs u ON u.id = p.cree_par "
                "SET p.id_universite = u.id_universite "
                "WHERE p.id_universite IS NULL"
            ))
            if not _index_existe("plats", "ix_plats_universite_disponible"):
                op.create_index(
                    "ix_plats_universite_disponible",
                    "plats",
                    ["id_universite", "est_disponible"],
                )
        else:
            connexion.execute(text(
                "UPDATE commandes c JOIN utilisateurs u ON u.id = c.etudiant_id "
                "SET c.id_universite = u.id_universite "
                "WHERE c.id_universite IS NULL"
            ))
            if not _index_existe("commandes", "ix_commandes_universite_service"):
                op.create_index(
                    "ix_commandes_universite_service",
                    "commandes",
                    ["id_universite", "date_service"],
                )

        sans_tenant = connexion.execute(
            text(f"SELECT COUNT(*) FROM {table} WHERE id_universite IS NULL")
        ).scalar_one()
        if sans_tenant:
            raise RuntimeError(
                f"Migration bloquée : {sans_tenant} lignes {table} sans université."
            )
        op.alter_column(table, "id_universite", existing_type=sa.Integer(), nullable=False)
        if not any(
            cle.get("constrained_columns") == ["id_universite"]
            and cle.get("referred_table") == "universites"
            for cle in inspect(connexion).get_foreign_keys(table)
        ):
            op.create_foreign_key(
                f"fk_{table}_id_universite",
                table,
                "universites",
                ["id_universite"],
                ["id_universite"],
            )


def downgrade() -> None:
    op.drop_constraint("fk_commandes_id_universite", "commandes", type_="foreignkey")
    op.drop_index("ix_commandes_universite_service", table_name="commandes")
    op.drop_column("commandes", "id_universite")
    op.drop_constraint("fk_plats_id_universite", "plats", type_="foreignkey")
    op.drop_index("ix_plats_universite_disponible", table_name="plats")
    op.drop_column("plats", "id_universite")
    op.drop_table("profils_cantines")
    op.drop_table("profils_etudiants")
    op.drop_constraint(
        "uq_utilisateur_universite_matricule", "utilisateurs", type_="unique"
    )
    op.create_unique_constraint(
        "uq_utilisateurs_matricule_etudiant", "utilisateurs", ["matricule_etudiant"]
    )
    op.drop_constraint("fk_utilisateurs_id_campus", "utilisateurs", type_="foreignkey")
    op.drop_constraint("fk_utilisateurs_id_universite", "utilisateurs", type_="foreignkey")
    op.drop_index("ix_utilisateurs_id_campus", table_name="utilisateurs")
    op.drop_index("ix_utilisateurs_id_universite", table_name="utilisateurs")
    op.drop_column("utilisateurs", "identifiant_unique")
    op.drop_column("utilisateurs", "id_campus")
    op.drop_column("utilisateurs", "id_universite")
