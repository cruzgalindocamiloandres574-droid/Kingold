# NOIR VAULT Agent Desktop Gateway

Pasarela **MCP** (Model Context Protocol, el estándar que usan Claude, Cursor,
Mistral, ChatGPT, Windsurf, etc.) para que cualquier asistente de IA pueda
trabajar sobre una carpeta de tu equipo —por defecto tu **Escritorio**— de
forma controlada y auditable. Cero dependencias: solo Node.js 20+.

## Filosofía de seguridad

| Control | Detalle |
|---|---|
| Sin red | Comunicación por stdio; la IA no abre puertos ni escucha conexiones. Solo el cliente MCP que **tú** autorices puede hablarle. |
| Cárcel de rutas | Todas las operaciones quedan confinadas a la raíz configurada; se resuelven enlaces simbólicos para impedir escapes. |
| Comandos permitidos | Solo binarios de una lista (por defecto `ls, cat, node, npm, npx, git, python3, pip, rg, grep, find, wc`), sin shell y con timeout. |
| Borrado apagado | `desktop_delete` falla salvo que lo actives explícitamente. |
| Límites | Lectura 512 KB/llamada, escritura 2 MB/llamada, comandos ≤ 120 s. |
| Auditoría | Cada llamada queda en `audit-log.jsonl` dentro de la raíz (append-only). |

## Uso directo

```bash
node tools/agent-desktop/server.mjs --root ~/Escritorio
```

Opciones: `--root RUTA` · `--config RUTA` · `--allow-delete`.

Configuración opcional en `~/.agent-desktop.json`:

```json
{
  "root": "/home/tu-usuario/Escritorio",
  "allowCommands": ["git", "npm", "node", "python3"],
  "allowDelete": false
}
```

## Conectar cualquier IA

En la configuración de servidores MCP de tu cliente (Claude Desktop,
Cursor, Windsurf, u otro agente compatible):

```json
{
  "mcpServers": {
    "desktop": {
      "command": "node",
      "args": [
        "/ruta/al/repo/Kingold/tools/agent-desktop/server.mjs",
        "--root", "/home/tu-usuario/Escritorio"
      ]
    }
  }
}
```

La IA verá y podrá llamar estas herramientas:

| Herramienta | Qué hace |
|---|---|
| `desktop_info` | Ver raíz, plataforma, comandos permitidos y límites |
| `desktop_list` | Listar directorios |
| `desktop_read` | Leer archivos de texto |
| `desktop_write` | Crear/sobrescribir archivos |
| `desktop_search` | Buscar texto en toda la raíz |
| `desktop_command` | Ejecutar comandos permitidos (git, npm, node, …) |
| `desktop_delete` | Borrar (solo si está habilitado) |

## Ejemplo de conversación

> "organiza los proyectos de mi escritorio: crea una carpeta por proyecto con
> su README"

La IA llamará `desktop_list` → `desktop_read` → `desktop_write` → `desktop_command`
(git, npm…) y tú verás cada paso en `audit-log.jsonl`.

## Pruebas

```bash
npm run test:agent-desktop
```
