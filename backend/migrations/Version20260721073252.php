<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260721073252 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE achat (id BINARY(16) NOT NULL, fournisseur VARCHAR(255) NOT NULL, date DATETIME NOT NULL, montant_total NUMERIC(10, 2) NOT NULL, magasin_id BINARY(16) NOT NULL, INDEX IDX_26A9845620096AE3 (magasin_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE ligne_achat (id BINARY(16) NOT NULL, quantite NUMERIC(10, 3) NOT NULL, prix_unitaire NUMERIC(10, 2) NOT NULL, achat_id BINARY(16) NOT NULL, produit_id BINARY(16) NOT NULL, INDEX IDX_25056E66FE95D117 (achat_id), INDEX IDX_25056E66F347EFB (produit_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE ligne_transfert (id BINARY(16) NOT NULL, quantite NUMERIC(10, 3) NOT NULL, transfert_id BINARY(16) NOT NULL, produit_id BINARY(16) NOT NULL, INDEX IDX_D1ABA3333C9C4BAD (transfert_id), INDEX IDX_D1ABA333F347EFB (produit_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE ligne_vente (id BINARY(16) NOT NULL, quantite NUMERIC(10, 3) NOT NULL, type VARCHAR(255) NOT NULL, prix_unitaire NUMERIC(10, 2) NOT NULL, vente_id BINARY(16) NOT NULL, produit_id BINARY(16) NOT NULL, INDEX IDX_8B26C07C7DC7170A (vente_id), INDEX IDX_8B26C07CF347EFB (produit_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE livraison (id BINARY(16) NOT NULL, statut VARCHAR(255) NOT NULL, date_depart DATETIME DEFAULT NULL, date_arrivee DATETIME DEFAULT NULL, vehicule_id BINARY(16) NOT NULL, chauffeur_id BINARY(16) NOT NULL, INDEX IDX_A60C9F1F4A4A3511 (vehicule_id), INDEX IDX_A60C9F1F85C0B3BE (chauffeur_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE magasin (id BINARY(16) NOT NULL, nom VARCHAR(255) NOT NULL, adresse VARCHAR(255) NOT NULL, type VARCHAR(255) NOT NULL, responsable VARCHAR(255) DEFAULT NULL, actif TINYINT NOT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE mouvement_stock (id BINARY(16) NOT NULL, type VARCHAR(255) NOT NULL, quantite NUMERIC(10, 3) NOT NULL, date DATETIME NOT NULL, reference_type VARCHAR(20) DEFAULT NULL, reference_id BINARY(16) DEFAULT NULL, produit_id BINARY(16) NOT NULL, magasin_id BINARY(16) NOT NULL, INDEX IDX_61E2C8EBF347EFB (produit_id), INDEX IDX_61E2C8EB20096AE3 (magasin_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE produit (id BINARY(16) NOT NULL, nom VARCHAR(255) NOT NULL, categorie VARCHAR(100) NOT NULL, unite VARCHAR(255) NOT NULL, prix_achat NUMERIC(10, 2) NOT NULL, prix_vente_detail NUMERIC(10, 2) NOT NULL, prix_vente_gros NUMERIC(10, 2) NOT NULL, temperature_conservation VARCHAR(100) DEFAULT NULL, PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE stock (id BINARY(16) NOT NULL, quantite NUMERIC(10, 3) NOT NULL, produit_id BINARY(16) NOT NULL, magasin_id BINARY(16) NOT NULL, INDEX IDX_4B365660F347EFB (produit_id), INDEX IDX_4B36566020096AE3 (magasin_id), UNIQUE INDEX uniq_stock_produit_magasin (produit_id, magasin_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE transfert (id BINARY(16) NOT NULL, statut VARCHAR(255) NOT NULL, date DATETIME NOT NULL, magasin_source_id BINARY(16) NOT NULL, magasin_destination_id BINARY(16) NOT NULL, livraison_id BINARY(16) DEFAULT NULL, INDEX IDX_1E4EACBB7C3D13F6 (magasin_source_id), INDEX IDX_1E4EACBB3457A884 (magasin_destination_id), INDEX IDX_1E4EACBB8E54FB25 (livraison_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE `user` (id BINARY(16) NOT NULL, email VARCHAR(180) NOT NULL, nom VARCHAR(255) NOT NULL, roles JSON NOT NULL, password VARCHAR(255) NOT NULL, actif TINYINT NOT NULL, magasin_id BINARY(16) DEFAULT NULL, INDEX IDX_8D93D64920096AE3 (magasin_id), UNIQUE INDEX uniq_user_email (email), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE vehicule (id BINARY(16) NOT NULL, immatriculation VARCHAR(20) NOT NULL, capacite NUMERIC(10, 2) DEFAULT NULL, disponible TINYINT NOT NULL, UNIQUE INDEX UNIQ_292FFF1DBE73422E (immatriculation), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE vente (id BINARY(16) NOT NULL, numero VARCHAR(50) NOT NULL, type VARCHAR(255) NOT NULL, statut VARCHAR(255) NOT NULL, date DATETIME NOT NULL, montant_total NUMERIC(10, 2) NOT NULL, magasin_id BINARY(16) NOT NULL, caissier_id BINARY(16) NOT NULL, INDEX IDX_888A2A4C20096AE3 (magasin_id), INDEX IDX_888A2A4CB514973B (caissier_id), UNIQUE INDEX uniq_vente_numero (numero), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE achat ADD CONSTRAINT FK_26A9845620096AE3 FOREIGN KEY (magasin_id) REFERENCES magasin (id)');
        $this->addSql('ALTER TABLE ligne_achat ADD CONSTRAINT FK_25056E66FE95D117 FOREIGN KEY (achat_id) REFERENCES achat (id)');
        $this->addSql('ALTER TABLE ligne_achat ADD CONSTRAINT FK_25056E66F347EFB FOREIGN KEY (produit_id) REFERENCES produit (id)');
        $this->addSql('ALTER TABLE ligne_transfert ADD CONSTRAINT FK_D1ABA3333C9C4BAD FOREIGN KEY (transfert_id) REFERENCES transfert (id)');
        $this->addSql('ALTER TABLE ligne_transfert ADD CONSTRAINT FK_D1ABA333F347EFB FOREIGN KEY (produit_id) REFERENCES produit (id)');
        $this->addSql('ALTER TABLE ligne_vente ADD CONSTRAINT FK_8B26C07C7DC7170A FOREIGN KEY (vente_id) REFERENCES vente (id)');
        $this->addSql('ALTER TABLE ligne_vente ADD CONSTRAINT FK_8B26C07CF347EFB FOREIGN KEY (produit_id) REFERENCES produit (id)');
        $this->addSql('ALTER TABLE livraison ADD CONSTRAINT FK_A60C9F1F4A4A3511 FOREIGN KEY (vehicule_id) REFERENCES vehicule (id)');
        $this->addSql('ALTER TABLE livraison ADD CONSTRAINT FK_A60C9F1F85C0B3BE FOREIGN KEY (chauffeur_id) REFERENCES `user` (id)');
        $this->addSql('ALTER TABLE mouvement_stock ADD CONSTRAINT FK_61E2C8EBF347EFB FOREIGN KEY (produit_id) REFERENCES produit (id)');
        $this->addSql('ALTER TABLE mouvement_stock ADD CONSTRAINT FK_61E2C8EB20096AE3 FOREIGN KEY (magasin_id) REFERENCES magasin (id)');
        $this->addSql('ALTER TABLE stock ADD CONSTRAINT FK_4B365660F347EFB FOREIGN KEY (produit_id) REFERENCES produit (id)');
        $this->addSql('ALTER TABLE stock ADD CONSTRAINT FK_4B36566020096AE3 FOREIGN KEY (magasin_id) REFERENCES magasin (id)');
        $this->addSql('ALTER TABLE transfert ADD CONSTRAINT FK_1E4EACBB7C3D13F6 FOREIGN KEY (magasin_source_id) REFERENCES magasin (id)');
        $this->addSql('ALTER TABLE transfert ADD CONSTRAINT FK_1E4EACBB3457A884 FOREIGN KEY (magasin_destination_id) REFERENCES magasin (id)');
        $this->addSql('ALTER TABLE transfert ADD CONSTRAINT FK_1E4EACBB8E54FB25 FOREIGN KEY (livraison_id) REFERENCES livraison (id)');
        $this->addSql('ALTER TABLE `user` ADD CONSTRAINT FK_8D93D64920096AE3 FOREIGN KEY (magasin_id) REFERENCES magasin (id)');
        $this->addSql('ALTER TABLE vente ADD CONSTRAINT FK_888A2A4C20096AE3 FOREIGN KEY (magasin_id) REFERENCES magasin (id)');
        $this->addSql('ALTER TABLE vente ADD CONSTRAINT FK_888A2A4CB514973B FOREIGN KEY (caissier_id) REFERENCES `user` (id)');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE achat DROP FOREIGN KEY FK_26A9845620096AE3');
        $this->addSql('ALTER TABLE ligne_achat DROP FOREIGN KEY FK_25056E66FE95D117');
        $this->addSql('ALTER TABLE ligne_achat DROP FOREIGN KEY FK_25056E66F347EFB');
        $this->addSql('ALTER TABLE ligne_transfert DROP FOREIGN KEY FK_D1ABA3333C9C4BAD');
        $this->addSql('ALTER TABLE ligne_transfert DROP FOREIGN KEY FK_D1ABA333F347EFB');
        $this->addSql('ALTER TABLE ligne_vente DROP FOREIGN KEY FK_8B26C07C7DC7170A');
        $this->addSql('ALTER TABLE ligne_vente DROP FOREIGN KEY FK_8B26C07CF347EFB');
        $this->addSql('ALTER TABLE livraison DROP FOREIGN KEY FK_A60C9F1F4A4A3511');
        $this->addSql('ALTER TABLE livraison DROP FOREIGN KEY FK_A60C9F1F85C0B3BE');
        $this->addSql('ALTER TABLE mouvement_stock DROP FOREIGN KEY FK_61E2C8EBF347EFB');
        $this->addSql('ALTER TABLE mouvement_stock DROP FOREIGN KEY FK_61E2C8EB20096AE3');
        $this->addSql('ALTER TABLE stock DROP FOREIGN KEY FK_4B365660F347EFB');
        $this->addSql('ALTER TABLE stock DROP FOREIGN KEY FK_4B36566020096AE3');
        $this->addSql('ALTER TABLE transfert DROP FOREIGN KEY FK_1E4EACBB7C3D13F6');
        $this->addSql('ALTER TABLE transfert DROP FOREIGN KEY FK_1E4EACBB3457A884');
        $this->addSql('ALTER TABLE transfert DROP FOREIGN KEY FK_1E4EACBB8E54FB25');
        $this->addSql('ALTER TABLE `user` DROP FOREIGN KEY FK_8D93D64920096AE3');
        $this->addSql('ALTER TABLE vente DROP FOREIGN KEY FK_888A2A4C20096AE3');
        $this->addSql('ALTER TABLE vente DROP FOREIGN KEY FK_888A2A4CB514973B');
        $this->addSql('DROP TABLE achat');
        $this->addSql('DROP TABLE ligne_achat');
        $this->addSql('DROP TABLE ligne_transfert');
        $this->addSql('DROP TABLE ligne_vente');
        $this->addSql('DROP TABLE livraison');
        $this->addSql('DROP TABLE magasin');
        $this->addSql('DROP TABLE mouvement_stock');
        $this->addSql('DROP TABLE produit');
        $this->addSql('DROP TABLE stock');
        $this->addSql('DROP TABLE transfert');
        $this->addSql('DROP TABLE `user`');
        $this->addSql('DROP TABLE vehicule');
        $this->addSql('DROP TABLE vente');
    }
}
