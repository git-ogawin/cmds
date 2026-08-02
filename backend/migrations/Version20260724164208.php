<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20260724164208 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE stock ADD prix_vente_detail NUMERIC(10, 2) DEFAULT NULL, ADD prix_vente_gros NUMERIC(10, 2) DEFAULT NULL');
        $this->addSql('ALTER TABLE vente ADD client_nom VARCHAR(255) DEFAULT NULL, ADD client_prenom VARCHAR(255) DEFAULT NULL, ADD client_telephone VARCHAR(15) DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE stock DROP prix_vente_detail, DROP prix_vente_gros');
        $this->addSql('ALTER TABLE vente DROP client_nom, DROP client_prenom, DROP client_telephone');
    }
}
