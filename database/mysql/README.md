# Anupama MySQL + phpMyAdmin

This folder creates the `anupama_finance` database and the `anupama_admin` table.

## With Docker Desktop

```bash
docker compose up -d
```

Open phpMyAdmin:

```text
http://localhost:8081
```

Login:

```text
Server: mysql
Username: root
Password: anupama_root
Database: anupama_finance
```

You will see the `anupama_admin` table with one starter row.

## With local Homebrew MySQL

```bash
brew services start mysql
mysql -u root < database/mysql/init/001_create_anupama_admin.sql
```

Then open phpMyAdmin if you have it installed and select:

```text
Database: anupama_finance
Table: anupama_admin
```
