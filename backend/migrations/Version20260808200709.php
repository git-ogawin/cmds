<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260808200709 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE perte (id BINARY(16) NOT NULL, quantite NUMERIC(10, 3) NOT NULL, cause VARCHAR(255) NOT NULL, commentaire VARCHAR(500) DEFAULT NULL, date DATETIME NOT NULL, magasin_id BINARY(16) NOT NULL, produit_id BINARY(16) NOT NULL, declare_par_id BINARY(16) NOT NULL, INDEX IDX_12F685F88B43E2A (declare_par_id), INDEX idx_perte_date (date), INDEX idx_perte_magasin (magasin_id), INDEX idx_perte_produit (produit_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci`');
        $this->addSql('ALTER TABLE perte ADD CONSTRAINT FK_12F685F820096AE3 FOREIGN KEY (magasin_id) REFERENCES magasin (id) ON DELETE RESTRICT');
        $this->addSql('ALTER TABLE perte ADD CONSTRAINT FK_12F685F8F347EFB FOREIGN KEY (produit_id) REFERENCES produit (id) ON DELETE RESTRICT');
        $this->addSql('ALTER TABLE perte ADD CONSTRAINT FK_12F685F88B43E2A FOREIGN KEY (declare_par_id) REFERENCES `user` (id) ON DELETE RESTRICT');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE perte DROP FOREIGN KEY FK_12F685F820096AE3');
        $this->addSql('ALTER TABLE perte DROP FOREIGN KEY FK_12F685F8F347EFB');
        $this->addSql('ALTER TABLE perte DROP FOREIGN KEY FK_12F685F88B43E2A');
        $this->addSql('DROP TABLE perte');
    }
}
