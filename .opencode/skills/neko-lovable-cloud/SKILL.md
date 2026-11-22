---
name: neko-lovable-cloud
description: Use when any task involves Lovable Cloud database schema, SQL queries, or data mutations in this project.
---

# Lovable Cloud Database

This project is connected to Lovable Cloud database through MCP server `neko_lovable_cloud`.

- Use `ver_estrutura_do_banco` to inspect existing tables and schema before modifying.
- Use `consultar_dados` for SELECT queries (somente leitura).
- Use `alterar_banco` for DDL, CREATE TABLE, ALTER TABLE, INSERT, UPDATE, DELETE or any schema mutation.
- When applying database changes, NekoAI automatically presents a Database Migration Card to the user for explicit review and approval prior to execution.
- MANDATORY: Never execute database schema changes or SQL mutations via shell scripts, file creation hacks, or terminal commands. Always use `alterar_banco` to ensure proper user authorization.
