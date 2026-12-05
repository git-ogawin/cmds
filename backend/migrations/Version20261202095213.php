<?php

declare(strict_types=1);

namespace DoctrineMigrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261202095213 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE login_verification (id BINARY(16) NOT NULL, challenge_token_hash VARCHAR(64) NOT NULL, code_hash VARCHAR(64) NOT NULL, created_at DATETIME NOT NULL, sent_at DATETIME NOT NULL, expires_at DATETIME NOT NULL, tentatives INT DEFAULT 0 NOT NULL, used_at DATETIME DEFAULT NULL, invalidated_at DATETIME DEFAULT NULL, user_id BINARY(16) NOT NULL, UNIQUE INDEX UNIQ_9122063BD3AC4ED3 (challenge_token_hash), INDEX IDX_9122063BA76ED395 (user_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_unicode_ci`');
        $this->addSql('ALTER TABLE login_verification ADD CONSTRAINT FK_9122063BA76ED395 FOREIGN KEY (user_id) REFERENCES user (id) ON DELETE CASCADE');
        $this->addSql('ALTER TABLE user ADD last_login_at DATETIME DEFAULT NULL, ADD last_email_verification_at DATETIME DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE login_verification DROP FOREIGN KEY FK_9122063BA76ED395');
        $this->addSql('DROP TABLE login_verification');
        $this->addSql('ALTER TABLE user DROP last_login_at, DROP last_email_verification_at');
    }
}
