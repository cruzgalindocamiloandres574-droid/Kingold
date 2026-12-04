# NOIR VAULT Agent Desktop Gateway

Pasarela **MCP** (Model Context Protocol, el estándar que usan Claude, Cursor,
Mistral, ChatGPT, Windsurf, etc.) para que cualquier asistente de IA pueda
trabajar sobre una carpeta de tu equipo —por defecto tu **Escritorio**— de
forma controlada y auditable. Cero dependencias: solo Node.js 20+.

## Filosofía de seguridad

| Control | Detalle |
|---|---|
| Sin red | Comunicación por stdio; la IA no abre puertos ni escucha conexiones. Solo el cliente MCP que **tú** autorices puede hablarle. |
| Rutas confinadas | Las operaciones de archivos validan la raíz y rechazan enlaces simbólicos en la búsqueda. La raíz solo se permite para listar y ejecutar comandos; nunca para borrar o sobrescribir. |
| Comandos permitidos | Desactivados por defecto. Si se configuran, se ejecutan con los permisos completos del usuario del sistema operativo. `shell: false` no los convierte en un sandbox ni los confina a la carpeta. |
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
  "allowCommands": [],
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

La IA verá y podrá llamar estas herramientas. **Importante:** el confinamiento de rutas se aplica a las operaciones de archivos de esta pasarela, no a procesos externos. Si se configura `allowCommands`, el programa ejecutado hereda los permisos del usuario y puede acceder a otras rutas, a la red y a otros procesos. Mantén la lista vacía salvo que entiendas y aceptes expresamente ese alcance. No incluyas intérpretes (`node`, `python3`), gestores de paquetes (`npm`, `npx`) ni herramientas con hooks/ejecución indirecta si no deseas conceder ejecución arbitraria. El valor predeterminado es una lista vacía.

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
